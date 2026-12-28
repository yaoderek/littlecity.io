// The ship's card (Sea 29; Slice 05's dock card): one ship's own management, her equipment's Shop, and her fleet.
// Owner: Sea.
//
// Derek, 2026-12-16: "Shipyards should be only for building boats; upgrading boats should be done from clicking on a
// boat … it would pull up its attributes and then you can upgrade all of them … Individual boat management should be
// its own thing." "Upgrades should be very obvious, clear and satisfying, really intuitive."
//
//   hover      in the builder's view, a ship of hers under the pointer glows (src/life/lights/fighting/fleet/
//              pier-helm.ts) and a small card of her stats stands beside her: her name and kind, her hull, speed, guns
//              and lamp as plain bars, what is fitted to her, and how to act ("Click: take the helm · Right-click: her
//              card"). A left click still takes her helm (Sea 27).
//   right-click  on her (or the hover card's button): this card, on her. The dock no longer opens a card.
//
// The card, in the shipyard's card's manner and sizes (./shipyard.ts: the same frame, fonts and buttons, never bigger).
// Three tabs in its title:
//
//   Ship   her hull drawn, her name and kind; Hull, Guns and Sails, each three pips and one button with the next
//          level's price in gold AND blocks (src/empire/lights/sea/upgrades.ts), and under each her number now as a plain
//          bar with what the next level makes it ("8 hits → 10"); her Lamp's bar; then her Equipment: her slots (by kind:
//          a skiff 1, a cog 2, a frigate 3, a galleon 4), each with what is fitted and "Take off", and the pieces in her
//          store with "Fit". Short of gold or blocks: that part of the price shakes, and the count it is short of. An
//          upgrade bought is Slice 05b's moment on her (src/life/lights/ships/dress.ts); a piece fitted has its own
//          (it arrives on her deck with the same sawdust and pop), and a short line floats over her mast.
//   Shop   every item (src/empire/lights/sea/gear.ts) in a row: its picture, its name, what it does in a few words, and
//          one button, "Unlock" with its unlock price (once; the item's picture pops and "New in the Shop" floats up)
//          or "Buy" with a piece's price. Bought from her card, the piece goes straight onto her when it fits (her slot
//          free, her kind), else into the store.
//   Fleet  every ship of hers, one row each: her hull, her name, where she is, her three upgrades as pips, and "Take
//          the helm" and "Upgrade" (the Ship tab on her). (Sea 34b) Every button that opens her card says "Upgrade"
//          (it said "Her card": Derek could not find where ships are upgraded).
//
//   ┌──────────────────────────────┐
//   │ Ship  Shop  Fleet          ✕ │
//   │ [⛵] Gull  Cog                │
//   │ Hull   ●●○   [● 600  ▣ 30]   │
//   │   ▮▮▮▮▮▯▯▯  10 hits → 12     │
//   │ Lamp   ▮▮▮▯▯▯▯▯              │
//   │ EQUIPMENT · 1 OF 2           │
//   │ [net] Fishing net   Take off │
//   │ [   ] Empty slot             │
//   └──────────────────────────────┘

import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { chartShare, DRAGON, fitsKind, GEAR, GEAR_FX, GEAR_GROUPS, GEAR_IDS, hasOwn, hasRare, hullShare, lampShare, LOOKS, OWNED, PATCHED, paceShare, reloadShare, SLOTS, SLOTTED, STOCKED, TRADERS, turnShare, USED, type GearId, type GearKind, type OwnId } from '@/empire/lights/sea/gear';
import { CRAFT, LAMP } from '@/empire/lights/sea/tuning';
import { levelsOf, paceWith, shipKey, UPGRADE, UPGRADE_TOP, upgradePrice, UPGRADES, type Levels, type Upgrade } from '@/empire/lights/sea/upgrades';
import { contentOf } from '@/empire/lights/shared/content';
import { t } from '@/i18n';
import type { DockKind, DockShip, DockWhere } from '@/life/lights/ships/dock';
import duelRules, { hullOf } from '@/life/lights/fighting/duel/duel.rules';
import crackerLines from '@/life/lights/sea/firecracker/firecracker.lines';
import { boatOf, hasTubes } from '@/empire/lights/sea/boats';
import gunRules from '@/life/lights/sea/acts/gun.rules';
import shopRules from '@/life/lights/sea/shop/shop.rules';
import shopLines from '@/life/lights/sea/shop/shop.lines';
import { el, iconButton } from '../dom';
import type { Empire } from './api';
import { blockIcon } from './block-icon';
import { cardBandIn } from './bounds';
import { COIN } from './count';
import { itemPace } from '@/empire/lights/sea/items';
import giftRules from '@/life/lights/fighting/wonder-gifts/wonder-gifts.rules';
import { giftRow } from './gifts';
import lines from './dock.lines';
import { goldText } from './words';
import fleetRules, { type FleetShipView } from '@/life/lights/fighting/fleet/fleet.rules';
import homewardRules from '@/life/lights/fighting/fleet/homeward.rules';
import { HAMMER, hullBar, wholeOf } from '@/life/lights/fighting/mends/hull-bar';
import { homeAct, homeState, homeWord } from '@/life/lights/fighting/fleet/home-acts';
import { askClose, unask } from '@/life/lights/ask/ask';
import { actTag, type How } from '@/life/lights/tag/tag';
import homeLines from '@/life/lights/fighting/fleet/homeward.lines';
import sellRules from '@/life/lights/ships/sell.rules';
import sellLines from './sell.lines';
import { shortText } from './short';
import moorLines from '@/life/lights/sea/moor/moor.lines';
import { DRAGON_CLOTH, DYED, PATCHED_CLOTH } from '@/parts/actors/ships/empire/canvas';
import { gearIcon, LOCK, rareIcon } from './gear-icons';
import { ownPicture } from '@/life/lights/towns/stall/art';
import stallLines from '@/life/lights/towns/stall/stall.lines';
import wreckLines from '@/life/lights/sea/wrecks/wrecks.lines';
import { touchLook } from './phone/look';
import { pairsFor, routeRow, routeRows, routesKey, sendButton, trades, type RoutesFrom } from './works/routes-tab';
import { guardedBy } from '@/empire/lights/home/realm';
import routeLines from './works/route.lines';
import { sizeOf } from '@/life/lights/boxes';
import { herName, shipName, shipPicture } from './shipyard';
import './shipyard.css';
import './dock.css';

/** (Platform 31) Shows or hides an element, writing the DOM only when that changes (most frames it does not). */
function setHidden(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) el.hidden = hidden;
}

/** (Look 04) Her wheel. */
const HELM_WHEEL =
  '<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="12.4" fill="#e2b27a"/><circle cx="24" cy="24" r="7.6" fill="#fffaf0"/>' +
  '<path d="M24 4.6 L24 43.4 M4.6 24.2 L43.4 23.8 M10.2 10.4 L37.8 37.6 M37.6 10.2 L10.4 37.8"/><circle cx="24" cy="24" r="3.4" fill="#d2573e"/></svg>';

export type ShipRef = 'first' | number;

/** What the shell hands the ship's card (src/app/main.ts, from src/life/lights/ships/start.ts). */
export interface DockSource {
  /** Her ships and where each one is, first boat first. */
  ships(): readonly DockShip[];
  /** Over her masthead, or null. */
  shipTop(ship: ShipRef): { x: number; y: number; z: number } | null;
  /** Take her helm (any kind, the first boat too). False: not now. */
  helm(ship: ShipRef): boolean;
  /** (Sea 29) The ship of hers glowing under the pointer in the builder's view, or null. */
  hovered?(): ShipRef | null;
  /** (Home 18) The world's towns, by name (the Trade tab's). */
  towns?: readonly { id: string; name: string }[];
}

export type DockTab = 'ship' | 'shop' | 'fleet' | 'trade';

export interface DockUi {
  readonly el: HTMLElement;
  /** What is open: `up:<ship>` (her Ship tab), `shop`, `fleet`, or null. */
  readonly open: string | null;
  /** The card on her Ship tab (`at`: where it was opened, it stands beside it; else beside her). */
  openShip(ship: ShipRef, at?: { x: number; y: number; z: number } | null): boolean;
  /** (Sea 29) The card on the Shop, for her (or the ship it was on, or none). */
  openShop(ship?: ShipRef | null, item?: string): boolean;
  /** The card on Fleet (`at`: as above; else where the card was, or under the count). */
  /** (Home 18) The card on Trade, for this ship (the Missions' trade route). */
  openTrade(ship: ShipRef): boolean;
  openFleet(at?: { x: number; y: number; z: number } | null): boolean;
  close(): boolean;
  /** (Home 31) The one button of the ship menu, in town and at the helm: opened on the tab it was last on (`ship`: whose, at her helm), or put away. */
  toggle(ship?: ShipRef | null): void;
  /** (Home 31) Opened by that button (or B): it stays up at a helm, where every other card closes. */
  readonly asked: boolean;
  /** (Sea 29) A right click on the town: her card on the ship glowing under the pointer. True: taken. */
  rightTap(): boolean;
  /** Once a frame (`map`: the view is the map: the card closes; `helm`: she is at a helm: the hover card goes). */
  frame(map: boolean, helm?: boolean): void;
  debug(): { open: string | null; tab: DockTab | null; rows: string[]; hover: string | null };
  dispose(): void;
}

const INK = 'stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
/** The first boat, 32 × 24: a small open hull, one mast, one square sail with its red band. */
const FIRST =
  `<path d="M3 21c4 1.2 22 1.2 26 0" fill="none" ${INK} opacity=".45"/>` +
  `<path d="M7 16.5h18l-2.6 3.8H9.6z" fill="#b8583e" ${INK}/><path d="M7.6 16.5h16.8" fill="none" stroke="#e8d7b4" stroke-width="1.2"/>` +
  `<path d="M16 16.5V3.5" fill="none" ${INK}/>` +
  `<path d="M10.8 5h10.4c.5 2.6.5 5.2 0 7.8H10.8c-.5-2.6-.5-5.2 0-7.8z" fill="#efe7d6" ${INK}/><path d="M10.6 10.6h10.8" fill="none" stroke="#c2523c" stroke-width="1.6"/>`;

