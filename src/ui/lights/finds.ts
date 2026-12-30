// The finds of chapter 3 as the interface shows them (design 4, 8, 13; CONTRACTS Stage 2). Owner: Finds.
//
//   Found!       when the rules say a find was first seen (the Empire's `found` event), once there is something
//                drawn there: a ship's bell, and the town's paper tag ("Found!" over its name) standing beside the
//                find with a short ink leader to it for three seconds, from the town's view or the helm (kept
//                over the canvas, so no sail or hull covers it); a find off the screen gets its tag at the
//                screen's edge on its bearing. Several at once come one at a time, 0.6 s apart
//   its bubble   a wreck's or a bottle's salvage, a ruin's mend: the sea's own paper pill (30 px, its picture in
//                ink, dimmed with the scene at night), over the wreck or at the ruin's foot
//   lit          a beacon's fire flaring up: a few notes of the piano (src/life/lights/sound, on `relit`)
//   its mark     a pin on the map per kind (a wreck, ruins, a dead beacon, a burning one, the timber),
//                sized in screen pixels, shown while the view is the map; tapping one opens its card.
//                The same marks are handed to the view (`marks()`, src/app/main.ts gives them to
//                `view.setMist({ …, marks })`) for the map's own renderer to draw when it does
//   its card     tapping a find in the town or its mark: one small card, the welcome card's style, beside
//                it: its name, one line, and what can be done ("Sail there", "Salvage", "Light it", "Mend");
//                nothing else. A light's says what holds it, or, lit, shows the power it gives; with the Fallen
//                Tower lit, a lit light's button is "Travel here"
//   the lights   on the map (Lighthouses 10): over the renderer's small towers each lit one glows,
//                the goal is ringed, and by the Great one stands "3 of 6"
//
// The town's side (drawing, bubbles, the builders) is src/life/lights/finds; this file
// gives it the `FindsHost` (`useFinds`) built from what the shell hands the interface.

import type { Vec3 } from '@/core/mat4';
import { t } from '@/i18n';
import type { LifeStage } from '@/life/api';
import { findBubbles, findDrawn, findTop, tapBubble } from '@/life/lights/finds/finds.system';
import { heldWords, lighthouseName } from '@/life/lights/lighthouses/chain';
import chainLines from '@/life/lights/lighthouses/chain.lines';
import { CHART, lampSvg, lightMarks, ringSvg, type LightMark, watchedFoes } from '@/life/lights/lighthouses/chart';
import { powerOfLight } from '@/empire/lights/lighthouses/powers';
import { powerSvg } from '@/life/lights/lighthouses/powers.art';
import powerLines from '@/life/lights/lighthouses/powers.lines';
import { actionsOf, BY_BOAT, isHut, marksOf, near, onFinds, rulesOfEmpire, useFinds, type Find, type FindMark, type FindsHost, type MarkKind } from '@/life/lights/finds/finds';
import { lackLine, ruinName } from '@/life/lights/ruins/names';
import { ruinsOf } from '@/life/lights/ruins/ruins.rules';
import { besideRuin } from '@/life/lights/ruins/ruins.show';
import { goalsOf } from '@/life/lights/sea/chart/goals';
import { seaOf } from '@/life/lights/sea/show';
import { besideMark, labelChoice, publishLabels, RANK, type Box, type LabelAsk } from '@/render/maplabels';
import { soundAt } from '@/life/lights/sound/hooks';
import { el, iconButton } from '../dom';
import { MAP_MARK_EVENT } from '../nav';
import { LIGHT_ID } from './guide/next-light';
import { contentOf } from '@/empire/lights/shared/content';
import shopRules from '@/life/lights/sea/shop/shop.rules';
import { sizeOf } from '@/life/lights/boxes';
import type { Empire } from './api';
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
  /** (Sea 49) She has come near enough for it to be found (src/life/lights/finds/finds.ts). */
  near?(x: number, z: number): boolean;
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
  debug(): { card: string | null; names: string[]; pins: number; lights: LightMark[] };
  dispose(): void;
}

/**
 * A find's name as the player reads it. A lighthouse of the chain is told by its own name (`chain`: the Empire
 * whose chain it is), lit or dead; a beacon of no chain keeps the old words.
 */
