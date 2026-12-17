// The rules' shared context: one object every area's rules read and write, made once by createEmpire()
// (empire.ts). It holds the saved state `s`, the event emitter, what the last look (see()) found, and every
// rule an area offers to the others. Owner: Platform.
//
// An area installs its rules onto the context (`Object.assign(ctx, { restaff })`); another area calls `ctx.restaff()`.
// Those calls between areas are the contracts the director keeps (src/empire/lights/README.md).

import type { CellKey, EdgeKey } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import type { Light, LightMask } from '../../light';
import type { BigDayKind, ChainLink, EarnedWhy, EmpireEvents, Find, Gathering, Goal, LighthousePlace, NationId, Power, Producer, SparGrant, SpecialPiece, Town, Trade, Want } from '../../lights-api';
import type { Link } from '../home/chains';
import type { Found } from '../home/gold';
import type { WantCounts } from '../home/happiness';
import type { Home, Walks } from '../home/staff';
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
  /** Stage 4: the shipyards standing. (Sea 24) `slip`: its tier (1–5, ../sea/yard.ts), what a ship needs (SHIPS[kind].slip); `grow`: where its next tier goes. */
  yardList: { key: string; at: CellKey; slip: number; grow?: YardGrowAt | null; pieces?: readonly YardPiece[] }[];
  /** Stage 4: the player's own towns, which town each house and producer belongs to, and each town's wants, people, happiness. */
  homeTownsAt: { id: string; x: number; z: number; flag: CellKey }[];
  houseTown: Map<number, number>;
  producerTown: Map<string, number>;
  countsIn: WantCounts[];
  townHappy: number[];
  townPeople: number[];
  /** Loads waiting at each producer's door or counter (Stage 4). */
  waiting: Map<string, number>;
  /** Big days on now, and the plaza whose market is on. */
  bigNow: { kind: BigDayKind; at: CellKey; from: number; lasts: number }[];
  bigOn: { market?: number };
  /** Plazas by size (cells), and a chapel's cell, for the big days. */
  plazaSize: Map<number, number>;
  chapelAt: CellKey | null;
  /** Trees standing in the light (for the woodcutter). */
  trees: CellKey[];
  walks: Walks;
  lastMask: LightMask | null;
  readonly findsById: Map<string, Find>;
  townList: Town[];
  /** The suggestion the town has pencilled on the ground, where, and since when (not saved). */
  pencilled: { entry: string; at: CellKey; since: number } | null;
  /** The first house's cell (where trade lands when there is no producer yet). */
  firstHome: CellKey | null;
  natural: Set<EdgeKey>;
  // Staffing and rates, worked out again whenever people, producers or happiness change.
  list: Producer[];
  byKey: Map<string, Producer>;
  allLinks: Link[];
  /** The links last found, and what they were found from (see's look). */
  linksOf: { nav: DressingPlan['nav'] | null; key: string; links: Link[] } | null;
  links: ChainLink[];
  rate: number;
  happiness: number;
  wants: Record<Want, number | null>;
  counts: WantCounts;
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
  tick(clock: number, play: number): void;
  payAway(): void;
  /** Every content's tick (content.ts), in its order; true: something changed. */
  contentTick(dt: number): boolean;

  // ── Home (home/) ──
  awake(): number;
  restaff(): void;
  golden(key: string): boolean;
  waited(key: string): number;
  sizeOf(key: string): 0 | 1 | 2 | 3;
  ripeGold(p: Producer): number;
  gathererFor(p: Producer): boolean;
  barnFor(p: Producer): Producer | null;
  gather(key: string, by: 'tap' | 'job' | 'auto'): Gathering | null;
  carried(id: number, stop: number): void;
  ripen(dt: number): boolean;
  glow(): number;
  sky(part: 'day' | 'dusk' | 'night' | 'dawn', progress: number): void;
  feedSpar(): SparGrant | null;
  discover(shape: ShapePlan, dressing: DressingPlan | null, mask: LightMask | null): void;
  nearestHolding(entry: string, shape: ShapePlan, to: CellKey): CellKey | null;
  boatEvery(): number;
  boatDue(): number | null;
  handBonus(trade: Trade, goes: number): number;
  learn(trade: Trade, at: CellKey): void;
  woodcutter(): boolean;
  bigPlaces(): { market?: { plaza: number; at: CellKey }; chapel?: CellKey; show?: CellKey; field?: CellKey };
  bigTick(): boolean;
  cutTick(dt: number): boolean;

  // ── Sea (sea/) ──
  beaconPrice(): number;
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
  closeRaid(rep: { repelled: boolean; burnt: number; stolen: boolean }): { stolen: number; burnt: number; seenOff: boolean };
  mendPrice(squares: number): { blocks: number; gold: number };
  powerPrice(p: Power): number;
  /** A rules claims stone at a place (a sealed lighthouse's cap) that only the Big One breaks; `broken(ctx, id)` in fighting/rules.ts answers (src/life/lights/fighting/powers/powers.ts). */
  claimStone(id: string, where: { x: number; z: number }): void;
  warTick(): boolean;
  closeAssault(id: NationId, rep: { repelled: boolean; burnt: number; stolen: boolean }): { stolen: number; burnt: number; seenOff: boolean };
  endExpedition(): void;
  loseShips(ids: readonly number[]): void;
  /** Any rules put foes in the world (fighting/foes.ts): the list is asked whenever foes are wanted; `struck`: one ball hit one; `hands`: an armed foe's moves, wholeness and prizes. */
  claimFoes(name: string, list: () => readonly FoeClaim[], struck: (id: string) => void, hands?: FoeHands): void;
  /** Her craft's share of its pace: 1, or a third crippled (the duel's, src/life/lights/fighting/duel/; absent without it). Sea's sailing reads it. */
  craftPace?(craft: FoeCraft): number;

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
  lighthouseGold(id: string): number | null;
  lighthouseRefuses(id: string): 'fort' | 'great' | null;
  lighthouseReach(id: string): { light: number; water: number } | null;
  /** A lighthouse's folder claims its number (in its rules' install): its price, guard and gift (lighthouses/claim.ts). */
  claimLighthouse(claim: LighthouseClaim): LighthouseHandle;
  /** Why it cannot be relit now, or null (Sea's relight asks). */
  relightBlock(id: string): RelightBlock | null;
  /** Sea's relight has just lit it: the chain gives its gift, once. */
  lighthouseRelit(id: string): void;
}
