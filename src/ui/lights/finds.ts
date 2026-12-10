// The finds of chapter 3 as the interface shows them (design 4, 8, 13; CONTRACTS Stage 2). Owner: Finds.
//
//   Found!       when the rules say a find was first seen (the Empire's `found` event): a ship's bell, and
//                its name written where it is on a paper tag for three seconds ("Found!" over the name)
//   its mark     a pin on the map per kind (a wreck, ruins, a dead beacon, a burning one, the timber),
//                sized in screen pixels, shown while the view is the map; tapping one opens its card.
//                The same marks are handed to the view (`marks()`, src/app/main.ts gives them to
//                `view.setMist({ …, marks })`) for the map's own renderer to draw when it does
//   its card     tapping a find in the town or its mark: one small card, the welcome card's style, beside
//                it: its name, one line, and what can be done ("Sail there", "Salvage", "Relight: 900
//                gold", "Mend"); nothing else
//
// The town's side (drawing, bubbles, the rowing boat, the builders) is src/life/lights/finds; this file
// gives it the `FindsHost` (`useFinds`) built from what the shell hands the interface.

import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { findTop, tapBubble } from '@/life/lights/finds/finds.system';
import { actionsOf, BY_BOAT, isHut, marksOf, near, onFinds, rulesOfEmpire, useFinds, type Find, type FindMark, type FindsHost, type MarkKind } from '@/life/lights/finds/finds';
import { holdAudio } from '@/life/sound/context';
import { strike } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import { el, iconButton } from '../dom';
import { MAP_MARK_EVENT } from '../nav';
import type { Empire } from './api';
import { goldText } from './words';

/** What the shell hands the interface of the finds (src/app/main.ts). */
export interface FindsSource {
  /** The world plan's finds (`findsFromPlan(plan)`). */
  readonly list: readonly Find[];
  /** The mist at a column: 0 unknown, 1 seen, 2 clear (the light field's bytes). */
  mist(x: number, z: number): number;
  /** Where the boat lies (the Voyage owner's), or null. */
  boat?(): { x: number; z: number } | null;
  /** Take the helm and sail to a find (the Voyage owner's). Absent: the card does not offer it. */
  sail?(find: Find): void;
}

/** Seconds a find's name stays written. */
export const NAME_FOR = 3;
/** The map's pins are drawn here (true) until the map's own renderer draws the marks it is handed. */
export const PINS_IN_DOM = false;

export interface FindsUi {
  readonly el: HTMLElement;
  /** Once a frame: `map` is whether the view is the map now. */
  frame(map: boolean): void;
  /** The marks for the map (one per found find), and a key that changes when they do. */
  marks(): { key: string; list: readonly (FindMark & { name: string; done: boolean })[] };
  /** Opens a find's card (a tap in the town or on its mark). */
  open(id: string): void;
  close(): boolean;
  debug(): { card: string | null; names: string[]; pins: number };
  dispose(): void;
}

/** A find's name as the player reads it. */
export function findName(f: Find, done: boolean): string {
  switch (f.kind) {
    case 'wreck':
      return t('A wreck');
    case 'ruin':
      return isHut(f) ? t('A ruined hut') : t('Old ruins');
    case 'beacon':
      return done ? t('A beacon, burning again') : t('A dead beacon');
    case 'timber':
      return t('Good timber');
    default:
      return '';
  }
}

/** The one line under a find's name. */
export function findLine(f: Find, done: boolean): string {
  switch (f.kind) {
    case 'wreck':
      return done ? t('Picked clean: nothing more to take.') : t('A ship lost on the rocks, her cargo still aboard.');
    case 'ruin':
      if (done) return t('Mended, and yours now.');
      return isHut(f) ? t('Someone lived here once.') : t('Built by the empire that was here before the mist.');
    case 'beacon':
      return done ? t('Its light keeps this shore clear of mist.') : t("One of the old empire's lights, long dark.");
    case 'timber':
      return t('Tall old firs: felling them pays more.');
    default:
      return '';
  }
}

