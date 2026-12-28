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

import type { Realm } from './lights/home/realm';
import type { CellKey, Dir4 } from '@/core/grid';
import type { GunPiece } from '@/core/guns';
import type { EarnerKind, HarbourKind } from '@/core/whole';
import type { Edit, World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { RuinWhat } from '@/world/big/ruins';
import type { Light, LightMask } from './light';
import type { SeaLight } from './lights/sea/water';
import type { Sunk } from './lights/sea/state';
import type { PowerId } from './lights/lighthouses/powers';
import type { BoatStep } from './lights/sea/steps';
import type { BoatKind } from './lights/sea/boats';
import type { CraftKind } from './lights/sea/tuning';
import type { Foe } from './lights/fighting/foes';
import type { RaidOutcome, RaidSaid } from './lights/fighting/raid-plan';

export type { RoughPatch, SeaFelt, SeaLight } from './lights/sea/water';
export type { Sunk } from './lights/sea/state';
export type { BoatStep, BoatStepName, BoatStepStop } from './lights/sea/steps';
export type { CraftKind } from './lights/sea/tuning';


export type SpecialPiece = 'stall' | 'fountain' | 'windmill' | 'lighthouse' | 'cannon' | 'monument' | 'brickworks' | 'factory' | 'sawpit' | 'quarry' | 'boatyard' | 'runway' | HarbourKind | EarnerKind | GunPiece;
export const SPECIAL_PIECES: readonly SpecialPiece[] = ['stall', 'fountain', 'windmill', 'lighthouse', 'cannon', 'monument', 'brickworks', 'factory', 'sawpit', 'quarry', 'marketpost', 'greatmarket', 'drydock', 'seafort', 'boatyard', 'fishmarket', 'countinghouse', 'glassworks', 'exchange', 'mint', 'longgun', 'greatgun', 'mortar', 'greatmortar', 'runway'];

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
  /** Stage 4: blocks, slowly, not gold (a `blocks` event with why `sawpit` / `quarry` at the building). */
  | 'sawpit'
  | 'quarry'
  /** (Home 18) Blocks too: a small house, two squares of Path and a Tower for its kiln. */
  | 'brickworks'
  | 'factory'
  /** (Home 38) The five that earn. */
  | EarnerKind;

export interface Producer {
  /** Stable while the building stands: `kind@anchor` (the anchor is its smallest cell). */
  key: string;
  kind: ProducerKind;
  /** Where its gold rises: outside its door, a stall's counter, a pier's head. */
  at: CellKey;
  /** Gold per second now: its plain rate (Platform 29), 0 for a Stall with nothing to sell. */
  rate: number;
  /** (Home 12) Always true for the rules' producers: every place works from the moment it stands. */
  staffed: boolean;
  /** (Home 18) What share of its kind's full pay it earns here: 1, less for each further one of a kind in a town. */
  share?: number;
  /** (Home 30) `of`: it stands side by side with others of its kind and is one with them, the one of this key, which makes for them all. */
  /** (Home 18) A block works: Blocks a minute, its level, whether it stands on its best ground, its next level's price (null: the top). */
  work?: { blocks: number; level: 1 | 2 | 3; good: boolean; next: { gold: number; blocks: number; makes: number } | null; of?: string };
}

/** (Home 31) What a building of hers is and does: one of `gold` (a second), `blocks` (a minute), `people`, `defends`. */
export interface Tells {
  kind: ProducerKind | 'house' | GunPiece | 'tower' | 'keep' | 'wall';
  cells: readonly CellKey[];
  gold: number;
  blocks: number;
  people: number;
  defends: boolean;
  /** (Home 38) What pays gold: the towns that joined her, the lighthouses lit, (Sea 49) the areas discovered, and how many times its first pay it pays for them. */
  reach?: { towns: number; lights: number; areas: number; times: number };
  /** (Home 39) What it pays before her reach and before any house: gold a second. */
  own?: number;
  /** (Home 39) What sells: houses joined to it by road, the most it can serve, and what they add (0.6: 60%). */
  roads?: { houses: number; most: number; adds: number };
}

/** (Home 39) A building of hers that sells, as the roads serve it. */
export interface Served {
  key: string;
  kind: ProducerKind;
  cells: readonly CellKey[];
  /** The squares of road it stands on, and the houses they bring: their structures. */
  road: readonly CellKey[];
  houses: readonly number[];
  most: number;
  adds: number;
}

/** (Home 18) The market post: whether it stands, what it costs, where the arrow points (−1 she sold many … 1 she bought many). */
export interface MarketState {
  stands: boolean;
  lean: number;
}

/** Stage 4: a ship of the player's (design 12). `route`: the friendly town she trades with. */
/** (Sea 22) The pathfinder (an explorer, the widest lamp) and the frigate (a fighting ship) build in a yard too. */
/** (Sea 43) `BoatKind`: the Boatyard's boats (./lights/sea/boats). */
export type ShipKind = 'skiff' | 'cog' | 'galleon' | 'pathfinder' | 'frigate' | 'ironclad' | BoatKind;
export interface Ship {
  id: number;
  kind: ShipKind;
  state: 'building' | 'idle' | 'route';
  /** 0–1 while building (clock time, also while away); 1 once launched. */
  progress: number;
  route: string | null;
  /** The shipyard she was built at (its key). */
  yard: string;
  /** Stage 5a: her guns (a cog one, a galleon six a side). */
  guns?: number;
  /** Stage 5a: sailing with the flagship. */
  inFleet?: boolean;
}

/** Stage 5a: a hostile nation (design 11.2). The first is the Red Sails. */
export type NationId = 'red-sails' | 'iron-fleet' | 'grey-court';
export interface Nation {
  id: NationId;
  /** It has noticed the player (its waters came within reach of the player's light or an explored swath). */
  noticed: boolean;
  /** Its fort's ships and the men on its walls now. */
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
  /** (Sea 24) Its tier, 1–5 (src/empire/lights/sea/yard.ts): how big it looks (Home 37: no ship waits for it). 0: a Dock of its slip is gone, nothing is built. */
  slip: number;
  /** (Sea 24) The same: its tier. */
  tier?: number;
  /**
   * (Sea 24) Where its next tier goes (the part, its columns still to build, its houses' ground), or null at the top.
   * (Sea 28) `slip`: Docks of its slip to put back (tier 0); `moved`: not in its usual place (taken), beside the yard
   * where it fits; `cramped`: nowhere beside the yard fits it (`cols` empty).
   * (Home 30) `more`: how many more of its piece, joined to the yard anywhere, make the tier; `onto`: those that count already.
   */
  grow?: { part: 'slip' | 'shed' | 'long' | 'quay' | 'loft' | 'works'; cols: readonly { x: number; z: number }[]; y: number; moved?: boolean; cramped?: boolean; more?: number; onto?: readonly { x: number; z: number }[] } | null;
  /** (Sea 28) A yard of pieces: its pieces as the rules read them (src/empire/lights/sea/yard.ts `YardPiece`), drawn so. */
  pieces?: readonly { kind: 'slip' | 'quay' | 'shed' | 'loft' | 'works' | 'more'; cols: readonly { x: number; z: number }[]; y: number; dx: number; dz: number; n: number; x: number; z: number; tops?: readonly number[] }[];
  /**
   * (Home 37) The one list of ships, small to great, the same at every yard. `unlock`: gold to unlock her kind, once (0: it is);
   * `price` and `blocks`: each ship of it; `can`: she can be laid down now.
   */
  offers: readonly { kind: ShipKind; unlock: number; price: number; blocks: number; minutes: number; can: boolean }[];
  /** A ship on the slip now (its id), or null. */
  building: number | null;
}
/** (Sea 43) A shipyard of hers that is one whole boathouse, from an older town (./lights/sea/boatyard.ts). */
export interface Boatyard extends Yard {
  house: CellKey;
  /** The way it runs, from its back to the water. */
  rot: Dir4;
  /** Docks to put back in its slip at level 0; else those to its next level (null: the top). */
  more: number | null;
  /** The Docks built onto it, in the order they were reached from its slip. */
  onto: readonly CellKey[];
}
export const isBoathouse = (y: Yard): y is Boatyard => 'house' in y;
/** Stage 4: one of the player's own towns (the landing, and each Flag planted more than 40 columns from another). */
export interface HomeTown {
  id: string;
  flag: CellKey;
  people: number;
  homes: number;
}

/** A grower's ripe bonus: a bubble bobs over `at` until it is gathered. */
export interface Ripe {
  key: string;
  at: CellKey;
  kind: ProducerKind;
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

/**
 * Home 02 (one idea at a time): the ideas a town meets, in the order a new game meets them. Each is a plain fact
 * of the save (`Empire.knows`): a home stands; one Discovery made; the fire built up; more than two people; an
 * orchard standing; a load once sold; a Block once bought.
 */
export type Idea = 'roof' | 'shape' | 'fire' | 'people' | 'orchard' | 'gold' | 'buying';
export const IDEAS: readonly Idea[] = ['roof', 'shape', 'fire', 'people', 'orchard', 'gold', 'buying'];
/** Ideas since cut (Slice 03b: the almanac, the first chain, wishes, the Flag): an old save's marks of them are dropped on load. */
export const CUT_IDEAS: readonly string[] = ['almanac', 'chain', 'wish', 'flag'];

/**
 * A find of the world (design 8): placed by the generator (`WorldPlan.finds`, the Voyage owner's) and handed to
 * the empire with `setFinds` once the world is made (it is not saved with the empire: the world gives it back).
 */
export type FindKind = 'wreck' | 'ruin' | 'beacon' | 'timber' | 'shoal' | 'fragment' | 'rescue';
export interface Find {
  id: string;
  kind: FindKind;
  x: number;
  z: number;
  landmass: number;
  /** (Home 35) A ruin worth mending: the building it was, and the way its door looks (src/world/big/ruins.ts). */
  what?: RuinWhat;
  face?: number;
}

/**
 * The lights (Lighthouses, src/empire/lights/lighthouses/): win a place, light its light, get its power; enough
 * lights wake the Great Lighthouse. Placed by the world (`WorldPlan.lighthouses`) and handed over with
 * `setLighthouses` at boot (not saved). Number 1 is the find `beacon`, 3 and 4 the near sea's other two, 5 the Mole
 * Light, 6 the Red Sails' fort (`fort:red-sails`), 11 the Great one (`great`), 12 on the wonders' (`wonder-<slot>`).
 */
export type LighthouseKind = 'headland' | 'rock' | 'mole' | 'fort' | 'great' | 'wonder';
export interface LighthousePlace {
  n: number;
  id: string;
  x: number;
  z: number;
  kind: LighthouseKind;
  /** Open sea where a boat lies off it. */
  off: { x: number; z: number };
}
/** A light and where it stands: lit (relit, or its fort's nation beaten), contested (its taking begun) or dead; its step (null: no goal). */
export interface Lighthouse extends LighthousePlace {
  state: 'lit' | 'contested' | 'dead';
  step: 'near' | 'wonder' | 'great' | null;
}
/** Why a light cannot be lit now: the Great one still asleep, or its place still held (not won). */
export type RelightBlock = 'asleep' | 'held';

/** A good a survivor town makes or wants (any carried good but ship goods). */
/** The goods a town makes (a survivor town's, a trader's deal). */
export type Good = 'grain' | 'flour' | 'loaves' | 'fish' | 'apples' | 'wool' | 'herbs' | 'honey';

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
 * tapped (paid at the tap); `'auto'` is what the town gathers by itself (a barn):
 * quiet, no coin, like `'rate'`.
 */
export type EarnedWhy = 'rate' | 'gather' | 'auto' | 'job' | 'salvage' | 'deal' | 'away' | 'discovery';

export interface EmpireEvents {
  /** A raid's loss was taken (`raidOver`, or a raid never reported closed by the rules): `gold` carried off. */
  raidEnded: { id: number; repelled: boolean; burnt: number; gold: number };
  /** (Home 35) A ruin worth mending was mended: `sight`, columns its gift shows her on the map round `shows`. */
  mended: { id: string; what: RuinWhat; x: number; z: number; sight: number; shows: { x: number; z: number } };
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
  blocks: { at: CellKey | null; n: number; why: 'discovery' | 'felling' | 'salvage' | 'bought' | 'wreck' | 'sawpit' | 'quarry' | 'brickworks' | 'factory' | 'lighthouse' | 'ruin' };
  /** Stage 4: a ship slides down the slip. */
  launched: { ship: number; kind: ShipKind; yard: string; at: CellKey };
  /** Stage 5a: a survivor town joined the empire: its light is the player's now (drop the `Light.town` flag). */
  joined: { town: string };
  /** Stage 5a: a nation's assault: its sails leave its waters (on the map at once), landing in `landsIn` seconds of play. */
  assault: { id: number; nation: NationId; ships: number; raiders: number; from: { x: number; z: number }; landsIn: number };
  /** Stage 5a: the expedition: the fleet sails; their ships come out. */
  fleetSailed: { nation: NationId; ships: readonly number[] };
  battle: { nation: NationId; ships: number };
  /** Stage 5a: a nation beaten: its fort's beacon relit (the great light of reach 60). */
  beaten: { nation: NationId; light: Light };
  /** The first of an almanac building: stars, its name, the prize (already counted). */
  discovered: { entry: string; at: CellKey; gold: number; blocks: number };
  /** A boat brings `n` people (already counted). */
  settlers: { n: number };
  /** Round A: a settlers' boat's sail shows at the edge of the light: `n` aboard, landing in `landsIn` seconds of play (then `settlers`). */
  boat: { n: number; landsIn: number };
  /** A chapter's goal was met; `n` is the new chapter. */
  chapter: { n: number };
  /** A grower's bonus has ripened. */
  ripe: { key: string };
  /** Back after time away: what the town made meanwhile (already counted), biggest first. */
  away: { hours: number; gold: number; by: readonly { at: CellKey; gold: number }[] };
  /** Anything the HUD shows may have changed. */
  changed: null;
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
   * `'auto'`: a barn) over the last two minutes of play. Not saved; after a load it
   * starts at `rate` and fills in. Only the count reads it: prices, the guide, the scenes and the sim keep `rate`.
   */
  readonly shownRate: number;
  /** (Home 33) Nobody has touched the game for three minutes of play: the town makes a quarter of its gold and its Blocks (the shown rate says so) till the next touch. */
  readonly resting?: boolean;
  /** (Home 31) The Blocks a minute her works make now: the sum of what the rules pay (`home/rules.ts` cutTick). */
  readonly blocksAMinute?: number;
  readonly blocks: number;
  readonly people: number;
  /** How many the town's sound houses hold (one person per two house blocks). */
  readonly homes: number;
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
   * (Sea 15) The first boat's steps in order: the mend (25 gold), a pier, casting off (free);
   * each done or not, its gold, and what stops it now. Empty before chapter 3 and once she has cast off.
   */
  boatSteps(): BoatStep[];
  /**
   * (Sea 16b) Where the first boat lies at her home pier: alongside its head, a hand's width off, on the side with
   * open water (sea/steps.ts `homeBerth`; heading as the voyage turns it). Null: no pier of hers stands, or the
   * rules are not told where the sea is.
   */
  pierBerth(): { x: number; z: number; heading: number } | null;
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
  /** (Home 37) Pay once to unlock a kind of ship. False: it is, no yard of hers stands, or not the gold. */
  unlockShip(kind: ShipKind): boolean;
  /** Pay for and lay down a ship on a yard's slip. False: her kind is locked, no gold or Blocks, a Dock of the slip gone, or one already on it. */
  buildShip(yard: string, kind: ShipKind): boolean;
  /** Put an idle cog on a route to a friendly town (one route per town). False if not. */
  sendTrader(ship: number, town: string): boolean;
  /** Bring a ship off her route (idle again). */
  recall(ship: number): boolean;
  /**
   * (Slice 05) A ship's upgrades (hull, guns, sails; 0–3 each): `'first'` the first boat, else a shipyard ship's id.
   * Optional so a fake written before need not have it (the dock card then reads level 0).
   */
  upgrades?(ship: 'first' | number): Readonly<Record<'hull' | 'guns' | 'sails', number>>;
  /**
   * (Slice 05) Buy the next level of one of her upgrades: its gold and blocks are taken. Null: bought; else why not
   * (`top`: at level 3; `gold` or `blocks`: too few; `ship`: no such ship afloat of hers).
   */
  upgrade?(ship: 'first' | number, what: 'hull' | 'guns' | 'sails'): null | 'top' | 'yard' | 'gold' | 'blocks' | 'ship';
  /** The player's own towns (not the survivor towns of `towns()`): the landing first. */
  homeTowns(): readonly HomeTown[];
  /**
   * (Platform 27) Who lives in each of her homes now: the house's structure id → its people (the homes fill in the
   * order built, up to `people`). The town walks these and nobody else. Optional so a fake need not have it.
   */
  households?(): ReadonlyMap<number, number>;

  // ── Stage 5a: across the water, and the Red Sails ──
  /**
   * Where the sea is (the world's terrain), once at boot: Path, Plaza or Arch laid over water is a bridge. `ground`:
   * the land's height (cells) of a column, 0 at sea, so her balls come down on a hill and never pass through it.
   */
  setWater(isWater: (x: number, z: number) => boolean, ground?: (x: number, z: number) => number): void;
  /** Gold the bridge squares of these edits would cost (free up to six squares in a span, gold beyond). */
  bridgePrice(edits: readonly Edit[]): number;
  /** (Slice 04d) The gold her next Dock on the water costs (her first two are free). Optional for older fakes. */
  dockPrice?(): number;
  /** Ask a survivor town to join (standing 80, a route run ten minutes of play): event `joined`. */
  askToJoin(town: string): boolean;
  /** The ships sailing with the flagship. */
  fleet(): readonly number[];
  setFleet(ship: number, on: boolean): boolean;
  /** The ship the player steers (any ship of the player's), or null. */
  readonly flagship: number | null;
  setFlagship(ship: number | null): boolean;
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
  expedition(): { nation: NationId; ships: readonly number[]; phase: 'sailing' | 'battle' } | null;
  /** "Send the fleet": the fleet (flagship and those with her) sails for the nation's fort. */
  sendFleet(nation: NationId): boolean;
  /** Battle: their ships come out (event `battle`). */
  battleBegun(nation: NationId): number;
  /** Battle reports the sea fight once: ships lost on each side. Won, their fort is taken at once (event `beaten`). */
  battleOver(nation: NationId, r: BattleResult): boolean;
  /** Where the landing's fire stands (the world plan's `landing.fire`), once at boot. */
  setFire(x: number, z: number): void;

  // ── Home 02: one idea at a time; (Platform 29) felling where she clicks ──
  /** The trees she may fell now: in the light, not a building's, not a sapling; none before the first roof. */
  fellable(): readonly CellKey[];
  /** Fell the tree at `cell`: it comes down now and its Block arrives (event `blocks`, why 'felling'). Null: not one she may fell. */
  fell(cell: CellKey): { blocks: number } | null;
  /** Does the town know this idea yet (a plain fact of the save)? */
  knows(idea: Idea): boolean;
  /** The town has met an idea only the town's view sees (apples picked). */
  teach(idea: Idea): void;
  /** Seconds of play from a new game's start (at dawn) until its first dusk begins; the shell's sky should open so. */
  readonly firstDusk: number;
  /** (Slice 04d) Seconds of play in all (the year's count is read from it). Optional for older fakes. */
  readonly played?: number;
  /** What the next special piece costs in Blocks now (the first Stall, before gold is known), or null: it costs gold. */
  priceInBlocks(piece: SpecialPiece): number | null;
  /** Trees felled and not yet grown back: where, and seconds of play until each is back. A stump cannot be felled. */
  stumps(): readonly { at: CellKey; back: number }[];
  /** What has become of each find so far: seen, salvaged, relit, mended (by id). */
  finds(): { seen: readonly string[]; salvaged: readonly string[]; relit: readonly string[]; mended: readonly string[] };
  producers(): readonly Producer[];
  /** (Home 31) What the building of hers at `cell` is and does; `id`, `cells`: the structure it is of. Null: none of hers. */
  tells?(cell: CellKey, id: number | null, cells: readonly CellKey[]): Tells | null;
  /** (Home 39) Her buildings that sell, with the roads and houses that serve each. */
  served?(): readonly Served[];
  /** (Home 39) What a house, or road, laid on these squares would add to each of them by its key (0.05: 5%). */
  wouldServe?(cells: readonly CellKey[], what: 'house' | 'road'): ReadonlyMap<string, number>;
  /** (Home 39) What these squares of Garden, or this Tree, would add to a field or an orchard of hers: gold a second. */
  wouldGrow?(cells: readonly CellKey[], what: 'garden' | 'tree'): number;
  ripe(): readonly Ripe[];
  /** Three almanac buildings that could be made now with what the player holds, not yet made; cheapest first. */
  /** (Slice 04d) `isNew`: a kind not on her bar yet (the tries bring new kinds one at a time). */
  suggestions(o?: { isNew?(kind: string): boolean }): readonly { entry: string }[];
  /** The special pieces on the tray now: price in gold of the next one, and how many are held unplaced. */
  specials(): readonly { piece: SpecialPiece; price: number; held: number }[];
  /** The gold price of `n` more blocks now. */
  blockPrice(n: number): number;
  /** (Home 18) What one more of this kind would earn in the town nearest (x, z): gold a second, or a works' Blocks a minute (`good`: on its best ground). */
  paysNext(kind: ProducerKind, at?: { x: number; z: number } | null, good?: boolean): { gold: number; blocks: number; share: number };
  /**
   * (Home 30) What a works or a dock of hers becomes with `n` more of `piece` set on these squares beside it: its level then, or,
   * short of the next level, that level and how many more it wants (`more`); what it makes at that level. Null: beside none.
   */
  joins?(piece: string, cells: readonly CellKey[], n?: number): { kind: ProducerKind; level: 1 | 2 | 3; more: number; gold: number; blocks: number } | null;
  /** (Home 18) How many of this kind stand in the town nearest (x, z). */
  standing?(kind: ProducerKind, at: { x: number; z: number }): number;
  /** (Home 18) The block works on her build bar now, in the order they come. */
  worksOffered(): readonly ('sawpit' | 'quarry' | 'brickworks' | 'factory' | 'runway' | HarbourKind | EarnerKind)[];
  /** (Home 18) Buys a block works' next level (its producer's key): false: at the top, no such yard, or not enough. */
  growWork(key: string): boolean;
  /** (Home 18) Her settlements and their charters, her trade routes, the great works (src/empire/lights/home/realm.ts). */
  readonly realm: Realm;
  /** (Home 18) Her market posts. */
  market(): MarketState;
  /** What `n` Blocks sell for now; sells them. */
  sellPrice(n: number): number;
  sellBlocks(n: number): boolean;
  on<E extends keyof EmpireEvents>(e: E, fn: (p: EmpireEvents[E]) => void): () => void;

  // ── done by the player, through the interface or the town ──
  /**
   * May these edits be made with what is held? Answers the longest affordable prefix (fences and walls
   * cost a block per three squares, structural pieces one each, ground and greenery nothing, special pieces
   * one held each). `why` says what ran out when not even the first costly edit can be paid. Mist is not
   * asked here (the Light owner's `mayBuild`). Nothing is spent until the edits are seen in `see()`.
   */
  allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' | 'gold' };
  /** (Home 40) May the town go to `to` by an undo or a redo: what it takes back counted for what it lays again. */
  affords?(to: World): { ok: true } | { ok: false; why: 'blocks' | 'special'; piece?: SpecialPiece };
  /** (Home 40) This block is one she placed (not the world's own); and all of those a world holds, in its order. */
  hers?(b: { seq: number }): boolean;
  pieces?(w: World): readonly CellKey[];
  buyBlocks(n: number): boolean;
  buySpecial(piece: SpecialPiece): boolean;
  /** Gather a ripe bonus: a tap (paid now, at the crop), or a barn (by itself: paid now, why 'auto'). */
  gather(key: string, by: 'tap' | 'auto'): Gathering | null;
  /** The town reports each stop a gathering reaches; a deal's pay arrives at the last. */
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
   * Relight a dead beacon the boat has reached (the boat repaired, the beacon seen, its place won): free.
   * Returns its great light (reach 16) for the shell to add to the light field, and kept in `lights()`; null if not.
   */
  relight(id: string): Light | null;
  /**
   * Mend a ruin once its land is lit: free. Its buildings become the player's, so the first of each kind pays
   * its discovery prize (the `discovered` event at the next `see`, once the shell has applied the repairs). False if not lit or not a ruin.
   */
  mend(id: string): boolean;

  // ── Sea: the voyage's rules (src/empire/lights/sea/: lit water, the lamp, foundering) ──
  /** Why a craft cannot cast off now, or null. `going`: she casts off now (null), and the first boat's steps are done (Sea 15). */
  castOff(craft?: 'first' | number, going?: boolean): 'unmended' | null;
  /** How far a craft sees far shapes over the mist: 90 columns for every craft. */
  farSight(craft?: 'first' | number): number;
  /** Why a seen find cannot be salvaged now, or null when it can be. */
  salvageWhy(id: string): 'unseen' | 'done' | 'not-salvage' | null;
  /** Lit water's sources the rules know (relit beacons, lit lighthouses and forts, the sea lights); the shell adds the home pier. */
  litWater(): readonly SeaLight[];
  /** Sea lights (the lightship, bell buoys), saved: lit water of their own reach. */
  seaLights(): readonly SeaLight[];
  addSeaLight(l: SeaLight): void;
  // ── Lighthouses: the lights (src/empire/lights/lighthouses/) ──
  /** The goal now: the nearest light still dark (the near sea's three first, Firstlight the first of all), the Great one once it is awake; null: none. */
  nextLighthouse(): { id: string; x: number; z: number } | null;
  /** The world's lights that stand (`standingLights`), once at boot. With none set, the beacon finds are the lights. */
  setLighthouses(list: readonly LighthousePlace[]): void;
  /** The lights, by number, each with its state. */
  lighthouses(): readonly Lighthouse[];
  /** How far the Great Lighthouse's waking has come: wonders lit, of how many it needs, and whether it is awake. */
  lightsLit(): { lit: number; need: number; awake: boolean };
  /** Is this place won, so its light may be lit? By a light's id, or a wonder's own (`colossus`). */
  placeWon(id: string): boolean;
  /** Why this light cannot be lit now, or null (the voyage's own checks aside: seen, mended, already lit). */
  relightBlock(id: string): RelightBlock | null;
  /** A light's power, hers once that light is lit: its number (src/empire/lights/lighthouses/powers.ts), or null. */
  lightPower(p: PowerId): number | null;
  /** The hulls lying where they sank. */
  sunk(): readonly Sunk[];
  /** A craft founders at a point (the voyage, with wrecks on): she becomes a sunk record; answers its id. */
  sink(craft: { kind: Exclude<CraftKind, 'dinghy'>; ship: number | null; x: number; z: number }): number;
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
  /**
   * (Platform 33) The heavy part of a `see()` to come, a step at a time in the frames before it: what it asks of the town
   * is worked out and kept, nothing is decided and nothing told. Left out, or given up half way, `see()` does it all.
   */
  ahead?(world: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): Iterator<void>;
  tick(now: number, play: number): void;
  /** Plain data, saved with the world; `createEmpire(seed, snapshot, now)` restores it. */
  snapshot(): unknown;

  // ── Home 03b: people start from the first town (retired by Home 12c: every home is lived in the moment it stands) ──
  /** Does nothing and answers 0: nobody is carried by boat any more (Home 12c). */
  embark(n: number): number;
  /** Does nothing and answers 0: nobody is carried, so nobody comes ashore (Home 12c). */
  land(n: number, at: CellKey): number;
  /** Always 0: nobody is carried (`carried`, a gathering's stop, is another thing). */
  carrying(): number;
  /** Always empty: every home is lived in, however it lies (Home 12c). */
  unreached(): readonly Unreached[];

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
  /** Every almanac building found (no prize paid) and every idea known. */
  openAll(): void;
}

/** A home people could not get to (Home 03b); none since Home 12c, kept for the API's shape. */
export interface Unreached {
  home: number;
  at: CellKey;
  why: 'no-walk';
}

export { createEmpire } from './lights/empire';
