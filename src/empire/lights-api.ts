// Little Empire, "The lights went out": the rules' interface (docs/lights/CONTRACTS.md, Stage 1). Owner: Rules.
//
// One `Empire` per world being played. It is pure: no DOM, no three.js, no clock, no storage. Time comes in
// through `tick(now, play)`, the town through `see(world, shape, dressing, mask)`, the player's acts through
// the verbs below; it answers with numbers the interface shows and events the town plays. Every number it
// uses is in `src/empire/lights/tuning.ts`, with a line on why.
//
// Changes from the contract's sketch (each said in docs/lights/requests/rules.md):
//   - `night` added: the first night of chapter 1, 0 until the first house stands, then 0 → 1 as it passes.
//   - `specials()` entries carry `held` (bought and not yet placed) and `from` is gone: only this chapter's
//     pieces and earlier ones are listed.
//   - `allows` answers with the longest affordable prefix of the edits (a dragged fence stops where the
//     blocks run out); it refuses only when not even the first costly edit can be paid.
//   - `tick(now, play)`: `play` is the seconds the game has been played in all (on screen and running),
//     counted by the shell and never going back; `now` is clock ms. Gold moves with `play`; clock time that
//     `play` did not cover is time away (section 7.2).
//   - `boatDue` added: when the next settlers' boat lands (the town shows it coming).
//   - Stage 2 (chapter 3): `boat`, `repairBoat()`; finds: `setFinds()`, `found()`, `salvage()`, `relight()`,
//     `mend()`, `lights()`; the events `found` and `relit`.
//   - `setRaided()` added (later stages): safety counts from the first raid.

import type { CellKey } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { Light, LightMask } from './light';
import type { SeaLight } from './lights/sea/water';
import type { Sunk } from './lights/sea/state';
import type { BoatStep } from './lights/sea/steps';
import type { CraftKind, KitPiece } from './lights/sea/tuning';
import type { Foe } from './lights/fighting/foes';
import type { RaidOutcome, RaidSaid } from './lights/fighting/raid-plan';

export type { RoughPatch, SeaFelt, SeaLight } from './lights/sea/water';
export type { Sunk } from './lights/sea/state';
export type { BoatStep, BoatStepName, BoatStepStop } from './lights/sea/steps';
export type { CraftKind, KitPiece } from './lights/sea/tuning';

export type Want = 'food' | 'green' | 'fun' | 'pride' | 'safety';
export const WANTS: readonly Want[] = ['food', 'green', 'fun', 'pride', 'safety'];

export type SpecialPiece = 'stall' | 'fountain' | 'windmill' | 'lighthouse' | 'cannon' | 'flag' | 'monument';
export const SPECIAL_PIECES: readonly SpecialPiece[] = ['stall', 'fountain', 'windmill', 'lighthouse', 'cannon', 'flag', 'monument'];

/** What a producer is (design 7.2's table, read from the town's real buildings by src/empire/lights/gold.ts). */
export type ProducerKind =
  | 'stall'
  | 'shop'
  | 'inn'
  | 'bakery'
  | 'pier'
  | 'windmill'
  | 'wheat-field'
  | 'orchard'
  | 'paddock'
  | 'herb-garden'
  | 'hives'
  | 'barn'
  | 'smithy'
  | 'watermill'
  | 'greenhouse'
  | 'bandstand'
  | 'theatre'
  | 'quay'
  | 'port'
  /** A friendly town's trade route (Stage 3): a steady rate while her trader sails; its coin rises at the player's shore. */
  | 'route'
  /** Round A: a rock fisher taught by hand; carries the catch to the nearest stall within 40 steps. */
  | 'fisher'
  /** Stage 4: blocks, slowly, not gold (a `blocks` event with why `sawpit` / `quarry` at the building). */
  | 'sawpit'
  | 'quarry';

export interface Producer {
  /** Stable while the building stands: `kind@anchor` (the anchor is its smallest cell). */
  key: string;
  kind: ProducerKind;
  /** Where its gold rises: outside its door, a stall's counter, a pier's head. */
  at: CellKey;
  /** Gold per second now, chains and happiness included. */
  rate: number;
  /** (Home 12) Always true for the rules' producers: every place works from the moment it stands. */
  staffed: boolean;
  /**
   * The door its drawn worker comes from (Home 12: the nearest lived-in home of its town, else the place's own
   * spot): never null for a place of the player's, so none is shut. A route has no worker of the player's (null,
   * and staffed). Always given by the rules; optional only so that fakes written before Round A still type-check.
   */
  worker?: CellKey | null;
  /**
   * Stage 4 (Sacks at the door): loads stacked at its door waiting to be carried (a source), or at its counter
   * waiting to be sold (a seller), 0–6. (Always given by the rules; optional for fakes written before.)
   */
  waiting?: number;
}

/** A good carried from one producer to the next (design 7.2: sacks, carts, baskets). */
export interface ChainLink {
  /** Producer keys and where each one's gold rises. */
  from: string;
  to: string;
  fromAt: CellKey;
  toAt: CellKey;
  good: 'grain' | 'flour' | 'loaves' | 'fish' | 'apples' | 'wool' | 'herbs' | 'honey' | 'ship';
  /** Steps walked between them, and how much of the link's bonus is carried: loads carried over loads made (Stage 4). */
  steps: number;
  share: number;
  /** Gold per second it adds to `to`, happiness included. */
  rate: number;
  /** Stage 4: carried by handcart (the walk is path or plaza all the way), and loads a minute made and carried. */
  cart?: boolean;
  made?: number;
  carried?: number;
}

/** Stage 4: a ship of the player's (design 12). `route`: the friendly town she trades with. */
export type ShipKind = 'skiff' | 'cog' | 'galleon';
export interface Ship {
  id: number;
  kind: ShipKind;
  state: 'building' | 'idle' | 'route';
  /** 0–1 while building (clock time, also while away); 1 once launched. */
  progress: number;
  route: string | null;
  /** The shipyard she was built at (its key). */
  yard: string;
  /** Stage 5a: her guns (a cog one, a galleon six a side), the squads she can carry, and those aboard. */
  guns?: number;
  carries?: number;
  aboard?: readonly number[];
  /** Stage 5a: sailing with the flagship. */
  inFleet?: boolean;
}

