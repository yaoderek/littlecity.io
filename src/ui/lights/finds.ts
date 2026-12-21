// The finds of chapter 3 as the interface shows them (design 4, 8, 13; CONTRACTS Stage 2). Owner: Finds.
//
//   Found!       when the rules say a find was first seen (the Empire's `found` event), once there is something
//                drawn there: a ship's bell, and the town's paper tag ("Found!" over its name) standing beside the
//                find with a short ink leader to it for three seconds, from the town's view or the helm (kept
//                over the canvas, so no sail or hull covers it); a find off the screen gets its tag at the
//                screen's edge on its bearing. Several at once come one at a time, 0.6 s apart
//   its bubble   a wreck's or a bottle's salvage, a ruin's mend: the sea's own paper pill (30 px, its picture in
//                ink, dimmed with the scene at night), over the wreck or at the ruin's foot
//   lit          a beacon's fire flaring up (the town's `lit`): the bell
//   its mark     a pin on the map per kind (a wreck, ruins, a dead beacon, a burning one, the timber),
//                sized in screen pixels, shown while the view is the map; tapping one opens its card.
//                The same marks are handed to the view (`marks()`, src/app/main.ts gives them to
//                `view.setMist({ …, marks })`) for the map's own renderer to draw when it does
//   its card     tapping a find in the town or its mark: one small card, the welcome card's style, beside
//                it: its name, one line, and what can be done ("Sail there", "Salvage", "Relight: 900
//                gold", "Mend"); nothing else
//
// The town's side (drawing, bubbles, the builders) is src/life/lights/finds; this file
// gives it the `FindsHost` (`useFinds`) built from what the shell hands the interface.

import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { findBubbles, findDrawn, findTop, tapBubble } from '@/life/lights/finds/finds.system';
import { lighthouseName } from '@/life/lights/lighthouses/chain';
import { CHART, chainMarks, greatSvg, ringSvg, SWORDS, type ChainMark } from '@/life/lights/lighthouses/chart';
import { actionsOf, BY_BOAT, isHut, marksOf, near, onFinds, rulesOfEmpire, useFinds, type Find, type FindMark, type FindsHost, type MarkKind } from '@/life/lights/finds/finds';
import { seaOf } from '@/life/lights/sea/show';
import { besideMark, labelChoice, publishLabels, RANK, seenNear, type Box, type LabelAsk } from '@/render/maplabels';
import { holdAudio } from '@/life/sound/context';
import { strike } from '@/life/sound/synth';
import { readVolume, soundOn, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_KEY } from '@/life/sound/volume';
import { el, iconButton } from '../dom';
import { MAP_MARK_EVENT } from '../nav';
import type { Empire } from './api';
import { COIN } from './count';
import { goldText } from './words';
import '@/life/lights/sea/sea.css';
import './finds.css';

/** (Platform 31) Shows or hides an element, writing the DOM only when that changes (most frames it does not). */
function hide(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) el.hidden = hidden;
}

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

/** Seconds a find's name stays written, and between two names coming at once. */
export const NAME_FOR = 3;
/** For this long after the game opens, a find the rules count as found is not announced (it was found before). */
export const QUIET_OPENING_MS = 4000;
export const NAME_GAP = 0.6;
/** How far (CSS px) a find's tag stands from the find, up and to the side, its leader joining them. */
const TAG_OFF = { x: 42, y: -64 } as const;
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
  debug(): { card: string | null; names: string[]; pins: number; chain?: { id: string; role: 'next' | 'far' | null; great: boolean; gold: number | null }[] };
  dispose(): void;
}

/**
 * A find's name as the player reads it. A lighthouse of the chain is told by its own name (`chain`: the Empire
 * whose chain it is), lit or dead; a beacon of no chain keeps the old words.
 */
export function findName(f: Find, done: boolean, chain?: Pick<Empire, 'lighthouses'> | null): string {
  switch (f.kind) {
    case 'wreck':
      return t('A wreck');
    case 'ruin':
      return isHut(f) ? t('A ruined hut') : t('Old ruins');
    case 'beacon':
      return lighthouseName(chain, f.id) ?? (done ? t('A beacon, burning again') : t('A dead beacon'));
    case 'timber':
      return t('Good timber');
    case 'shoal':
      return t('A shoal');
    case 'fragment':
      return t('A bottle with a chart in it');
    default:
      return '';
  }
}

/**
 * (Lighthouses 07b) A lighthouse whose guard has its own words (its folder's `<name>.guarded` line, said by its tag at
 * sea too), by its number in the chain. While that guard holds, its card says them in place of its price.
 */
