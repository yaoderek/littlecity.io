// The shipyard's menu and a ship's card (design 12; CONTRACTS Stage 4). Owner: Ships.
//
//   the shipyard's card   a tap on a shipyard: what its slip can build, in two rows (Sea 22): Explore (skiff,
//                         pathfinder) and Fight (cog, galleon, frigate). A ship each: her hull drawn, her name, her
//                         price in gold on her one button, and three plain bars: Speed, Guns, Sight (her lamp's
//                         reach). A ship the yard cannot build yet is pencilled in, with what it lacks (Sea 24:
//                         "Needs a small house at the yard"). Short of gold: the price shakes. While one is on the slip the card says what
//                         the wrights are at and the seconds left, in words ("ribs going up · 20 s"); the yard
//                         itself shows it (keel, ribs, planks, mast).
//                         (Sea 24) At its foot, while it can grow: "Grow your shipyard" and what its next tier is
//                         made of and opens ("A small house behind the slip …: the cog, and upgrades to level 2"),
//                         its squares pale on the ground where it goes (the guide's ghost: ./guide/guide.css).
//                         (Sea 28) The foot is the yard's ladder: its five tiers, each what is built onto it and the
//                         ship it opens, those it stands at ticked; under the next, how it is built and what it
//                         opens, and "Show me" (the guide's note and hand on it, the view brought to its squares). The
//                         ships it cannot build yet are on the ladder, not pencilled above it.
//   a ship's card         a tap on a ship of the player's lying idle: a cog or a galleon offers "Trade with <town>"
//                         for each friendly town without a route; on her route, whom she trades with and "Call her
//                         home"; every idle ship, "Take the helm" (Sea 22: every kind). On a route built across from shore to shore (Sea 19c), the
//                         line the ships say for it (src/life/lights/ships/way.lines.ts) under whom she trades with.
//
// One card at a time, the trader's card's manner and sizes (src/ui/lights/towns.ts), beside what it is about.
// Nothing here decides anything: prices, slips and routes are the rules'; the yard and the ships are drawn by the
// town (src/life/lights/ships).
//
//   ┌──────────────────────────────┐
//   │ Shipyard                   ✕ │
//   │ EXPLORE                      │
//   │ [⛵] Skiff   [Build 150 gold] │
//   │      Speed  Guns   Sight     │
//   │      ▬▬▬▬   ·      ▬▬        │
//   │ [⛵] Pathfinder   …           │
//   │ FIGHT                        │
//   │ …                            │
//   └──────────────────────────────┘

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { TOP_TIER, YARD_PARTS, type YardPart } from '@/empire/lights/sea/yard';
import { buildStageOf, CRAFT, LAMP, quickOf, SHIP_KINDS, SHIP_ROWS, SHIP_WAR, SHIPS, type BuildStage } from '@/empire/lights/tuning';
import { t } from '@/i18n';
import { el, iconButton } from '../dom';
import { icon } from '../icons';
import { cardBandIn } from './bounds';
import type { Empire, Ship, ShipKind, TownState, Yard } from './api';
import './shipyard.css';
import dockLines from './dock.lines';
import yardLines from './yard.lines';

/** What the shell hands the shipyard's card (src/app/main.ts, from src/life/lights/ships/start.ts). */
export interface ShipyardSource {
  /** Over the yard's slip (the card stands beside it), or null. */
  yardTop(key: string): { x: number; y: number; z: number } | null;
  /** A ship's masthead where she is drawn, or null. */
  shipTop(id: number): { x: number; y: number; z: number } | null;
  /** How many cells long the yard's slip is as it is drawn, or null (the rules' `slip` then). */
  slip?(key: string): number | null;
  /** The world's survivor towns (their names). */
  towns: readonly { id: string; name: string }[];
  /** Take an idle ship's helm (Sea 22: every kind). Absent: her card does not offer it. */
  helm?(id: number): boolean;
  /** (Sea 19c) Her card's line when her route is built across from shore to shore (she waits at her berth), or null. */
  way?(id: number): string | null;
}

export interface ShipyardUi {
  readonly el: HTMLElement;
  /** What is open: `yard:<key>`, `ship:<id>`, or null. */
  readonly open: string | null;
  openYard(key: string): boolean;
  openShip(id: number): boolean;
  close(): boolean;
  /** Once a frame (`map`: the view is the map: the card closes). */
  frame(map: boolean): void;
  debug(): { open: string | null; rows: string[] };
  dispose(): void;
}