/** The map's pin for a kind: a small inked picture (inline SVG, 24 × 24). */
function pinSvg(kind: MarkKind): string {
  const ink = 'stroke="#3a2f2a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
  const art: Record<MarkKind, string> = {
    wreck: `<path d="M3 15 L20 12 L18 17 L6 18 Z" fill="#a69078" ${ink}/><path d="M11 14 L12 4" fill="none" ${ink}/><path d="M12 5 L16 9 L12 10" fill="#e9e0cc" ${ink}/><path d="M2 20 Q6 18 10 20 T22 20" fill="none" stroke="#7fb3dc" stroke-width="1.6"/>`,
    ruin: `<path d="M4 20 L4 10 Q4 4 11 4 Q16 4 17 8 L15 9 Q14 7 11 7 Q8 7 8 11 L8 20 Z" fill="#dcdacb" ${ink}/><path d="M14 20 L14 13 L18 13 L18 20 Z" fill="#dcdacb" ${ink}/><path d="M2 21 L22 21" ${ink}/><circle cx="5.5" cy="12" r="1.8" fill="#4f8a46"/>`,
    beacon: `<path d="M8 21 L10 7 L14 7 L16 21 Z" fill="#5d5852" ${ink}/><path d="M9 7 L15 7 L14 4 L10 4 Z" fill="#38363b" ${ink}/>`,
    'beacon-lit': `<circle cx="12" cy="5" r="4.6" fill="#ffd96e" opacity="0.85"/><path d="M8 21 L10 8 L14 8 L16 21 Z" fill="#5d5852" ${ink}/><path d="M10 7 Q12 1 14 7 Z" fill="#ff9a3c" ${ink}/>`,
    timber: `<path d="M12 2 L6 11 L9 11 L5 17 L19 17 L15 11 L18 11 Z" fill="#3d6b48" ${ink}/><path d="M12 17 L12 22" ${ink}/>`,
  };
  return `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${art[kind]}</svg>`;
}

/** The ship's bell: two strokes, as a ship's bell is struck. Off when the player turned sound off. */
let bellAc: AudioContext | null = null;
let bellOut: GainNode | null = null;
function ringBell(): void {
  if (!soundOn() || typeof AudioContext === 'undefined') return;
  if (!bellAc) {
    bellAc = holdAudio();
    bellOut = bellAc.createGain();
    bellOut.connect(bellAc.destination);
  }
  bellOut!.gain.value = 0.7 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
  if (bellAc.state === 'suspended') void bellAc.resume();
  const now = bellAc.currentTime;
  strike(bellAc, bellOut!, 784, 'bell', 0.09, now);
  strike(bellAc, bellOut!, 784, 'bell', 0.08, now + 0.45);
}

