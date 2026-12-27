// The rules' shared context: one object every area's rules read and write, made once by createEmpire()
// (empire.ts). It holds the saved state `s`, the event emitter, what the last look (see()) found, and every
// rule an area offers to the others. Owner: Platform.
//
// An area installs its rules onto the context (`Object.assign(ctx, { restaff })`); another area calls `ctx.restaff()`.
// Those calls between areas are the contracts the director keeps (src/empire/lights/README.md).

import type { Realm } from '../home/realm';
import type { CellKey, EdgeKey } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { Light, LightMask } from '../../light';
import type { EarnedWhy, EmpireEvents, Find, Gathering, Goal, LighthousePlace, NationId, Power, Producer, SpecialPiece, Town } from '../../lights-api';
import type { Found } from '../home/gold';
import type { Home } from '../home/staff';
import type { SeenBoatyard } from '../sea/boatyard';
import type { YardGrowAt, YardPiece } from '../sea/yard';
import type { Cost, Spent } from './blocks';
import type { Owner } from './own';
import type { LightsState } from './state';
import type { fortNow } from '../fighting/war';
import type { FoeClaim, FoeCraft, FoeHands } from '../fighting/foes';
import type { LighthouseClaim, LighthouseHandle, RelightBlock } from '../lighthouses/claim';

export interface Ctx {
  /** The saved state (never replaced: the same object for the whole game). */
  readonly s: LightsState;
  emit<E extends keyof EmpireEvents>(e: E, p: EmpireEvents[E]): void;

  // ── What the last see() found (not saved) ──
  world: World | null;
  spent: Spent | null;
  found: Found[];
  homes: number;
  homesAll: number;
  homeList: Home[];
  /** Stage 5a: where the sea is; the bridges' squares (columns). */
  isWater: ((x: number, z: number) => boolean) | null;
  /** The land's height (cells) of a column, 0 at sea (2026-12-15: her balls meet the land), or null: not told. */
  ground: ((x: number, z: number) => number) | null;
  bridgeSquares: Set<number>;
  /** What is the player's (the last look's). */
  owner: Owner | null;
  ownerWorld: World | null;
  ownerMask: LightMask | null;
  ownerKey: string;
  /** Stage 4: the shipyards standing. (Sea 24) `slip`: its tier (1–5, Sea 40: 6 with the iron works, ../sea/yard.ts), what a ship needs (SHIPS[kind].slip); `grow`: where its next tier goes. */
  yardList: { key: string; at: CellKey; slip: number; grow?: YardGrowAt | null; pieces?: readonly YardPiece[] }[];
  /** (Sea 43) Her Boatyards standing (../sea/boatyard.ts). */
  boatyards: SeenBoatyard[];
  /** Stage 4: the player's own towns, which town each house and producer belongs to, and each town's people. */
  homeTownsAt: { id: string; x: number; z: number; flag: CellKey }[];
  houseTown: Map<number, number>;
  producerTown: Map<string, number>;
  townPeople: number[];
  /** Trees standing in the light, not a building's (what she may fell). */
  trees: CellKey[];
  lastMask: LightMask | null;
  readonly findsById: Map<string, Find>;
  townList: Town[];
  /** The suggestion the town has pencilled on the ground, where, and since when (not saved). */
  pencilled: { entry: string; at: CellKey; since: number } | null;
  /** The first house's cell (where trade lands when there is no producer yet). */
  firstHome: CellKey | null;
  natural: Set<EdgeKey>;
  // The rates, worked out again whenever people or producers change.
  list: Producer[];
  byKey: Map<string, Producer>;
  rate: number;
  // Time: `play` counts only by its differences; the first tick of a session anchors it.
  lastPlay: number | null;
  lastNow: number | null;
  /** Time away not yet paid (seconds): paid once the town has been seen. */
  awaySeconds: number;
  halls: number;
  warehouses: number;
  seen: boolean;