/** Stage 5a: a barracks of the player's (Pieces: a long House beside a fenced yard) and its menu. */
export interface Barracks {
  key: string;
  at: CellKey;
  /** The home town it stands in. */
  town: string;
  /** A squad's price in gold and the people it takes from that town. */
  price: number;
  people: number;
  /** A squad in training here (its id, 0–1), or null. */
  training: { squad: number; progress: number } | null;
  can: boolean;
}
/** Stage 5a: a squad of soldiers. */
export interface Squad {
  id: number;
  barracks: string;
  town: string;
  state: 'training' | 'ready' | 'aboard' | 'ashore';
  /** The ship carrying her, when aboard. */
  ship: number | null;
}
/** Stage 5a: a hostile nation (design 11.2). The first is the Red Sails. */
export type NationId = 'red-sails' | 'iron-fleet' | 'grey-court';
export interface Nation {
  id: NationId;
  /** It has noticed the player (its waters came within reach of the player's light or an explored swath). */
  noticed: boolean;
  /** Its fort's ships and garrison (soldiers) now. */
  strength: number;
  garrison: number;
  /** Seconds of play its fort stays weakened after a beaten assault (0: not weakened). */
  weakenedFor: number;
  beaten: boolean;
}
/** Stage 5a: an expedition's sea fight, as Battle reports it. */
export interface BattleResult {
  /** Their ships sunk, set afire or struck. */
  theirsLost: number;
  /** The player's ships lost (ids). */
  oursLost: readonly number[];
  /** The player's side held the sea: the landing may go ahead. */
  won: boolean;
}
/** Stage 4: a shipyard of the player's and what its slip can build, with prices in gold and minutes to build. */
export interface Yard {
  key: string;
  at: CellKey;
  /** Slipway pieces (a cog needs 6, a galleon 8). */
  slip: number;
  offers: readonly { kind: ShipKind; price: number; minutes: number; can: boolean }[];
  /** A ship on the slip now (its id), or null. */
  building: number | null;
}
/** Stage 4: one of the player's own towns (the landing, and each Flag planted more than 40 columns from another). */
export interface HomeTown {
  id: string;
  flag: CellKey;
  people: number;
  homes: number;
  happiness: number;
}

/** A grower's ripe bonus: a bubble bobs over `at` until it is gathered. `golden`: worth more (a full chain). */
export interface Ripe {
  key: string;
  at: CellKey;
  kind: ProducerKind;
  golden: boolean;
  /** Round A (Swelling bubbles): 0 plain, 1 plump, 2 heavy, 3 bursting. It goes on swelling while left. (Always given by the rules.) */
  size?: 0 | 1 | 2 | 3;
}

/** People of the town going to gather a ripe bonus: they walk `stops` in order; a job's pay arrives at the last (a tap's was paid at the tap, Home 10b). */
export interface Gathering {
  id: number;
  key: string;
  kind: ProducerKind;
  gold: number;
  stops: readonly CellKey[];
  /** Round A: how many go to pick it (1–4, by the bubble's size). (Always given by the rules.) */
  crew?: number;
}

/** Round A (Show them once): the trades a job done well by hand teaches. */
export type Trade = 'woodcutter' | 'fisher' | 'gatherer';
/** Round A (Keep the fire in): what each spar thrown on the first night's fire brings to the edge of the light, in order. */
export type SparGrant = 'barrel' | 'survivor' | 'chest' | 'far-light' | 'cat';
/** Round A (Big days pay): the town's happenings, on the play clock. */
export type BigDayKind = 'market' | 'wedding' | 'show' | 'supper';

/**
 * Home 02 (one idea at a time): the ideas a town meets, in the order a new game meets them. Each is a plain fact
 * of the save (`Empire.knows`): a home stands; one Discovery made; the almanac once opened; a spar once fed;
 * more than two people; a load of apples once eaten; a load once sold; a Block once bought; a loaf once sold
 * or eaten; a wish once answered; the Flag planted.
 */
export type Idea = 'roof' | 'shape' | 'almanac' | 'fire' | 'people' | 'orchard' | 'gold' | 'buying' | 'chain' | 'wish' | 'flag';
export const IDEAS: readonly Idea[] = ['roof', 'shape', 'almanac', 'fire', 'people', 'orchard', 'gold', 'buying', 'chain', 'wish', 'flag'];

/**
 * Home 02 (lend a hand): work a tap may start now, in the town's view. `spar`: one of the wreck's spars on the
 * sand, carried to the first night's fire; `ripe`: a grower's ripe crop, picked and carried; `fell`: a tree in
 * the light, felled. `pays`: what `lent` will pay for it now. Keys: `spar:<i>`, `ripe:<producer key>`, `fell:<cell>`.
 */
export interface Hand {
  key: string;
  kind: 'spar' | 'ripe' | 'fell';
  at: CellKey;
  pays: { gold: number; blocks: number };
}
/** Home 02: a hand lent: who goes (the door of their home, or the fire's cell for the castaways) and the walk there. */
export interface Lend {
  key: string;
  /** Where the person sets out: their home's door, or (before two people have homes) the landing's fire. */
  from: CellKey;
  /** Their home's door, or null for a castaway at the fire. */
  home: CellKey | null;
  /** The cells walked, from `from` to beside the work (both ends included); `steps` is its length less one. */
  walk: readonly CellKey[];
  steps: number;
}

/**
 * A find of the world (design 8): placed by the generator (`WorldPlan.finds`, the Voyage owner's) and handed to
 * the empire with `setFinds` once the world is made (it is not saved with the empire: the world gives it back).
 */
export type FindKind = 'wreck' | 'ruin' | 'beacon' | 'timber' | 'shoal' | 'fragment';
export interface Find {
  id: string;
  kind: FindKind;
  x: number;
  z: number;
  landmass: number;
}

