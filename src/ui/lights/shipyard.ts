// The shipyard's menu and a ship's card (design 12; CONTRACTS Stage 4). Owner: Ships.
//
//   the shipyard's card   One left click on any part of a yard opens it, with an empty hand (src/life/lights/ships/yard-hover.ts); it
//                         stands beside the yard, never over it; Esc closes it. (Home 37, Derek 2026-12-24: "You have to first
//                         unlock a type of ship before building it.") One shop, the same at every yard. Top to bottom:
//                         - the slip: "The slip is free"; or the ship on it (her picture, her name, a bar filling and the
//                           seconds left); or "Gull is launched" with "Take the helm" and "Upgrade". The card stays open
//                           after Build. A Dock of it gone: that, and "Show me";
//                         - every ship there is, small to great (`SHIP_LIST`): her hull, her name, what she is for in five
//                           words. Locked: a dark shape, "Unlock" with its gold on the button, and what each costs after.
//                           Unlocked: in colour, "Build" with her gold and Blocks. Short of either: the price shakes and
//                           says how much more ("62 more gold");
//                         - unlocking one: her drawing unrolls over the card, line by line, then the hull lights up, with
//                           "Frigate unlocked!" and her Build button on it;
//                         - at its foot, "Upgrade ships", "Your fleet (3)" and "Shop".
//   a ship's card         a tap on a ship of the player's lying idle: a cog or a galleon offers "Trade with <town>"
//                         for each friendly town without a route; on her route, whom she trades with and "Call her
//                         home"; every idle ship, "Take the helm" (Sea 22: every kind). On a route built across from shore to shore (Sea 19c), the
//                         line the ships say for it (src/life/lights/ships/way.lines.ts) under whom she trades with.
//
// One card at a time, the trader's card's manner and sizes (src/ui/lights/towns.ts), beside what it is about.
// Nothing here decides anything: prices, slips and routes are the rules'; the yard and the ships are drawn by the
// town (src/life/lights/ships).
//
//   ┌───────────────────────────────────────────┐
//   │ Shipyard                                ✕ │
//   │ [⛵] Gull · Skiff                          │
//   │ ▮▮▮▮▮▮▯▯▯  ribs going up · 9 s            │
//   │ ┌────────┐ ┌────────┐ ┌────────┐ ┌──────  │
//   │ │   ⛵    │ │   ⛵    │ │   ▟▙    │ │   ▟▙   │
//   │ │ Skiff  │ │ Cog    │ │Frigate │ │Galleon │
//   │ │Quick…  │ │Trades… │ │Fast…   │ │Twelve… │
//   │ │ Build  │ │ Build  │ │ Unlock │ │ Unlock │
//   │ │ ● 150  │ │ ● 600  │ │● 2,900 │ │●14,250 │
//   │ └────────┘ └────────┘ └────────┘ └──────  │
//   │ Upgrade ships      Your fleet (3)    Shop │
//   └───────────────────────────────────────────┘

import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { guardedBy } from '@/empire/lights/home/realm';
import { isGift } from '@/empire/lights/sea/gifts';
import giftLines from '@/life/lights/fighting/wonder-gifts/gifts.lines';
import { blockIcon } from './block-icon';
import { isBoat } from '@/empire/lights/sea/boats';
import { buildStageOf, SHIPS, type BuildStage } from '@/empire/lights/tuning';
import { herName } from '@/life/lights/ships/names';
import { t } from '@/i18n';
import { el, iconButton } from '../dom';
import { BOAT_ART } from './boatyard/art';
import { cardBandIn } from './bounds';
import { COIN } from './count';
import { attr } from '@/life/page';
import type { Empire, Ship, ShipKind, TownState, Yard } from './api';
import './shipyard.css';
import dockLines from './dock.lines';
import shopLines from '@/life/lights/sea/shop/shop.lines';
import shipsLines from './ships.lines';
import yardLines from './yard.lines';
import { sizeOf } from '@/life/lights/boxes';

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
  /**
   * (Sea 34) Where the yard is drawn on the screen with its next part's pale squares (CSS pixels), or null: the card
   * stands beside all of it, never over it.
   */
  yardRect?(key: string): { x0: number; y0: number; x1: number; y1: number } | null;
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
const IRON = '#5d6470';
const BLUE = '#3f6fa8';