const INK = 'stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
const HULL = '#a9784a';
const CLOTH = '#efe7d6';
const LIGHT = '#cfa56f';
const DARK = '#5b4232';
const OCHRE = '#d9a63a';
const PORT = '#2a211c';
const LAMPLIT = '#ffd36e';

/** A small drawn picture of each ship, 32 × 24: her hull on a line of water, her masts and sails. */
const ART: Record<ShipKind, string> = {
  skiff:
    `<path d="M3 21c4 1.2 22 1.2 26 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M8 16h16l-2.5 4h-11z" fill="${HULL}" ${INK}/><path d="M16 16V5" fill="none" ${INK}/>` +
    `<path d="M16.6 6c3 2 4.5 5 4.5 8.5h-4.5z" fill="${CLOTH}" ${INK}/>`,
  cog:
    `<path d="M2 21.5c5 1.2 23 1.2 28 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M5 14h22l-3 6.5H8z" fill="${HULL}" ${INK}/><path d="M5 14v-2.5h4V14M23 14v-2h4v2" fill="${HULL}" ${INK}/>` +
    `<path d="M16 14V2.5" fill="none" ${INK}/><path d="M10.5 4h11c.6 3 .6 5.5 0 8h-11c-.6-2.5-.6-5 0-8z" fill="${CLOTH}" ${INK}/>`,
  galleon:
    `<path d="M1 21.5c6 1.3 24 1.3 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M3 14h26l-3.5 6.5h-19z" fill="${HULL}" ${INK}/><path d="M22 14v-3h6.5l-1 3" fill="${HULL}" ${INK}/>` +
    `<path d="M9 14V5M16 14V2M22.5 11V5" fill="none" ${INK}/>` +
    `<path d="M6 6h6c.4 2 .4 4 0 6H6c-.4-2-.4-4 0-6zM12.5 3.5h7c.4 2.3.4 4.6 0 7h-7c-.4-2.4-.4-4.7 0-7zM20 6h5c.3 1.7.3 3.3 0 4.5h-5c-.3-1.2-.3-2.8 0-4.5z" fill="${CLOTH}" ${INK}/>`,
  // (Sea 22) Long and light, one tall mast with two sails, her lantern on its post at the bow.
  pathfinder:
    `<path d="M1 21.5c6 1.2 24 1.2 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M3 16.5h25.5l-2.8 3.6H6.2z" fill="${LIGHT}" ${INK}/><path d="M28 16.5v-4.6" fill="none" ${INK}/>` +
    `<path d="M15 16.5V1.5" fill="none" ${INK}/>` +
    `<path d="M10.8 2.6h8.4c.4 1.6.4 3.2 0 4.6h-8.4c-.4-1.4-.4-3 0-4.6zM9.8 8.3h10.4c.5 2.2.5 4.3 0 6.4H9.8c-.5-2.1-.5-4.2 0-6.4z" fill="${CLOTH}" ${INK}/>` +
    `<circle cx="28" cy="10.4" r="1.7" fill="${LAMPLIT}" ${INK}/>`,
  // (Sea 22) Low, dark and broad, two rows of gun ports, three masts.
  frigate:
    `<path d="M1 21.5c6 1.3 24 1.3 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M2 13.5h28l-3.2 7H5.2z" fill="${DARK}" ${INK}/><path d="M3 16.4h26.6" fill="none" stroke="${OCHRE}" stroke-width="1.2"/>` +
    `<path d="M7 15h1.4M11 15h1.4M15 15h1.4M19 15h1.4M23 15h1.4M8.2 18.3h1.4M12.2 18.3h1.4M16.2 18.3h1.4M20.2 18.3h1.4" fill="none" stroke="${PORT}" stroke-width="1.5"/>` +
    `<path d="M9 13.5V5M16 13.5V2M23 13.5V5.5" fill="none" ${INK}/>` +
    `<path d="M6.2 6h5.6c.4 2 .4 4 0 6H6.2c-.4-2-.4-4 0-6zM12.6 3.2h6.8c.4 2.3.4 4.7 0 7h-6.8c-.4-2.3-.4-4.7 0-7zM20 6.5h6c.3 1.6.3 3.3 0 4.8h-6c-.3-1.5-.3-3.2 0-4.8z" fill="${CLOTH}" ${INK}/>`,
};