/**
 * The chain of lighthouses (Lighthouses, src/empire/lights/lighthouses/): ten dead ones and the Great one, placed by
 * the world (`WorldPlan.lighthouses`) and handed over with `setLighthouses` at boot (not saved). Number 1 is the
 * find `beacon`, 6 the Red Sails' fort (`fort:red-sails`), the Great one is number 11 (`great`).
 */
export type LighthouseKind = 'headland' | 'rock' | 'mole' | 'fort' | 'great';
export interface LighthousePlace {
  n: number;
  id: string;
  x: number;
  z: number;
  kind: LighthouseKind;
  /** Open sea where a boat lies off it. */
  off: { x: number; z: number };
}
/** A lighthouse and where it stands: lit (relit, or its fort's nation beaten), contested (its taking begun) or dead; its price in gold. */
export interface Lighthouse extends LighthousePlace {
  state: 'lit' | 'contested' | 'dead';
  gold: number;
}
/** What is carried out to a lighthouse, a boatload at a time, as part of its price (order Lighthouses 03). */
export type Carried = 'oil' | 'blocks';
/** Why a lighthouse cannot be relit now: the Great one before the ten, a fort, its guard, carried things owed, gold. */
export type RelightBlock = 'asleep' | 'fort' | 'guarded' | 'owed' | 'gold';

/** A good a survivor town makes or wants (any carried good but ship goods). */
export type Good = Exclude<ChainLink['good'], 'ship'>;

/**
 * A home's wish (Home 03): the one good it lacks. `far`: it is made, but reaches no seller near this home
 * (`seller`, the nearest seller that could hold it, or null). `unmade`: nothing makes it yet; `build` makes it
 * (`entry`, its almanac entry, where it has one).
 */
export interface Wish {
  home: number;
  /** The home's door. */
  at: CellKey;
  good: Good;
  why: 'far' | 'unmade';
  seller: { key: string; kind: ProducerKind; at: CellKey } | null;
  build: ProducerKind | null;
  entry: string | null;
}

/** A survivor town of the world (`WorldPlan.towns`, the Towns owner's), handed over with `setTowns` at boot (not saved). */
export interface Town {
  id: string;
  name: string;
  x: number;
  z: number;
  landmass: number;
  seed: number;
  makes: Good;
  wants: Good;
}
/** Where the player stands with a town: wary under 25, neutral from 25, friendly from 50 (design 10). */
export type Stance = 'wary' | 'neutral' | 'friendly';
export interface TownState {
  id: string;
  met: boolean;
  /** 0–100; starts at 30. */
  standing: number;
  /** Stage 5a: it may be asked to join (standing 80, and a route run ten minutes of play); it has joined. */
  canJoin?: boolean;
  joined?: boolean;
  stance: Stance;
  /** A friendly town's trader sails a route and pays a steady rate (a `route` producer). */
  route: boolean;
  /** Seconds of play until her trader lands on the player's shore, or null (none coming: not chapter 4 yet, or she is here). */
  visitDue: number | null;
}
/**
 * One of the two deals a trader brings (drawn from the town's seed and the call's number). `sell-blocks`: they
 * sell `blocks` for `price` gold (the cheapest blocks in the game). `buy-load`: they buy a load of `good` from
 * `producer` (a staffed producer of the player's that makes it), or, when `producer` is null, a load of fish the
 * player catches by hand (the next fishing job while she is here), for `gold`.
 */
export type Deal =
  | { kind: 'sell-blocks'; blocks: number; price: number; done: boolean }
  | { kind: 'buy-load'; good: Good; producer: string | null; gold: number; done: boolean };
/** A trader at the player's shore. */
export interface TraderCall {
  town: string;
  deals: readonly Deal[];
  /** Seconds of play until she leaves. */
  leaves: number;
}
/** What a raid's end cost (`raidOver`). */
export interface RaidLoss {
  stolen: number;
  burnt: number;
  seenOff: boolean;
  /** The end line (Fighting 03a): what was saved, then what was lost; keys of src/life/lights/raid/raid.lines.ts. */
  said?: readonly RaidSaid[];
}
export type { RaidOutcome, RaidPlan, RaidSaid, RaidWho } from './lights/fighting/raid-plan';
/** The town's own defence against a raid (Fighting 04a): `defend(plan, defences, seed)`; the Cannon's reach for the drawing. */
export { defend, CANNON_REACH } from './lights/fighting/defence';
export type { Defence, Defences, DefenceHand, DefenceMarch, DefenceShot } from './lights/fighting/defence';
export type Power = 'lightning' | 'bomb' | 'big-one';

/**
 * Why gold came in (`earned`): steady income, or a one-time payment of a kind. `'gather'` is a ripe bubble
 * tapped (paid at the tap); `'auto'` is what the town gathers by itself (a barn, the taught gatherer):
 * quiet, no coin, like `'rate'`.
 */
export type EarnedWhy = 'rate' | 'gather' | 'auto' | 'job' | 'salvage' | 'deal' | 'spar' | 'away' | 'discovery';

