// The shipyard's menu and a ship's card (design 12; CONTRACTS Stage 4). Owner: Ships.
//
//   the shipyard's card   (Sea 34, Derek 2026-12-19: "restructure the boat buying menus and like the clicking on shipyard
//                         mechanic to be more intuitive and just better.") One left click on any part of the yard opens
//                         it, with an empty hand (src/life/lights/ships/yard-hover.ts); it stands beside the yard and its
//                         next part's pale squares, never over them; Esc closes it. Top to bottom:
//                         - its title, "Shipyard · level 2 of 5", and ✕;
//                         - the slip, always first: "The slip is free"; or the ship on it (her picture, her name, a bar
//                           filling and the seconds left, while the yard shows keel, ribs, planks, mast); or "Gull is
//                           launched" with "Take the helm" and "Her card". The card stays open after Build;
//                         - the ships, one grid of picture tiles, two a row: her hull drawn large, her name, her role in
//                           two words ("Fast scout"), Speed / Guns / Sight as three small bars, one price button. What
//                           the yard builds first, in colour; then what it cannot yet, faded with a lock and the one thing
//                           it needs ("Needs a small house at the yard", with "Show me"; further on, "Needs shipyard
//                           level 4"). Short of gold: the price shakes and says how much more ("62 more gold");
//                         - "Grow your shipyard": only its next step, what it opens, and "Show me";
//                         - at its foot, (Sea 34b) "Upgrade ships" (the newest ship's card on its Ship tab), "Your
//                           fleet (3)" (the ship's card on Fleet) and "Shop" (her card's Shop, on the newest ship).
//                         Before (Sea 22–28): two rows of ships, then a five-step ladder that named the ships again, and
//                         the card turned into one line once a ship was on the slip.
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
//   │ Shipyard · level 2 of 5    ✕ │
//   │ [⛵] Gull · Skiff            │
//   │ ▮▮▮▮▮▮▯▯▯  ribs going up · 9 s │
//   │ ┌──────────┐ ┌──────────┐    │
//   │ │   ⛵      │ │   ⛵      │    │
//   │ │ Skiff    │ │ Cog      │    │
//   │ │Fast scout│ │ Trader   │    │
//   │ │ ▬ ▬ ▬    │ │ ▬ ▬ ▬    │    │
//   │ │ [● 150]  │ │ [● 400]  │    │
//   │ └──────────┘ └──────────┘    │
//   │ GROW YOUR SHIPYARD           │
//   │ The slip run out to six…     │
//   │ [Show me]                    │
//   │ Your fleet (3)          Shop │
//   └──────────────────────────────┘

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { PART_OF, partsOf, TOP_TIER, type YardPart } from '@/empire/lights/sea/yard';
import { guardedBy } from '@/empire/lights/home/realm';
import { shipBlocks } from '@/empire/lights/sea/tuning';
import { isGift } from '@/empire/lights/sea/gifts';
import giftLines from '@/life/lights/fighting/wonder-gifts/gifts.lines';
import { blockIcon } from './block-icon';
import { isBoat } from '@/empire/lights/sea/boats';
import { buildStageOf, CRAFT, LAMP, quickOf, SHIP_KINDS, SHIP_WAR, SHIPS, YARD_KINDS, type BuildStage } from '@/empire/lights/tuning';
import { herName } from '@/life/lights/ships/names';
import { t } from '@/i18n';
import { el, iconButton } from '../dom';
import { boatBars, boatFor, boatName, boatRole, boatyardCardOf, boatyardTitle, growTitle, turningWord } from './boatyard/card';
import { BOAT_ART } from './boatyard/art';
import { cardBandIn } from './bounds';
import { COIN } from './count';
import { LOCK } from './gear-icons';
import { attr } from '@/life/page';
import type { Boatyard } from '@/empire/lights-api';
import type { Empire, Ship, ShipKind, TownState, Yard } from './api';
import './shipyard.css';
import dockLines from './dock.lines';
import shopLines from '@/life/lights/sea/shop/shop.lines';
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
  // (Fighting 31) The wonders' ships: the bell in its open crown amidships; the little isle on its chain; the tree for a mast.
  bellship:
    `<path d="M1 21.5c6 1.3 24 1.3 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M3 14h26l-3.4 6.5H6.4z" fill="#3f7f87" ${INK}/><path d="M3 14h26l-1 2H4z" fill="#efe6d2" ${INK}/>` +
    `<path d="M25 14V4M7 14V5" fill="none" ${INK}/><path d="M21.8 5h6c.4 2 .4 4 0 6h-6c-.4-2-.4-4 0-6zM4 6.5h5.6l-1 5H4z" fill="${CLOTH}" ${INK}/>` +
    `<path d="M12 14V8.5M19 14V8.5M12 8.5c.4-3 2-4.6 3.5-5.4 1.5.8 3.1 2.4 3.5 5.4" fill="none" stroke="#7fae93" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M15.5 3.1V.9M14.6 1.7h1.8" fill="none" stroke="${OCHRE}" stroke-width="1.2"/><path d="M13 12.6c1-.8.7-4 2.5-4s1.5 3.2 2.5 4z" fill="${OCHRE}" ${INK}/>`,
  isleship:
    `<path d="M1 21.6c6 1.2 24 1.2 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M3 15.5c8 1.2 17 1 26-1.2l-3.6 6.2H6z" fill="#fbf6ea" ${INK}/><path d="M3.4 16.2c8 1.2 16.5 1 24.8-1" fill="none" stroke="#6fb4e0" stroke-width="1.7"/>` +
    `<path d="M7.5 15.5V4" fill="none" ${INK}/><path d="M8 4.5c3 2.5 3.8 6 3.5 9.5H8z" fill="#6fb4e0" ${INK}/>` +
    `<path d="M18 15.2l2-5.6" fill="none" ${INK} stroke-dasharray="1.5 1.3"/><circle cx="17.8" cy="15" r="1.7" fill="${OCHRE}" ${INK}/>` +
    `<path d="M15.5 6.2h10.5c-1 2.2-3 4-5.2 4.6-2.3-.6-4.3-2.4-5.3-4.6z" fill="#b7aca0" ${INK}/><path d="M15.3 6.2c1-1.8 9.8-1.8 10.8 0z" fill="#8fc46a" ${INK}/>` +
    `<circle cx="22.8" cy="3.2" r="1.9" fill="#6fa24d" ${INK}/><path d="M17.2 5.2V3.4l1.4-1.2L20 3.4v1.8z" fill="#e47a66" ${INK}/>`,
  greenship:
    `<path d="M1 21.5c6 1.3 24 1.3 30 0" fill="none" ${INK} opacity=".45"/>` +
    `<path d="M3 14c8 1.5 17 1.5 25-.5l-3 7H7z" fill="#94704f" ${INK}/><path d="M28 13.5c2.2-1 2.4-3.6.6-3.9-1.2-.2-1.7 1.1-.8 1.7" fill="none" stroke="#ab8560" stroke-width="1.7" stroke-linecap="round"/>` +
    `<path d="M4.5 16.8c7 1.6 15 1.2 21.5-.8" fill="none" stroke="#6e523c" stroke-width="1.2"/><path d="M14 14V6M23 14V6.5" fill="none" stroke="#6e523c" stroke-width="2"/>` +
    `<path d="M19.8 7c2.4-.8 4.6-.6 6 .4.2 2-.6 4-2.8 5.3-2.3-1-3.4-3.2-3.2-5.7z" fill="#9cc765" ${INK}/>` +
    `<path d="M8.3 7.4c-1.7-1.6-.6-3.9 1.3-3.9C10 1.3 13 .5 14.5 2c2-1 4.6.3 4.5 2.4 1.7.9 1.2 3.4-.7 3.6-2.7 1.5-7.3 1.5-10-.6z" fill="#6fa24d" ${INK}/>` +
    `<path d="M11 5.2h.1M14.6 4.2h.1M16.8 6h.1M13 7h.1" fill="none" stroke="#f3a9c0" stroke-width="1.9" stroke-linecap="round"/>`,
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
  if (isBoat(kind)) return boatName(kind);
  if (isGift(kind)) return giftLines.line(`gift.${kind}`);
  if (kind === 'ironclad') return yardLines.line('yard.ironclad');
  return kind === 'skiff' ? t('Skiff') : kind === 'cog' ? t('Cog') : kind === 'galleon' ? t('Galleon') : kind === 'pathfinder' ? t('Pathfinder') : t('Frigate');
}