  // ── Shared rules (shared/) ──
  pay(gold: number, at: CellKey, why: EarnedWhy): void;
  payGold(gold: number, at: CellKey, why: EarnedWhy): void;
  addBlocks(n: number, at: CellKey | null, why: EmpireEvents['blocks']['why']): void;
  blocksLeft(): number;
  held(p: SpecialPiece): number;
  /** A piece given (a one-time gift: a lighthouse's): `n` more of it held, in her tray whatever the chapter. */
  givePiece(p: SpecialPiece, n?: number): void;
  writeOff(c: Cost): void;
  /** (Home 40) Ruins written off in this sitting, by cell: standing again (their erasing undone), their cost is put right. */
  readonly writtenOff: Map<CellKey, { cost: Cost; seq: number }>;
  returning(to: World): Cost & { specials: Partial<Record<SpecialPiece, number>> };
  /** (Home 40) An undo or a redo to `to` leaves her nothing she could not pay for. */
  affords(to: World, more?: number): { ok: true } | { ok: false; why: 'blocks' | 'special'; piece?: SpecialPiece };
  specialPrice(p: SpecialPiece): number;
  blockPrice(n: number): number;
  allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' | 'gold' };
  goal(): Goal;
  nightPassed(): boolean;
  checkChapter(): void;
  fortLight(f: { id: NationId; x: number; z: number }): Light;
  fireReach(): number;
  fireLight(): Light | null;
  see(w: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void;
  /** (Platform 33) What that look will ask for, made a piece at a time before it (./look.ts). */
  ahead(w: World, shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): Generator<void, void>;
  tick(clock: number, play: number): void;
  payAway(): void;
  /** (Home 33) Nobody has touched the game for IDLE.after seconds of play: the town rests. */
  resting(): boolean;
  /** Every content's tick (content.ts), in its order; true: something changed. */
  contentTick(dt: number): boolean;

  // ── Home (home/) ──
  /** (Home 18) Settlements and charters, routes, the great works (home/realm.ts). */
  realm: Realm;
  awake(): number;
  restaff(): void;
  waited(key: string): number;
  sizeOf(key: string): 0 | 1 | 2 | 3;
  ripeGold(p: Producer): number;
  barnFor(p: Producer): Producer | null;
  gather(key: string, by: 'tap' | 'auto'): Gathering | null;
  carried(id: number, stop: number): void;
  ripen(dt: number): boolean;
  sky(part: 'day' | 'dusk' | 'night' | 'dawn', progress: number): void;
  discover(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void;
  nearestHolding(entry: string, shape: ShapePlan, to: CellKey): CellKey | null;
  boatEvery(): number;
  boatDue(): number | null;
  cutTick(dt: number): boolean;
  /** (Platform 29) Fell a tree where she clicked: its Block now (null: not one she may fell). */
  fell(cell: CellKey): { blocks: number } | null;
  fellable(): CellKey[];

  // ── Sea (sea/) ──
  afterFind(): void;
  colOf(c: CellKey): number;
  bridgeGold(sq: ReadonlySet<number>): number;
  bridgeExtra(edits: readonly Edit[]): number;
  /** (Slice 04) Her Docks seen now (on the water's level): their gold taken or given back. */
  dockCharge(n: number): void;
  shipProgress(sh: LightsState['ships'][number]): number;
  shipTick(): boolean;

  // ── Fighting (fighting/) ──
  raidFrom(id: number): { x: number; z: number };
  raidTick(): boolean;
  closeRaid(rep: { repelled: boolean; burnt: number; stolen: boolean; took?: number; prize?: string | null }): { stolen: number; burnt: number; seenOff: boolean };
  /** (Fighting 30) She is at a helm or looks elsewhere than her town (the raids' own holds). */
  elsewhere(): boolean;
  /** (Fighting 30) An attack a content rules began itself is the one under way now (else the save's clock sends them). */
  raidBegun(id: number): boolean;
  /** (Fighting 42) The raid under way turned back: nothing lost, and the same comes again. */
  callOff(repelled: boolean): void;
  mendPrice(squares: number): { blocks: number; gold: number };
  powerPrice(p: Power): number;
  warTick(): boolean;
  closeAssault(id: NationId, rep: { repelled: boolean; burnt: number; stolen: boolean }): { stolen: number; burnt: number; seenOff: boolean };
  endExpedition(): void;
  loseShips(ids: readonly number[]): void;
  /** Any rules put foes in the world (fighting/foes.ts): the list is asked whenever foes are wanted; `struck`: one ball hit one; `hands`: an armed foe's moves, wholeness and prizes. */
  claimFoes(name: string, list: () => readonly FoeClaim[], struck: (id: string) => void, hands?: FoeHands): void;
  /** Her craft's share of its pace: 1, or a third crippled (the duel's, src/life/lights/fighting/duel/; absent without it). Sea's sailing reads it. */
  craftPace?(craft: FoeCraft): number;
  /** (Fighting 33) How many times her pace a craft (its key) goes now: above 1 in the Serpent's Crest's dash. */
  rushOf?(key: string): number;

  // ── Neighbours (neighbours/) ──
  townOf(id: string): LightsState['towns'][string];
  addStanding(id: string, n: number): void;
  landingAt(): CellKey | null;
  traderTick(): boolean;
  dealDone(town: string, index: number): void;
  canJoin(id: string): boolean;
  nation(id: NationId): NonNullable<LightsState['nations'][NationId]>;
  fortOf(id: NationId): ReturnType<typeof fortNow>;

  // ── Lighthouses (lighthouses/) ──
  lighthouseList(): readonly LighthousePlace[];
  setLighthouseList(list: readonly LighthousePlace[]): void;
  lighthouseLit(id: string): boolean;
  lighthouseNext(): LighthousePlace | null;
  lighthouseReach(id: string): { light: number; water: number } | null;
  /** A lighthouse's folder claims its number (in its rules' install): is it won, and its gift (lighthouses/claim.ts). */
  claimLighthouse(claim: LighthouseClaim): LighthouseHandle;
  /** Is this place won (its light may be lit)? By a light's id, or a wonder's own. */
  placeWon(id: string): boolean;
  /** Why it cannot be lit now, or null. */
  relightBlock(id: string): RelightBlock | null;
  /** How far the Great Lighthouse's waking has come. */
  lightsLit(): { lit: number; need: number; awake: boolean };
  /** Lights it: its great light, its power, its gift, once. Null: no such light, or lit already. */
  lightUp(id: string): Light | null;
}