export interface EmpireEvents {
  /** A raid's loss was taken (`raidOver`, or a raid never reported closed by the rules): `gold` carried off. */
  raidEnded: { id: number; repelled: boolean; burnt: number; gold: number };
  /** The player first reached a survivor town (its boat or light): +5 standing. */
  met: { town: string };
  /** A town's trader has landed with her two deals. */
  trader: { town: string; deals: readonly Deal[] };
  /** She has sailed home. */
  traderLeft: { town: string };
  /** A deal was done (the load's gold, if any, arrives with its gathering's last crate): standing after. */
  traded: { town: string; index: number; standing: number };
  /**
   * A raid sets out: `from` the column they come from; `landsIn` seconds until the first keel touches (the bell
   * rings 60 s before it; `warned`: a friendly town, `warnedBy`, sent word 30 s before the bell). `first`: the
   * first raid. Its times are `planRaid`'s (src/empire/lights/fighting/raid-plan.ts).
   */
  raid: { id: number; ships: number; raiders: number; from: { x: number; z: number }; warned: boolean; landsIn: number; first?: boolean; warnedBy?: string };
  /** A find was seen for the first time: the bell, its name, its mark on the map. */
  found: { id: string; kind: FindKind; x: number; z: number };
  /** A dead beacon was relit: the shell adds `light` to the light field. */
  relit: { id: string; light: Light };
  /** Carried things set down at a lighthouse (`carryUp`): `n` now, `given` in all, `of` its price. */
  carried: { id: string; what: Carried; n: number; given: number; of: number };
  /** A relit lighthouse's gift came home, once: `name` its folder's (a plain one's: its id). */
  lighthouseGift: { id: string; name: string };
  /**
   * Gold came in (already counted in `gold`). `why`: `'rate'` is a producer's steady income (round sums as it
   * accrues; the town draws nothing for it: passive income), and `'auto'` what the town gathers by itself
   * (drawn nothing for either); every other `why` is one-time pay, shown with a
   * coin: a bubble gathered, a mini-game, salvage, a trader's deal, a spar's barrel on the first night.
   * (Time away and discoveries are their own events, `away` and `discovered`.) Always given by the rules;
   * optional only so that fakes written before it still type-check.
   */
  earned: { at: CellKey; gold: number; why?: EarnedWhy };
  /** Blocks came in (already counted). `at` is where to show them, if anywhere. */
  blocks: { at: CellKey | null; n: number; why: 'discovery' | 'felling' | 'salvage' | 'bought' | 'wreck' | 'woodcutter' | 'fire' | 'sawpit' | 'quarry' | 'lighthouse' };
  /** Stage 4: a ship slides down the slip. */
  launched: { ship: number; kind: ShipKind; yard: string; at: CellKey };
  /** Stage 5a: a survivor town joined the empire: its light is the player's now (drop the `Light.town` flag). */
  joined: { town: string };
  /** Stage 5a: a squad is trained and drills in its barracks' yard. */
  trained: { squad: number; barracks: string };
  /** Stage 5a: a nation's assault: its sails leave its waters (on the map at once), landing in `landsIn` seconds of play. */
  assault: { id: number; nation: NationId; ships: number; raiders: number; from: { x: number; z: number }; landsIn: number };
  /** Stage 5a: the expedition: the fleet sails; their ships come out; the sea fight is over; the squads are ashore. */
  fleetSailed: { nation: NationId; ships: readonly number[]; squads: readonly number[] };
  battle: { nation: NationId; ships: number };
  landed: { nation: NationId; squads: readonly number[]; garrison: number };
  /** Stage 5a: the landing failed: the squads ashore are lost, the survivors sail home. */
  fortLost: { nation: NationId; squads: readonly number[] };
  /** Stage 5a: a nation beaten: its fort's beacon relit (the great light of reach 60). */
  beaten: { nation: NationId; light: Light };
  /** The first of an almanac building: stars, its name, the prize (already counted). */
  discovered: { entry: string; at: CellKey; gold: number; blocks: number };
  /** A boat brings `n` people (already counted). */
  settlers: { n: number };
  /** Round A: a settlers' boat's sail shows at the edge of the light: `n` aboard, landing in `landsIn` seconds of play (then `settlers`). */
  boat: { n: number; landsIn: number };
  /** Round A: the first night's fire never fell to embers: +`blocks` at dawn (already counted). */
  fireHeld: { blocks: number };
  /** Round A: a settler was taught a trade by the player's hand; `home` is their door. */
  taught: { trade: Trade; home: CellKey };
  /** Round A: a big day begins at `at` (a plaza, a chapel, a bandstand, a field) and lasts `lasts` seconds of play. */
  bigDay: { kind: BigDayKind; at: CellKey; lasts: number };
  /** A chapter's goal was met; `n` is the new chapter. */
  chapter: { n: number };
  /** A grower's bonus has ripened. */
  ripe: { key: string };
  /** Back after time away: what the town made meanwhile (already counted), biggest first. */
  away: { hours: number; gold: number; by: readonly { at: CellKey; gold: number }[] };
  /** Anything the HUD shows may have changed. */
  changed: null;
  /** Home 03: a home's wish answered (its good now reaches it). */
  wishAnswered: { home: number; at: CellKey; good: Good };
}

/** A chapter's goal as The town asks shows it: one line, and how far along it is. */
export interface Goal {
  /** English, made with `phrase()`: the interface shows it through `say()`. */
  line: string;
  done: number;
  of: number;
}

export interface Empire {
  // ── read by the interface and the town ──
  readonly gold: number;
  /** Gold per second, from the producers at work now. */
  readonly rate: number;
  /**
   * (Home 10c) The gold a second shown beside the gold: `rate` plus what the town gathered by itself (why
   * `'auto'`: a barn, the taught gatherer) over the last two minutes of play. Not saved; after a load it
   * starts at `rate` and fills in. Only the count reads it: prices, the guide, the scenes and the sim keep `rate`.
   */
  readonly shownRate: number;
  readonly blocks: number;
  readonly people: number;
  /** How many the town's sound houses hold (one person per two house blocks). */
  readonly homes: number;
  /** 0–100. */
  readonly happiness: number;
  /** How well each want is met, 0–1; null while the town is too small to feel it. */
  readonly wants: Readonly<Record<Want, number | null>>;
  readonly lowestWant: Want | null;
  readonly chapter: number;
  readonly goal: Goal;
  /** Seconds of play until the next settlers' boat lands (the town may show its sail coming), or null when none is coming. */
  readonly boatDue: number | null;
  /** The first night (the sky's own, as `sky` reports it): 0 before it falls, 0 → 1 through it, 1 from its dawn on. */
  readonly night: number;
  /**
   * The settlers' boat: wrecked until repaired (chapter 3), what mending her costs in gold, and whether a pier of
   * hers stands at home for the mend (Sea 15: sea/steps.ts; true when the rules are not told where the sea is).
   */
  readonly boat: { repaired: boolean; cost: number; pier: boolean };
  /**
   * (Sea 15) The first boat's steps in order: a pier, the mend (150 gold), the lamp oil (60), casting off (free);
   * each done or not, its gold, and what stops it now. Empty before chapter 3 and once she has cast off.
   */
  boatSteps(): BoatStep[];
  /**
   * (Sea 16b) Where the first boat lies at her home pier: alongside its head, a hand's width off, on the side with
   * open water (sea/steps.ts `homeBerth`; heading as the voyage turns it). Null: no pier of hers stands, or the
   * rules are not told where the sea is.
   */
  pierBerth(): { x: number; z: number; heading: number } | null;
  /** The gold a dead beacon's relighting costs now. */
  readonly beaconPrice: number;
  /** The great lights the empire has made (relit beacons): the shell adds them to the light field at boot. */
  lights(): readonly Light[];