/** What each ship is for, in one line. */
export function shipFor(kind: ShipKind): string {
  if (isBoat(kind)) return boatFor(kind);
  if (isGift(kind)) return giftLines.line(`gift.for-${kind}`);
  if (kind === 'ironclad') return yardLines.line('yard.for-ironclad');
  if (kind === 'pathfinder') return t('Sails far into the dark');
  if (kind === 'frigate') return t('Built to fight');
  return kind === 'skiff' ? t('Scouts near home') : kind === 'cog' ? t('Trades with a friendly town') : t('Long trade and war');
}

/**
 * (Sea 22) Her three bars, 0–1: Speed (her top speed, the fastest's full), Guns (her guns a minute: how many, and how
 * soon they are loaded again, the best's full) and Sight (her lamp's reach, the longest's full).
 * (Sea 40) `among`: the ships the yard offers (the ironclad is no measure before she can be built).
 */
export function shipBars(kind: ShipKind, among: readonly ShipKind[] = SHIP_KINDS): { speed: number; guns: number; sight: number } {
  const fire = (k: ShipKind): number => (SHIP_WAR.guns[k] ?? 0) / quickOf(k);
  const most = (f: (k: ShipKind) => number): number => Math.max(...among.map(f));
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

/** The level a yard's part brings it to. */
const levelOf = (part: YardPart): number => partsOf(true).indexOf(part) + 1;
/** The ship a yard's next part opens. */
const opens = (part: YardPart): ShipKind | null => SHIP_KINDS.find((k) => SHIPS[k].slip === levelOf(part)) ?? null;

/** (Sea 24; Home 30) How many more Docks or Houses make a yard's next tier, wherever they join it, and the ship it opens; null at the top. */
export function nextLine(y: Pick<Yard, 'grow'>): string | null {
  const g = y.grow, ship = g ? opens(g.part) : null;
  if (!g || !ship || g.part === 'slip') return null;
  const { piece, storeys } = PART_OF[g.part];
  return yardLines.line(`yard.more-${piece}`, { n: g.more ?? g.cols.length * storeys, ship: shipName(ship) });
}

/**
 * (Home 30) What a yard says as `n` of a piece are held where they would join it at (x, z): what it becomes, or how many
 * more make it that. Null: they join no yard, or are not what its next part is of.
 */
export function becomesLine(yards: readonly Pick<Yard, 'grow' | 'pieces'>[], piece: string, x: number, z: number, n = 1): string | null {
  for (const y of yards) {
    const g = y.grow, ship = g ? opens(g.part) : null;
    if (!g || !ship || g.part === 'slip' || PART_OF[g.part].piece !== piece || g.more === undefined) continue;
    const beside = (c: { x: number; z: number }): boolean => Math.abs(c.x - x) + Math.abs(c.z - z) <= 1;
    if (!y.pieces?.some((p) => p.cols.some(beside)) && !g.onto?.some(beside)) continue;
    const k = g.more - n, level = levelOf(g.part);
    return k > 0 ? yardLines.line('yard.becomes-more', { k, n: level, ship: shipName(ship) }) : yardLines.line('yard.becomes', { n: level, ship: shipName(ship) });
  }
  return null;
}

/** (Sea 28) One step of the yard's ladder: its tier, the part built onto the yard for it, the ship it opens, and whether it stands. */
export interface Rung {
  tier: number;
  part: YardPart;
  ship: ShipKind | null;
  state: 'done' | 'next' | 'later';
}

/** (Sea 28) The yard's tiers as a ladder (Sea 40: a sixth once the Iron City is hers): those it stands at ticked, the next to build, the rest after it. */
export function ladderOf(y: Pick<Yard, 'slip' | 'tier' | 'top'>): Rung[] {
  const tier = y.tier ?? y.slip;
  return partsOf((y.top ?? TOP_TIER) > TOP_TIER).map((part, i) => ({
    tier: i + 1,
    part,
    ship: YARD_KINDS.find((k) => SHIPS[k].slip === i + 1) ?? null,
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

/** (Sea 34) A ship of hers by her name (src/life/lights/ships/names.ts): the same on every card and plate. */
export { herName } from '@/life/lights/ships/names';

/** (Sea 34) What each ship is for, in two words, on her tile. */
export function shipRole(kind: ShipKind): string {
  if (isBoat(kind)) return boatRole(kind);
  if (isGift(kind)) return giftLines.line(`gift.role-${kind}`);
  return yardLines.line(`yard.role-${kind}` as 'yard.role-skiff');
}

/** (Sea 34) One ship's tile on the yard's card. */
export interface YardTile {
  kind: ShipKind;
  price: number;
  /** The yard builds her now. */
  can: boolean;
  /** Gold still wanted for her (0: enough). */
  short: number;
  /** (Sea 40) The Blocks she costs besides (0: none), and those still wanted. */
  blocks: number;
  shortBlocks: number;
  /** What the yard needs for her, in plain words (null: it builds her). */
  need: string | null;
  /** Her need is the yard's next part: "Show me" beside it. */
  show: boolean;
}

/** (Sea 34) The yard's card, row by row: its level, the slip, the ships' tiles, the next step to grow it. */
export interface YardCard {
  level: number;
  /** (Sea 40) The level it can grow to: 5, or 6 once the Iron City is hers. */
  of: number;
  slip: { state: 'free' } | { state: 'building'; id: number; kind: ShipKind; progress: number } | { state: 'launched'; id: number; kind: ShipKind };
  tiles: YardTile[];
  /** The next step: what it is and opens (null at the top), whether "Show me" can frame its squares, the top reached. */
  grow: { said: string | null; show: boolean; top: boolean };
}

/**
 * (Sea 34) The yard's card from the rules' yard, her gold, her ships and the ship launched from it lately (or null).
 * The tiles: what the yard builds, in the order of the tier each needs, then what it cannot build yet, the same order.
 */
export function yardCardOf(y: Pick<Yard, 'slip' | 'tier' | 'top' | 'offers' | 'grow' | 'building'>, gold: number, ships: readonly Pick<Ship, 'id' | 'kind' | 'state' | 'progress'>[], launched: number | null, blocks = Infinity): YardCard {
  const level = y.tier ?? y.slip;
  const on = y.building !== null ? ships.find((x) => x.id === y.building) : undefined;
  const out = launched !== null ? ships.find((x) => x.id === launched && x.state !== 'building') : undefined;
  const slip: YardCard['slip'] = on ? { state: 'building', id: on.id, kind: on.kind, progress: on.progress } : out ? { state: 'launched', id: out.id, kind: out.kind } : { state: 'free' };
  const g = y.grow ?? null;
  const showable = !!g && g.cols.length > 0 && !g.cramped;
  const tiles = y.offers
    .map((x) => {
      const need = slipFor(x.kind);
      const can = level >= need;
      const next = need === level + 1;
      const why = can ? null : next && level === 0 ? yardLines.line('yard.why-slip') : yardLines.line('yard.why-level', { n: need });
      return { kind: x.kind, price: x.price, can, short: Math.max(0, x.price - gold), blocks: x.blocks ?? 0, shortBlocks: Math.max(0, (x.blocks ?? 0) - blocks), need: why, show: !can && next && showable, tier: need };
    })
    .sort((a, b) => Number(b.can) - Number(a.can) || a.tier - b.tier || a.price - b.price)
    .map(({ tier: _tier, ...tile }) => tile);
  const of = y.top ?? TOP_TIER;
  const top = level >= of;
  return { level, of, slip, tiles, grow: { said: top ? yardLines.line('yard.top') : nextSaid(y), show: !top && showable, top } };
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
  /** Something was done (analytics). */
  track?(event: string, props: Record<string, string | number>): void;
  /** (Slice 05) "Your fleet" under the yard's ships: the dock card on Fleet. Absent: no link. */
  fleet?(): void;
  /**
   * (Sea 28) "Show me" on the ladder's next step: the guide's note and hand on the yard's next part, the view brought
   * to its pale squares (src/ui/lights/index.ts `showYard`). False: nothing shown. Absent: no button.
   */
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
  let frames = 0;

  const shake = (b: HTMLElement): void => {
    b.classList.remove('lc-shake');
    void b.offsetWidth;
    b.classList.add('lc-shake');
  };
  /** Her shipyards and (Sea 43) her Boatyards: one card for both. */
  const allYards = (): readonly (Yard | Boatyard)[] => [...o.empire().yards(), ...(o.empire().boatyards?.() ?? [])];
  const yardOf = (k: string): Yard | Boatyard | null => allYards().find((y) => y.key === k) ?? null;
  const shipOf = (id: number): Ship | null => o.empire().ships().find((s) => s.id === id) ?? null;
  /** The slip as the yard is drawn (its ways' cells), else the rules' count. */
  const slipOf = (y: Yard): number => o.source.slip?.(y.key) ?? y.slip;
  const townName = (id: string): string => o.source.towns.find((x) => x.id === id)?.name ?? id;

  /** The middle of the ghost's squares on screen (x), or null: none drawn. */
  let ghostMid: number | null = null;
  const ghostX = (): number | null => ghostMid;
  const drawGhost = (): void => {
    const y = open?.startsWith('yard:') ? yardOf(open.slice(5)) : null;
    // (Sea 34) Also while a ship is on the slip: the yard may grow meanwhile.
    // (Home 30) Only till it has grown once: any shape does, and "Show me" still marks a place.
    const g = y && slipOf(y) < 2 ? (y.grow ?? null) : null;
    if (!g || !g.cols.length) {
      ghostMid = null;
      return void (ghost.style.display = 'none');
    }
    const top = PART_OF[g.part].piece === 'house' ? g.y * CELL_H + 0.02 : SEA_Y + 0.02;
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
  /** (Sea 22) Her three plain bars, each with its word over it. */
  const barsOf = (kind: ShipKind, among: readonly ShipKind[]): HTMLElement => {
    const bar = (what: string, word: string, k: number): HTMLElement =>
      el('span', { class: 'lc-ship-bar', attrs: { 'data-bar': what } }, [el('span', { class: 'lc-ship-bar-word', text: word }), el('span', { class: 'lc-ship-bar-track' }, [el('span', { class: 'lc-ship-bar-fill', attrs: { style: `width:${Math.round(Math.max(0, Math.min(1, k)) * 100)}%` } })])]);
    if (isBoat(kind)) {
      const k = boatBars(kind, among);
      return el('p', { class: 'lc-ship-bars' }, [bar('speed', t('Speed'), k.speed), bar('turning', turningWord(), k.turning), bar('sight', t('Sight'), k.sight)]);
    }
    const b = shipBars(kind, among);
    return el('p', { class: 'lc-ship-bars' }, [bar('speed', t('Speed'), b.speed), bar('guns', t('Guns'), b.guns), bar('sight', t('Sight'), b.sight)]);
  };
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
  /** (Sea 34) One ship's tile: her hull large, her name and role, her three bars, her price; or faded, locked, with her need. */
  const tileOf = (y: Yard, c: YardCard, tile: YardTile): HTMLElement => {
    const pic = el('span', { class: 'lc-yard-tile-pic', html: shipPicture(tile.kind) + (tile.can ? '' : LOCK) });
    const name = el('span', { class: 'lc-ship-name lc-yard-tile-name', text: shipName(tile.kind) });
    const role = el('span', { class: 'lc-yard-tile-role', attrs: { title: shipFor(tile.kind) }, text: shipRole(tile.kind) });
    const parts: HTMLElement[] = [pic, name, role];
    if (tile.can) {
      parts.push(barsOf(tile.kind, c.tiles.map((x) => x.kind)));
      const said = shortSaid && shortSaid.kind === tile.kind && now() < shortSaid.until && (tile.short > 0 || tile.shortBlocks > 0);
      const cost = el('span', { class: 'lc-dock-cost lc-ship-price', attrs: { 'data-ui': `price-${tile.kind}` } }, said ? [el('span', { text: tile.short > 0 ? yardLines.line('yard.more-gold', { gold: tile.short.toLocaleString() }) : yardLines.line('yard.more-blocks', { n: tile.shortBlocks.toLocaleString() }) })] : [
        el('span', { class: 'lc-dock-ico', html: COIN }),
        el('span', { text: tile.price.toLocaleString() }),
        ...(tile.blocks > 0 ? [el('span', { class: 'lc-dock-ico lc-yard-tile-blocks', html: blockIcon('lc-dock-block') }), el('span', { text: tile.blocks.toLocaleString() })] : []),
      ]);
      const busy = c.slip.state === 'building';
      const b = el('button', { class: `lc-text-btn lc-ship-build lc-yard-tile-buy${said ? ' lc-yard-tile-short' : tile.blocks > 0 ? ' lc-yard-tile-both' : ''}`, attrs: { type: 'button', 'data-ui': `build-${tile.kind}`, 'aria-label': `${t('Build')}: ${shipName(tile.kind)} · ${tile.blocks > 0 ? dockLines.line('dock.price', { gold: tile.price, blocks: tile.blocks }) : t('{gold} gold', { gold: tile.price.toLocaleString() })}`, ...(tile.short > 0 || tile.shortBlocks > 0 || busy ? { 'aria-disabled': 'true' } : {}) } }, [cost]);
      b.addEventListener('click', (ev) => build(y.key, tile.kind, tile.price, cost, ev));
      parts.push(b);
    } else {
      parts.push(el('span', { class: 'lc-ship-why lc-yard-tile-need', attrs: { 'data-ui': `why-${tile.kind}` }, text: tile.need ?? '' }));
      if (tile.show && o.showMe) {
        const sm = el('button', { class: 'lc-yard-fleet-link lc-yard-tile-show', text: yardLines.line('yard.show'), attrs: { type: 'button', 'data-act': 'show-yard', 'data-for': tile.kind } });
        sm.addEventListener('click', () => {
          if (o.showMe!()) api.close();
        });
        parts.push(sm);
      }
    }
    return el('div', { class: `lc-yard-tile${tile.can ? '' : ' lc-yard-tile-locked'}`, attrs: { 'data-offer': tile.kind, 'data-can': String(tile.can) } }, parts);
  };
  const build = (yardKey: string, kind: ShipKind, gold: number, price: HTMLElement, ev: MouseEvent): void => {
    const e = o.empire();
    const y = yardOf(yardKey);
    if (y && y.building !== null) {
      shake(price);
      return o.say(yardLines.line('yard.busy'), ev.clientX, ev.clientY);
    }
    if (e.gold < gold || e.blocks < shipBlocks(kind)) {
      // (Sea 34) The price shakes and says how much more, for a moment; the gold count shakes too.
      shortSaid = { kind, until: now() + 1800 };
      key = '';
      fillYard(yardKey);
      shake(card.querySelector<HTMLElement>(`[data-ui="price-${kind}"]`) ?? price);
      if (e.gold < gold) o.short?.();
      return;
    }
    if (!e.buildShip(yardKey, kind)) {
      shake(price);
      return;
    }
    o.track?.('empire_ship_ordered', { kind, gold });
    // (Sea 34) The card stays open: the slip's bar fills as she grows.
    watchSlips();
    key = '';
    fillYard(yardKey);
  };
  const fillYard = (k: string): void => {
    const y = yardOf(k);
    if (!y) return void api.close();
    const e = o.empire();
    const c = 'house' in y ? boatyardCardOf(y, e.gold, e.ships(), launchedOf(k), e.blocks) : yardCardOf({ ...y, slip: slipOf(y), tier: slipOf(y) }, e.gold, e.ships(), launchedOf(k), e.blocks);
    // (The slip's bar moves every frame, the card is written again only when what it says changes.)
    if (c.slip.state === 'building' && slipFill) slipFill.style.width = `${(Math.max(0, Math.min(1, c.slip.progress)) * 100).toFixed(1)}%`;
    const said = shortSaid && now() < shortSaid.until ? shortSaid.kind : '';
    const fleetN = o.fleetSize?.() ?? 0;
    const st = `y|${k}|${c.level}|${c.slip.state === 'building' ? `${c.slip.id}:${slipLine(c.slip.kind, c.slip.progress)}` : c.slip.state === 'launched' ? `L${c.slip.id}` : '-'}|${c.tiles.map((x) => `${x.kind}${x.can ? 1 : 0}${x.short > 0 ? 1 : 0}${x.shortBlocks > 0 ? 1 : 0}${x.show ? 1 : 0}`).join(',')}|${said}|${y.grow?.part ?? ''}|${y.grow?.more ?? 0}|${y.grow?.cramped ? 1 : 0}|${'house' in y ? y.onto.length : ''}|${fleetN}`;
    if (st === key) return;
    key = st;
    card.dataset.yard = k;
    title.replaceChildren(el('span', { text: 'house' in y ? boatyardTitle(c) : yardLines.line('yard.level', { n: c.level, of: c.of }) }));
    const rows: HTMLElement[] = [slipRow(c)];
    rows.push(el('div', { class: 'lc-yard-tiles', attrs: { 'data-ui': 'yard-tiles' } }, c.tiles.map((x) => tileOf(y, c, x))));
    rows.push(...growRows(y, c));
    const foot = footRow(fleetN);
    if (foot) rows.push(foot);
    body.replaceChildren(...rows);
  };
  /** (Sea 34) "Grow your shipyard": only its next step, what it opens, and "Show me"; at the top, that it is whole. */
  const growRows = (y: Yard, c: YardCard): HTMLElement[] => {
    const box: HTMLElement[] = [];
    if (!c.grow.top) box.push(el('p', { class: 'lc-ship-row', attrs: { 'data-row': 'grow' }, text: 'house' in y ? growTitle() : yardLines.line(y.grow?.part === 'works' ? 'yard.works' : 'yard.grow') }));
    if (c.grow.said) box.push(el('p', { class: 'lc-deal-line lc-yard-next', attrs: { 'data-ui': 'yard-next', 'data-part': c.grow.top ? 'top' : (y.grow?.part ?? '') }, text: c.grow.said }));
    // ("Show me", and beside it, when its usual place is taken, that its squares are beside the yard where it fits.)
    if (o.showMe && c.grow.show) {
      const b = el('button', { class: 'lc-text-btn lc-yard-show', text: yardLines.line('yard.show'), attrs: { type: 'button', 'data-act': 'show-yard' } });
      b.addEventListener('click', () => {
        if (o.showMe!()) api.close();
      });
      box.push(el('div', { class: 'lc-find-acts lc-yard-acts' }, [b]));
    }
    return box.length ? [el('div', { class: 'lc-yard-grow', attrs: { 'data-ui': 'yard-grow' } }, box)] : [];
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