export function findName(f: Find, done: boolean, chain?: Pick<Empire, 'lighthouses'> | null): string {
  if (f.what) return ruinName(f.what, done);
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

/** The one line under a find's name. *//** The one line under a find's name. */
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
    ...(o.source.near ? { near: (x: number, z: number) => o.source.near!(x, z) } : {}),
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
  // (Lighthouses 10: the lights' own ink over the map's towers: the glows, the goal's ring, the count.)
  const chain = el('div', { class: 'lc-chain-marks', attrs: { 'data-ui': 'chain-marks' } });
  hide(chain, true);
  root.append(chain, pins, pills, names);

  // ── Found! ─────────────────────────────────────────────────────────────
  let quietTill = performance.now() + QUIET_OPENING_MS;
  /** (Home 35) Where she last pressed (CSS pixels from the canvas's corner): what a ruin needs or gave is said there. */
  let clicked: [number, number] = [window.innerWidth / 2, window.innerHeight / 2];
  const onPress = (ev: PointerEvent): void => void (clicked = [ev.clientX, ev.clientY]);
  window.addEventListener('pointerdown', onPress, true);
  /** A ruin's price, and what lacks. */
  const ruinWants = (f: Find): string => {
    const r = ruinsOf(e), why = r?.lack(f.id, besideRuin(o.stage, f)) ?? null;
    return lackLine(why === 'dark' || why === 'blocks' ? why : null, r?.cost(f.id) ?? 0);
  };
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
      if (performance.now() < quietTill) return;
      if (byId(p.id) && !waiting.some((w) => w.id === p.id)) waiting.push({ id: p.id, wait: 0 });
    }),
    onFinds(o.stage, (ev) => {
      // (Home 35) A ruin worth mending: the click mends it, or says what it needs, where she clicked.
      if (ev.type === 'tapped' && ev.find.what) {
        if (!tapBubble(o.stage, ev.find.id)) o.say(ruinWants(ev.find), ...clicked);
      } else if (ev.type === 'tapped') api.open(ev.find.id);
      else if (ev.type === 'mended') {
        // (What its gift shows her on the map is not called out one by one.)
        quietTill = performance.now() + QUIET_OPENING_MS;
        write(ev.find, ruinName(ev.find.what!, true), ev.line, 5);
      }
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
    soundAt(o.stage, 'bell');
    gap = NAME_GAP;
    write(f, t('Found!'), name, NAME_FOR);
  };
  /** A tag beside a find: a word or its name, and a line under it. */
  const write = (f: Find, head: string, line: string, life: number): void => {
    const node = el('div', { class: 'lc-unlock lc-find-name', attrs: { 'data-ui': 'find-name', 'data-find': f.id } }, [el('strong', { text: head }), el('span', { text: line })]);
    const leader = el('div', { class: 'lc-find-leader' });
    node.style.animationDuration = leader.style.animationDuration = `${life}s`;
    names.append(leader, node);
    writing.push({ id: f.id, node, leader, age: NAME_FOR - life });
    pinsKey = '';
  };
  /** Writes a name beside its find (or at the screen's edge on its bearing), its leader joining them. */
  const placeName = (w: (typeof writing)[number], row: number): void => {
    const f = byId(w.id)!;
    const top = findTop(o.stage, f.id) ?? { x: f.x + 0.5, y: 1.5, z: f.z + 0.5 };
    let [x, y] = o.worldToScreen([top.x, top.y, top.z]);
    const layer = sizeOf(names), stands = sizeOf(w.node);
    const W = layer.w || window.innerWidth, H = layer.h || window.innerHeight;
    const nw = stands.w || 110, nh = stands.h || 40;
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
        // (Home 35) What mending it takes, on it.
        const ruin = byId(b.id);
        if (ruin?.what) {
          n.classList.remove('lc-sea-icon-only');
          n.insertAdjacentHTML('beforeend', `<b>${ruinsOf(e)?.cost(b.id) ?? 0}</b>`);
          n.setAttribute('aria-label', ruinWants(ruin));
        }
        const id = b.id;
        n.addEventListener('click', (ev) => {
          ev.stopPropagation();
          // (Home 32.8) A ruin's house icon always answers: it is mended, or it says what it needs.
          const f = byId(id);
          if (!tapBubble(o.stage, id) && f?.kind === 'ruin') o.say(f.what ? ruinWants(f) : t('Bring a light near to mend it.'), ...clicked);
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
  offs.push(() => window.removeEventListener(MAP_MARK_EVENT, onMark), () => window.removeEventListener('pointerdown', onPress, true));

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
    const by = !!boat && near(boat, f, BY_BOAT);
    const beacon = f.kind === 'beacon';
    const held = beacon && !s.done ? heldWords(e, f.id) : null;
    const power = beacon ? powerOfLight(f.id) : null;
    const travel = beacon && s.done && !by && e.lightPower('travel') !== null ? (seaOf(o.stage)?.travel?.(f.id, false) ?? null) : null;
    const key = `${f.id}|${s.done}|${mist >= 2}|${by}|${!!boat}|${held ?? ''}|${travel ?? ''}`;
    if (key === cardKey) return;
    cardKey = key;
    title.textContent = findName(f, s.done, e);
    card.setAttribute('data-find', f.id);
    const rows: HTMLElement[] = [];
    if (power && (s.done || power.power !== 'dawn')) {
      // What it gives: its picture and its few words (dim until it is lit).
      const art = el('span', { class: 'lc-light-power-art' });
      art.innerHTML = powerSvg(power.power, 44);
      rows.push(el('div', { class: `lc-light-power${s.done ? '' : ' lc-light-power-dark'}`, attrs: { 'data-ui': 'light-power', 'data-power': power.power } }, [art, el('span', { text: powerLines.line(`power.${power.power}`) })]));
    } else if (f.what) {
      if (!s.done) rows.push(el('p', { text: ruinWants(f) }));
    } else rows.push(el('p', { text: findLine(f, s.done) }));
    if (held) rows.push(el('p', { class: 'lc-find-hint', attrs: { 'data-ui': 'find-guarded' }, text: held }));
    if (f.kind === 'ruin' && !f.what && !s.done && mist < 2) rows.push(el('p', { class: 'lc-find-hint', text: t('Bring a light near to mend it.') }));
    const acts = f.what && ruinsOf(e)?.lack(f.id, besideRuin(o.stage, f)) !== null ? [] : actionsOf(f, s, mist, boat, held === null, !!host.sail);
    const row = el('div', { class: 'lc-find-acts' });
    for (const a of acts) {
      const label = a.kind === 'sail' ? t('Sail there') : a.kind === 'salvage' ? (f.kind === 'fragment' ? t('Pick it up') : t('Salvage')) : a.kind === 'mend' ? t('Mend') : chainLines.line('chain.light');
      const b = el('button', { class: `lc-text-btn${a.kind === 'sail' && acts.length > 1 ? '' : ' lc-primary'}`, text: label, attrs: { type: 'button', 'data-act': a.kind } });
      b.addEventListener('click', () => act(f, a.kind));
      row.append(b);
    }
    if (travel) {
      const b = el('button', { class: 'lc-text-btn lc-primary', text: chainLines.line(travel === 'fight' ? 'chain.travel-fight' : 'chain.travel'), attrs: { type: 'button', 'data-act': 'travel', ...(travel === 'fight' ? { disabled: '' } : {}) } });
      b.addEventListener('click', () => {
        if (seaOf(o.stage)?.travel?.(f.id, true) === 'ok') api.close();
      });
      row.append(b);
    }
    if (row.childElementCount) rows.push(row);
    body.replaceChildren(...rows);
  };
  const act = (f: Find, kind: string): void => {
    if (kind === 'sail') host.sail?.(f);
    else if (kind === 'relight') {
      // The rules light it and say so (`relit`): the town lights its lamp.
      if (!e.relight(f.id)) return;
    } else if (!tapBubble(o.stage, f.id)) return;
    api.close();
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
      const b = el('button', { class: `lc-find-pin lc-find-pin-${m.kind}`, attrs: { type: 'button', 'data-find': m.id, 'aria-label': findName(byId(m.id)!, m.kind === 'beacon-lit' || (!!byId(m.id)!.what && rules.status(m.id).done), e) } });
      b.innerHTML = pinSvg(m.kind);
      b.addEventListener('click', () => api.open(m.id));
      pins.append(b);
      pinNodes.set(m.id, b);
    }
  };

  // ── the lights on the map: the lit ones' glow, the goal's ring, the Great one's count ──
  let lightsKey = '';
  let lights: LightMark[] = [];
  let lightsIn = 0;
  const lightNodes = new Map<string, HTMLElement>();
  /** The enemy ships Wreckers' Rock's light shows: a red dot each. */
  const foeDots: HTMLElement[] = [];
  const drawFoes = (): void => {
    const her = seaOf(o.stage)?.voyage.boat;
    const list = her ? watchedFoes(e, her, contentOf(e, shopRules)?.bag) : [];
    while (foeDots.length < list.length) foeDots.push(chain.appendChild(el('i', { class: 'lc-chain-foe', attrs: { 'data-ui': 'chain-foe' } })));
    foeDots.forEach((dot, i) => {
      const f = list[i];
      dot.hidden = !f;
      if (!f) return;
      const [x, y] = o.worldToScreen([f.x, 0, f.z]);
      dot.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
  };
  /** Each one's name (and by the Great one "3 of 6"): its size once measured, its place as last laid. */
  const lightNames = new Map<string, { el: HTMLElement; w: number; h: number; shown: string }>();
  const boxOf = (svg: string, up: number, r: number): string => svg.replace('<svg ', `<svg style="left:${-r}px;top:${-(up + r)}px" `);
  const readLights = (): void => {
    const marked = new Set(marksOf(host).map((m) => m.id));
    lights = lightMarks(e, (id) => marked.has(id));
    const n = e.lightsLit();
    // (Home 41) The next lighthouse's mission stands at it with its pin, and says its name.
    const pinned = goalsOf().some((g) => g.id.startsWith(LIGHT_ID));
    const key = `${pinned ? 'p' : ''}${lights.map((m) => `${m.id}:${m.lit ? 1 : 0}${m.goal ? 'g' : ''}`).join('|')}|${n.lit}`;
    if (key === lightsKey) return;
    lightsKey = key;
    for (const node of lightNodes.values()) node.remove();
    lightNodes.clear();
    lightNames.clear();
    for (const m of lights) {
      const node = el('div', { class: 'lc-chain-mark', attrs: { 'data-ui': 'chain-mark', 'data-find': m.id, 'data-lit': m.lit ? '1' : '0', ...(m.goal ? { 'data-goal': '1' } : {}) } });
      const k = m.great ? CHART.great : 1;
      node.innerHTML = `${m.goal ? boxOf(ringSvg(), CHART.ring.up, CHART.ring.r + 5) : ''}${boxOf(lampSvg(m, n), CHART.foot * (k - 1) + CHART.glow.up * k, CHART.glow.r * k)}`;
      const lab = el('span', { class: 'lc-chain-label' }, [
        ...(m.goal && pinned ? [] : [el('span', { text: m.name })]),
        ...(m.great && !m.lit ? [el('span', { class: 'lc-chain-count', attrs: { 'data-ui': 'chain-count' }, text: chainLines.line('chain.count', { lit: Math.min(n.lit, n.need), need: n.need }) })] : []),
      ]);
      lab.hidden = lab.childElementCount === 0;
      node.append(lab);
      lightNames.set(m.id, { el: lab, w: 0, h: 0, shown: '' });
      chain.append(node);
      lightNodes.set(m.id, node);
    }
  };
  const drawLights = (): void => {
    const asks: LabelAsk[] = [], boxes: Box[] = [];
    const at = (m: { x: number; z: number }): readonly [number, number] => o.worldToScreen([m.x + 0.5, 0, m.z + 0.5]);
    for (const m of lights) {
      const [x, y] = at(m);
      lightNodes.get(m.id)!.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const { up, r } = CHART.ring, k = m.great ? CHART.great : 1;
      const tall = (CHART.glow.up + 9) * k + CHART.foot, wide = m.great ? 36 : 8;
      const box: Box = m.goal && !m.great ? { x: x - r, y: y - up - r, w: r * 2, h: r * 2 } : { x: x - wide, y: y + CHART.foot - tall, w: wide * 2, h: tall };
      boxes.push(box);
      const lab = lightNames.get(m.id)!;
      if (lab.el.hidden) continue;
      if (lab.w === 0) {
        lab.w = lab.el.offsetWidth;
        lab.h = lab.el.offsetHeight;
        if (lab.w === 0) continue;
      }
      // (World 16) Laid with the map's other names (src/render/maplabels.ts): beside it, never over another.
      const spots = besideMark(box, lab.w, lab.h, 2);
      asks.push({ id: `chain:${m.id}`, rank: RANK.wonder, at: spots });
      const choice = labelChoice(`chain:${m.id}`);
      const b = choice === undefined ? null : spots[choice];
      const shown = b ? `${(b.x - x).toFixed(0)},${(b.y - y).toFixed(0)}` : '';
      if (shown === lab.shown) continue;
      lab.shown = shown;
      lab.el.style.visibility = b ? '' : 'hidden';
      if (b) {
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
      // The lights' marks: read a few times a second while the map shows (and as it opens), placed every frame.
      if (map && ((lightsIn -= dt) <= 0 || chain.hidden)) {
        lightsIn = 0.3;
        readLights();
      }
      if (!map && !chain.hidden) publishLabels('chain', [], []);
      hide(chain, !map);
      if (map) {
        drawLights();
        drawFoes();
      }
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
      // (Lighthouses 10: with the goal's light, and the Great one once a wonder is lit, found or not.)
      // Never one that is no goal and dark: a town's mole lights itself as it joins.
      const idle = new Set(e.lighthouses().filter((l) => l.step === null && l.state !== 'lit').map((l) => l.id));
      const found = marksOf(host).filter((m) => !idle.has(m.id));
      // Their names are written with their towers (`drawLights`), not by the map's renderer.
      const all = lightMarks(e, (id) => found.some((f) => f.id === id));
      const marked = new Set(all.map((m) => m.id));
      const more = all.filter((m) => byId(m.id) && !found.some((f) => f.id === m.id));
      const list2 = [...found, ...more.map((m) => ({ id: m.id, x: m.x, z: m.z, kind: m.lit ? ('beacon-lit' as const) : ('beacon' as const) }))].map((m) => ({ ...m, name: marked.has(m.id) ? '' : findName(byId(m.id)!, m.kind === 'beacon-lit' || (!!byId(m.id)!.what && rules.status(m.id).done), e), done: rules.status(m.id).done }));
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
    debug: () => ({ card: open, names: writing.map((w) => w.id), pins: pinNodes.size, lights }),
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