/** Her picture for a card's row. */
export function dockPicture(kind: DockKind): string {
  return kind === 'first' ? `<svg class="lc-ship-pic" viewBox="0 0 32 24" aria-hidden="true" focusable="false">${FIRST}</svg>` : shipPicture(kind);
}

/** (Sea 54) One of the traders' own, among what is hers for every ship. */
const isOwn = (id: string): id is OwnId => (TRADERS as readonly string[]).includes(id);
const twoCloths = (c: { cloth: string; emblem: string }): string => `linear-gradient(90deg, ${c.cloth} 50%, ${c.emblem} 50%)`;

/** Her name: the first boat is the Hope; a shipyard ship a sea bird's name by her id (a number after the twelfth). */
export function dockName(ship: ShipRef): string {
  return ship === 'first' ? lines.line('dock.name-first') : herName(ship);
}

/** What she is: "Your first boat", or her kind's word. */
export function dockKindWord(kind: DockKind): string {
  return kind === 'first' ? lines.line('dock.first') : shipName(kind);
}

/**
 * Where she is, in words. (Sea 35) With her fleet's word for where she lies: "Moored at home", "Moored at a pier",
 * "With the fleet", "Lying at sea" (at the helm and on a route as before).
 */
export function whereWords(w: DockWhere, lies?: FleetShipView['lies']): string {
  if (w !== 'helm' && w !== 'route' && lies && lies !== 'helm') return moorLines.line(lies === 'home' ? 'moor.home' : lies === 'moored' ? 'moor.pier' : lies === 'with' ? 'moor.with' : 'moor.sea');
  return lines.line(w === 'helm' ? 'dock.at-helm' : w === 'following' ? 'dock.following' : w === 'route' ? 'dock.route' : w === 'dock' ? 'dock.at-dock' : 'dock.at-sea');
}

/** (Sea 29) An item's name and what it does. */
export const gearName = (id: GearId): string => shopLines.line(`shop.${id}` as 'shop.net');
export const gearWhat = (id: GearId): string => shopLines.line(`shop.${id}-what` as 'shop.net-what');

const UP_WORD: Record<Upgrade, 'dock.hull' | 'dock.guns' | 'dock.sails'> = { hull: 'dock.hull', guns: 'dock.guns', sails: 'dock.sails' };
const UP_WHAT: Record<Upgrade, 'dock.hull-what' | 'dock.guns-what' | 'dock.sails-what'> = { hull: 'dock.hull-what', guns: 'dock.guns-what', sails: 'dock.sails-what' };

/** (Fighting 44) What an upgrade is called on this ship: the Firecracker's guns are her rockets. */
const upWord = (kind: string, what: Upgrade): string => (what === 'guns' && hasTubes(kind) ? crackerLines.line('firecracker.rockets') : lines.line(UP_WORD[what]));

const KINDS = ['first', 'skiff', 'cog', 'pathfinder', 'frigate', 'galleon'] as const;
/**
 * (Sea 29) The bars' full lengths: the best of any kind, fully upgraded and fitted. (Sea 40: the ironclad counts only once
 * she has one, so until then nothing hints at a ship she cannot build and her galleon's bars still fill.)
 */
const mostOf = (kinds: readonly ('first' | DockKind)[], guns: number) => ({
  hull: Math.round((Math.max(...kinds.map((k) => hullOf(k))) + UPGRADE.hull * UPGRADE_TOP) * GEAR_FX.plating.hull),
  // (Fighting 23 §5: with copper and topsails.)
  speed: Math.max(...kinds.map((k) => CRAFT[k].top)) * paceWith({ hull: 0, guns: 0, sails: UPGRADE_TOP }) * GEAR_FX.copper * GEAR_FX.topsails.pace,
  guns: guns + UPGRADE.guns * UPGRADE_TOP,
  lamp: Math.max(...kinds.map((k) => LAMP[k])) * 1.5,
});
const MOST = mostOf(KINDS, 6), MOST_IRON = mostOf([...KINDS, 'ironclad'], 8);
const mostFor = (e: Empire): typeof MOST => (e.ships().some((s) => s.kind === 'ironclad') ? MOST_IRON : MOST);

/** (Sea 29) Her stats as the card and the hover card show them. */
export interface ShipStats {
  /** Hits she takes before she sinks, and hits left now. */
  hull: { left: number; of: number; next: number };
  /** Guns a side (0: none), her speed (columns a second at the helm), her lamp's reach. */
  guns: number;
  speed: number;
  /** (Fighting 33) The share of her pace a giant's item leaves her (1: none). */
  slowed: number;
  lamp: number;
  /** What is fitted to her, and her slots. */
  gear: readonly GearId[];
  slots: number;
}

const craftOf = (s: Pick<DockShip, 'ship' | 'kind'>): { kind: 'first' | DockKind; ship: number | null } => ({ kind: s.kind, ship: s.ship === 'first' ? null : s.ship });

/** (Sea 29) Her stats now, from the rules (the duel's hull, the gun's guns, her upgrades and her equipment). */
export function shipStats(e: Empire, s: Pick<DockShip, 'ship' | 'kind'>, l?: Levels): ShipStats {
  const lv = l ?? (e.upgrades?.(s.ship) as Levels | undefined) ?? levelsOf(null, null);
  const c = craftOf(s);
  const d = contentOf(e, duelRules), h = d?.hull(c as never);
  const sh0 = contentOf(e, shopRules)?.bag;
  const of = h?.of ?? hullShare(sh0, shipKey(s.ship), hullOf(s.kind) + UPGRADE.hull * lv.hull);
  const sh = contentOf(e, shopRules);
  const gear = sh?.on(s.ship) ?? [];
  // (Fighting 44) The Firecracker's are tubes.
  const guns = hasTubes(s.kind) ? (boatOf(s.kind)?.tubes?.rack ?? 0) + lv.guns : (contentOf(e, gunRules)?.guns(c as never) ?? 0);
  const slowed = itemPace(contentOf(e, giftRules)?.worn(s.ship) ?? null);
  return {
    hull: { left: Math.max(0, of - (h?.hits ?? 0)), of, next: d?.hullNext(c as never) ?? of + UPGRADE.hull },
    guns,
    speed: CRAFT[s.kind].top * paceWith(lv) * paceShare(sh?.bag, shipKey(s.ship)) * slowed,
    slowed,
    lamp: LAMP[s.kind] * lampShare(sh?.bag, shipKey(s.ship)),
    gear,
    slots: SLOTS[s.kind as GearKind] ?? 0,
  };
}

/**
 * (Fighting 23 §5) What her fittings do to a bar, said beside it ("+15%"), with the fittings' names as its title:
 * Speed (copper, topsails, plating; and turning: rudder, topsails), Hull (plating), Guns (swivel guns' reload), Lamp
 * (the spyglass's chart). Null: nothing fitted changes it.
 */
export function gearNotes(gear: readonly GearId[], what: 'sails' | 'hull' | 'guns' | 'lamp'): { text: string; title: string } | null {
  const bag = { on: { x: [...gear] } };
  const pct = (k: number): string => `${k >= 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)}%`;
  const names = (ids: readonly GearId[]): string => ids.filter((id) => gear.includes(id)).map(gearName).join(', ');
  if (what === 'sails') {
    const p = paceShare(bag, 'x'), t = turnShare(bag, 'x');
    const parts = [...(Math.abs(p - 1) > 1e-6 ? [pct(p)] : []), ...(Math.abs(t - 1) > 1e-6 ? [`↻ ${pct(t)}`] : [])];
    return parts.length ? { text: parts.join(' '), title: names(['copper', 'topsails', 'plating', 'rudder']) } : null;
  }
  if (what === 'hull') return gear.includes('plating') ? { text: pct(GEAR_FX.plating.hull), title: names(['plating']) } : null;
  if (what === 'guns') return gear.includes('swivel') ? { text: `↺ ${pct(2 - reloadShare(bag, 'x'))}`, title: names(['swivel']) } : null;
  const parts = [...(gear.includes('lamp') ? ['+50%'] : []), ...(gear.includes('spyglass') ? [`◎ ×${chartShare(bag, 'x')}`] : [])];
  return parts.length ? { text: parts.join(' '), title: names(['lamp', 'spyglass']) } : null;
}

/** Three pips, `n` of them filled (the town card's pips). */
function pips(n: number, what: string): HTMLElement {
  const p = el('span', { class: 'lc-town-pips lc-dock-pips', attrs: { 'data-pips': what, 'data-level': String(n) } });
  for (let i = 0; i < UPGRADE_TOP; i++) p.append(el('i', { class: i < n ? 'lc-pip-on' : '' }));
  return p;
}

/** A plain bar: `v` of `most`, with a lighter stretch to `next` (what the next level makes it). */
function bar(v: number, most: number, next?: number): HTMLElement {
  const fill = el('span', { class: 'lc-ship-bar-fill', attrs: { style: `width:${Math.round(Math.min(1, v / most) * 100)}%` } });
  const track = el('span', { class: 'lc-ship-bar-track lc-dock-bar' }, [fill]);
  if (next !== undefined && next > v) track.append(el('span', { class: 'lc-dock-bar-next', attrs: { style: `left:${Math.round(Math.min(1, v / most) * 100)}%;width:${Math.round(Math.min(1, (next - v) / most) * 100)}%` } }));
  return track;
}