  // ── Round A ──
  /** The landing's fire: its level (0 the wreck's fire, up to 3), its reach, and the next level's price (null at the top). */
  readonly fire: { level: number; reach: number; price: number | null };
  /**
   * Build up the fire: pays the price and answers the landing's new great light, id `'fire'` (the shell puts it
   * in place of the fire's own light); null if not (no gold, at the top, or `setFire` never called). Once fed,
   * `lights()` includes it, so a restored game gets it back at boot.
   */
  feedFire(): Light | null;
  /**
   * The suggestion the town has pencilled on the ground and where (null clears it; one at a time; not saved).
   * The player's first building of that entry, discovered within 300 s of play with its anchor within 3 columns
   * of `at`, pays its discovery prize ×1.5 (rounded up).
   */
  pencil(p: { entry: string; at: CellKey } | null): void;

  // ── Stage 4: the town works ──
  /** The player's ships. */
  ships(): readonly Ship[];
  /** The player's shipyards, each with its menu. */
  yards(): readonly Yard[];
  /** Pay for and lay down a ship on a yard's slip. False: no gold, a slip too short, or one already on it. */
  buildShip(yard: string, kind: ShipKind): boolean;
  /** Put an idle cog on a route to a friendly town (one route per town). False if not. */
  sendTrader(ship: number, town: string): boolean;
  /** Bring a ship off her route (idle again). */
  recall(ship: number): boolean;
  /** The player's own towns (not the survivor towns of `towns()`): the landing first. */
  homeTowns(): readonly HomeTown[];

  // ── Stage 5a: across the water, and the Red Sails ──
  /** Where the sea is (the world's terrain), once at boot: Path, Plaza or Arch laid over water is a bridge. */
  setWater(isWater: (x: number, z: number) => boolean): void;
  /** Gold the bridge squares of these edits would cost (free up to six squares in a span, gold beyond). */
  bridgePrice(edits: readonly Edit[]): number;
  /** Ask a survivor town to join (standing 80, a route run ten minutes of play): event `joined`. */
  askToJoin(town: string): boolean;
  barracks(): readonly Barracks[];
  /** Pay for a squad and take its people; trained after two minutes of clock time (event `trained`). */
  train(barracks: string): boolean;
  squads(): readonly Squad[];
  /** The ships sailing with the flagship. */
  fleet(): readonly number[];
  setFleet(ship: number, on: boolean): boolean;
  /** The ship the player steers (any ship of the player's), or null. */
  readonly flagship: number | null;
  setFlagship(ship: number | null): boolean;
  /** Put a ready squad aboard a ship of the fleet (a cog carries one, a galleon three); null takes her off. */
  board(squad: number, ship: number | null): boolean;
  /** The nations' forts (`WorldPlan`, the Nations owner's), once at boot (not saved: the world gives them back). */
  setNations(forts: readonly { id: NationId; x: number; z: number }[]): void;
  nations(): readonly Nation[];
  /** The shell: a nation's waters came within 40 columns of the player's light or an explored swath. */
  notice(nation: NationId): boolean;
  /** Seconds of play until the next assault sets out (only while the game is played), or null. */
  readonly assaultDue: number | null;
  /** Defence reports an assault's end once (as `raidOver`): the loss is taken; a beaten assault weakens their fort. */
  assaultOver(id: number, r: { repelled: boolean; burnt: number; stolen: boolean }): RaidLoss | null;
  /** The expedition under way (it survives a save: Battle takes it up where it was), or null. */
  expedition(): { nation: NationId; ships: readonly number[]; squads: readonly number[]; phase: 'sailing' | 'battle' | 'landing' } | null;
  /** "Send the fleet": the fleet (flagship and those with her, squads aboard) sails for the nation's fort. */
  sendFleet(nation: NationId): boolean;
  /** Battle: their ships come out (event `battle`). */
  battleBegun(nation: NationId): number;
  /** Battle reports the sea fight once: ships lost on each side. */
  battleOver(nation: NationId, r: BattleResult): boolean;
  /** Battle: the squads are put ashore (event `landed`). */
  landing(nation: NationId): boolean;
  /** The squads reached the fort's beacon: relight it. Answers the great light (reach 60) for the shell. */
  fortTaken(nation: NationId): Light | null;
  /** The landing failed: the squads ashore are lost; the survivors sail home. */
  fortLost(nation: NationId): boolean;
  /** Where the landing's fire stands (the world plan's `landing.fire`), once at boot. */
  setFire(x: number, z: number): void;
  /** The first night's fire: 1 bright, burning down to 0.2 (embers) in three steps of 30 s; 1 after the night. */
  readonly glow: number;
  /** Spars from the wreck left on the sand for the first night's fire (5 at landfall). */
  readonly spars: number;
  /** Throw a spar on: the fire is bright again, and the next of the five things comes to the edge of the light (null: none left, or not the night). */
  feedSpar(): SparGrant | null;
  /** Burn one of the player's blocks: bright for the rest of the night. False: no block, or not the night. */
  feedBlock(): boolean;