/** A small drawn picture of each ship, 32 × 24: her hull on a line of water, her masts and sails. */
const ART: Record<ShipKind, string> = {
  ...BOAT_ART,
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
  // (Sea 40) Long and low, iron, her blue band and gun ports, a sail at each end and two funnels smoking between.
  ironclad:
    `<path d="M1 21.6c6 1.2 24 1.2 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M1 14.5h28.5l1.2 1.8-3 4.2H3.4z" fill="${IRON}" ${INK}/><path d="M1.4 14.5h28.1l.9 1.4H1.9z" fill="${BLUE}"/>` +
    `<path d="M7 17.6h1.6M11 17.6h1.6M15 17.6h1.6M19 17.6h1.6M23 17.6h1.6" fill="none" stroke="${PORT}" stroke-width="1.7"/>` +
    `<path d="M12 14.5V7.5h2.8v7M17 14.5V7.5h2.8v7" fill="${DARK}" ${INK}/><path d="M12 9.3h2.8M17 9.3h2.8" fill="none" stroke="${OCHRE}" stroke-width="1.3"/>` +
    `<path d="M13.4 5.6c.2-2 2-1.6 2.2-3.2M18.4 5.6c.2-2 2-1.6 2.2-3.2" fill="none" ${INK} opacity=".5"/>` +
    `<path d="M6.8 14.5V2.5M25 14.5V3.5" fill="none" ${INK}/>` +
    `<path d="M4 4h5.6c.4 2.6.4 5 0 7.6H4c-.4-2.6-.4-5 0-7.6zM22.6 5h4.8c.4 2.2.4 4.4 0 6.6h-4.8c-.4-2.2-.4-4.4 0-6.6z" fill="${CLOTH}" ${INK}/>`,
  // (Fighting 31) The Floating Isles' ship: the little isle on its chain.
  isleship:
    `<path d="M1 21.6c6 1.2 24 1.2 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M3 15.5c8 1.2 17 1 26-1.2l-3.6 6.2H6z" fill="#fbf6ea" ${INK}/><path d="M3.4 16.2c8 1.2 16.5 1 24.8-1" fill="none" stroke="#6fb4e0" stroke-width="1.7"/>` +
    `<path d="M7.5 15.5V4" fill="none" ${INK}/><path d="M8 4.5c3 2.5 3.8 6 3.5 9.5H8z" fill="#6fb4e0" ${INK}/>` +
    `<path d="M18 15.2l2-5.6" fill="none" ${INK} stroke-dasharray="1.5 1.3"/><circle cx="17.8" cy="15" r="1.7" fill="${OCHRE}" ${INK}/>` +
    `<path d="M15.5 6.2h10.5c-1 2.2-3 4-5.2 4.6-2.3-.6-4.3-2.4-5.3-4.6z" fill="#b7aca0" ${INK}/><path d="M15.3 6.2c1-1.8 9.8-1.8 10.8 0z" fill="#8fc46a" ${INK}/>` +
    `<circle cx="22.8" cy="3.2" r="1.9" fill="#6fa24d" ${INK}/><path d="M17.2 5.2V3.4l1.4-1.2L20 3.4v1.8z" fill="#e47a66" ${INK}/>`,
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

/** (Home 37) Her portrait, drawn from her real hull (tools/ships/pictures.mjs), or its `lines` alone: the shop's tiles and the unlock. */
function shipPortrait(kind: ShipKind, lines = false): HTMLElement {
  return el('img', { class: 'lc-ship-portrait', attrs: { src: `${import.meta.env.BASE_URL}guide/ships/${kind}${lines ? '-lines' : ''}.webp`, alt: '', width: '640', height: '480', decoding: 'sync', draggable: 'false' } });
}

/** A ship's name as the cards write it. */
export function shipName(kind: ShipKind): string {
  if (isBoat(kind) || kind === 'ironclad') return shipsLines.line(`ships.name-${kind}`);
  if (isGift(kind)) return giftLines.line(`gift.${kind}`);
  return kind === 'skiff' ? t('Skiff') : kind === 'cog' ? t('Cog') : kind === 'galleon' ? t('Galleon') : kind === 'pathfinder' ? t('Pathfinder') : t('Frigate');
}

/** What each ship is for, in about five words. */
export function shipFor(kind: ShipKind): string {
  return shipsLines.line(`ships.for-${kind}`);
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

/** (Sea 34) A ship of hers by her name (src/life/lights/ships/names.ts): the same on every card and plate. */
export { herName } from '@/life/lights/ships/names';

/** (Home 37) One ship's tile in the shop. */
export interface YardTile {
  kind: ShipKind;
  /** Gold to unlock her kind (0: it is). */
  unlock: number;
  /** Gold and Blocks for each ship of it. */
  price: number;
  blocks: number;
  /** What her button asks for that is still wanted: the gold to unlock her, or the gold and the Blocks to build her. */
  short: number;
  shortBlocks: number;
}

/** The yard's card: its slip, and the one list of ships. */
export interface YardCard {
  slip: { state: 'free' } | { state: 'broken' } | { state: 'building'; id: number; kind: ShipKind; progress: number } | { state: 'launched'; id: number; kind: ShipKind };
  tiles: YardTile[];
}

/** The yard's card from the rules' yard, her gold and Blocks, her ships and the ship launched from it lately (or null). */
export function yardCardOf(y: Pick<Yard, 'slip' | 'offers' | 'building'>, gold: number, ships: readonly Pick<Ship, 'id' | 'kind' | 'state' | 'progress'>[], launched: number | null, blocks = Infinity): YardCard {
  const on = y.building !== null ? ships.find((x) => x.id === y.building) : undefined;
  const out = launched !== null ? ships.find((x) => x.id === launched && x.state !== 'building') : undefined;
  return {
    slip: on ? { state: 'building', id: on.id, kind: on.kind, progress: on.progress } : y.slip === 0 ? { state: 'broken' } : out ? { state: 'launched', id: out.id, kind: out.kind } : { state: 'free' },
    tiles: y.offers.map((x) => ({ kind: x.kind, unlock: x.unlock, price: x.price, blocks: x.blocks, short: Math.max(0, (x.unlock || x.price) - gold), shortBlocks: x.unlock ? 0 : Math.max(0, x.blocks - blocks) })),
  };
}

/**
 * What a ship's card offers: the helm (a skiff), her route and "Call her home", or the friendly towns she may trade
 * with. (Sea 22) Every idle ship's card also offers her helm (`createShipyardUi`).
 */
export type ShipOffer = { kind: 'helm' } | { kind: 'trading'; town: string } | { kind: 'towns'; towns: string[] } | { kind: 'none' };
export function shipOffer(s: Pick<Ship, 'kind' | 'state' | 'route'>, towns: readonly Pick<TownState, 'id' | 'met' | 'stance'>[], ships: readonly Pick<Ship, 'state' | 'route'>[]): ShipOffer {
  // (Sea 22) A ship that does not trade (the skiff, the pathfinder, the frigate): her helm.
  if (!SHIPS[s.kind].trades || (s.route && guardedBy(s.route) !== null)) return { kind: 'helm' };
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
  /** (Home 37) A kind of ship is unlocked: its sound. */
  unlocked?(kind: ShipKind): void;
  /** Something was done (analytics). */
  track?(event: string, props: Record<string, string | number>): void;
  /** (Slice 05) "Your fleet" under the yard's ships: the dock card on Fleet. Absent: no link. */
  fleet?(): void;
  /** (Sea 28) "Show me" by a slip with a Dock gone: the guide's note and hand on its pale square. False: nothing shown. Absent: no button. */
  showMe?(): boolean;
  /** (Sea 34) "Her card" on the slip's launched ship: the ship's card on her (src/ui/lights/dock.ts). Absent: no button. */
  shipCard?(id: number): void;
  /** (Sea 34) "Shop" at the foot: her card's Shop, on her newest ship. Absent: no button. */
  shop?(): void;
  /**
   * (Sea 34b) "Upgrade ships" at the foot: her newest ship's card on its Ship tab, where the upgrades are (Derek could
   * not find them). Absent: no button.
   */
  upgrade?(): void;
  /** (Sea 34) How many ships she has (the Fleet tab's rows, her first boat too), for "Your fleet (3)". */
  fleetSize?(): number;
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
  // Where a Dock is gone from its slip, pale on the water while its card is open: the guide's ghost.
  const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ghost.setAttribute('class', 'lc-tutor-ghost lc-yard-ghost');
  ghost.setAttribute('data-ui', 'yard-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.display = 'none';
  const squares: SVGPolygonElement[] = [];
  root.append(ghost, card);
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    if (moment) {
      moment.remove();
      moment = null;
    } else if (!api.close()) return;
    e.stopPropagation();
  };
  window.addEventListener('keydown', onKey);

  let open: string | null = null;
  let key = '';
  let frames = 0;

  const shake = (b: HTMLElement): void => {
    b.classList.remove('lc-shake');
    void b.offsetWidth;
    b.classList.add('lc-shake');
  };
  const allYards = (): readonly Yard[] => o.empire().yards();
  const yardOf = (k: string): Yard | null => allYards().find((y) => y.key === k) ?? null;
  const shipOf = (id: number): Ship | null => o.empire().ships().find((s) => s.id === id) ?? null;
  const townName = (id: string): string => o.source.towns.find((x) => x.id === id)?.name ?? id;

  /** The middle of the ghost's squares on screen (x), or null: none drawn. */
  let ghostMid: number | null = null;
  const ghostX = (): number | null => ghostMid;
  const drawGhost = (): void => {
    const y = open?.startsWith('yard:') ? yardOf(open.slice(5)) : null;
    // (Home 37) Only a Dock gone from its slip: nothing else of the yard is asked for.
    const g = y && y.slip === 0 ? (y.grow ?? null) : null;
    if (!g || !g.cols.length) {
      ghostMid = null;
      return void (ghost.style.display = 'none');
    }
    const top = SEA_Y + 0.02;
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
      attr(q, 'points', pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' '));
      q.style.display = '';
    });
    ghostMid = sum / g.cols.length;
    ghost.style.display = '';
  };

  // ── the shipyard's card ──────────────────────────────────────────────
  /** (Sea 34) The ship launched from each yard lately, while she is new (the slip's "Gull is launched"). */
  const launched = new Map<string, { id: number; at: number }>();
  /** (Sea 34) The ship seen on each yard's slip, to notice her launch. */
  const onSlipSeen = new Map<string, number>();
  /** (Sea 34) Seconds a launch stays on the slip's row (then "The slip is free"). */
  const LAUNCHED_S = 90;
  const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const watchSlips = (): void => {
    for (const y of allYards()) {
      const was = onSlipSeen.get(y.key);
      if (y.building !== null) onSlipSeen.set(y.key, y.building);
      else if (was !== undefined) {
        onSlipSeen.delete(y.key);
        launched.set(y.key, { id: was, at: now() });
      }
    }
  };
  const launchedOf = (k: string): number | null => {
    const l = launched.get(k);
    if (!l) return null;
    if (now() - l.at > LAUNCHED_S * 1000) {
      launched.delete(k);
      return null;
    }
    return l.id;
  };
  /** The bar on the slip's row, filled each frame as she grows. */
  let slipFill: HTMLElement | null = null;
  /** (Sea 34) A tile's price that was too dear: it says how much more for a moment. */
  let shortSaid: { kind: ShipKind; until: number } | null = null;
  /** The slip, always first: free, the ship on it and her bar, or the ship just launched. */
  const slipRow = (c: YardCard): HTMLElement => {
    const sl = c.slip;
    slipFill = null;
    if (sl.state === 'broken') {
      const b = o.showMe ? el('button', { class: 'lc-text-btn', text: yardLines.line('yard.show'), attrs: { type: 'button', 'data-act': 'show-yard' } }) : null;
      b?.addEventListener('click', () => {
        if (o.showMe!()) api.close();
      });
      return el('div', { class: 'lc-yard-slip', attrs: { 'data-ui': 'yard-slip', 'data-slip': 'broken' } }, [el('p', { class: 'lc-deal-line', text: yardLines.line('yard.mend') }), ...(b ? [el('div', { class: 'lc-find-acts lc-yard-slip-acts' }, [b])] : [])]);
    }
    if (sl.state === 'free') return el('p', { class: 'lc-yard-slip lc-yard-slip-free', attrs: { 'data-ui': 'yard-slip', 'data-slip': 'free' }, text: yardLines.line('yard.free') });
    const head = el('p', { class: 'lc-deal-head lc-yard-slip-head' }, [
      el('span', { class: 'lc-deal-pic', html: shipPicture(sl.kind) }),
      el('span', { class: 'lc-ship-name', attrs: { 'data-ui': 'slip-name' }, text: sl.state === 'launched' ? yardLines.line('yard.launched', { ship: herName(sl.id) }) : herName(sl.id) }),
      el('span', { class: 'lc-dock-kind', text: shipName(sl.kind) }),
    ]);
    if (sl.state === 'building') {
      slipFill = el('span', { class: 'lc-yard-slip-fill', attrs: { style: `width:${(Math.max(0, Math.min(1, sl.progress)) * 100).toFixed(1)}%` } });
      const words = el('span', { class: 'lc-ship-stage', attrs: { 'data-ui': 'slip-stage' }, text: slipLine(sl.kind, sl.progress) });
      return el('div', { class: 'lc-yard-slip', attrs: { 'data-ui': 'yard-slip', 'data-slip': 'building' } }, [head, el('p', { class: 'lc-yard-slip-bar' }, [el('span', { class: 'lc-yard-slip-track' }, [slipFill]), words])]);
    }
    const acts: HTMLElement[] = [];
    if (o.source.helm) {
      const h = el('button', { class: 'lc-text-btn lc-primary', text: t('Take the helm'), attrs: { type: 'button', 'data-act': 'slip-helm' } });
      h.addEventListener('click', () => {
        if (o.source.helm!(sl.id)) api.close();
      });
      acts.push(h);
    }
    if (o.shipCard) {
      const b = el('button', { class: 'lc-text-btn', text: dockLines.line('dock.upgrade'), attrs: { type: 'button', 'data-act': 'slip-card' } });
      b.addEventListener('click', () => {
        api.close();
        o.shipCard!(sl.id);
      });
      acts.push(b);
    }
    return el('div', { class: 'lc-yard-slip', attrs: { 'data-ui': 'yard-slip', 'data-slip': 'launched' } }, [head, ...(acts.length ? [el('div', { class: 'lc-find-acts lc-yard-slip-acts' }, acts)] : [])]);
  };
  const coins = (gold: number): HTMLElement[] => [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: gold.toLocaleString() })];
  const costOf = (x: Pick<YardTile, 'price' | 'blocks'>): HTMLElement[] => [...coins(x.price), ...(x.blocks > 0 ? [el('span', { class: 'lc-dock-ico lc-yard-tile-blocks', html: blockIcon('lc-dock-block') }), el('span', { text: x.blocks.toLocaleString() })] : [])];
  /** A ship's button: "Unlock" and its gold, or "Build" and her gold and Blocks; too dear, how much more for a moment. */
  const buttonOf = (y: Yard, c: YardCard, x: YardTile): HTMLElement => {
    const dear = x.short > 0 || x.shortBlocks > 0;
    const said = dear && shortSaid?.kind === x.kind && now() < shortSaid.until;
    const word = x.unlock ? shopLines.line('shop.unlock') : t('Build');
    const cost = el('span', { class: 'lc-dock-cost lc-ship-price', attrs: { 'data-ui': `price-${x.kind}` } }, said ? [el('span', { text: x.short > 0 ? yardLines.line('yard.more-gold', { gold: x.short.toLocaleString() }) : yardLines.line('yard.more-blocks', { n: x.shortBlocks.toLocaleString() }) })] : x.unlock ? coins(x.unlock) : costOf(x));
    const spoken = x.unlock ? t('{gold} gold', { gold: x.unlock.toLocaleString() }) : dockLines.line('dock.price', { gold: x.price, blocks: x.blocks });
    const wait = !x.unlock && c.slip.state !== 'free' && c.slip.state !== 'launched';
    const b = el('button', { class: `lc-text-btn lc-ship-build lc-yard-tile-buy${x.unlock ? ' lc-yard-tile-unlock' : ''}${said ? ' lc-yard-tile-short' : ''}`, attrs: { type: 'button', 'data-ui': `${x.unlock ? 'unlock' : 'build'}-${x.kind}`, 'aria-label': `${word}: ${shipName(x.kind)} · ${spoken}`, ...(dear || wait ? { 'aria-disabled': 'true' } : {}) } }, [el('span', { class: 'lc-yard-tile-word', text: word }), cost]);
    b.addEventListener('click', (ev) => (x.unlock ? unlock : build)(y.key, x, cost, ev));
    return b;
  };
  /** (Home 37) One ship's tile: her hull, her name, what she is for, her button; locked, a dark shape and what each costs once she is not. */
  const tileOf = (y: Yard, c: YardCard, x: YardTile): HTMLElement =>
    el('div', { class: `lc-yard-tile${x.unlock ? ' lc-yard-tile-locked' : ''}`, attrs: { 'data-offer': x.kind, 'data-can': String(!x.unlock) } }, [
      el('span', { class: 'lc-yard-tile-pic' }, [shipPortrait(x.kind)]),
      el('span', { class: 'lc-ship-name lc-yard-tile-name', text: shipName(x.kind) }),
      el('span', { class: 'lc-yard-tile-role', text: shipFor(x.kind) }),
      ...(x.unlock ? [el('span', { class: 'lc-dock-cost lc-yard-tile-each', attrs: { 'data-ui': `each-${x.kind}`, title: shipsLines.line('ships.each') } }, [el('span', { class: 'lc-yard-tile-one', html: shipPicture('skiff') }), ...costOf(x)])] : []),
      buttonOf(y, c, x),
    ]);
  /** Too dear: her price shakes and says how much more, for a moment; the gold count shakes too. */
  const tooDear = (yardKey: string, x: YardTile, price: HTMLElement): void => {
    if (moment?.contains(price)) {
      price.replaceChildren(el('span', { text: x.short > 0 ? yardLines.line('yard.more-gold', { gold: x.short.toLocaleString() }) : yardLines.line('yard.more-blocks', { n: x.shortBlocks.toLocaleString() }) }));
      if (x.short > 0) o.short?.();
      return shake(price);
    }
    shortSaid = { kind: x.kind, until: now() + 1800 };
    key = '';
    fillYard(yardKey);
    shake(card.querySelector<HTMLElement>(`[data-ui="price-${x.kind}"]`) ?? price);
    if (o.empire().gold < (x.unlock || x.price)) o.short?.();
  };
  const unlock = (yardKey: string, x: YardTile, price: HTMLElement, _ev: MouseEvent): void => {
    if (o.empire().gold < x.unlock) return tooDear(yardKey, x, price);
    if (!o.empire().unlockShip(x.kind)) return shake(price);
    o.track?.('empire_ship_unlocked', { kind: x.kind, gold: x.unlock });
    o.unlocked?.(x.kind);
    key = '';
    fillYard(yardKey);
    unroll(yardKey, x.kind);
  };
  const build = (yardKey: string, x: YardTile, price: HTMLElement, ev: MouseEvent): void => {
    const e = o.empire();
    const y = yardOf(yardKey);
    if (y && (y.building !== null || y.slip === 0)) {
      shake(price);
      return o.say(yardLines.line(y.slip === 0 ? 'yard.mend' : 'yard.busy'), ev.clientX, ev.clientY);
    }
    if (e.gold < x.price || e.blocks < x.blocks) return tooDear(yardKey, x, price);
    if (!e.buildShip(yardKey, x.kind)) return shake(price);
    o.track?.('empire_ship_ordered', { kind: x.kind, gold: x.price });
    moment?.remove();
    moment = null;
    // (Sea 34) The card stays open: the slip's bar fills as she grows, and it is brought into view.
    watchSlips();
    key = '';
    fillYard(yardKey);
    body.scrollTop = 0;
  };
  /**
   * (Home 37) The moment a kind is unlocked, over the card: her drawing unrolls, its lines drawn one after another, then the hull
   * lights up in her colours; "Frigate unlocked!" and her Build button on it. A click beside the button, or Esc, puts it away.
   */
  let moment: HTMLElement | null = null;
  const unroll = (yardKey: string, kind: ShipKind): void => {
    const y = yardOf(yardKey);
    const c = y && yardCardOf(y, o.empire().gold, o.empire().ships(), null, o.empire().blocks), tile = c?.tiles.find((q) => q.kind === kind);
    if (!y || !c || !tile) return;
    moment?.remove();
    const buy = buttonOf(y, c, tile);
    buy.dataset.ui = 'unrolled-build';
    moment = el('div', { class: 'lc-yard-unroll', attrs: { 'data-ui': 'ship-unlocked', 'data-kind': kind } }, [
      el('div', { class: 'lc-unroll-sheet' }, [
        el('span', { class: 'lc-unroll-pic' }, [el('span', { class: 'lc-unroll-lines' }, [shipPortrait(kind, true)]), el('span', { class: 'lc-unroll-hull' }, [shipPortrait(kind)])]),
        el('strong', { class: 'lc-unroll-title', text: shipsLines.line('ships.unlocked', { ship: shipName(kind) }) }),
        el('span', { class: 'lc-unroll-for', text: shipFor(kind) }),
        buy,
      ]),
      el('span', { class: 'lc-unroll-rod', attrs: { 'aria-hidden': 'true' } }),
    ]);
    const mine = moment;
    mine.addEventListener('click', (ev) => {
      if (buy.contains(ev.target as Node)) return;
      mine.remove();
      if (moment === mine) moment = null;
    });
    card.append(mine);
  };
  const fillYard = (k: string): void => {
    const y = yardOf(k);
    if (!y) return void api.close();
    const e = o.empire();
    const c = yardCardOf(y, e.gold, e.ships(), launchedOf(k), e.blocks);
    // (The slip's bar moves every frame, the card is written again only when what it says changes.)
    if (c.slip.state === 'building' && slipFill) slipFill.style.width = `${(Math.max(0, Math.min(1, c.slip.progress)) * 100).toFixed(1)}%`;
    const said = shortSaid && now() < shortSaid.until ? shortSaid.kind : '';
    const fleetN = o.fleetSize?.() ?? 0;
    const st = `y|${k}|${c.slip.state === 'building' ? `${c.slip.id}:${slipLine(c.slip.kind, c.slip.progress)}` : c.slip.state === 'launched' ? `L${c.slip.id}` : c.slip.state}|${c.tiles.map((x) => `${x.kind}${x.unlock ? 1 : 0}${x.short > 0 ? 1 : 0}${x.shortBlocks > 0 ? 1 : 0}`).join(',')}|${said}|${fleetN}`;
    if (st === key) return;
    key = st;
    card.dataset.yard = k;
    title.replaceChildren(el('span', { text: t('Shipyard') }));
    const foot = footRow(fleetN), at = body.scrollTop;
    body.replaceChildren(slipRow(c), el('div', { class: 'lc-yard-tiles', attrs: { 'data-ui': 'yard-tiles' } }, c.tiles.map((x) => tileOf(y, c, x))), ...(foot ? [foot] : []));
    body.scrollTop = at;
  };
  /**
   * (Sea 34) The card's foot: (Sea 34b) "Upgrade ships" (the newest ship's card on its Ship tab), "Your fleet (3)" (the
   * ship's card on Fleet) and "Shop" (her card's Shop, the newest ship).
   */
  const footRow = (n: number): HTMLElement | null => {
    const out: HTMLElement[] = [];
    if (o.upgrade && n > 0) {
      const b = el('button', { class: 'lc-yard-fleet-link', text: yardLines.line('yard.upgrade-ships'), attrs: { type: 'button', 'data-act': 'upgrade-ships' } });
      b.addEventListener('click', () => {
        api.close();
        o.upgrade!();
      });
      out.push(b);
    }
    if (o.fleet) {
      const b = el('button', { class: 'lc-yard-fleet-link', text: n > 0 ? yardLines.line('yard.fleet-n', { n }) : dockLines.line('dock.your-fleet'), attrs: { type: 'button', 'data-act': 'fleet' } });
      b.addEventListener('click', () => {
        api.close();
        o.fleet!();
      });
      out.push(b);
    }
    if (o.shop) {
      const b = el('button', { class: 'lc-yard-fleet-link', text: shopLines.line('shop.tab'), attrs: { type: 'button', 'data-act': 'shop' } });
      b.addEventListener('click', () => {
        api.close();
        o.shop!();
      });
      out.push(b);
    }
    return out.length ? el('p', { class: 'lc-yard-fleet' }, out) : null;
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
    const W = sizeOf(root).w || window.innerWidth;
    const stands = sizeOf(card, () => open && place());
    const w = stands.w || 264, h = stands.h || 160;
    // Never over the tray, and at the helm clear of the Leave button and the hint line (./bounds.ts).
    const { ceiling, floor } = cardBandIn(root);
    let left: number, top: number;
    // (Sea 34) The yard's card beside the whole yard and its next part's squares, never over them: to the side with
    // room (the right first), else above or below it; only where none has room, as before.
    const rect = open?.startsWith('yard:') ? (o.source.yardRect?.(open.slice(5)) ?? null) : null;
    if (rect) {
      const gap = 18;
      const midY = (rect.y0 + rect.y1) / 2;
      const clampTop = (v: number): number => Math.min(Math.max(ceiling, v), floor - h);
      const fits = { right: rect.x1 + gap + w <= W - 10, left: rect.x0 - gap - w >= 10, above: rect.y0 - gap - h >= ceiling, below: rect.y1 + gap + h <= floor };
      if (fits.right || fits.left) {
        left = fits.right ? rect.x1 + gap : rect.x0 - gap - w;
        top = clampTop(midY - h / 2);
      } else if (fits.above || fits.below) {
        left = Math.min(Math.max(10, (rect.x0 + rect.x1) / 2 - w / 2), W - w - 10);
        top = fits.above ? rect.y0 - gap - h : rect.y1 + gap;
      } else {
        left = rect.x1 + gap + w <= W - 10 || W - rect.x1 > rect.x0 ? Math.min(rect.x1 + gap, W - w - 10) : Math.max(10, rect.x0 - gap - w);
        top = clampTop(midY - h / 2);
      }
      card.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
      return;
    }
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
    moment?.remove();
    moment = null;
    card.hidden = false;
    card.dataset.kind = what.startsWith('yard') ? 'yard' : 'ship';
    delete card.dataset.yard;
    delete card.dataset.ship;
    if (what.startsWith('yard:')) {
      watchSlips();
      fillYard(what.slice(5));
    }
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
      if (moment) {
        moment.remove();
        moment = null;
      }
      open = null;
      card.hidden = true;
      ghost.style.display = 'none';
      return true;
    },
    frame(map) {
      // (Sea 34) Her launches are noticed whether the card is open or not (a few times a second): the slip's row says
      // "Gull is launched" for a while after.
      if ((frames = (frames + 1) % 12) === 0) watchSlips();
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