export function createFindsUi(o: {
  stage: LifeStage;
  empire: () => Empire;
  source: FindsSource;
  worldToScreen(p: Vec3): readonly [number, number];
  /** A short line by the pointer (the interface's). */
  say(line: string, x: number, y: number): void;
}): FindsUi {
  const e = o.empire();
  const rules = rulesOfEmpire(e);
  const list = o.source.list;
  // The rules need the world's finds (they are not saved: the world gives them back).
  e.setFinds(list);
  const host: FindsHost = {
    finds: list,
    rules,
    mist: (x, z) => o.source.mist(x, z),
    boat: () => o.source.boat?.() ?? null,
    ...(o.source.sail ? { sail: (f: Find) => o.source.sail!(f) } : {}),
  };
  useFinds(o.stage, host);
  const byId = (id: string): Find | undefined => list.find((f) => f.id === id);

  const root = el('div', { class: 'lc-finds', attrs: { 'data-ui': 'finds' } });
  const names = el('div', { class: 'lc-unlocks lc-find-names' });
  const pins = el('div', { class: 'lc-find-pins', attrs: { 'data-ui': 'find-pins' } });
  root.append(pins, names);

  // ── Found! ─────────────────────────────────────────────────────────────
  const writing: { id: string; node: HTMLElement; age: number }[] = [];
  let last = performance.now();
  const offs: (() => void)[] = [];
  offs.push(
    e.on('found', (p) => {
      const f = byId(p.id);
      if (!f) return;
      const name = findName(f, rules.status(f.id).done);
      if (!name) return;
      ringBell();
      const node = el('div', { class: 'lc-unlock lc-find-name', attrs: { 'data-ui': 'find-name', 'data-find': f.id } }, [el('strong', { text: t('Found!') }), el('span', { text: name })]);
      node.style.animationDuration = `${NAME_FOR}s`;
      names.append(node);
      writing.push({ id: f.id, node, age: 0 });
      pinsKey = '';
    }),
    onFinds(o.stage, (ev) => {
      if (ev.type === 'tapped') api.open(ev.find.id);
    }),
  );
  // (Look, art-2 fix 1: a click or tap on a find's mark on the map, drawn by the view, opens its card.)
  const onMark = (ev: Event): void => api.open((ev as CustomEvent<{ id: string }>).detail.id);
  window.addEventListener(MAP_MARK_EVENT, onMark);
  offs.push(() => window.removeEventListener(MAP_MARK_EVENT, onMark));

  // ── its card ──────────────────────────────────────────────────────────
  let open: string | null = null;
  let cardKey = '';
  const body = el('div', { class: 'lc-lights-card-body' });
  const title = el('strong');
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-find-card', attrs: { 'data-ui': 'find-card', role: 'dialog', hidden: '' } }, [
    title,
    body,
    iconButton('close', t('Close'), { class: 'lc-welcome-close', on: { click: () => api.close() } }),
  ]);
  root.append(card);
  const fill = (f: Find): void => {
    const s = rules.status(f.id);
    const boat = host.boat();
    const mist = host.mist(f.x, f.z);
    const price = rules.relightPrice(f.id);
    const by = !!boat && near(boat, f, BY_BOAT);
    const key = `${f.id}|${s.done}|${mist >= 2}|${by}|${!!boat}|${price}|${Math.floor(e.gold >= price ? 1 : 0)}`;
    if (key === cardKey) return;
    cardKey = key;
    title.textContent = findName(f, s.done);
    card.setAttribute('data-find', f.id);
    const rows: HTMLElement[] = [el('p', { text: findLine(f, s.done) })];
    const acts = actionsOf(f, s, mist, boat, price, !!host.sail);
    if (f.kind === 'ruin' && !s.done && mist < 2) rows.push(el('p', { class: 'lc-find-hint', text: t('Bring a light near to mend it.') }));
    if (acts.length) {
      const row = el('div', { class: 'lc-find-acts' });
      for (const a of acts) {
        const label = a.kind === 'sail' ? t('Sail there') : a.kind === 'salvage' ? t('Salvage') : a.kind === 'mend' ? t('Mend') : t('Relight: {gold} gold', { gold: goldText(a.price) });
        const ready = a.kind !== 'relight' || by;
        const b = el('button', { class: `lc-text-btn${a.kind === 'sail' && acts.length > 1 ? '' : ' lc-primary'}`, text: label, attrs: { type: 'button', 'data-act': a.kind, ...(ready ? {} : { 'aria-disabled': 'true' }) } });
        b.addEventListener('click', (ev) => act(f, a.kind, ev));
        row.append(b);
      }
      rows.push(row);
      if (acts.some((a) => a.kind === 'relight') && !by) rows.push(el('p', { class: 'lc-find-hint', text: t('Sail the boat beside it to relight it.') }));
    }
    body.replaceChildren(...rows);
  };
  const act = (f: Find, kind: string, ev: MouseEvent): void => {
    if (kind === 'sail') {
      host.sail?.(f);
      api.close();
    } else if (kind === 'salvage' || kind === 'mend') {
      if (tapBubble(o.stage, f.id)) api.close();
    } else if (kind === 'relight') {
      const boat = host.boat();
      if (!boat || !near(boat, f, BY_BOAT)) return o.say(t('Sail the boat beside it to relight it.'), ev.clientX, ev.clientY);
      if (e.gold < rules.relightPrice(f.id)) return o.say(t('Not enough gold'), ev.clientX, ev.clientY);
      // The rules light it and say so (`relit`): the shell adds its light, the town lights its fire.
      if (rules.relight(f.id)) api.close();
    }
  };
  /** The card stands beside the find on the screen, kept on the screen. */
  const placeCard = (f: Find): void => {
    const top = findTop(o.stage, f.id) ?? { x: f.x + 0.5, y: 1, z: f.z + 0.5 };
    const [x, y] = o.worldToScreen([top.x, top.y, top.z]);
    const W = root.clientWidth || window.innerWidth, H = root.clientHeight || window.innerHeight;
    const w = card.offsetWidth || 264, h = card.offsetHeight || 120;
    const left = Math.min(Math.max(10, x + 28), W - w - 10);
    const topPx = Math.min(Math.max(70, y - h / 2), H - h - 110);
    card.style.transform = `translate(${left.toFixed(0)}px, ${topPx.toFixed(0)}px)`;
  };

  // ── the map's pins ─────────────────────────────────────────────────────
  let pinsKey = '';
  const pinNodes = new Map<string, HTMLElement>();
  const syncPins = (marks: readonly FindMark[]): void => {
    const key = marks.map((m) => `${m.id}:${m.kind}`).join('|');
    if (key === pinsKey) return;
    pinsKey = key;
    for (const n of pinNodes.values()) n.remove();
    pinNodes.clear();
    for (const m of marks) {
      const b = el('button', { class: `lc-find-pin lc-find-pin-${m.kind}`, attrs: { type: 'button', 'data-find': m.id, 'aria-label': findName(byId(m.id)!, m.kind === 'beacon-lit') } });
      b.innerHTML = pinSvg(m.kind);
      b.addEventListener('click', () => api.open(m.id));
      pins.append(b);
      pinNodes.set(m.id, b);
    }
  };

  const api: FindsUi = {
    el: root,
    frame(map) {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // Names, beside their finds, for three seconds.
      for (let i = writing.length - 1; i >= 0; i--) {
        const w = writing[i]!;
        w.age += dt;
        if (w.age >= NAME_FOR) {
          w.node.remove();
          writing.splice(i, 1);
          continue;
        }
        const f = byId(w.id)!;
        const top = findTop(o.stage, f.id) ?? { x: f.x + 0.5, y: 1.5, z: f.z + 0.5 };
        const [x, y] = o.worldToScreen([top.x, top.y, top.z]);
        const nw = w.node.offsetWidth, nh = w.node.offsetHeight;
        const W = names.clientWidth || window.innerWidth, H = names.clientHeight || window.innerHeight;
        const left = Math.min(Math.max(8, x - nw / 2), Math.max(8, W - nw - 8));
        // (Kept below the count and the goal line at the top.)
        const top2 = Math.min(Math.max(104, y - nh - 14 - i * (nh + 6)), Math.max(104, H - nh - 120));
        w.node.style.transform = `translate(${left.toFixed(0)}px, ${top2.toFixed(0)}px)`;
      }
      // The pins, on the map only.
      pins.hidden = !map || !PINS_IN_DOM;
      if (!pins.hidden) {
        syncPins(marksOf(host));
        for (const [id, n] of pinNodes) {
          const f = byId(id)!;
          const [x, y] = o.worldToScreen([f.x + 0.5, 0, f.z + 0.5]);
          n.style.transform = `translate(${(x - 13).toFixed(1)}px, ${(y - 26).toFixed(1)}px)`;
        }
      }
      if (open) {
        const f = byId(open)!;
        fill(f);
        placeCard(f);
      }
    },
    marks() {
      // (Look, art-2 fix 1: with its name, written beside its mark, and whether it is done.)
      const list2 = marksOf(host).map((m) => ({ ...m, name: findName(byId(m.id)!, m.kind === 'beacon-lit'), done: rules.status(m.id).done }));
      return { key: list2.map((m) => `${m.id}:${m.kind}:${m.done ? 1 : 0}`).join('|'), list: list2 };
    },
    open(id) {
      const f = byId(id);
      if (!f || !findName(f, false)) return;
      open = id;
      cardKey = '';
      card.hidden = false;
      fill(f);
      placeCard(f);
    },
    close() {
      if (!open) return false;
      open = null;
      card.hidden = true;
      return true;
    },
    debug: () => ({ card: open, names: writing.map((w) => w.id), pins: pinNodes.size }),
    dispose() {
      for (const off of offs) off();
      useFinds(o.stage, null);
      root.remove();
    },
  };
  return api;
}