/** A ship's picture for a card's row. */
export function shipPicture(kind: ShipKind): string {
  return `<svg class="lc-ship-pic" viewBox="0 0 32 24" aria-hidden="true" focusable="false">${ART[kind]}</svg>`;
}

/** A ship's name as the cards write it. */
export function shipName(kind: ShipKind): string {
  return kind === 'skiff' ? t('Skiff') : kind === 'cog' ? t('Cog') : kind === 'galleon' ? t('Galleon') : kind === 'pathfinder' ? t('Pathfinder') : t('Frigate');
}

/** What each ship is for, in one line. */
export function shipFor(kind: ShipKind): string {
  if (kind === 'pathfinder') return t('Sails far into the dark');
  if (kind === 'frigate') return t('Built to fight');
  return kind === 'skiff' ? t('Scouts near home') : kind === 'cog' ? t('Trades with a friendly town') : t('Long trade and war');
}

/**
 * (Sea 22) Her three bars, 0–1: Speed (her top speed, the fastest's full), Guns (her guns a minute: how many, and how
 * soon they are loaded again, the best's full) and Sight (her lamp's reach, the longest's full).
 */
export function shipBars(kind: ShipKind): { speed: number; guns: number; sight: number } {
  const kinds = Object.keys(SHIPS) as ShipKind[];
  const fire = (k: ShipKind): number => (SHIP_WAR.guns[k] ?? 0) / quickOf(k);
  const most = (f: (k: ShipKind) => number): number => Math.max(...kinds.map(f));
  return {
    speed: CRAFT[kind].top / most((k) => CRAFT[k].top),
    guns: fire(kind) / most(fire),
    sight: LAMP[kind] / most((k) => LAMP[k]),
  };
}

/** (Sea 22) What the slip is at, as the card says it. */
export function stageWords(stage: BuildStage): string {
  return stage === 'keel' ? t('laying the keel') : stage === 'ribs' ? t('ribs going up') : stage === 'planks' ? t('planking her') : t('stepping the mast');
}

/** (Sea 22) The slip's line while she is building: what the wrights are at, and the seconds left. */
export function slipLine(kind: ShipKind, progress: number): string {
  const left = Math.max(1, Math.ceil(SHIPS[kind].minutes * 60 * (1 - Math.max(0, Math.min(1, progress)))));
  return t('{stage} · {seconds} s', { stage: stageWords(buildStageOf(progress).stage), seconds: left });
}

/** (Sea 24) The yard's tier a ship needs (the rules' tuning: SHIPS[kind].slip). */
export function slipFor(kind: ShipKind): number {
  return SHIPS[kind].slip;
}

/** What a yard's card lists: each offer, whether the yard builds her (else the tier she needs), and whether the gold is short. */
export function offersOf(y: Pick<Yard, 'slip' | 'offers'>, gold: number): { kind: ShipKind; price: number; minutes: number; fits: boolean; need: number; short: boolean }[] {
  return y.offers.map((x) => ({ kind: x.kind, price: x.price, minutes: x.minutes, fits: y.slip >= slipFor(x.kind), need: slipFor(x.kind), short: gold < x.price }));
}

/** (Sea 24) Why a yard of `tier` cannot build a ship that needs `need`: the next tier's piece, or a bigger yard. */
export function whyNot(tier: number, need: number): string {
  if (need !== tier + 1) return yardLines.line('yard.why-more');
  const part = YARD_PARTS[tier];
  return part === 'shed' || part === 'long' || part === 'quay' || part === 'loft' ? yardLines.line(`yard.why-${part}`) : yardLines.line('yard.why-more');
}

/** (Sea 24) What a yard's next tier is made of and opens, or null at the top (or a yard that does not grow). */
export function nextLine(y: Pick<Yard, 'grow'>): string | null {
  const part = y.grow?.part;
  return part === 'shed' || part === 'long' || part === 'quay' || part === 'loft' ? yardLines.line(`yard.next-${part}`) : null;
}

/** (Sea 28) One step of the yard's ladder: its tier, the part built onto the yard for it, the ship it opens, and whether it stands. */
export interface Rung {
  tier: number;
  part: YardPart;
  ship: ShipKind | null;
  state: 'done' | 'next' | 'later';
}

