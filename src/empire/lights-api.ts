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
  | 'port';

export interface Producer {
  /** Stable while the building stands: `kind@anchor` (the anchor is its smallest cell). */
  key: string;
  kind: ProducerKind;
  /** Where its gold rises: outside its door, a stall's counter, a pier's head. */
  at: CellKey;
  /** Gold per second now, chains and happiness included; 0 when unstaffed. */
  rate: number;
  staffed: boolean;
}

/** A good carried from one producer to the next (design 7.2: sacks, carts, baskets). */
export interface ChainLink {
  /** Producer keys and where each one's gold rises. */
  from: string;
  to: string;
  fromAt: CellKey;
  toAt: CellKey;
  good: 'grain' | 'flour' | 'loaves' | 'fish' | 'apples' | 'wool' | 'herbs' | 'honey' | 'ship';
  /** Steps walked between them, and how much of the link's bonus that walk allows (1 within 12, 0 at 40). */
  steps: number;
  share: number;
  /** Gold per second it adds to `to`, happiness included. */
  rate: number;
}

/** A grower's ripe bonus: a bubble bobs over `at` until it is gathered. `golden`: worth more (a full chain). */
export interface Ripe {
  key: string;
  at: CellKey;
  kind: ProducerKind;
  golden: boolean;
}

/** People of the town going to gather a ripe bonus: they walk `stops` in order; the pay arrives at the last. */
export interface Gathering {
  id: number;
  key: string;
  kind: ProducerKind;
  gold: number;
  stops: readonly CellKey[];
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

export interface EmpireEvents {
  /** A find was seen for the first time: the bell, its name, its mark on the map. */
  found: { id: string; kind: FindKind; x: number; z: number };
  /** A dead beacon was relit: the shell adds `light` to the light field. */
  relit: { id: string; light: Light };
  /** A coin rises from a building: `gold` is a round sum, already counted in `gold`. */
  earned: { at: CellKey; gold: number };
  /** Blocks came in (already counted). `at` is where to show them, if anywhere. */
  blocks: { at: CellKey | null; n: number; why: 'discovery' | 'felling' | 'salvage' | 'bought' | 'wreck' };
  /** The first of an almanac building: stars, its name, the prize (already counted). */
  discovered: { entry: string; at: CellKey; gold: number; blocks: number };
  /** A boat brings `n` people (already counted). */
  settlers: { n: number };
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
  /** Chapter 1's first night: 0 until the first house stands, then rising to 1 as it passes; 1 after. */
  readonly night: number;
  /** The settlers' boat: wrecked until repaired (chapter 3), and what repairing her costs in blocks. */
  readonly boat: { repaired: boolean; cost: number };
  /** The gold a dead beacon's relighting costs now. */
  readonly beaconPrice: number;
  /** The great lights the empire has made (relit beacons): the shell adds them to the light field at boot. */
  lights(): readonly Light[];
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
  allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' };
  buyBlocks(n: number): boolean;
  buySpecial(piece: SpecialPiece): boolean;
  /** Gather a ripe bonus: a tap, a job (half as much again), or a barn (by itself). */
  gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null;
  /** The town reports each stop a gathering reaches; the pay arrives at the last. */
  carried(id: number, stop: number): void;
  /** A mini-game was played: `quality` 0–1. Pays gold (fishing) or blocks (felling), tapering after a few goes in a day. */
  jobPaid(job: string, quality: number, at: CellKey): { gold: number; blocks: number };
  /** Repair the boat (from chapter 3) for `boat.cost` blocks. False: not yet, already done, or too few blocks. */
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
  /** A raid has reached this empire (later stages): safety counts from now on. */
  setRaided(): void;

  // ── fed by the shell ──
  see(world: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void;
  tick(now: number, play: number): void;
  /** Plain data, saved with the world; `createEmpire(seed, snapshot, now)` restores it. */
  snapshot(): unknown;
}

export { createEmpire } from './lights/empire';