// (Lighthouses 09) The Sealed Light's words name the Big One's price now (`{gold}`: the powers' own, dearer for each bought).
const GUARD_WORDS: Readonly<Record<number, string>> = { 4: 'wreckers-rock.guarded', 9: 'sealed-light.guarded' };

/** The guard's words while this lighthouse is guarded and its guard has words, else null (the card offers its price). */
export function guardedWords(empire: (Pick<Empire, 'lighthouses' | 'relightBlock'> & Partial<Pick<Empire, 'powers'>>) | null | undefined, id: string): string | null {
  let n: number | undefined, block: string | null, gold: number;
  try {
    n = empire?.lighthouses?.().find((l) => l.id === id)?.n;
    block = n === undefined ? null : (empire?.relightBlock?.(id) ?? null);
    gold = empire?.powers?.().find((p) => p.power === 'big-one')?.price ?? 0;
  } catch {
    return null;
  }
  // (World 04) The Great one sleeps till every other light burns: its one line says so.
  if (n === 11 && block === 'asleep') return t('chain.great-locked');
  const key = n === undefined ? undefined : GUARD_WORDS[n];
  if (block !== 'guarded' || !key) return null;
  const said = t(key, { gold: goldText(gold) });
  return said === key ? null : said;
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
    case 'shoal':
      return t('Fish gather over the bar here.');
    case 'fragment':
      return t('Someone threw a chart into the sea.');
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

/** The bubbles' pictures, in ink (the sea's pills: 18 × 18, stroked). */
const BUBBLE_ICON: Record<'salvage' | 'mend', string> = {
  salvage: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18v10H3z"/><path d="M3 10q0-5 9-5t9 5"/><path d="M11 12h2v3h-2z"/></svg>',
  mend: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V11l6-5 6 5v10"/><path d="M8 21v-5h4v5"/><path d="M15 6l5-3 1 2-5 3"/><path d="M17 7l-2 4"/></svg>',
};

/** The interface's card opener for the find of `id` (the map's marks call it: Look). */
let opener: ((id: string) => void) | null = null;
export function openFind(id: string): void {
  opener?.(id);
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

  // (Kept when the helm puts the interface away: the names and the bubbles belong at sea too.)
  const root = el('div', { class: 'lc-finds', attrs: { 'data-ui': 'finds', 'data-ui-keep': '' } });
  const names = el('div', { class: 'lc-unlocks lc-find-names' });
  const pins = el('div', { class: 'lc-find-pins', attrs: { 'data-ui': 'find-pins' } });
  const pills = el('div', { class: 'lc-find-pills' });
  // (Lighthouses 04: the chain's own ink over the map's towers: the rings, their gold, the Great one.)
  const chain = el('div', { class: 'lc-chain-marks', attrs: { 'data-ui': 'chain-marks' } });
  hide(chain, true);
  root.append(chain, pins, pills, names);

  // ── Found! ─────────────────────────────────────────────────────────────
  const openedAt = performance.now();
  /** Names waiting to be written (found, maybe not drawn yet), oldest first, and how long each has waited. */
  const waiting: { id: string; wait: number }[] = [];
  const writing: { id: string; node: HTMLElement; leader: HTMLElement; age: number }[] = [];
  let gap = 0;
  let last = performance.now();
  const offs: (() => void)[] = [];
  offs.push(
    e.on('found', (p) => {
      // (What the light and the boat already see as the game opens was found before: told to the rules as the
      // view first looks, it is not announced again, least of all as a tag pinned at the screen's edge.)
      if (performance.now() - openedAt < QUIET_OPENING_MS) return;
      if (byId(p.id) && !waiting.some((w) => w.id === p.id)) waiting.push({ id: p.id, wait: 0 });
    }),
    onFinds(o.stage, (ev) => {
      if (ev.type === 'tapped') api.open(ev.find.id);
      else if (ev.type === 'lit') ringBell();
    }),
  );
  /** The next name, once its find is drawn (named only when there is something to see; given up after 4 s). */
  const nextName = (dt: number): void => {
    gap -= dt;
    for (const w of waiting) w.wait += dt;
    while (waiting.length && waiting[0]!.wait > 4 && !findDrawn(o.stage, waiting[0]!.id)) waiting.shift();
    if (gap > 0) return;
    const i = waiting.findIndex((w) => findDrawn(o.stage, w.id));
    if (i < 0) return;
    const f = byId(waiting.splice(i, 1)[0]!.id)!;
    const name = findName(f, rules.status(f.id).done, e);
    if (!name) return;
    ringBell();
    gap = NAME_GAP;
    const node = el('div', { class: 'lc-unlock lc-find-name', attrs: { 'data-ui': 'find-name', 'data-find': f.id } }, [el('strong', { text: t('Found!') }), el('span', { text: name })]);
    const leader = el('div', { class: 'lc-find-leader' });
    node.style.animationDuration = leader.style.animationDuration = `${NAME_FOR}s`;
    names.append(leader, node);
    writing.push({ id: f.id, node, leader, age: 0 });
    pinsKey = '';
  };
  /** Writes a name beside its find (or at the screen's edge on its bearing), its leader joining them. */
  const placeName = (w: (typeof writing)[number], row: number): void => {
    const f = byId(w.id)!;
    const top = findTop(o.stage, f.id) ?? { x: f.x + 0.5, y: 1.5, z: f.z + 0.5 };
    let [x, y] = o.worldToScreen([top.x, top.y, top.z]);
    const W = names.clientWidth || window.innerWidth, H = names.clientHeight || window.innerHeight;
    const nw = w.node.offsetWidth || 110, nh = w.node.offsetHeight || 40;
    // Off the screen: on the screen's edge, on the line from the middle toward it; no leader.
    const m = 12, cx = W / 2, cy = H / 2;
    const off = !(x >= m && x <= W - m && y >= m && y <= H - m);
    if (off) {
      const dx = x - cx, dy = y - cy;
      const k = Math.min((W / 2 - nw / 2 - m) / Math.max(1e-6, Math.abs(dx)), (H / 2 - nh / 2 - 100) / Math.max(1e-6, Math.abs(dy)));
      x = cx + dx * k;
      y = cy + dy * k;
    }
    // Up and to the side of the find, on whichever side has room; stacked a row up if two are near.
    const side = x + TAG_OFF.x + nw + 8 > W ? -1 : 1;
    const tx = off ? x - nw / 2 : side > 0 ? x + TAG_OFF.x : x - TAG_OFF.x - nw;
    const ty = off ? y - nh / 2 : y + TAG_OFF.y - nh / 2 - row * (nh + 6);
    const left = Math.min(Math.max(8, tx), Math.max(8, W - nw - 8));
    const topPx = Math.min(Math.max(96, ty), Math.max(96, H - nh - 120));
    w.node.style.transform = `translate(${left.toFixed(0)}px, ${topPx.toFixed(0)}px)`;
    hide(w.leader, off);
    if (!off) {
      const ex = side > 0 ? left : left + nw, ey = topPx + nh - 4;
      const len = Math.hypot(ex - x, ey - y);
      w.leader.style.width = `${Math.max(0, len - 6).toFixed(1)}px`;
      w.leader.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${Math.atan2(ey - y, ex - x).toFixed(4)}rad) translateX(6px)`;
    }
  };

  // ── its bubbles: the sea's paper pills ─────────────────────────────────
  const pillNodes = new Map<string, HTMLButtonElement>();
  const drawPills = (): void => {
    const live = findBubbles(o.stage);
    const seen = new Set<string>();
    for (const b of live) {
      seen.add(b.id);
      let n = pillNodes.get(b.id);
      if (!n || n.dataset.kind !== b.kind) {
        n?.remove();
        n = el('button', { class: 'lc-sea-bubble lc-sea-icon-only lc-sea-pop lc-find-pill', attrs: { type: 'button', 'data-ui': 'find-bubble', 'data-find': b.id, 'data-kind': b.kind, 'aria-label': b.kind === 'mend' ? t('Mend') : t('Salvage') } });
        n.innerHTML = BUBBLE_ICON[b.kind];
        const id = b.id;
        n.addEventListener('click', (ev) => {
          ev.stopPropagation();
          tapBubble(o.stage, id);
        });
        pills.append(n);
        pillNodes.set(b.id, n);
      }
      const [x, y] = o.worldToScreen([b.x, b.y, b.z]);
      n.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      // Dimmed with the scene at night, never the brightest thing on the island.
      n.style.filter = b.dark > 0.05 ? `brightness(${(1 - 0.38 * b.dark).toFixed(2)})` : '';
    }
    for (const [id, n] of pillNodes) {
      if (seen.has(id)) continue;
      n.remove();
      pillNodes.delete(id);
    }
  };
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
    const guard = f.kind === 'beacon' && !s.done ? guardedWords(e, f.id) : null;
    const key = `${f.id}|${s.done}|${mist >= 2}|${by}|${!!boat}|${price}|${Math.floor(e.gold >= price ? 1 : 0)}|${guard ?? ''}`;
    if (key === cardKey) return;
    cardKey = key;
    title.textContent = findName(f, s.done, e);
    card.setAttribute('data-find', f.id);
    const rows: HTMLElement[] = [el('p', { text: findLine(f, s.done) })];
    // (Guarded: no price and no Relight while the guard holds; its words instead.)
    const acts = actionsOf(f, s, mist, boat, price, !!host.sail).filter((a) => !guard || a.kind !== 'relight');
    if (guard) rows.push(el('p', { class: 'lc-find-hint', attrs: { 'data-ui': 'find-guarded' }, text: guard }));
    if (f.kind === 'ruin' && !s.done && mist < 2) rows.push(el('p', { class: 'lc-find-hint', text: t('Bring a light near to mend it.') }));
    if (acts.length) {
      const row = el('div', { class: 'lc-find-acts' });
      for (const a of acts) {
        const label = a.kind === 'sail' ? t('Sail there') : a.kind === 'salvage' ? (f.kind === 'fragment' ? t('Pick it up') : t('Salvage')) : a.kind === 'mend' ? t('Mend') : t('Relight: {gold} gold', { gold: goldText(a.price) });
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
      const b = el('button', { class: `lc-find-pin lc-find-pin-${m.kind}`, attrs: { type: 'button', 'data-find': m.id, 'aria-label': findName(byId(m.id)!, m.kind === 'beacon-lit', e) } });
      b.innerHTML = pinSvg(m.kind);
      b.addEventListener('click', () => api.open(m.id));
      pins.append(b);
      pinNodes.set(m.id, b);
    }
  };

  // ── the chain on the map: the next one ringed with its gold, the far one thinly, the Great one larger ──
  let chainKey = '';
  let chainList: ChainMark[] = [];
  /** The lighthouses whose name is written here beside their ring (the map's renderer leaves theirs out). */
  let named = new Set<string>();
  let chainIn = 0;
  const chainNodes = new Map<string, HTMLElement>();
  /** (World 16) Columns round a lighthouse a fort holds within which explored ground finds it. */
  const FORT_FOUND = 10;
  /** Each ringed lighthouse's label: its size once measured, its place as last laid. */
  const chainLabels = new Map<string, { el: HTMLElement; w: number; h: number; shown: string }>();
  const readChain = (): void => {
    const marked = new Set(marksOf(host).map((m) => m.id));
    // (World 16) A lighthouse a fort holds is no find: ringed only once she has explored round it (the beam pointing at
    // it out in the mist is no finding: the Red Sails' Star Fortress was ringed from the start).
    const seen = seaOf(o.stage)?.seen;
    chainList = chainMarks(e, (id) => marked.has(id)).filter((m) => !m.fort || (!!seen && seenNear((x, z) => seen(x, z), m.x, m.z, FORT_FOUND)));
    named = new Set(chainList.filter((m) => m.role && !m.fort).map((m) => m.id));
    const key = chainList.map((m) => `${m.id}:${m.role}:${m.lit ? 1 : 0}:${m.gold}:${m.name}`).join('|');
    if (key === chainKey) return;
    chainKey = key;
    for (const n of chainNodes.values()) n.remove();
    chainNodes.clear();
    chainLabels.clear();
    for (const m of chainList) {
      const n = el('div', { class: `lc-chain-mark${m.role ? ` lc-chain-${m.role}` : ''}${m.great ? ' lc-chain-is-great' : ''}`, attrs: { 'data-ui': 'chain-mark', 'data-find': m.id, 'data-role': m.role ?? 'great' } });
      const g = CHART.great;
      const up = m.great ? g.up : CHART.ring.up, r = m.great ? g.r : CHART.ring.r;
      let html = '';
      if (m.role) html += ringSvg(m.role, r).replace('<svg ', `<svg style="left:${-(r + 5)}px;top:${-(up + r + 5)}px" `);
      if (m.great) html += greatSvg(m.lit).replace('<svg ', `<svg style="left:${-g.footX}px;top:${-g.footY}px" `);
      // Its name and, under it, what it takes: its own gold, or crossed swords for one a fort holds (whose name is the fort's own mark's).
      if (m.role) {
        const what = m.fort ? SWORDS : `${COIN}<span>${goldText(m.gold ?? 0)}</span>`;
        html += `<span class="lc-chain-label" style="left:${r + CHART.gap}px;top:${-up}px">${m.fort ? '' : `<span class="lc-chain-name"></span>`}<span class="lc-chain-gold">${what}</span></span>`;
      }
      n.innerHTML = html;
      const name = n.querySelector('.lc-chain-name');
      if (name) name.textContent = m.name;
      chain.append(n);
      chainNodes.set(m.id, n);
      const lab = n.querySelector<HTMLElement>('.lc-chain-label');
      if (lab) chainLabels.set(m.id, { el: lab, w: 0, h: 0, shown: '' });
    }
  };
  const drawChain = (): void => {
    // (World 16) Its name and gold laid with the map's other names (src/render/maplabels.ts): beside the ring, never
    // over another name or a mark; the ring itself is a mark no name covers.
    const asks: LabelAsk[] = [], boxes: Box[] = [];
    for (const m of chainList) {
      const [x, y] = o.worldToScreen([m.x + 0.5, 0, m.z + 0.5]);
      chainNodes.get(m.id)!.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const g = CHART.great;
      const up = m.great ? g.up : CHART.ring.up, r = m.great ? g.r : CHART.ring.r;
      const ring: Box = { x: x - r, y: y - up - r, w: r * 2, h: r * 2 };
      if (m.role) boxes.push(ring);
      if (m.great) boxes.push({ x: x - g.footX, y: y - g.footY, w: g.w, h: g.h });
      const lab = chainLabels.get(m.id);
      if (!lab) continue;
      if (lab.w === 0) {
        lab.w = lab.el.offsetWidth;
        lab.h = lab.el.offsetHeight;
        if (lab.w === 0) continue;
      }
      const at = besideMark(ring, lab.w, lab.h, CHART.gap - 2);
      asks.push({ id: `chain:${m.id}`, rank: RANK.wonder, at });
      const k = labelChoice(`chain:${m.id}`);
      const b = k === undefined ? null : at[k];
      const shown = b ? `${(b.x - x).toFixed(0)},${(b.y - y).toFixed(0)}` : '';
      if (shown === lab.shown) continue;
      lab.shown = shown;
      lab.el.style.visibility = b ? '' : 'hidden';
      if (b) {
        lab.el.style.transform = 'none';
        lab.el.style.left = `${(b.x - x).toFixed(0)}px`;
        lab.el.style.top = `${(b.y - y).toFixed(0)}px`;
      }
    }
    publishLabels('chain', asks, boxes);
  };

  const api: FindsUi = {
    el: root,
    frame(map) {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // The chain's marks: read a few times a second (and as the map opens), placed every frame on the map.
      if ((chainIn -= dt) <= 0 || (map && chain.hidden)) {
        chainIn = 0.3;
        readChain();
      }
      if (!map && !chain.hidden) publishLabels('chain', [], []);
      hide(chain, !map);
      if (map) drawChain();
      // Names, beside their finds, for three seconds, one at a time.
      nextName(dt);
      for (let i = writing.length - 1; i >= 0; i--) {
        const w = writing[i]!;
        w.age += dt;
        if (w.age >= NAME_FOR) {
          w.node.remove();
          w.leader.remove();
          writing.splice(i, 1);
        }
      }
      // (A name whose find is near an earlier one's stands a row higher, so the two never overlap.)
      const at = writing.map((w) => {
        const f = byId(w.id)!;
        const top = findTop(o.stage, f.id) ?? { x: f.x + 0.5, y: 1.5, z: f.z + 0.5 };
        return o.worldToScreen([top.x, top.y, top.z]);
      });
      writing.forEach((w, i) => placeName(w, at.slice(0, i).filter((p) => Math.hypot(p[0] - at[i]![0], p[1] - at[i]![1]) < 160).length));
      // (On the map a find is its mark and its name: no pill stands over it.)
      hide(pills, map);
      if (!map) drawPills();
      // The pins, on the map only.
      hide(pins, !map || !PINS_IN_DOM);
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
      // (Lighthouses 04: a ringed lighthouse's name is written beside its ring, not under it by the map's renderer.)
      const list2 = marksOf(host).map((m) => ({ ...m, name: named.has(m.id) ? '' : findName(byId(m.id)!, m.kind === 'beacon-lit', e), done: rules.status(m.id).done }));
      return { key: list2.map((m) => `${m.id}:${m.kind}:${m.done ? 1 : 0}:${m.name ? 1 : 0}`).join('|'), list: list2 };
    },
    open(id) {
      const f = byId(id);
      if (!f || !findName(f, false)) return;
      open = id;
      cardKey = '';
      hide(card, false);
      fill(f);
      placeCard(f);
    },
    close() {
      if (!open) return false;
      open = null;
      hide(card, true);
      return true;
    },
    debug: () => ({ card: open, names: writing.map((w) => w.id), pins: pinNodes.size, chain: chainList.map((m) => ({ id: m.id, role: m.role, great: m.great, gold: m.gold })) }),
    dispose() {
      for (const off of offs) off();
      if (opener === api.open) opener = null;
      useFinds(o.stage, null);
      root.remove();
    },
  };
  opener = api.open;
  return api;
}