/** (Sea 28) The yard's five tiers as a ladder: those it stands at ticked, the next to build, the rest after it. */
export function ladderOf(y: Pick<Yard, 'slip' | 'tier'>): Rung[] {
  const tier = y.tier ?? y.slip;
  return YARD_PARTS.map((part, i) => ({
    tier: i + 1,
    part,
    ship: SHIP_KINDS.find((k) => SHIPS[k].slip === i + 1) ?? null,
    state: i + 1 <= tier ? 'done' : i === tier ? 'next' : 'later',
  }));
}

/** (Sea 28) What the ladder says under its next step: how it is built and what it opens; the slip's missing Dock; no room. */
export function nextSaid(y: Pick<Yard, 'grow'>): string | null {
  const g = y.grow;
  if (!g) return null;
  if (g.cramped) return yardLines.line('yard.cramped');
  if (g.part === 'slip') return yardLines.line('yard.mend');
  return nextLine(y);
}

/**
 * What a ship's card offers: the helm (a skiff), her route and "Call her home", or the friendly towns she may trade
 * with. (Sea 22) Every idle ship's card also offers her helm (`createShipyardUi`).
 */
export type ShipOffer = { kind: 'helm' } | { kind: 'trading'; town: string } | { kind: 'towns'; towns: string[] } | { kind: 'none' };
export function shipOffer(s: Pick<Ship, 'kind' | 'state' | 'route'>, towns: readonly Pick<TownState, 'id' | 'met' | 'stance'>[], ships: readonly Pick<Ship, 'state' | 'route'>[]): ShipOffer {
  // (Sea 22) A ship that does not trade (the skiff, the pathfinder, the frigate): her helm.
  if (!SHIPS[s.kind].trades) return { kind: 'helm' };
  if (s.state === 'route' && s.route) return { kind: 'trading', town: s.route };
  const taken = new Set(ships.filter((x) => x.state === 'route' && x.route).map((x) => x.route!));
  const free = towns.filter((x) => x.stance === 'friendly' && x.met && !taken.has(x.id)).map((x) => x.id);
  return free.length ? { kind: 'towns', towns: free } : { kind: 'none' };
}