  // ── Home 02: jobs by one tap, and one idea at a time ──
  /**
   * The work a tap may start now: each spar left through the first night, each ripe crop, each tree in the
   * light that is not part of a producer; each only while a free person can walk to it in 40 steps or fewer,
   * and not while it is lent. Spars come first, then ripe crops, then trees nearest first.
   */
  hands(): readonly Hand[];
  /**
   * Lend a hand: the nearest free person by the walk goes (the hand is held for them until `lent`); null when
   * it is not offered now. Several may be lent at once, one to each free person. A hold is not saved.
   */
  lend(key: string): Lend | null;
  /** The work is done (the life layer says so): pays once and lets the person go. Null: not lent, or gone. */
  lent(key: string): { gold: number; blocks: number } | null;
  /** Let a lent hand go unpaid (its person could not get there). */
  unlend(key: string): void;
  /** Does the town know this idea yet (a plain fact of the save)? */
  knows(idea: Idea): boolean;
  /** The town has met an idea only the town's view sees (the almanac opened, a wish answered, apples eaten). */
  teach(idea: Idea): void;
  /** Where the wreck's spars lie on the sand, laid by the rules within 12 steps by walk of the fire (those left; `spar:<i>` is index i). */
  sparsAt(): readonly { key: string; at: CellKey }[];
  /** Saplings where trees were felled: where, and seconds of play until each is a tree again (as `stumps`). */
  saplings(): readonly { at: CellKey; back: number }[];
  /** Seconds of play from a new game's start (at dawn) until its first dusk begins; the shell's sky should open so. */
  readonly firstDusk: number;
  /** What the next special piece costs in Blocks now (the first Stall, before gold is known), or null: it costs gold. */
  priceInBlocks(piece: SpecialPiece): number | null;
  /** The trades the hand can teach: how far along each is, and the home of the one taught. */
  apprentices(): readonly { trade: Trade; done: number; of: number; taught: boolean; home: CellKey | null }[];
  /** The big days on now, and how many seconds of play each has left. */
  bigDays(): readonly { kind: BigDayKind; at: CellKey; left: number }[];
  /** Trees felled and not yet grown back: where, and seconds of play until each is back. A stump cannot be felled. */
  stumps(): readonly { at: CellKey; back: number }[];
  /** What has become of each find so far: seen, salvaged, relit, mended (by id). */
  finds(): { seen: readonly string[]; salvaged: readonly string[]; relit: readonly string[]; mended: readonly string[] };
  producers(): readonly Producer[];
  /** The chains' links at work now (both ends staffed): what the town shows carried, from one building to the next. */
  links(): readonly ChainLink[];
  ripe(): readonly Ripe[];
  /** Three almanac buildings that could be made now with what the player holds, not yet made; cheapest first. */
  suggestions(): readonly { entry: string }[];
  /** The special pieces on the tray now: price in gold of the next one, and how many are held unplaced. */
  specials(): readonly { piece: SpecialPiece; price: number; held: number }[];
  /** The gold price of `n` more blocks now. */
  blockPrice(n: number): number;
  on<E extends keyof EmpireEvents>(e: E, fn: (p: EmpireEvents[E]) => void): () => void;

  // ── done by the player, through the interface or the town ──
  /**
   * May these edits be made with what is held? Answers the longest affordable prefix (fences and walls
   * cost a block per three squares, structural pieces one each, ground and greenery nothing, special pieces
   * one held each). `why` says what ran out when not even the first costly edit can be paid. Mist is not
   * asked here (the Light owner's `mayBuild`). Nothing is spent until the edits are seen in `see()`.
   */
  allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' | 'gold' };
  buyBlocks(n: number): boolean;
  buySpecial(piece: SpecialPiece): boolean;
  /** Gather a ripe bonus: a tap (paid now, at the crop), a job (half as much again, paid when carried in), or a barn (by itself: paid now, why 'auto'). */
  gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null;
  /** The town reports each stop a gathering reaches; a job's or a deal's pay arrives at the last. */
  carried(id: number, stop: number): void;
  /** A mini-game was played: `quality` 0–1. Pays gold (fishing) or blocks (felling), tapering after a few goes in a day. */
  jobPaid(job: string, quality: number, at: CellKey): { gold: number; blocks: number };
  /** Repair the boat (from chapter 3) for `boat.cost` gold (no blocks), a pier of hers standing at home. False: not yet, no pier, already done, or too little gold. */
  repairBoat(): boolean;
  /** The world's finds (`WorldPlan.finds`), once at boot. Finds already seen or used are kept by id in the snapshot. */
  setFinds(finds: readonly Find[]): void;
  /** A find is seen (the boat or the land came near it). True the first time (and the `found` event). */
  found(id: string): boolean;
  /** Salvage a wreck, the good timber or a chart fragment, once it has been seen: blocks and gold, once. Null: not salvageable now. */
  salvage(id: string): { blocks: number; gold: number } | null;
  /**
   * Relight a dead beacon the boat has reached (the boat repaired, the beacon seen): costs `beaconPrice` gold.
   * Returns its great light (reach 16) for the shell to add to the light field, and kept in `lights()`; null if not.
   */
  relight(id: string): Light | null;
  /**
   * Mend a ruin once its land is lit: free. Its buildings become the player's, so the first of each kind pays
   * its discovery prize (the `discovered` event at the next `see`, once the shell has applied the repairs). False if not lit or not a ruin.
   */
  mend(id: string): boolean;