export function createDockUi(o: {
  empire: () => Empire;
  source: DockSource;
  worldToScreen(p: Vec3): readonly [number, number];
  /** A short line by the pointer (the interface's). */
  say(line: string, x: number, y: number): void;
  /** Not enough gold: the gold count shakes; not enough blocks: the Blocks count shakes. */
  shortGold?(): void;
  shortBlocks?(): void;
  /** Something was done (analytics). */
  track?(event: string, props: Record<string, string | number>): void;
}): DockUi {
  const root = el('div', { class: 'lc-survivors lc-dock', attrs: { 'data-ui': 'dock-ui', 'data-ui-keep': '' } });
  const tab = (id: DockTab, word: string): HTMLButtonElement => el('button', { class: 'lc-dock-tab', text: word, attrs: { type: 'button', role: 'tab', 'data-tab': id } }) as HTMLButtonElement;
  const tabShip = tab('ship', lines.line('dock.ship'));
  const tabShop = tab('shop', shopLines.line('shop.tab'));
  const tabFleet = tab('fleet', lines.line('dock.fleet'));
  const tabTrade = tab('trade', routeLines.line('route.tab'));
  const title = el('strong', { class: 'lc-town-title lc-dock-tabs', attrs: { role: 'tablist' } }, [tabShip, tabShop, tabFleet, tabTrade]);
  const body = el('div', { class: 'lc-lights-card-body' });
  // (Look 04) On a phone her card's one act for a thumb, at its foot: her helm (a mouse clicks the ship for it).
  const helmFoot = el('button', { class: 'lc-text-btn lc-primary lc-sheet-foot', html: `${HELM_WHEEL}<span></span>`, attrs: { type: 'button', 'data-ui': 'dock-helm', hidden: '' } });
  helmFoot.querySelector('span')!.textContent = t('Take the helm');
  helmFoot.addEventListener('click', (ev) => {
    const s = on !== null ? find(on) : null;
    if (!s) return;
    if (o.source.helm(s.ship)) {
      o.track?.('empire_dock_helm', { kind: s.kind });
      return void api.close();
    }
    shake(helmFoot);
    o.say(whereWords(s.where, liesOf(s.ship)), ev.clientX, ev.clientY);
  });
  // (Home 31) Her gold and Blocks, at a helm only: the counts are put away there, and everything here has a price.
  const purseGold = el('span', {}), purseBlocks = el('span', {});
  const purse = el('p', { class: 'lc-dock-purse', attrs: { 'data-ui': 'dock-purse', hidden: '' } }, [el('span', { class: 'lc-dock-ico', html: COIN }), purseGold, el('span', { class: 'lc-dock-ico', html: blockIcon('lc-dock-block') }), purseBlocks]);
  const fillPurse = (helm: boolean): void => {
    setHidden(purse, !helm);
    if (!helm) return;
    const e = o.empire(), g = goldText(e.gold), b = goldText(e.blocks);
    if (purseGold.textContent !== g) purseGold.textContent = g;
    if (purseBlocks.textContent !== b) purseBlocks.textContent = b;
  };
  const card = el('div', { class: 'lc-card lc-welcome lc-lights-card lc-trade-card lc-yard-card lc-dock-card', attrs: { 'data-ui': 'dock-card', role: 'dialog', hidden: '' } }, [
    title,
    purse,
    body,
    helmFoot,
    iconButton('close', t('Close'), { class: 'lc-welcome-close', on: { click: () => api.close() } }),
  ]);
  // (Sea 29) The hover card: her stats beside her as the pointer rests on her.
  const hoverEl = el('div', { class: 'lc-card lc-ship-hover', attrs: { 'data-ui': 'ship-hover', hidden: '' } });
  root.append(card, hoverEl);
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && api.close()) e.stopPropagation();
  };
  window.addEventListener('keydown', onKey);

  let open: string | null = null;
  /** The ship the card is on (kept while Shop or Fleet shows, so the Ship tab goes back to her). */
  let on: ShipRef | null = null;
  /** Where the card stands: the point it was opened from, or null (beside her, or under the count). */
  let at: { x: number; y: number; z: number } | null = null;
  /**
   * The ship the card stands beside, and its height as it was opened. Both are the opening's alone: a tab, or a row's
   * button in the card, changes what it shows and never where it stands (Derek: "clicking fleet from shop moves the card").
   */
  let by: ShipRef | null = null;
  let stoodH = 0;
  let key = '';
  /** (Fighting 23) The slot whose choices are open under her slots: its ship, its index, what is in it (null: empty). */
  let picking: { ship: ShipRef; i: number; slot: GearId | null } | null = null;

  const shake = (b: HTMLElement): void => {
    b.classList.remove('lc-shake');
    void b.offsetWidth;
    b.classList.add('lc-shake');
  };
  const pop = (b: Element | null): void => {
    if (!b) return;
    b.classList.remove('lc-dock-pop');
    void (b as HTMLElement).offsetWidth;
    b.classList.add('lc-dock-pop');
  };
  const shipsNow = (): readonly DockShip[] => o.source.ships();
  const find = (ship: ShipRef): DockShip | null => shipsNow().find((s) => s.ship === ship) ?? null;
  const levels = (ship: ShipRef): Levels => {
    const e = o.empire();
    const l = e.upgrades?.(ship);
    return l ? { hull: l.hull, guns: l.guns, sails: l.sails } : levelsOf(null, shipKey(ship));
  };
  const shop = () => contentOf(o.empire(), shopRules);

  // ── the line over her mast (the unlock's words, src/ui/unlock.ts: same look and timing) ──
  let saying: { node: HTMLElement; ship: ShipRef } | null = null;
  const placeSaid = (): void => {
    if (!saying) return;
    const p = o.source.shipTop(saying.ship);
    if (!p) return void (saying.node.style.visibility = 'hidden');
    const [x, y] = o.worldToScreen([p.x, p.y, p.z]);
    const W = sizeOf(root).w || window.innerWidth;
    const { w, h } = sizeOf(saying.node);
    // (Over her masthead, clear of the "Take the helm" tag there.)
    const left = Math.min(Math.max(8, x - w / 2), Math.max(8, W - w - 8)), top = Math.max(8, y - h - 46);
    saying.node.style.visibility = '';
    saying.node.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };
  const sayOver = (ship: ShipRef, words: string, second: string | null, top = false): void => {
    saying?.node.remove();
    const node = el('div', { class: `lc-unlock lc-dock-said${top ? ' lc-dock-said-top' : ''}`, attrs: { 'data-ui': 'dock-said', 'aria-live': 'polite' } }, [
      el('strong', { text: words }),
      ...(second ? [el('span', { text: second })] : []),
    ]);
    const me = { node, ship };
    const gone = (): void => {
      node.remove();
      if (saying === me) saying = null;
    };
    node.addEventListener('animationend', gone);
    window.setTimeout(gone, 4200);
    saying = me;
    root.append(node);
    placeSaid();
  };

  // ── Ship ─────────────────────────────────────────────────────────────
  const buy = (ship: ShipRef, what: Upgrade, gold: HTMLElement, blocks: HTMLElement, ev: MouseEvent): void => {
    const e = o.empire();
    const before = levels(ship)[what];
    const why = e.upgrade?.(ship, what);
    if (why === 'gold') {
      shake(gold);
      o.shortGold?.();
      return o.say(shortText(e, upgradePrice(before)?.gold ?? 0), ev.clientX, ev.clientY);
    }
    if (why === 'blocks') {
      shake(blocks);
      o.shortBlocks?.();
      return o.say(lines.line('dock.short-blocks'), ev.clientX, ev.clientY);
    }
    // (Bought: her level is up. The empire's wrapper may not hand the rules' null back, so the level says it.)
    const level = levels(ship)[what];
    if (level <= before) return;
    o.track?.('empire_ship_upgraded', { what, level, kind: find(ship)?.kind ?? '' });
    key = '';
    fill();
    // (Slice 05b) The moment, on the card: the new pip fills with its own bounce (level 3: all three in a wave);
    // on her, the part arrives (src/life/lights/ships/dress.ts) and a short line floats up over her mast.
    const row = body.querySelectorAll<HTMLElement>(`[data-pips="${what}"] > i`);
    row.forEach((p, i) => {
      if (i === level - 1 || (level >= UPGRADE_TOP && i < level)) {
        p.classList.add('lc-pip-pop');
        p.style.animationDelay = `${level >= UPGRADE_TOP ? i * 0.09 : 0}s`;
      }
    });
    pop(body.querySelector(`[data-up="${what}"] .lc-dock-bar`));
    const n = what === 'guns' ? level * UPGRADE.guns : what === 'hull' ? level * UPGRADE.hull : Math.round(level * UPGRADE.sails * 100);
    sayOver(ship, lines.line(`dock.up-${what}` as 'dock.up-guns', { name: dockName(ship), n }), level >= UPGRADE_TOP ? lines.line('dock.up-top') : null, level >= UPGRADE_TOP);
  };
  /** (Sea 29) Her number for an upgrade now and at the next level, in words, and its bar. */
  const statLine = (s: DockShip, what: Upgrade, l: Levels, st: ShipStats): HTMLElement => {
    const next = l[what] < UPGRADE_TOP ? { ...l, [what]: l[what] + 1 } : null;
    let v: number, nv: number | undefined, words: string, most: number;
    const full = mostFor(o.empire());
    if (what === 'hull') {
      [v, most] = [st.hull.of, full.hull];
      nv = next ? st.hull.next : undefined;
      words = lines.line('dock.hits', { n: st.hull.of });
    } else if (what === 'guns') {
      [v, most] = [st.guns, full.guns];
      nv = next ? st.guns + UPGRADE.guns : undefined;
      words = hasTubes(s.kind) ? crackerLines.line('firecracker.tubes', { n: st.guns }) : st.guns > 0 ? lines.line('dock.a-side', { n: st.guns }) : lines.line('dock.no-guns');
    } else {
      [v, most] = [st.speed, full.speed];
      nv = next ? (st.speed * paceWith(next)) / paceWith(l) : undefined;
      words = `${Math.round(paceWith(l) * st.slowed * 100)}%`;
    }
    const fit = gearNotes(st.gear, what);
    const then = nv !== undefined ? (what === 'sails' ? `${Math.round(paceWith(next!) * st.slowed * 100)}%` : String(nv)) : null;
    return el('p', { class: 'lc-deal-line lc-dock-what lc-dock-stat', attrs: { title: hasTubes(s.kind) && what === 'guns' ? crackerLines.line('firecracker.tube-more') : lines.line(UP_WHAT[what]) } }, [
      bar(v, most, nv),
      el('span', { class: 'lc-dock-num', text: words }),
      ...(fit ? [el('span', { class: 'lc-dock-num lc-dock-lamp-on lc-dock-fit', attrs: { title: fit.title, 'data-ui': `fit-${what}` }, text: fit.text })] : []),
      ...(then ? [el('span', { class: 'lc-dock-then', text: lines.line('dock.then', { n: then }) })] : []),
    ]);
  };
  const upRow = (s: DockShip, what: Upgrade, l: Levels, st: ShipStats, gold: number, blocks: number): HTMLElement => {
    const ship = s.ship, level = l[what];
    const price = upgradePrice(level);
    const head = el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-dock-word', text: upWord(s.kind, what) }), pips(level, what)]);
    if (!price) head.append(el('span', { class: 'lc-dock-full', attrs: { 'data-ui': `full-${what}` }, text: lines.line('dock.full') }));
    else {
      const g = el('span', { class: `lc-dock-cost${gold < price.gold ? ' lc-dock-few' : ''}`, attrs: { 'data-cost': 'gold' } }, [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: price.gold.toLocaleString() })]);
      const b = el('span', { class: `lc-dock-cost${blocks < price.blocks ? ' lc-dock-few' : ''}`, attrs: { 'data-cost': 'blocks' } }, [el('span', { class: 'lc-dock-ico', html: blockIcon('lc-dock-block') }), el('span', { text: price.blocks.toLocaleString() })]);
      const short = gold < price.gold || blocks < price.blocks;
      const btn = el('button', {
        class: 'lc-text-btn lc-ship-build lc-dock-buy',
        attrs: { type: 'button', 'data-ui': `up-${what}`, 'aria-label': `${lines.line('dock.upgrade')}: ${upWord(s.kind, what)} · ${lines.line('dock.price', { gold: price.gold, blocks: price.blocks })}`, ...(short ? { 'aria-disabled': 'true' } : {}) },
      }, [g, b]);
      btn.addEventListener('click', (ev) => buy(ship, what, g, b, ev));
      head.append(btn);
    }
    return el('div', { class: 'lc-deal lc-dock-up', attrs: { 'data-up': what } }, [el('div', { class: 'lc-deal-words' }, [head, statLine(s, what, l, st)])]);
  };
  /** (Sea 29) Her lamp: a bar, no upgrade (the Shop's bright lamp lengthens it). */
  const lampRow = (st: ShipStats): HTMLElement =>
    el('div', { class: 'lc-deal lc-dock-up lc-dock-lamp', attrs: { 'data-up': 'lamp' } }, [
      el('div', { class: 'lc-deal-words' }, [
        el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-dock-word', text: lines.line('dock.lamp') }), bar(st.lamp, mostFor(o.empire()).lamp), ...((n) => (n ? [el('span', { class: 'lc-dock-num lc-dock-lamp-on', attrs: { title: n.title }, text: n.text })] : []))(gearNotes(st.gear, 'lamp'))]),
      ]),
    ]);

  // (Sea 29) Fitting and taking off: her slots and her store.
  const fitNow = (ship: ShipRef, id: GearId, btn: HTMLElement, ev: MouseEvent): void => {
    const why = shop()?.fit(id, ship);
    if (why) {
      shake(btn);
      return o.say(why === 'full' ? (id === 'spear' ? shopLines.line('shop.spears-full') : lines.line('dock.slots-full')) : why === 'kind' ? shopLines.line('shop.big-ships') : t('Not now'), ev.clientX, ev.clientY);
    }
    fitted(ship, id);
  };
  /** The moment a piece goes onto her: its slot pops, the line over her mast; the piece arrives on her deck (dress.ts). */
  const fitted = (ship: ShipRef, id: GearId): void => {
    o.track?.('empire_gear_fitted', { what: id, kind: find(ship)?.kind ?? '' });
    key = '';
    fill();
    pop(body.querySelector(`[data-slot="${id}"]`));
    sayOver(ship, shopLines.line(id === 'spear' ? 'shop.aboard-said' : 'shop.fitted', { name: dockName(ship) }), gearName(id));
  };
  const gearRows = (s: DockShip, st: ShipStats): HTMLElement[] => {
    const sh = shop();
    if (!sh || st.slots <= 0) return [];
    const out: HTMLElement[] = [el('p', { class: 'lc-ship-row lc-dock-gear-row', text: lines.line('dock.equipment', { n: st.gear.length, of: st.slots }) })];
    // (Fighting 23) How to fit: plainly, under the heading. Every slot is a button: its choices open under the slots.
    out.push(el('p', { class: 'lc-deal-line lc-dock-rule lc-dock-how', text: shopLines.line('shop.choose') }));
    const slots = el('div', { class: 'lc-dock-slots', attrs: { 'data-ui': 'dock-slots' } });
    const mine = picking && picking.ship === s.ship ? picking : null;
    for (let i = 0; i < st.slots; i++) {
      const id = st.gear[i] ?? null;
      const chosen = mine?.i === i;
      const open = (): void => {
        picking = chosen ? null : { ship: s.ship, i, slot: id };
        key = '';
        fill();
        // (The card scrolls: its choices brought into view under the slot.)
        body.querySelector('[data-ui="dock-picker"]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
      const kids: HTMLElement[] = [el('span', { class: 'lc-dock-slot-pic', html: id ? gearIcon(id) : '' }), el('span', { class: 'lc-dock-slot-name', text: id ? gearName(id) : lines.line('dock.empty') }), el('span', { class: 'lc-dock-slot-change', attrs: { title: shopLines.line(id ? 'shop.change' : 'shop.add') }, text: id ? (chosen ? '▴' : '▾') : shopLines.line('shop.add') })];
      if (id) {
        const off = el('button', { class: 'lc-dock-slot-off', text: lines.line('dock.off'), attrs: { type: 'button', 'data-act': `off-${id}` } });
        off.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (!sh.unfit(id, s.ship)) return;
          picking = null;
          key = '';
          fill();
        });
        kids.push(off);
      }
      const slot = el('div', { class: `lc-dock-slot lc-dock-slot-pick${id ? '' : ' lc-dock-slot-empty'}${chosen ? ' lc-dock-slot-chosen' : ''}`, attrs: { role: 'button', tabindex: '0', 'data-act': `pick-${i}`, ...(id ? { 'data-slot': id } : {}) } }, kids);
      slot.addEventListener('click', open);
      slots.append(slot);
    }
    out.push(slots);
    if (mine) out.push(picker(s, st, mine));
    // (Fighting 23) Kraken spears aboard her: a count, no slot.
    const spears = sh.spears(s.ship);
    if (spears > 0)
      out.push(el('div', { class: 'lc-dock-slots', attrs: { 'data-ui': 'dock-spears' } }, [el('div', { class: 'lc-dock-slot', attrs: { 'data-slot': 'spear' } }, [el('span', { class: 'lc-dock-slot-pic', html: gearIcon('spear') }), el('span', { class: 'lc-dock-slot-name', text: `${gearName('spear')} ×${spears}` })])]));
    // Her store: the pieces bought and not fitted that she may take.
    const store = GEAR_IDS.filter((id) => sh.stock(id) > 0 && !STOCKED.includes(id));
    if (store.length) {
      const list = el('div', { class: 'lc-dock-store', attrs: { 'data-ui': 'dock-store' } }, [el('span', { class: 'lc-dock-store-word', text: lines.line('dock.store') })]);
      for (const id of store) {
        const why = sh.fitWhy(id, s.ship);
        const b = el('button', { class: 'lc-dock-store-fit', attrs: { type: 'button', 'data-act': `fit-${id}`, title: gearName(id), ...(why ? { 'aria-disabled': 'true' } : {}) } }, [
          el('span', { class: 'lc-dock-slot-pic', html: gearIcon(id) }),
          el('span', { text: `${gearName(id)} ×${sh.stock(id)}` }),
          el('span', { class: 'lc-dock-store-act', text: lines.line('dock.fit') }),
        ]);
        b.addEventListener('click', (ev) => fitNow(s.ship, id, b, ev));
        list.append(b);
      }
      out.push(list);
    } else if (st.gear.length < st.slots) {
      const go = el('button', { class: 'lc-yard-fleet-link lc-dock-to-shop', text: lines.line('dock.to-shop'), attrs: { type: 'button', 'data-act': 'to-shop' } });
      go.addEventListener('click', () => showShop());
      out.push(el('p', { class: 'lc-yard-fleet lc-dock-shop-link' }, [go]));
    }
    return out;
  };
  /**
   * (Fighting 23) A slot's choices: every unlocked item that fits her and is not on her already, with what it does and
   * how it comes: "Fit" from her store, else its price (bought and fitted at once). In place of what was there, which
   * goes back to the store. Locked ones are in the Shop (a link at the foot).
   */
  const picker = (s: DockShip, st: ShipStats, p: { i: number; slot: GearId | null }): HTMLElement => {
    const sh = shop()!;
    const e = o.empire();
    const box = el('div', { class: 'lc-dock-picker', attrs: { 'data-ui': 'dock-picker' } });
    const ids = SLOTTED.filter((id) => sh.open(id) && fitsKind(id, s.kind as GearKind) && !st.gear.includes(id));
    for (const id of ids) {
      const stock = sh.stock(id);
      const act = stock > 0 ? el('span', { class: 'lc-dock-store-act', text: lines.line('dock.fit') }) : el('span', { class: 'lc-dock-cost', attrs: { 'data-cost': 'gold' } }, [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: GEAR[id].price.toLocaleString() })]);
      const short = stock <= 0 && e.gold < GEAR[id].price;
      const b = el('button', { class: 'lc-dock-pick', attrs: { type: 'button', 'data-act': `put-${id}`, ...(short ? { 'aria-disabled': 'true' } : {}) } }, [
        el('span', { class: 'lc-dock-slot-pic', html: gearIcon(id) }),
        el('span', { class: 'lc-dock-pick-words' }, [el('span', { class: 'lc-dock-pick-name', text: gearName(id) }), el('span', { class: 'lc-dock-pick-what', text: gearWhat(id) })]),
        act,
      ]);
      b.addEventListener('click', (ev) => {
        const r = sh.put(id, s.ship, p.slot);
        if (r.why === 'gold') {
          shake(b);
          o.shortGold?.();
          return o.say(shortText(e, GEAR[id].price), ev.clientX, ev.clientY);
        }
        if (r.why) {
          shake(b);
          return o.say(r.why === 'kind' ? shopLines.line('shop.big-ships') : t('Not now'), ev.clientX, ev.clientY);
        }
        o.track?.('empire_gear_put', { what: id, bought: r.bought ? 1 : 0, kind: s.kind });
        picking = null;
        fitted(s.ship, id);
      });
      box.append(b);
    }
    if (!ids.length) box.append(el('p', { class: 'lc-deal-line lc-dock-rule', text: shopLines.line('shop.none-unlocked') }));
    const go = el('button', { class: 'lc-yard-fleet-link lc-dock-to-shop', text: lines.line('dock.to-shop'), attrs: { type: 'button', 'data-act': 'to-shop' } });
    go.addEventListener('click', () => {
      picking = null;
      showShop();
    });
    box.append(el('p', { class: 'lc-yard-fleet lc-dock-shop-link' }, [go]));
    return box;
  };
  const fillShip = (ship: ShipRef): void => {
    const s = find(ship);
    if (!s) return void showFleet();
    const e = o.empire();
    const l = levels(ship);
    const st = shipStats(e, s, l);
    const sh = shop();
    const k = `u|${ship}|${s.kind}|${l.hull}${l.guns}${l.sails}|${st.hull.left}/${st.hull.of}|${st.guns}|${st.gear.join(',')}|${sh?.spears(ship) ?? 0}|${picking && picking.ship === ship ? `${picking.i}:${Math.floor(e.gold / 10)}` : '-'}|${GEAR_IDS.map((id) => sh?.stock(id) ?? 0).join('')}|${UPGRADES.map((w) => {
      const p = upgradePrice(l[w]);
      return p ? `${e.gold >= p.gold ? 1 : 0}${e.blocks >= p.blocks ? 1 : 0}` : '-';
    }).join('')}`;
    const goes = typeof ship === 'number' && e.realm && trades(s.kind) ? `|w${JSON.stringify(e.realm.routes().filter((x) => x.ship === ship).map((x) => [x.from, x.to, x.pays, x.robbed > 0]))}${s.where === 'helm'}${JSON.stringify(pairsFor(e, ship)[0] ?? e.realm.harbours().length)}` : '';
    // (A ship she sails herself, or a guard beside a trader, is not to be sent.)
    const may = goes && typeof ship === 'number' && s.where !== 'helm' && !guards(ship);
    const gift = giftRow(e, ship, s.kind, {
      name: (id) => dockName(id),
      changed: () => {
        key = '';
        fill();
      },
      no: (ev, at, words) => {
        shake(at);
        o.say(words, ev.clientX, ev.clientY);
      },
      short: (ev, at, price) => {
        shake(at);
        o.shortGold?.();
        o.say(shortText(o.empire(), price), ev.clientX, ev.clientY);
      },
    });
    const now = `${k}${goes}|g${gift.key}|h${homeKey(ship)}|s${selling === ship ? 1 : 0}`;
    if (now === key) return;
    key = now;
    const back = homeButton(ship);
    const way = may && typeof ship === 'number' ? routeRow(routesFrom(e, ship), ship, () => showTrade()) : null;
    card.dataset.ship = String(ship);
    const head = el('p', { class: 'lc-deal-head lc-dock-ship-head' }, [
      el('span', { class: 'lc-deal-pic', html: dockPicture(s.kind) }),
      el('span', { class: 'lc-ship-name', attrs: { 'data-ui': 'dock-name' }, text: dockName(ship) }),
      el('span', { class: 'lc-dock-kind', text: dockKindWord(s.kind) }),
    ]);
    body.replaceChildren(head, ...(back ? [el('div', { class: 'lc-find-acts lc-dock-acts' }, [back])] : []), ...(way ? [way] : []), ...UPGRADES.map((w) => upRow(s, w, l, st, e.gold, e.blocks)), lampRow(st), ...gift.row, ...gearRows(s, st), ...sellRow(ship));
  };

  // ── Shop ─────────────────────────────────────────────────────────────
  const shopRow = (id: GearId, gold: number, forShip: DockShip | null): HTMLElement => {
    const sh = shop()!;
    const def = GEAR[id];
    const isOpen = sh.open(id);
    const price = isOpen ? def.price : def.unlock;
    const cost = el('span', { class: `lc-dock-cost${gold < price ? ' lc-dock-few' : ''}`, attrs: { 'data-cost': 'gold' } }, [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: price.toLocaleString() })]);
    const btn = el('button', {
      class: `lc-text-btn lc-ship-build lc-dock-buy${isOpen ? '' : ' lc-dock-unlock'}`,
      attrs: { type: 'button', 'data-ui': `${isOpen ? 'buy' : 'unlock'}-${id}`, ...(gold < price ? { 'aria-disabled': 'true' } : {}) },
    }, [el('span', { class: 'lc-dock-buy-word', text: shopLines.line(isOpen || OWNED.includes(id) ? 'shop.buy' : 'shop.unlock') }), cost]);
    const pic = el('span', { class: `lc-deal-pic lc-dock-gear-pic${isOpen ? '' : ' lc-dock-locked'}`, html: gearIcon(id) + (isOpen ? '' : LOCK) });
    btn.addEventListener('click', (ev) => {
      const s = shop();
      if (!s) return;
      if (!s.open(id)) {
        const why = s.unlock(id);
        if (why === 'gold') {
          shake(cost);
          o.shortGold?.();
          return o.say(shortText(o.empire(), price), ev.clientX, ev.clientY);
        }
        if (why) return;
        o.track?.('empire_gear_unlocked', { what: id });
        key = '';
        fill();
        // The unlock moment: its picture pops in colour, its row glows warm, "New in the Shop" floats up.
        const row = body.querySelector(`[data-gear="${id}"]`);
        row?.classList.add('lc-dock-new');
        pop(row?.querySelector('.lc-dock-gear-pic') ?? null);
        if (on !== null && find(on)) sayOver(on, shopLines.line(OWNED.includes(id) ? 'shop.yours' : 'shop.new'), gearName(id), true);
        return;
      }
      const ship = forShip?.ship ?? null;
      const got = s.buy(id, ship);
      if (got.why === 'gold') {
        shake(cost);
        o.shortGold?.();
        return o.say(shortText(o.empire(), price), ev.clientX, ev.clientY);
      }
      if (got.why) return;
      o.track?.('empire_gear_bought', { what: id, fitted: got.fitted ? 1 : 0 });
      key = '';
      fill();
      pop(body.querySelector(`[data-gear="${id}"] .lc-dock-gear-pic`));
      if (got.fitted && ship !== null) sayOver(ship, shopLines.line(id === 'spear' ? 'shop.aboard-said' : 'shop.fitted', { name: dockName(ship) }), gearName(id));
      else o.say(shopLines.line('shop.stored'), ev.clientX, ev.clientY);
    });
    const kinds = def.kinds ? shopLines.line('shop.big-ships') : null;
    const n = sh.stock(id);
    const fittedHere = forShip ? sh.on(forShip.ship).includes(id) : false;
    // (Fighting 23) The spear: how many she carries.
    const aboard = id === 'spear' && forShip ? sh.spears(forShip.ship) : 0;
    const sub = [gearWhat(id), ...(USED[id] !== undefined ? [shopLines.line('shop.used')] : []), ...(kinds ? [kinds] : []), ...(aboard > 0 ? [shopLines.line('shop.aboard', { n: aboard })] : []), ...(n > 0 ? [shopLines.line('shop.in-store', { n })] : [])].join(' · ');
    // (Fighting 23) On her: said plainly, with Take off; in the store and free to go on her: Fit.
    const here: HTMLElement[] = [];
    const looks = LOOKS.includes(id);
    if (OWNED.includes(id)) {
      // (Fighting 41) Bought once: hers, on no ship.
      if (isOpen) here.push(el('p', { class: 'lc-deal-line lc-dock-gear-what lc-dock-here' }, [el('span', { class: 'lc-dock-here-on', text: shopLines.line('shop.yours') })]));
    } else if (looks && isOpen) {
      if (forShip) here.push(lookRow(id, forShip.ship));
    } else if (forShip && isOpen && id !== 'spear') {
      if (fittedHere) {
        const off = el('button', { class: 'lc-dock-slot-off', text: lines.line('dock.off'), attrs: { type: 'button', 'data-act': `off-${id}` } });
        off.addEventListener('click', () => {
          if (!sh.unfit(id, forShip.ship)) return;
          key = '';
          fill();
        });
        here.push(el('p', { class: 'lc-deal-line lc-dock-gear-what lc-dock-here' }, [el('span', { class: 'lc-dock-here-on', text: shopLines.line('shop.fitted-mark', { name: dockName(forShip.ship) }) }), off]));
      } else if (n > 0 && !sh.fitWhy(id, forShip.ship)) {
        const fit = el('button', { class: 'lc-dock-slot-off', text: lines.line('dock.fit'), attrs: { type: 'button', 'data-act': `fit-${id}` } });
        fit.addEventListener('click', (ev) => fitNow(forShip.ship, id, fit, ev));
        here.push(el('p', { class: 'lc-deal-line lc-dock-gear-what lc-dock-here' }, [fit]));
      }
    }
    return el('div', { class: `lc-deal lc-dock-up lc-dock-gear${isOpen ? '' : ' lc-dock-gear-locked'}${fittedHere ? ' lc-dock-gear-on' : ''}`, attrs: { 'data-gear': id } }, [
      el('div', { class: 'lc-deal-words' }, [el('p', { class: 'lc-deal-head' }, [pic, el('span', { class: 'lc-ship-name lc-dock-gear-name', text: gearName(id) }), ...((looks || OWNED.includes(id)) && isOpen ? [] : [btn])]), el('p', { class: 'lc-deal-line lc-dock-what lc-dock-gear-what', text: sub }), ...here]),
    ]);
  };
  /** (Sea 43) How she looks, for nothing once it is unlocked: a swatch for each sail colour, her lanterns on or off. */
  const lookRow = (id: GearId, ship: ShipRef): HTMLElement => {
    const sh = shop()!, now = sh.look(ship);
    const wear = (l: { dye?: number; lanterns?: boolean }): void => {
      if (!sh.wear(ship, l)) return;
      o.track?.('empire_ship_look', l.dye !== undefined ? { dye: l.dye } : { lanterns: l.lanterns ? 1 : 0 });
      key = '';
      fill();
    };
    if (id === 'lanterns') {
      const b = el('button', { class: 'lc-dock-slot-off', text: lines.line(now.lanterns ? 'dock.off' : 'dock.fit'), attrs: { type: 'button', 'data-act': 'lanterns' } });
      b.addEventListener('click', () => wear({ lanterns: !now.lanterns }));
      return el('p', { class: 'lc-deal-line lc-dock-gear-what lc-dock-here' }, [b]);
    }
    return el('p', { class: 'lc-deal-line lc-dock-gear-what lc-dock-dyes' }, Array.from({ length: DRAGON + 1 }, (_, d) => d).filter((d) => d === 0 || (d === PATCHED ? hasRare(sh.bag, 'patched') : d === DRAGON ? hasOwn(sh.bag, 'dragonsails') : sh.open('dye'))).map((d) => {
      const on = (now.dye ?? 0) === d;
      const b = el('button', { class: `lc-dock-dye${on ? ' lc-dock-dye-on' : ''}`, attrs: { type: 'button', 'data-dye': String(d), 'aria-pressed': String(on), ...(d ? {} : { title: shopLines.line('shop.own-canvas'), 'aria-label': shopLines.line('shop.own-canvas') }) } });
      b.style.setProperty('--dye', d >= PATCHED ? twoCloths(d === DRAGON ? DRAGON_CLOTH : PATCHED_CLOTH) : d ? DYED[d - 1]!.cloth : '#f7ecd2');
      b.addEventListener('click', () => wear({ dye: d }));
      return b;
    }));
  };
  /** (Sea 50) What the wrecks gave that is never sold: on a shelf of its own once there is any, nothing to buy. */
  const foundShelf = (forShip: DockShip | null): HTMLElement[] => {
    const rare = shop()?.bag.rare ?? [], own = shop()?.bag.own ?? [];
    if (!rare.length && !own.length) return [];
    return [
      el('p', { class: 'lc-dock-shelf', text: wreckLines.line('wrecks.shelf'), attrs: { 'data-shelf': 'found' } }),
      ...[...rare, ...own].map((id) =>
        el('div', { class: 'lc-deal lc-dock-up lc-dock-gear', attrs: { 'data-gear': id } }, [
          el('div', { class: 'lc-deal-words' }, [
            el('p', { class: 'lc-deal-head' }, [el('span', { class: 'lc-deal-pic lc-dock-gear-pic', html: isOwn(id) ? ownPicture(id, 'lc-gear-ico') : rareIcon(id) }), el('span', { class: 'lc-ship-name lc-dock-gear-name', text: isOwn(id) ? stallLines.line(`stall.${id}`) : wreckLines.line(`wrecks.${id}`) })]),
            el('p', { class: 'lc-deal-line lc-dock-what lc-dock-gear-what', text: isOwn(id) ? stallLines.line(`stall.${id}-what`) : wreckLines.line(`wrecks.${id}-what`) }),
            // (Home 41) Nothing to buy or to fit: hers, at work already.
            el('p', { class: 'lc-deal-line lc-dock-gear-what lc-dock-here' }, [el('span', { class: 'lc-dock-here-on', text: shopLines.line('shop.yours') })]),
            // (The dyes' own row shows them too, once there are dyes.)
            ...((id === 'dragonsails' || (id === 'patched' && !own.includes('dragonsails'))) && forShip && !shop()!.open('dye') ? [lookRow('dye', forShip.ship)] : []),
          ]),
        ]),
      ),
    ];
  };
  const fillShop = (): void => {
    const sh = shop();
    const e = o.empire();
    const forShip = on !== null ? find(on) : null;
    const k = `s|${sh?.bag.rare.length ?? 0}|${sh?.bag.own.length ?? 0}|${forShip?.ship ?? '-'}|${forShip && sh ? sh.spears(forShip.ship) : 0}|${sh ? GEAR_IDS.map((id) => `${sh.open(id) ? 1 : 0}${sh.stock(id)}${e.gold >= (sh.open(id) ? GEAR[id].price : GEAR[id].unlock) ? 1 : 0}`).join('') : ''}|${forShip && sh ? `${sh.on(forShip.ship).join(',')}|${sh.look(forShip.ship).dye ?? 0}${sh.look(forShip.ship).lanterns ? 1 : 0}` : ''}`;
    if (k === key) return;
    key = k;
    if (!sh) return void body.replaceChildren();
    const head: HTMLElement[] = [el('p', { class: 'lc-deal-line lc-dock-rule', text: shopLines.line('shop.lead') })];
    if (forShip) head.push(el('p', { class: 'lc-deal-line lc-dock-rule lc-dock-for', text: shopLines.line('shop.for', { name: dockName(forShip.ship) }) }));
    body.replaceChildren(...head, ...foundShelf(forShip), ...GEAR_GROUPS.flatMap((g) => [el('p', { class: 'lc-dock-shelf', text: shopLines.line(`shop.g-${g.id}`), attrs: { 'data-shelf': g.id } }), ...g.items.map((id) => shopRow(id, e.gold, forShip))]));
  };

  // ── Trade (Home 18): her routes, and every pair of harbours a ship may be sent between (./works/routes-tab.ts) ──
  const routesFrom = (e: Empire, ship: number | null): RoutesFrom => ({
    empire: e,
    towns: o.source.towns ?? [],
    on: ship,
    name: (id) => dockName(id),
    picture: (kind) => dockPicture(kind as DockKind),
    changed: () => {
      key = '';
      fill();
    },
    track: (event, props) => o.track?.(event, props),
  });
  /** She sails beside a trader as her escort. */
  const guards = (ship: number): boolean => guardedBy(o.empire().ships().find((x) => x.id === ship)?.route ?? null) !== null;
  const fillTrade = (): void => {
    const e = o.empire(), ship = typeof on === 'number' ? on : null;
    if (!e.realm) return void body.replaceChildren();
    const k = routesKey(e, ship);
    if (k === key) return;
    key = k;
    body.replaceChildren(...routeRows(routesFrom(e, ship)));
  };

  // ── Fleet ────────────────────────────────────────────────────────────
  /** (Sea 35) Where her fleet has each ship lie (moored, with her, lying at sea). */
  const liesOf = (ship: ShipRef): FleetShipView['lies'] | undefined => contentOf(o.empire(), fleetRules)?.ships().find((x) => x.ship === ship)?.lies;
  const homeward = () => contentOf(o.empire(), homewardRules);
  /** (Home 32) Where she stands with home, for a list's key: on her way, may be sent, or neither. */
  const homeKey = (ship: ShipRef): string => homeState(o.empire(), ship)?.[0] ?? '';
  /** (Home 32) "Send home", or "Stop here" on her way; null: she lies at home, or is in her hand. */
  const homeButton = (ship: ShipRef): HTMLElement | null => {
    const st = homeKey(ship);
    if (!st) return null;
    const b = el('button', { class: 'lc-text-btn', text: homeWord(st === 'g' ? 'going' : 'may'), attrs: { type: 'button', 'data-act': st === 'g' ? 'stay' : 'send-home' } });
    b.addEventListener('click', (ev) => {
      const no = homeAct(o.empire(), ship);
      if (no) {
        shake(b);
        o.say(no, ev.clientX, ev.clientY);
        return;
      }
      key = '';
      fill();
    });
    return b;
  };
  /** (Home 32) The ship asked about: "Sell for 300?". Asked once; her card left, it is asked anew. */
  let selling: ShipRef | null = null;
  /** (Home 32) At the foot of her card: "Sell", then what she fetches and "Keep her". */
  const sellRow = (ship: ShipRef): HTMLElement[] => {
    const r = contentOf(o.empire(), sellRules), p = ship === 'first' ? null : (r?.price(ship) ?? null);
    if (!r || !p || ship === 'first') return [];
    const again = (): void => {
      key = '';
      fill();
    };
    const refused = (b: HTMLElement, ev: MouseEvent): boolean => {
      const why = r.why(ship);
      if (!why) return false;
      shake(b);
      if (why !== 'ship') o.say(sellLines.line(`sell.${why}`), ev.clientX, ev.clientY);
      return true;
    };
    if (selling !== ship) {
      const b = el('button', { class: 'lc-text-btn', text: sellLines.line('sell.sell'), attrs: { type: 'button', 'data-act': 'sell' } });
      b.addEventListener('click', (ev) => {
        if (refused(b, ev)) return;
        selling = ship;
        again();
      });
      return [el('div', { class: 'lc-find-acts lc-dock-sell' }, [b])];
    }
    const yes = el('button', { class: 'lc-text-btn lc-primary', attrs: { type: 'button', 'data-act': 'sell-yes', 'aria-label': `${sellLines.line('sell.ask')} ${lines.line('dock.price', { gold: goldText(p.gold), blocks: String(p.blocks) })}` } }, [
      el('span', { text: sellLines.line('sell.ask') }),
      el('span', { class: 'lc-dock-cost' }, [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: goldText(p.gold) })]),
      el('span', { class: 'lc-dock-cost' }, [el('span', { class: 'lc-dock-ico', html: blockIcon('lc-dock-block') }), el('span', { text: String(p.blocks) })]),
    ]);
    yes.addEventListener('click', (ev) => {
      if (refused(yes, ev)) return;
      const name = dockName(ship), kind = find(ship)?.kind;
      if (!r.sell(ship, o.empire())) return;
      o.track?.('empire_ship_sold', { kind: kind ?? '' });
      o.say(sellLines.line('sell.sold', { name }), ev.clientX, ev.clientY);
      selling = null;
      on = null;
      showFleet();
    });
    const no = el('button', { class: 'lc-text-btn', text: sellLines.line('sell.keep'), attrs: { type: 'button', 'data-act': 'sell-no' } });
    no.addEventListener('click', () => {
      selling = null;
      again();
    });
    return [el('div', { class: 'lc-find-acts lc-dock-sell' }, [yes, no])];
  };
  const allHome = (): HTMLElement => {
    const b = el('button', { class: 'lc-text-btn', text: homeLines.line('homeward.all'), attrs: { type: 'button', 'data-act': 'all-home' } });
    b.addEventListener('click', (ev) => {
      if (homeward()?.sendAll().fight) o.say(homeLines.line('homeward.fight'), ev.clientX, ev.clientY);
      key = '';
      fill();
    });
    return el('div', { class: 'lc-find-acts lc-dock-all' }, [b]);
  };
  /** (Sea 48) The bar of each ship on the list, hidden while she is whole. */
  const rowBars = new Map<ShipRef, ReturnType<typeof hullBar>>();
  const fleetRow = (s: DockShip): HTMLElement => {
    const hurt = hullBar();
    rowBars.set(s.ship, hurt);
    const l = levels(s.ship);
    const lies = liesOf(s.ship);
    const head = el('p', { class: 'lc-deal-head' }, [
      el('span', { class: 'lc-deal-pic', html: dockPicture(s.kind) }),
      el('span', { class: 'lc-ship-name', text: dockName(s.ship) }),
      hurt.el,
      el('span', { class: 'lc-dock-where', attrs: { 'data-where': s.where }, text: homeKey(s.ship) === 'g' ? homeLines.line('homeward.going') : whereWords(s.where, lies) }),
    ]);
    const kind = el('p', { class: 'lc-dock-kind lc-dock-row-kind', text: dockKindWord(s.kind) });
    const ups = el('p', { class: 'lc-ship-bars lc-dock-levels' }, UPGRADES.map((w) => el('span', { class: 'lc-ship-bar' }, [el('span', { class: 'lc-ship-bar-word', text: upWord(s.kind, w) }), pips(l[w], w)])));
    const acts = el('div', { class: 'lc-find-acts lc-dock-acts' });
    // (Home 38) Lying idle: one click and she trades, on the best paid route there is. On hers: the tab, her route on it.
    const send = typeof s.ship === 'number' && o.empire().realm && trades(s.kind) && s.where !== 'helm' ? sendButton(routesFrom(o.empire(), s.ship), s.ship, true) : null;
    if (send) acts.append(send);
    else if (s.where === 'route' && typeof s.ship === 'number' && !guards(s.ship)) {
      const b = el('button', { class: 'lc-text-btn', text: routeLines.line('route.tab'), attrs: { type: 'button', 'data-act': 'trade' } });
      b.addEventListener('click', () => {
        on = s.ship;
        showTrade();
      });
      acts.append(b);
    }
    if (s.where !== 'helm' && s.where !== 'route') {
      const h = el('button', { class: 'lc-text-btn lc-primary', text: t('Take the helm'), attrs: { type: 'button', 'data-act': 'helm' } });
      h.addEventListener('click', (ev) => {
        if (o.source.helm(s.ship)) {
          o.track?.('empire_dock_helm', { kind: s.kind });
          return void api.close();
        }
        shake(h);
        o.say(whereWords(s.where, lies), ev.clientX, ev.clientY);
      });
      acts.append(h);
    }
    const u = el('button', { class: 'lc-text-btn', text: lines.line('dock.upgrade'), attrs: { type: 'button', 'data-act': 'upgrade' } });
    u.addEventListener('click', () => showShip(s.ship));
    acts.append(u);
    const back = homeButton(s.ship);
    if (back) acts.append(back);
    return el('div', { class: 'lc-deal lc-dock-ship', attrs: { 'data-ship': String(s.ship) } }, [el('div', { class: 'lc-deal-words' }, [head, kind, ups, acts])]);
  };
  const fillFleet = (): void => {
    const list = shipsNow();
    const k = `f|${list.map((s) => `${s.ship}:${s.kind}:${s.where}:${liesOf(s.ship) ?? ''}:${homeKey(s.ship)}:${Object.values(levels(s.ship)).join('')}`).join(',')}`;
    const bars = (): void => list.forEach((s) => rowBars.get(s.ship)?.set(wholeOf(o.empire(), s.ship, s.kind)));
    if (k === key) return bars();
    key = k;
    delete card.dataset.ship;
    rowBars.clear();
    if (!list.length) return void body.replaceChildren(el('p', { class: 'lc-lights-none', attrs: { 'data-ui': 'no-ships' }, text: lines.line('dock.none') }));
    body.replaceChildren(el('p', { class: 'lc-deal-line lc-dock-rule', text: `${lines.line('dock.follow')} ${homeLines.line('homeward.rule')}` }), ...(list.filter((s) => homeKey(s.ship) === 'm').length > 1 ? [allHome()] : []), ...list.map(fleetRow));
    bars();
  };

  const tabNow = (): DockTab | null => (open === null ? null : open === 'fleet' ? 'fleet' : open === 'shop' ? 'shop' : open === 'trade' ? 'trade' : 'ship');
  const fill = (): void => {
    const tb = tabNow();
    if (tb === 'fleet') fillFleet();
    else if (tb === 'shop') fillShop();
    else if (tb === 'trade') fillTrade();
    else if (on !== null) fillShip(on);
    const s = tb === 'ship' && on !== null && touchLook() ? find(on) : null;
    setHidden(helmFoot, !s || s.where === 'helm' || s.where === 'route');
  };
  const tabs = (): void => {
    const tb = tabNow() ?? 'ship';
    for (const [b, id] of [[tabShip, 'ship'], [tabShop, 'shop'], [tabFleet, 'fleet'], [tabTrade, 'trade']] as const) b.setAttribute('aria-selected', String(tb === id));
    // (Ship needs a ship: from Fleet or Shop with none picked, the first one.)
    tabShip.disabled = on === null && !shipsNow().length;
    card.dataset.tab = tb;
  };
  const show = (what: string): void => {
    selling = null;
    open = what;
    key = '';
    tabs();
    fill();
    place();
  };
  const showShip = (ship: ShipRef): void => {
    on = ship;
    show(`up:${ship}`);
  };
  const showShop = (): void => show('shop');
  const showFleet = (): void => show('fleet');
  const showTrade = (): void => show('trade');
  tabTrade.addEventListener('click', () => {
    if (tabNow() !== 'trade') showTrade();
  });
  tabShip.addEventListener('click', () => {
    if (tabNow() === 'ship') return;
    const pick = on !== null && find(on) ? on : (shipsNow()[0]?.ship ?? null);
    if (pick !== null) showShip(pick);
  });
  tabShop.addEventListener('click', () => {
    if (tabNow() !== 'shop') showShop();
  });
  tabFleet.addEventListener('click', () => {
    if (tabNow() !== 'fleet') showFleet();
  });

  // ── where the card stands (the yard's card's placing) ────────────────
  const anchor = (): { x: number; y: number; z: number } | null => at ?? (by !== null ? o.source.shipTop(by) : null);
  const place = (): void => {
    const p = anchor();
    if (!p) {
      // (Platform 31) Asked every frame: the page written only when it changes (toggle with a side writes nothing then).
      card.classList.toggle('lc-trade-card-beside', false);
      if (card.style.transform) card.style.transform = '';
      return;
    }
    card.classList.toggle('lc-trade-card-beside', true);
    let [x, y] = o.worldToScreen([p.x, p.y, p.z]);
    // (Clear of the tag over her masthead: a little further off than the yard's card.)
    let off = 76;
    const W = sizeOf(root).w || window.innerWidth;
    const stands = sizeOf(card, () => stoodH && place());
    // (As it opens, asked for there and then: that height is kept while it is open.)
    const w = stands.w || 264, h = (stoodH ? stands.h : card.offsetHeight) || 160, inside = stoodH ? sizeOf(body).h : body.offsetHeight;
    if (!stoodH) stoodH = h;
    const { ceiling, floor } = cardBandIn(root);
    // Its top is the same on every tab: from its height as it was opened, with room under it for the tallest tab
    // (the body's most, ./dock.css `.lc-dock-card .lc-lights-card-body`).
    const most = Math.max(h, h - inside + Math.min(440, window.innerHeight - 200));
    const topAt = (mid: number): number => Math.max(ceiling, Math.min(mid - stoodH / 2, floor - most));
    // (Slice 05b) On her card it stands clear of her whole: her masthead down to the water and as wide as she stands
    // tall, so her upgrade's moment is seen. Beside her on the side the point it was opened from is.
    const top0 = by !== null ? o.source.shipTop(by) : null;
    if (top0) {
      const [mx, my] = o.worldToScreen([top0.x, top0.y, top0.z]);
      const [, wy] = o.worldToScreen([top0.x, SEA_Y, top0.z]);
      const half = Math.max(48, (wy - my) * 1.3);
      const right = x >= mx;
      x = mx;
      y = (my + wy) / 2;
      off = half + 18;
      if (!right && x - off - w >= 10) {
        card.style.transform = `translate(${(x - off - w).toFixed(0)}px, ${topAt(y).toFixed(0)}px)`;
        return;
      }
    }
    let left: number, top: number;
    if (x + off + w <= W - 10 || x - off - w >= 10) {
      // (Home 38: she sails out of the view, sent trading from this card: it stays by the edge she left by.)
      left = Math.min(Math.max(10, x + off + w <= W - 10 ? x + off : x - off - w), Math.max(10, W - w - 10));
      top = topAt(y);
    } else {
      left = Math.min(Math.max(10, x - w / 2), W - w - 10);
      top = y + off + most <= floor ? y + off : Math.max(ceiling, y - off - most);
    }
    card.style.transform = `translate(${left.toFixed(0)}px, ${top.toFixed(0)}px)`;
  };

  // ── the hover card ───────────────────────────────────────────────────
  /** Who the hover card is on, what it shows (redrawn only when that changes), and how long the pointer has been off her. */
  let hovering: ShipRef | null = null;
  let hoverKey = '';
  let hoverOff = 0;
  let overHover = false;
  let hoverHull: HTMLElement | null = null;
  let stood: { ship: ShipRef; x: number; y: number; tall: number } | null = null;
  /** The mouse on the page. */
  let at0: { x: number; y: number } | null = null;
  const onMouse = (ev: PointerEvent): void => void (at0 = { x: ev.clientX, y: ev.clientY });
  window.addEventListener('pointermove', onMouse, { passive: true });
  hoverEl.addEventListener('pointerenter', () => void (overHover = true));
  hoverEl.addEventListener('pointerleave', () => void (overHover = false));
  const statRow = (word: string, v: number, most: number, num: string | null): HTMLElement =>
    el('p', { class: 'lc-ship-hover-row' }, [el('span', { class: 'lc-ship-hover-word', text: word }), bar(v, most), ...(num ? [el('span', { class: 'lc-ship-hover-num', text: num })] : [])]);
  const fillHover = (s: DockShip): void => {
    const st = shipStats(o.empire(), s), full = mostFor(o.empire());
    const k = `${s.ship}|${s.kind}|${st.hull.of}|${st.guns}|${st.speed.toFixed(2)}|${st.lamp}|${st.gear.join(',')}|${s.where}|${homeKey(s.ship)}`;
    // (Sea 48) Her hull fills as she mends, in place: the buttons under it are not made anew.
    const hullNow = (): void => {
      if (!hoverHull) return;
      const w = wholeOf(o.empire(), s.ship, s.kind), wide = `${Math.round(w.share * 100)}%`, num = `${st.hull.left}/${st.hull.of}`;
      const fill = hoverHull.querySelector<HTMLElement>('.lc-ship-bar-fill')!, n = hoverHull.querySelector<HTMLElement>('.lc-ship-hover-num')!, mark = hoverHull.querySelector<HTMLElement>('.lc-mend-mark')!;
      if (fill.style.width !== wide) fill.style.width = wide;
      if (n.textContent !== num) n.textContent = num;
      if (mark.hidden !== !w.how) mark.hidden = !w.how;
    };
    if (k === hoverKey) return hullNow();
    hoverKey = k;
    const gear = el('p', { class: 'lc-ship-hover-gear' });
    for (let i = 0; i < st.slots; i++) {
      const id = st.gear[i];
      gear.append(el('span', { class: `lc-ship-hover-slot${id ? '' : ' lc-ship-hover-empty'}`, attrs: id ? { title: gearName(id) } : {}, html: id ? gearIcon(id) : '' }));
    }
    // (Sea 48) What may be done with her, a click each: her helm, home, her card.
    const row = (ui: string, words: string, how: How, act: (ev: MouseEvent | null) => void): HTMLElement => {
      const b = actTag({ ui, words, how, act: () => act(null) });
      b.hidden = false;
      b.classList.add('lc-act-row');
      return b;
    };
    const rows = [
      ...(s.where === 'helm' || s.where === 'route' ? [] : [row('hover-helm', t('Take the helm'), 'e', () => {
        if (o.source.helm(s.ship)) o.track?.('empire_dock_helm', { kind: s.kind });
      })]),
      ...(homeKey(s.ship) ? [row('hover-home', homeWord(homeState(o.empire(), s.ship)), 'click', () => {
        const no = homeAct(o.empire(), s.ship);
        if (no) o.say(no, at0?.x ?? 0, at0?.y ?? 0);
        fillHover(s);
      })] : []),
      row('hover-card', lines.line('dock.upgrade'), 'click', () => void api.openShip(s.ship)),
    ];
    hoverEl.dataset.ship = String(s.ship);
    // (How whole she is, not how her hull is beside the best there is: this is where a hurt ship is seen.)
    hoverHull = statRow(lines.line('dock.hull'), st.hull.left, st.hull.of, `${st.hull.left}/${st.hull.of}`);
    hoverHull.firstElementChild!.append(el('span', { class: 'lc-mend-mark', html: HAMMER, attrs: { hidden: '' } }));
    hoverEl.replaceChildren(
      el('p', { class: 'lc-ship-hover-head' }, [el('span', { class: 'lc-ship-name', text: dockName(s.ship) }), el('span', { class: 'lc-dock-kind', text: homeKey(s.ship) === 'g' ? homeLines.line('homeward.going') : dockKindWord(s.kind) })]),
      hoverHull,
      statRow(lines.line('dock.speed'), st.speed, full.speed, null),
      statRow(upWord(s.kind, 'guns'), st.guns, full.guns, st.guns > 0 ? String(st.guns) : '0'),
      statRow(lines.line('dock.lamp'), st.lamp, full.lamp, null),
      ...(st.slots > 0 ? [gear] : []),
      el('div', { class: 'lc-act-rows' }, rows),
    );
    hullNow();
  };
  const hoverFrame = (dt: number, off: boolean): void => {
    const who = off || touchLook() ? null : (o.source.hovered?.() ?? null);
    // (Kept a moment as the pointer leaves her, and while it is on the hover card itself, so its button can be reached.)
    if (who === null && hovering !== null && (overHover || (hoverOff += dt) < 0.45) && !off) {
      placeHover(hovering);
      return;
    }
    if (who !== null) hoverOff = 0;
    const s = who !== null && open === null ? find(who) : null;
    if (!s) {
      hovering = stood = null;
      setHidden(hoverEl, true);
      return;
    }
    hovering = who;
    fillHover(s);
    setHidden(hoverEl, false);
    placeHover(who!);
  };
  const placeHover = (ship: ShipRef): void => {
    const p = o.source.shipTop(ship);
    if (!p) return void (setHidden(hoverEl, true));
    // (Sea 48: it stands still while the pointer is on it, and does not bob with her: it comes along only as she sails off.)
    if (stood?.ship === ship && overHover) return;
    const [tx, ty] = o.worldToScreen([p.x, p.y, p.z]);
    const [, wy0] = o.worldToScreen([p.x, SEA_Y, p.z]);
    const slack = (v: number): number => Math.sign(v) * Math.max(0, Math.abs(v) - 10);
    stood = stood?.ship === ship ? { ship, x: stood.x + slack(tx - stood.x), y: stood.y + slack(ty - stood.y), tall: stood.tall + slack(wy0 - ty - stood.tall) } : { ship, x: tx, y: ty, tall: wy0 - ty };
    const mx = stood.x, my = stood.y, wy = my + stood.tall;
    const W = sizeOf(root).w || window.innerWidth;
    const stands = sizeOf(hoverEl, () => hovering !== null && placeHover(hovering));
    const w = stands.w || 190, h = stands.h || 150;
    const { ceiling, floor } = cardBandIn(root);
    const half = Math.max(36, (wy - my) * 0.9);
    let left = mx + half + 14;
    if (left + w > W - 10) left = mx - half - 14 - w;
    const top = Math.min(Math.max(ceiling, (my + wy) / 2 - h / 2), floor - h);
    // (Home 36: never under the pointer: it is on her, and a card there would take the click that is hers.)
    if (at0 && !overHover && at0.x > left - 8 && at0.x < left + w + 8 && at0.y > top - 8 && at0.y < top + h + 8) {
      left = at0.x + 40;
      if (left + w > W - 10) left = at0.x - 40 - w;
    }
    hoverEl.style.transform = `translate(${Math.max(10, left).toFixed(0)}px, ${top.toFixed(0)}px)`;
  };
  let last = typeof performance !== 'undefined' ? performance.now() : 0;

  /** (Home 31) The tab the menu was last on, and whether its button opened it. */
  let lastTab: DockTab = 'ship', asked = false;
  const api: DockUi = {
    el: root,
    get asked() {
      return asked && open !== null;
    },
    toggle(ship = null) {
      if (open) return void api.close();
      const list = shipsNow();
      if (!list.length) return;
      const who = (ship !== null && find(ship) ? ship : null) ?? (on !== null && find(on) ? on : null) ?? list[list.length - 1]!.ship;
      const tab = lastTab;
      if (!api.openShip(who)) return;
      // (By no ship: it stands in its own place, the same on every tab.)
      [at, by, asked] = [null, null, true];
      card.classList.add('lc-dock-asked');
      if (tab === 'shop') showShop();
      else if (tab === 'fleet') showFleet();
      else if (tab === 'trade' && !tabTrade.hidden) showTrade();
      place();
    },
    get open() {
      return open;
    },
    openShip(ship, where = null) {
      if (!find(ship)) return false;
      at = where;
      by = ship;
      stoodH = 0;
      setHidden(card, false);
      setHidden(hoverEl, true);
      showShip(ship);
      o.track?.('empire_dock_card', { tab: 'ship', kind: find(ship)?.kind ?? '' });
      return true;
    },
    openShop(ship = null, item) {
      if (ship !== null && find(ship)) on = ship;
      if (on !== null && !find(on)) on = null;
      at = null;
      by = on;
      stoodH = 0;
      setHidden(card, false);
      setHidden(hoverEl, true);
      showShop();
      // (Home 41) Opened for one thing (a mission's): its row in sight, glowing a moment.
      const row = item ? body.querySelector(`[data-gear="${item}"]`) : null;
      row?.scrollIntoView({ block: 'center' });
      row?.classList.add('lc-dock-new');
      o.track?.('empire_dock_card', { tab: 'shop', kind: on !== null ? (find(on)?.kind ?? '') : '' });
      return true;
    },
    openTrade(ship) {
      if (!api.openShip(ship)) return false;
      showTrade();
      return true;
    },
    openFleet(where = null) {
      at = where;
      by = null;
      stoodH = 0;
      setHidden(card, false);
      setHidden(hoverEl, true);
      if (on !== null && !find(on)) on = null;
      showFleet();
      o.track?.('empire_dock_card', { tab: 'fleet', kind: '' });
      return true;
    },
    close() {
      if (!open) return false;
      lastTab = tabNow() ?? lastTab;
      open = null;
      asked = false;
      unask('ship-menu');
      card.classList.remove('lc-dock-asked');
      setHidden(card, true);
      return true;
    },
    rightTap() {
      const who = o.source.hovered?.() ?? hovering;
      if (who === null || !find(who)) return false;
      return api.openShip(who);
    },
    frame(map, helm = false) {
      const now = typeof performance !== 'undefined' ? performance.now() : last;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      placeSaid();
      // (Home 41: nor under a card that is open: half of it stuck out from behind the shipyard's.)
      hoverFrame(dt, map || helm || ((hovering !== null || (o.source.hovered?.() ?? null) !== null) && !!root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-dock-card)')));
      if (!open) return;
      // One card at a time: another of the interface's cards opened, or the map: this one closes.
      if (map || root.parentElement?.querySelector('.lc-lights-card:not([hidden]):not(.lc-dock-card)')) return void api.close();
      if (tabNow() === 'ship' && on !== null && !find(on)) return void showFleet();
      fillPurse(helm);
      fill();
      if (open) place();
      // (Home 41) At a helm it waits for her: E puts it away, and says so.
      if (helm && open) askClose('ship-menu', () => void api.close());
      else unask('ship-menu');
    },
    debug() {
      return { open, tab: tabNow(), rows: [...body.querySelectorAll('.lc-deal, p')].map((d) => d.textContent ?? ''), hover: hoverEl.hidden ? null : (hoverEl.dataset.ship ?? null) };
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onMouse);
      root.remove();
    },
  };
  // (Sea 29) A right click on the town reaches the card through the interface (./index.ts `fell`): see `rightTapAt`.
  rightTaps.add(api);
  const dispose0 = api.dispose;
  api.dispose = () => {
    rightTaps.delete(api);
    dispose0();
  };
  return api;
}

/** (Sea 29) The ship's cards made on this page: a right click on the town asks each (the interface's right click). */
const rightTaps = new Set<DockUi>();
/** A right click on the town (src/ui/lights/index.ts): her card on the ship glowing under the pointer. True: taken. */
export function rightTapAt(): boolean {
  for (const d of rightTaps) if (d.rightTap()) return true;
  return false;
}