export function createShipyardUi(o: {
  empire: () => Empire;
  source: ShipyardSource;
  worldToScreen(p: Vec3): readonly [number, number];
  /** A short line by the pointer (the interface's). */
  say(line: string, x: number, y: number): void;
  /** Not enough gold: the count shakes. */
  short?(): void;
  /** Something was done (analytics). */
  track?(event: string, props: Record<string, string | number>): void;
  /** (Slice 05) "Your fleet" under the yard's ships: the dock card on Fleet. Absent: no link. */
  fleet?(): void;
  /**
   * (Sea 28) "Show me" on the ladder's next step: the guide's note and hand on the yard's next part, the view brought
   * to its pale squares (src/ui/lights/index.ts `showYard`). False: nothing shown. Absent: no button.
   */
  showMe?(): boolean;
}): ShipyardUi {
  // (Kept on screen at the helm: a ship's card opens there too.)
  const root = el('div', { class: 'lc-survivors lc-shipyard', attrs: { 'data-ui': 'shipyard-ui', 'data-ui-keep': '' } });
  const title = el('strong', { class: 'lc-town-title' });
  const body = el('div', { class: 'lc-lights-card-body' });
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-yard-card', attrs: { 'data-ui': 'yard-card', role: 'dialog', hidden: '' } }, [
    title,
    body,
    iconButton('close', t('Close'), { class: 'lc-welcome-close', on: { click: () => api.close() } }),
  ]);
  // (Sea 24) Where the yard's next tier goes, pale on the ground while its card is open: the guide's ghost.
  const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ghost.setAttribute('class', 'lc-tutor-ghost lc-yard-ghost');
  ghost.setAttribute('data-ui', 'yard-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.display = 'none';
  const squares: SVGPolygonElement[] = [];
  root.append(ghost, card);
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && api.close()) e.stopPropagation();
  };
  window.addEventListener('keydown', onKey);

  let open: string | null = null;
  let key = '';

  const shake = (b: HTMLElement): void => {
    b.classList.remove('lc-shake');
    void b.offsetWidth;
    b.classList.add('lc-shake');
  };
  const yardOf = (k: string): Yard | null => o.empire().yards().find((y) => y.key === k) ?? null;
  const shipOf = (id: number): Ship | null => o.empire().ships().find((s) => s.id === id) ?? null;
  /** The slip as the yard is drawn (its ways' cells), else the rules' count. */
  const slipOf = (y: Yard): number => o.source.slip?.(y.key) ?? y.slip;
  const townName = (id: string): string => o.source.towns.find((x) => x.id === id)?.name ?? id;

  /** The middle of the ghost's squares on screen (x), or null: none drawn. */
  let ghostMid: number | null = null;
  const ghostX = (): number | null => ghostMid;
  const drawGhost = (): void => {
    const y = open?.startsWith('yard:') ? yardOf(open.slice(5)) : null;
    const g = y && y.building === null && slipOf(y) < TOP_TIER ? (y.grow ?? null) : null;
    if (!g || !g.cols.length) {
      ghostMid = null;
      return void (ghost.style.display = 'none');
    }
    const top = g.part === 'shed' || g.part === 'loft' ? g.y * CELL_H + 0.02 : SEA_Y + 0.02;
    while (squares.length < g.cols.length) {
      const q = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      q.setAttribute('data-square', 'part');
      squares.push(q);
      ghost.append(q);
    }
    let sum = 0;
    squares.forEach((q, i) => {
      const c = g.cols[i];
      if (!c) return void (q.style.display = 'none');
      const pts = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([ax, az]) => o.worldToScreen([c.x + ax, top, c.z + az]));
      sum += o.worldToScreen([c.x + 0.5, top, c.z + 0.5])[0];
      q.setAttribute('points', pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' '));
      q.style.display = '';
    });
    ghostMid = sum / g.cols.length;
    ghost.style.display = '';
  };

  // ── the shipyard's card ──────────────────────────────────────────────
  /** (Sea 22) Her three plain bars, each with its word over it. */
  const barsOf = (kind: ShipKind): HTMLElement => {
    const b = shipBars(kind);
    const bar = (what: string, word: string, k: number): HTMLElement =>
      el('span', { class: 'lc-ship-bar', attrs: { 'data-bar': what } }, [el('span', { class: 'lc-ship-bar-word', text: word }), el('span', { class: 'lc-ship-bar-track' }, [el('span', { class: 'lc-ship-bar-fill', attrs: { style: `width:${Math.round(Math.max(0, Math.min(1, k)) * 100)}%` } })])]);
    return el('p', { class: 'lc-ship-bars' }, [bar('speed', t('Speed'), b.speed), bar('guns', t('Guns'), b.guns), bar('sight', t('Sight'), b.sight)]);
  };
  const offerRow = (y: Yard, offer: ReturnType<typeof offersOf>[number]): HTMLElement => {
    const { fits } = offer;
    const price = el('span', { class: 'lc-ship-price', attrs: { 'data-ui': `price-${offer.kind}` }, text: t('{gold} gold', { gold: offer.price.toLocaleString() }) });
    const head = el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-deal-pic', html: shipPicture(offer.kind) }), el('span', { class: 'lc-ship-name', attrs: { title: shipFor(offer.kind) }, text: shipName(offer.kind) })]);
    // Her one button with her price on it (or, pencilled, her price and why the slip cannot take her).
    if (!fits) head.append(price);
    else {
      const b = el('button', { class: 'lc-text-btn lc-ship-build', attrs: { type: 'button', 'data-ui': `build-${offer.kind}`, ...(offer.short ? { 'aria-disabled': 'true' } : {}) } }, [el('span', { class: 'lc-ship-build-word', text: t('Build') }), price]);
      b.addEventListener('click', (ev) => build(y.key, offer.kind, offer.price, price, ev));
      head.append(b);
    }
    // (Sea 24) Pencilled, a ship is her name, her price and what the yard needs for her: no bars (the card keeps its
    // height, its next tier in sight at its foot).
    const rows: HTMLElement[] = fits ? [head, barsOf(offer.kind)] : [head];
    if (!fits) rows.push(el('p', { class: 'lc-ship-why', attrs: { 'data-ui': `why-${offer.kind}` }, text: whyNot(slipOf(y), offer.need) }));
    const words = el('div', { class: 'lc-deal-words' }, rows);
    return el('div', { class: `lc-deal lc-ship-offer${fits ? '' : ' lc-ship-too-big'}`, attrs: { 'data-offer': offer.kind } }, [words]);
  };
  /** (Sea 22) A row's heading: Explore or Fight. */
  const rowHead = (row: keyof typeof SHIP_ROWS): HTMLElement => el('p', { class: 'lc-ship-row', attrs: { 'data-row': row }, text: row === 'explore' ? t('Explore') : t('Fight') });
  const build = (yardKey: string, kind: ShipKind, gold: number, price: HTMLElement, ev: MouseEvent): void => {
    const e = o.empire();
    if (e.gold < gold) {
      shake(price);
      o.short?.();
      return o.say(t('Not enough gold'), ev.clientX, ev.clientY);
    }
    if (!e.buildShip(yardKey, kind)) {
      shake(price);
      return;
    }
    o.track?.('empire_ship_ordered', { kind, gold });
    key = '';
    fillYard(yardKey);
  };
  const fillYard = (k: string): void => {
    const y = yardOf(k);
    if (!y) return void api.close();
    const e = o.empire();
    const on = y.building !== null ? shipOf(y.building) : null;
    const st = `y|${k}|${slipOf(y)}|${y.grow?.part ?? ''}|${y.grow?.cols.length ?? 0}|${y.grow?.moved ? 1 : 0}|${y.grow?.cramped ? 1 : 0}|${on ? `${on.id}:${on.kind}:${slipLine(on.kind, on.progress)}` : '-'}|${y.offers.map((x) => `${x.kind}${x.price}${e.gold >= x.price}`).join(',')}`;
    if (st === key) return;
    key = st;
    card.dataset.yard = k;
    title.replaceChildren(el('span', { text: t('Shipyard') }));
    if (on) {
      const head = el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-deal-pic', html: shipPicture(on.kind) }), el('span', { class: 'lc-ship-name', text: t('On the slip: {ship}', { ship: shipName(on.kind) }) })]);
      const words = el('p', { class: 'lc-ship-stage', attrs: { 'data-ui': 'slip-stage' }, text: slipLine(on.kind, on.progress) });
      const link = fleetLink();
      body.replaceChildren(el('div', { class: 'lc-deal lc-ship-building', attrs: { 'data-ui': 'on-slip' } }, [el('div', { class: 'lc-deal-words' }, [head, words, barsOf(on.kind)])]), ...(link ? [link] : []));
      return;
    }
    // (Sea 28) The ships it builds now, each with her button; those it cannot build yet are on its ladder below, each
    // beside what the yard needs for her.
    const offers = offersOf({ slip: slipOf(y), offers: y.offers }, e.gold).filter((x) => x.fits);
    const rows: (HTMLElement | null)[] = [];
    for (const row of ['explore', 'fight'] as const) {
      const mine = offers.filter((x) => (SHIP_ROWS[row] as readonly string[]).includes(x.kind));
      if (!mine.length) continue;
      rows.push(rowHead(row), ...mine.map((x) => offerRow(y, x)));
    }
    // (Any kind in neither row, at the end.)
    const rest = offers.filter((x) => !(Object.values(SHIP_ROWS) as readonly (readonly string[])[]).some((r) => r.includes(x.kind)));
    rows.push(...rest.map((x) => offerRow(y, x)));
    rows.push(...ladderRows(y));
    rows.push(fleetLink());
    body.replaceChildren(...rows.filter((r): r is HTMLElement => r !== null));
  };
  /**
   * (Sea 28) The yard's ladder: five steps, each what is built onto the yard and the ship it opens; those it stands at
   * ticked; under the next one, how it is built and what it opens, and "Show me" (the view brought to its squares).
   */
  const ladderRows = (y: Yard): HTMLElement[] => {
    const rungs = ladderOf({ slip: slipOf(y), tier: slipOf(y) });
    const top = rungs.every((r) => r.state === 'done');
    const list = el(
      'ol',
      { class: 'lc-yard-ladder', attrs: { 'data-ui': 'yard-ladder' } },
      rungs.map((r) =>
        el('li', { class: 'lc-yard-rung', attrs: { 'data-rung': String(r.tier), 'data-state': r.state, 'data-part': r.part } }, [
          el('span', { class: 'lc-yard-mark', ...(r.state === 'done' ? { html: icon('tick') } : { text: String(r.tier) }) }),
          el('span', { class: 'lc-yard-what', text: yardLines.line(`yard.rung-${r.tier}` as 'yard.rung-1') }),
          ...(r.ship ? [el('span', { class: 'lc-yard-ship', html: shipPicture(r.ship) }), el('span', { class: 'lc-yard-ship-name', text: shipName(r.ship) })] : []),
        ]),
      ),
    );
    const out: HTMLElement[] = top ? [list] : [el('p', { class: 'lc-ship-row', attrs: { 'data-row': 'grow' }, text: yardLines.line('yard.grow') }), list];
    if (top) {
      out.push(el('p', { class: 'lc-deal-line lc-yard-next', attrs: { 'data-ui': 'yard-next', 'data-part': 'top' }, text: yardLines.line('yard.top') }));
      return out;
    }
    const said = nextSaid(y);
    if (said) out.push(el('p', { class: 'lc-deal-line lc-yard-next', attrs: { 'data-ui': 'yard-next', 'data-part': y.grow?.part ?? '' }, text: said }));
    // ("Show me", and beside it, when its usual place is taken, that its squares are beside the yard where it fits.)
    const moved = y.grow?.moved ? el('p', { class: 'lc-deal-line lc-yard-moved', attrs: { 'data-ui': 'yard-moved' }, text: yardLines.line('yard.moved') }) : null;
    if (o.showMe && y.grow && y.grow.cols.length > 0 && y.building === null) {
      const b = el('button', { class: 'lc-text-btn lc-yard-show', text: yardLines.line('yard.show'), attrs: { type: 'button', 'data-act': 'show-yard' } });
      b.addEventListener('click', () => {
        if (o.showMe!()) api.close();
      });
      out.push(el('div', { class: 'lc-find-acts lc-yard-acts' }, moved ? [b, moved] : [b]));
    } else if (moved) out.push(moved);
    return out;
  };
  /** (Slice 05) A small link to her fleet (the dock card's Fleet tab), under the ships the yard builds. */
  const fleetLink = (): HTMLElement | null => {
    if (!o.fleet) return null;
    const b = el('button', { class: 'lc-yard-fleet-link', text: dockLines.line('dock.your-fleet'), attrs: { type: 'button', 'data-act': 'fleet' } });
    b.addEventListener('click', () => {
      api.close();
      o.fleet!();
    });
    return el('p', { class: 'lc-yard-fleet' }, [b]);
  };
  // ── a ship's card ────────────────────────────────────────────────────
  const fillShip = (id: number): void => {
    const e = o.empire();
    const s = shipOf(id);
    if (!s || s.state === 'building') return void api.close();
    const offer = shipOffer(s, e.towns(), e.ships());
    const walled = offer.kind === 'trading' ? (o.source.way?.(id) ?? null) : null;
    const st = `s|${id}|${s.state}|${JSON.stringify(offer)}|${walled ?? ''}`;
    if (st === key) return;
    key = st;
    card.dataset.ship = String(id);
    title.replaceChildren(el('span', { class: 'lc-deal-pic', html: shipPicture(s.kind) }), el('span', { text: shipName(s.kind) }));
    const rows: HTMLElement[] = [];
    if (offer.kind === 'helm') {
      rows.push(el('p', { class: 'lc-deal-line', text: shipFor(s.kind) }));
      if (o.source.helm) {
        const b = el('button', { class: 'lc-text-btn lc-primary', text: t('Take the helm'), attrs: { type: 'button', 'data-act': 'helm' } });
        b.addEventListener('click', () => {
          if (o.source.helm!(id)) api.close();
        });
        rows.push(el('div', { class: 'lc-find-acts' }, [b]));
      }
    } else if (offer.kind === 'trading') {
      rows.push(el('p', { class: 'lc-ship-trading', attrs: { 'data-ui': 'trading' }, text: t('Trading with {town}', { town: townName(offer.town) }) }));
      if (walled) rows.push(el('p', { class: 'lc-deal-line', attrs: { 'data-ui': 'walled' }, text: walled }));
      const b = el('button', { class: 'lc-text-btn', text: t('Call her home'), attrs: { type: 'button', 'data-act': 'recall' } });
      b.addEventListener('click', () => {
        if (o.empire().recall(id)) o.track?.('empire_ship_recalled', { kind: s.kind });
        key = '';
        fillShip(id);
      });
      rows.push(el('div', { class: 'lc-find-acts' }, [b]));
    } else if (offer.kind === 'none') {
      rows.push(el('p', { class: 'lc-lights-none', attrs: { 'data-ui': 'no-town' }, text: t('No friendly town to trade with yet') }));
    } else {
      const acts = el('div', { class: 'lc-find-acts lc-ship-towns' });
      for (const town of offer.towns) {
        const b = el('button', { class: 'lc-text-btn lc-deal-btn', text: t('Trade with {town}', { town: townName(town) }), attrs: { type: 'button', 'data-act': `trade-${town}` } });
        b.addEventListener('click', (ev) => {
          if (o.empire().sendTrader(id, town)) {
            o.track?.('empire_ship_sent', { kind: s.kind, town });
            return void api.close();
          }
          shake(b);
          o.say(t('She cannot trade there now'), ev.clientX, ev.clientY);
        });
        acts.append(b);
      }
      rows.push(acts);
    }
    // (Sea 22) Every idle ship's helm, whatever her kind (a skiff's is offered above).
    if (offer.kind !== 'helm' && s.state === 'idle' && o.source.helm) {
      const b = el('button', { class: 'lc-text-btn lc-primary', text: t('Take the helm'), attrs: { type: 'button', 'data-act': 'helm' } });
      b.addEventListener('click', () => {
        if (o.source.helm!(id)) api.close();
      });
      rows.push(el('div', { class: 'lc-find-acts' }, [b]));
    }
    body.replaceChildren(...rows);
  };

  // ── where the card stands (the trader's card's placing) ──────────────
  const anchor = (): { x: number; y: number; z: number } | null => {
    if (!open) return null;
    const [kind, id] = [open.slice(0, open.indexOf(':')), open.slice(open.indexOf(':') + 1)];
    return kind === 'yard' ? o.source.yardTop(id) : o.source.shipTop(Number(id));
  };
  const place = (): void => {
    const at = anchor();
    if (!at) {
      // (Platform 31) Asked every frame: the page written only when it changes (toggle with a side writes nothing then).
      card.classList.toggle('lc-trade-card-beside', false);
      if (card.style.transform) card.style.transform = '';
      return;
    }
    card.classList.toggle('lc-trade-card-beside', true);
    const [x, y] = o.worldToScreen([at.x, at.y, at.z]);
    const off = 48;
    const W = root.clientWidth || window.innerWidth;
    const w = card.offsetWidth || 264, h = card.offsetHeight || 160;
    // Never over the tray, and at the helm clear of the Leave button and the hint line (./bounds.ts).
    const { ceiling, floor } = cardBandIn(root);
    let left: number, top: number;
    // (Sea 24) Clear of the next tier's squares: on the side of the yard away from them, where it fits.
    const away = ghostX();
    const right = x + off + w <= W - 10, leftFits = x - off - w >= 10;
    if (right || leftFits) {
      left = right && !(away !== null && away > x && leftFits) ? x + off : x - off - w;
      top = Math.min(Math.max(ceiling, y - h / 2), floor - h);
    } else {
      left = Math.min(Math.max(10, x - w / 2), W - w - 10);
      top = y + off + h <= floor ? y + off : Math.max(ceiling, y - off - h);
    }
    card.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };

  const show = (what: string): void => {
    open = what;
    key = '';
    card.hidden = false;
    card.dataset.kind = what.startsWith('yard') ? 'yard' : 'ship';
    delete card.dataset.yard;
    delete card.dataset.ship;
    if (what.startsWith('yard:')) fillYard(what.slice(5));
    else fillShip(Number(what.slice(5)));
    drawGhost();
    if (open) place();
  };

  const api: ShipyardUi = {
    el: root,
    get open() {
      return open;
    },
    openYard(k) {
      if (!yardOf(k)) return false;
      show(`yard:${k}`);
      return true;
    },
    openShip(id) {
      const s = shipOf(id);
      if (!s || s.state === 'building') return false;
      show(`ship:${id}`);
      return true;
    },
    close() {
      if (!open) return false;
      open = null;
      card.hidden = true;
      ghost.style.display = 'none';
      return true;
    },
    frame(map) {
      if (!open) return;
      // One card at a time: another of the interface's cards opened, or the map: this one closes.
      if (map || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-yard-card)')) return void api.close();
      if (open.startsWith('yard:')) {
        const k = open.slice(5);
        fillYard(k);
      } else fillShip(Number(open.slice(5)));
      drawGhost();
      if (open) place();
    },
    debug() {
      return { open, rows: [...card.querySelectorAll('.lc-deal, .lc-find-acts, p')].map((d) => d.textContent ?? '') };
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
      root.remove();
    },
  };
  return api;
}