  // ── Sea: the voyage's rules (src/empire/lights/sea/: lit water, the lamp, the kit, foundering, the tow) ──
  /** The first boat's kit: lamp oil (needed to cast off), the spyglass, the grapnel. Each bought once and kept. */
  readonly kit: Readonly<Record<KitPiece, boolean>>;
  /** Buy a piece of kit for the mended boat (KIT's gold). False: not mended, already aboard, or too little gold. */
  fitOut(piece: KitPiece): boolean;
  /** Why a craft cannot cast off now (`no-oil`: the first boat has no lamp oil), or null. `going`: she casts off now (null), and the first boat's steps are done (Sea 15). */
  castOff(craft?: 'first' | number, going?: boolean): 'no-oil' | 'unmended' | null;
  /** How far a craft sees far shapes over the mist: 90 columns, 180 with the spyglass (ships from a yard carry one). */
  farSight(craft?: 'first' | number): number;
  /** Why a seen find cannot be salvaged now: `no-grapnel` for a wreck or the timber with no grapnel aboard any craft; null when it can be. */
  salvageWhy(id: string): 'no-grapnel' | 'unseen' | 'done' | 'not-salvage' | null;
  /** Lit water's sources the rules know (relit beacons, lit lighthouses and forts, the sea lights); the shell adds the home pier. */
  litWater(): readonly SeaLight[];
  /** Sea lights (the lightship, bell buoys), saved: lit water of their own reach. */
  seaLights(): readonly SeaLight[];
  addSeaLight(l: SeaLight): void;
  /** The next lighthouse to chase: the lowest number of 1 to 10 not lit; with all ten lit the Great one; then null. */
  nextLighthouse(): { id: string; x: number; z: number } | null;
  // ── Lighthouses: the chain (src/empire/lights/lighthouses/) ──
  /** The world's chain of lighthouses (`WorldPlan.lighthouses`), once at boot. With none set, the beacon finds are the chain. */
  setLighthouses(list: readonly LighthousePlace[]): void;
  /** The chain, by number, each with its state and its price. */
  lighthouses(): readonly Lighthouse[];
  /** Once three of the ten are lit: the lowest dead one past the next that lies within 105 of the fire or a lit one (never the Great one), or null. */
  farLighthouse(): { id: string; x: number; z: number } | null;
  /** What relighting one costs (a fort: 0, it is won by beating its nation); null if it is none of the chain. */
  lighthousePrice(id: string): { gold: number } | null;
  /** What that lighthouse still wants carried out, each kind its price has (0: all set down; lit: none); null if it is none of the chain. */
  owed(id: string): Partial<Record<Carried, number>> | null;
  /**
   * Load one boatload of `what` onto a craft (default the first boat, mended and afloat; or a ship's id): her kind's
   * trip, or less if less is owed by the dead lighthouses or she has less. Oil is bought as it goes aboard
   * (50 gold a cask); blocks come out of her blocks. Answers how many went aboard (0: none). One craft carries at a time.
   */
  load(what: Carried, craft?: 'first' | number): number;
  /** What is aboard for the lighthouses, and on which craft (nothing while her hull lies sunk with it in her hold). */
  aboard(): { oil: number; blocks: number; craft: 'first' | number };
  /** Set down at this lighthouse what is aboard that it still wants (its guard willing): contested from now; `carried` for each kind. Answers what was set down. */
  carryUp(id: string): Record<Carried, number>;
  /** Why this lighthouse cannot be relit now, or null (the voyage's own checks aside: seen, mended, already lit). */
  relightBlock(id: string): RelightBlock | null;
  /** The hulls lying where they sank. */
  sunk(): readonly Sunk[];
  /** A craft founders at a point (the voyage, with wrecks on): she becomes a sunk record; answers its id. */
  sink(craft: { kind: Exclude<CraftKind, 'dinghy'>; ship: number | null; x: number; z: number }): number;
  /** Pay to raise a sunk hull (a quarter of her kind's price; free if already paid): null when she is in tow, else why not. */
  raise(sunkId: number): 'gold' | 'none' | null;
  /** A towed hull reached the home pier or a yard's quay: afloat again with her kit and hold whole. */
  afloat(sunkId: number): boolean;
  /** A raid has reached this empire: safety counts from now on (raids call it themselves). */
  setRaided(): void;
  /** Every foe in the world now (fighting/foes.ts): what the guns may fire at, by whose rules, hits taken. */
  foes(): readonly Foe[];

  // ── Stage 3: towns, the trader, raids, Mend, powers ──
  /** The world's survivor towns (`WorldPlan.towns`), once at boot. Standing, met and the trader's clock are saved by id. */
  setTowns(towns: readonly Town[]): void;
  towns(): readonly TownState[];
  /** The player's boat or light first reaches a town. True the first time (and the `met` event). */
  meet(id: string): boolean;
  /** The trader at the player's shore now, or null. */
  traderHere(): TraderCall | null;
  /**
   * Do deal `index` of the trader here. Blocks: paid in gold at once (`gathering` null). A load: answers the
   * gathering (crates from the producer to her boat; gold on the last `carried`); a hand-caught load waits for
   * the next fishing job (`gathering` null, `fish` true). +8 standing and `traded` when done.
   */
  deal(town: string, index: number): { ok: true; gathering: Gathering | null; fish: boolean } | { ok: false; why: 'gone' | 'done' | 'gold' | 'nothing' };
  /** A gift of gold: +1 standing per 25 gold, at most +10 a town day. Answers the standing gained (0: nothing given). */
  gift(id: string, gold: number): number;
  /** The shell reports any input (seconds of play): raids set out only in a game touched in the last 120 s. */
  touched(play: number): void;
  /** Seconds of play until the next raid sets out, or null (none planned, or one under way). */
  readonly raidDue: number | null;
  /** The raid under way, or null. */
  readonly raiding: number | null;
  /**
   * Defence reports a raid's end once, at its plan's end: the plan's outcome (`outcomeOf(plan)`), or the old report
   * (`burnt` buildings burnt out, `stolen` whether raiders reached the treasury). The rules take the gold (at most
   * 10% of it, 50 at most; the first raid 15 at most) and answer the loss with its end line (`said`). A second
   * report of the same raid changes nothing (and answers null).
   */
  raidOver(id: number, r: { repelled: boolean; burnt: number; stolen: boolean } | RaidOutcome): RaidLoss | null;
  /** Mend's price for `squares` damaged squares: one block per three, or gold at 80% of those blocks' price. `raid`: not while raiders are here. */
  mendPrice(squares: number): { blocks: number; gold: number; raid?: true };
  /** Pay for a mend (before the builders start). False: not enough, or a raid is on. */
  payMend(squares: number, paidWith: 'blocks' | 'gold'): boolean;
  /**
   * Hold the raids for `why` ('away', 'helm', 'fight') while `on`: no raid sets out and the time to the next one
   * does not run; when the last hold lifts, the next is at least 30 s off. Not saved: callers set it again.
   */
  holdRaids(why: string, on: boolean): void;
  /** The powers drawer: each power's price and how many are held. */
  powers(): readonly { power: Power; price: number; held: number }[];
  buyPower(power: Power): boolean;
  /** Spend one held. False if none. */
  usePower(power: Power): boolean;

  // ── fed by the shell ──
  /** The sky each tick: its part and how far through it (0–1). The rules only read it (the first night, the fire). */
  sky(part: 'day' | 'dusk' | 'night' | 'dawn', progress: number): void;
  see(world: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void;
  tick(now: number, play: number): void;
  /** Plain data, saved with the world; `createEmpire(seed, snapshot, now)` restores it. */
  snapshot(): unknown;

  // ── Home 03: what goods are for ──
  /** At most three wishes, worst home first; at least one until every home has five goods. */
  wishes(): readonly Wish[];
  /** A seller's unsold loads above ten, by good, summed over the town's sellers (a trader's to buy). */
  stock(good: Good): number;

  // ── Home 03b: people start from the first town ──
  /**
   * Take up to n people with no home onto a boat at the first town's pier (the landing by the fire). Answers how
   * many went. They stay the town's people (`people` counts them), carried until `land`.
   */
  embark(n: number): number;
  /**
   * Set down up to n of those carried at `at` (ground within three columns of it); every home within 30 steps
   * on foot of that place counts as reached from then on. Answers how many came ashore (0: none carried, or no
   * ground there).
   */
  land(n: number, at: CellKey): number;
  /** How many people the boat is carrying now (`carried`, a gathering's stop, is another thing). */
  carrying(): number;
  /** The homes no walk from the first town's pier reaches (nor 30 steps from a place landed at): empty, and why. */
  unreached(): readonly Unreached[];

  // ── Home 06d: the rules' own answers the interface has guessed at ──
  /** The Flag's offer: whether it may be planted now, and if not, what is missing (once offered it stays offered). */
  flagOffer(): FlagOffer;
  /** What would answer a home's wish (one of `wishes()`), or null when that home wishes for nothing now. */
  wishAnswer(w: Pick<Wish, 'home' | 'good'>): WishAnswer | null;
  /**
   * (Home 06e) Would `piece` standing on `at` answer this home's wish (steps on foot from its door, as the
   * rules count them)? Null when the home is not known or the good is never wished for (grain, flour).
   */
  wouldAnswer(w: Pick<Wish, 'home' | 'good'>, piece: ProducerKind, at: CellKey): WouldAnswer | null;

  // ── Platform 10: the playtest panel's hooks ──
  /** Only the shell's debug mode (`debug=1`, src/app/debug.ts) calls these; never the game. Absent in fakes. */
  readonly debug?: EmpireDebug;
}

/**
 * (Platform 10) The playtest panel's hooks into the rules (src/empire/lights/empire.ts). Quiet: no coin, no event
 * but `changed`, so what was just paid still plays first and the top-up after it shows nothing of its own.
 */
export interface EmpireDebug {
  /** Gold to at least `gold` and the Blocks in hand to at least `blocks` (never lowered). True if either rose. */
  topUp(gold: number, blocks: number): boolean;
  /** Every almanac building found (no prize paid), every idea known, the Flag offered and one in hand. */
  openAll(): void;
}

/**
 * (Home 06e) Whether a piece on a square would answer a wish. `answers`: it would. `steps`: on foot from the
 * home's door to the square (`onFoot`), else along the grid; null when no walk reaches it within `within`.
 * `within`: the steps the rules allow this piece (10 for the good's maker, 16 for a seller of it, 0 for a piece
 * that neither makes nor sells it). `fed`, for a seller: whether a staffed maker of the good stands within a
 * carry of the square (null for the maker itself, or a piece that cannot answer).
 */
export interface WouldAnswer {
  answers: boolean;
  steps: number | null;
  within: number;
  onFoot: boolean;
  fed: boolean | null;
}

/**
 * (Home 06d) The Flag's offer, the rules' own (src/empire/lights/home/offer.ts). `people`: counted now;
 * `goods`: the different goods reaching the best-served home (`goodsShort` of `need.goods` more are wanted).
 * Once `offered` it stays so (kept in the save).
 */
export interface FlagOffer {
  offered: boolean;
  people: number;
  peopleShort: number;
  goods: readonly Good[];
  goodsShort: number;
  need: { people: number; goods: number };
}

/**
 * (Home 06d) What answers a wish. `build`: nothing that makes the good stands; build `piece` (`entry`, its
 * almanac entry, where it has one; `offered`: the player may build it now). `nearer`: the good is made, but no
 * `piece` stands near enough this home: one must stand within `within.steps` steps on foot of `within.at` (the
 * home's door; steps along the grid are the least that is); `nearest` is the nearest standing now and its steps,
 * on foot (`onFoot`) or, where no walk is known, along the grid; `from`, for a seller, the staffed maker its loads come from (a seller takes a load from at
 * most `from.steps` steps). (Home 12b: the old `hands` answer is gone; every place works the moment it stands.)
 */
export type WishAnswer =
  | { kind: 'build'; good: Good; piece: ProducerKind; entry: string | null; offered: boolean }
  | {
      kind: 'nearer';
      good: Good;
      piece: ProducerKind;
      within: { at: CellKey; steps: number };
      nearest: { key: string; at: CellKey; steps: number; onFoot: boolean } | null;
      from: { key: string; kind: ProducerKind; at: CellKey; steps: number } | null;
    };

/** A home people cannot get to (Home 03b): its door, and why (`no-walk`: no walk from the first town's pier). */
export interface Unreached {
  home: number;
  at: CellKey;
  why: 'no-walk';
}

export { createEmpire } from './lights/empire';
