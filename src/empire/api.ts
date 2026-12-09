// FROZEN CONTRACT (Empire, step 0). See docs/empire/CONTRACTS.md and the design,
// docs/superpowers/specs/2026-12-09-little-empire-design.md. Types only: no code lives here.
//
// To change anything in this file, write the request in docs/empire/requests/<owner>.md and
// carry on against a local cast; the orchestrator changes the contract for everybody at once.
// ADDING an optional field or a new member to a union you own is allowed without asking, as
// long as nobody else's code has to change for it.

import type { CellKey } from '@/core/grid';
import type { Edit, Terrain, World } from '@/core/world';
import type { LifeStage } from '@/life/api';
import type { EyePose } from '@/render/api';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';

// ───────────────────────────────────────────────────────────── the sea ──

/** Columns along one side of a region: one ordinary world (SIZE_X = SIZE_Z = 48). */
export const REGION = 48;
/** Regions along one side of the sea. */
export const SEA_REGIONS = 25;
/** Columns along one side of the sea. */
export const SEA = REGION * SEA_REGIONS;
/** The outer columns of every region that are deep water: never land, never built on. */
export const CHANNEL = 3;
/** The home region: the middle of the sea. */
export const HOME: RegionId = 12 + 12 * SEA_REGIONS;

/** A region of the sea: gx + gz * SEA_REGIONS, with 0 ≤ gx, gz < SEA_REGIONS. Its corner is the sea position (gx * REGION, gz * REGION). */
export type RegionId = number;
/** A position on the sea in columns, fractional; (0, 0) is the north-west corner of region 0. Same axes as the grid: +x east, +z south. */
export interface SeaPos {
  sx: number;
  sz: number;
}

export type Waters = 'home' | 'middle' | 'far';
export type Bounty = 'skerry' | 'island' | 'forest' | 'plain' | 'shoals' | 'marble' | 'ruins' | 'snow' | 'port' | 'nest';

/** What the chart says of one region. Made by makeChart(seed) (src/empire/chart.ts); never saved. */
export interface ChartRegion {
  id: RegionId;
  bounty: Bounty;
  /** The seed its land and all its chance come from. */
  seed: number;
  waters: Waters;
  /** Rings of regions from home (Chebyshev distance): 0 for home. */
  ring: number;
  /** A name for it before the player gives one, as a line for t(). */
  name: string;
  /**
   * Voyage: how its land sits in the region (src/terrain/empire/land.ts): the land's middle (columns from
   * the region's corner), its size against the generator's island (1 the generator's own), and how many
   * islets it is (1: one island). Absent for skerries and for home (home is the generator's island as it is).
   */
  land?: { cx: number; cz: number; scale: number; islets: number };
}
export interface Chart {
  seed: number;
  gen: 1;
  /** Every region, indexed by RegionId. */
  regions: readonly ChartRegion[];
}

// ───────────────────────────────────────────────────── stock and ranks ──

/**
 * The sixteen stocks (design 6.1). 'blocks' is drawn on by Auto, House, Tower, Lighthouse, Arch and
 * Dock; each other stock is one piece (a fence or wall counts the same in a square or on an edge).
 */
export type StockId = 'blocks' | 'stairs' | 'windmill' | 'marble' | 'pillar' | 'path' | 'plaza' | 'garden' | 'field' | 'fence' | 'wall' | 'stall' | 'tree' | 'fountain' | 'cannon' | 'flag';
export type StockCount = Partial<Record<StockId, number>>;

/** 0 Landing, 1 Hamlet, 2 Village, 3 Town, 4 City, 5 Capital. */
export type Rank = 0 | 1 | 2 | 3 | 4 | 5;

/** The powers (design 6.7): the mischief tools Empire keeps. */
export type PowerId = 'hand' | 'mallet' | 'mend' | 'torch' | 'bomb' | 'nuke';

// ───────────────────────────────────────────────────────────── earners ──

export type EarnerKind =
  | 'stall'
  | 'shop'
  | 'inn'
  | 'windmill'
  | 'wheat-field'
  | 'pier'
  | 'orchard'
  | 'smithy'
  | 'watermill'
  | 'barn'
  | 'greenhouse'
  | 'bandstand'
  | 'theatre'
  | 'quay'
  | 'port'
  | 'shipyard'
  /** A quay's harbour chest (design 8.4): no rate of its own, filled by trading ships' calls. */
  | 'chest';

/** One earner of a region, appraised from its plans (src/empire/appraise.ts). */
export interface Earner {
  /** `${kind}@${anchor}`: stable while the earner covers its anchor cell (design 6.2). */
  key: string;
  kind: EarnerKind;
  /** The smallest cell key among its cells. */
  anchor: CellKey;
  /** Where its purse is drawn and tapped: a cell beside its door, on its counter, at the pier's head. */
  at: CellKey;
  /** Coins per hour of clock time, with every bonus, as if staffed and sound. */
  rate: number;
  /** A worker has it (design 6.2, "Workers"). */
  staffed: boolean;
  /** Damaged (stage 2 or more, or being mended): earns nothing. */
  damaged: boolean;
}

/** A purse as saved. `amount` was true at clock time `t`; it fills at `rate` to `cap` from there. */
export interface PurseState {
  key: string;
  amount: number;
  t: number;
  /** Coins per hour now (0 when unstaffed or damaged). */
  rate: number;
  cap: number;
  /** Play seconds when the empire first saw this earner: staffing order. */
  since: number;
  /** The earner is gone; the purse lies on the ground at this cell until collected. */
  orphanAt?: CellKey;
}

// ──────────────────────────────────────────────────────────── requests ──

export type RequestWant =
  /** An almanac building the region does not hold yet (a GuideEntry id). */
  | { type: 'build'; entry: string }
  /** Do a job `count` times over (fish landed, squares mown). */
  | { type: 'job'; job: JobId; count: number; done: number }
  /** Collect `coins` from earners of a kind. */
  | { type: 'collect'; from: EarnerKind; coins: number; done: number }
  /** One of the first five (design 6.3): the Ledger decides when it is done. */
  | { type: 'lesson'; id: 'homes' | 'stall' | 'purse' | 'buy' | 'pier' };

export interface Reward {
  coins?: number;
  stock?: StockCount;
}
export interface OpenRequest {
  /** Unique in the empire, increasing. */
  n: number;
  region: RegionId;
  want: RequestWant;
  reward: Reward;
  /** Done and waiting for the player to see it paid (the resident cheers; the reward flies out). */
  done: boolean;
}

// ─────────────────────────────────────────────────────────────── ships ──

export type ShipKind = 'skiff' | 'cog' | 'galleon';
export interface ShipState {
  /** Unique in the empire. */
  id: number;
  kind: ShipKind;
  role: 'flagship' | 'trader';
  /** The region whose boathouse or shipyard it came from. */
  from: RegionId;
  /** Where it lies or sails now. */
  at: SeaPos;
  /** Degrees, as CameraPose.yaw's convention: 0 points north (−z), 90 west (−x). */
  heading: number;
  /** A trader's route (design 8.4): the far quay's region, where it is on the round trip (0 ≤ leg < 1), and when that was true (clock ms). */
  route?: { to: RegionId; leg: number; t: number; /** Voyage: the last call was at a foreign port, so the next call home pays double (design 8.4). */ owed?: boolean };
}
/** A ship on a slip (design 8.2). */
export interface KeelState {
  /** The shipyard earner's key. */
  yard: string;
  region: RegionId;
  kind: 'cog' | 'galleon';
  /** Clock ms the keel was laid; it is finished `tuning.SHIPS[kind].buildMs` later. */
  laid: number;
}

// ─────────────────────────────────────────────────────── the saved game ──

/** A region's world as plain data (src/empire/codec.ts): never the share code. */
export interface SavedWorld {
  v: 1;
  seed: number;
  nextSeq: number;
  /** [cell key, kind name, colour, rot, seq, style or 0, ruin or 0] */
  blocks: [number, string, number, number, number, number, number][];
  /** [cell key, floor name] */
  floors: [number, string][];
  /** [edge key, 'fence' | 'wall'] */
  edges: [number, string][];
  /** [column index, height] */
  land: [number, number][];
  /** World.terrainGen (absent: 1). Added by the Ledger. */
  gen?: 1 | 2;
}

/** What is kept of a region the player has changed or settled. */
export interface RegionState {
  id: RegionId;
  /** Null until the player first changes it: until then it is as the chart makes it. */
  world: SavedWorld | null;
  /** The player's name for it, if they gave one. */
  name?: string;
  /** What stood on it before the player touched it, by stock (design 6.1). */
  natural: StockCount;
  /** Census of its world when it was last the focus. */
  placed: StockCount;
  purses: PurseState[];
  /** Per wheat field (earner key): squares paid this year of the calendar, and that year's number. */
  harvested: Record<string, { year: number; squares: number }>;
  /** People, when it was last the focus (Capital counts every region). */
  people: number;
  /** What it held for Capital's village test when it was last the focus (design 6.4). Added by the Ledger. */
  village?: { chapel: boolean; shop: boolean; wheat: boolean };
}

export interface EmpireState {
  v: 1;
  id: string;
  name: string;
  seed: number;
  chartGen: 1;
  /** Clock ms. */
  created: number;
  updated: number;
  /** Seconds the game has been visible in this empire. */
  play: number;
  /** Seconds of the empire's calendar: the town's clock starts from it (design 9.4). */
  calendar: number;
  coins: number;
  /** Everything ever given or bought, by stock. */
  owned: Record<StockId, number>;
  rank: Rank;
  /** A rank reached whose gift ship has not yet landed its crates. */
  giftDue: Rank | null;
  /** The stocks of the due gift whose crates have opened already (their pieces given); absent when none. Added by the town owner. */
  giftOpened?: StockId[];
  /** The focus region. */
  at: RegionId;
  /** Only regions with something to keep. */
  regions: Record<number, RegionState>;
  ships: ShipState[];
  keels: KeelState[];
  /** Inked regions (design 8.1). */
  inked: RegionId[];
  /** Voyage: things on the water already taken (crates, barrels, bottles), as `<region>:<n>` (design 8.3). */
  taken?: string[];
  /** Voyage: how many times each one-off line has been shown in this empire ("Land is near": three times). */
  hints?: Record<string, number>;
  requests: { open: OpenRequest[]; made: number; nextAt: number };
  raids: {
    /** Play seconds the next one is due (Infinity before Village). */
    nextAt: number;
    count: number;
    /** Coins in sacks of a raid under way: given back if the raid is cut short (design 6.6). */
    held: number;
  };
  /** Almanac entries built in this empire. */
  built: string[];
  /** Fish landed, by kind: how many, and the longest (cm). */
  fish: Record<string, { n: number; best: number }>;
  lightning: { charges: number; /** Play seconds the next charge returns. */ nextAt: number };
  /** The empire's colour: the palette index of the first house block placed (the flags' banner). */
  colour: number;
  /** Play seconds when the settlers' Flag went up on home (the town was founded); absent before. Added by the Ledger. */
  founded?: number;
  /** The first five requests' progress (design 6.3): Blocks bought and fish landed since each lesson opened. Added by the Ledger. */
  lessons?: { bought: number; fish: number; docks: number };
  /** Yes-or-no rank needs the home island has met once ("<rank>:<need id>"): met stays met (a shop grown into a town hall). */
  met?: string[];
}

// ───────────────────────────────────────── the gate on edits (design 9.3) ──

export type Refusal =
  /** None left of this stock. */
  | { why: 'stock'; stock: StockId }
  /** In a channel. */
  | { why: 'channel' }
  /** The region is not the player's, and the edit is not planting the Flag. */
  | { why: 'unsettled' }
  /** The Flag can be planted only where the flagship lies. */
  | { why: 'no-ship' }
  /** A foreign port or a standing raiders' nest. */
  | { why: 'foreign' }
  /** Erasing the region's last Flag, or a damaged block. */
  | { why: 'keep' }
  /** A piece or tool the rank has not brought yet. */
  | { why: 'rank' };

export interface EmpireGate {
  /**
   * May the player's hand make these edits (one click, run or stroke) in the focus region? For a run it
   * may answer with fewer: the edits that fit the stock, in order. Called by the interface before every
   * edit of the player's hand; never for mischief, mending or the game's own gifts.
   */
  allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; refusal: Refusal };
  /** What is left of a stock, and whether its button is on the tray yet. */
  left(stock: StockId): number;
  known(stock: StockId): boolean;
  /** Coins for `n` of a stock now (bounties change prices). */
  price(stock: StockId, n: number): number;
  /** Buys; false when the coins are not there. */
  buy(stock: StockId, n: number): boolean;
  /** A power: whether the rank has brought it, what the next use costs, and paying for a use (false: cannot). */
  power(id: PowerId): { known: boolean; cost: number; charges?: number };
  spend(id: PowerId, squares?: number): boolean;
}

// ─────────────────────────────────── the stage: what the living town sees ──

export type LumpReason = 'fish' | 'harvest' | 'chest' | 'barrel' | 'sack' | 'prize' | 'request' | 'first-built';

export interface RaidTerms {
  /** Hits the longship takes before it sinks (design 6.6). */
  hull: number;
  /** Seconds of warning between the horn and the landing: 15, or 75 with a sound lighthouse. */
  warning: number;
  /** The most this raid may take from the treasury in all. */
  limit: number;
}

export interface EmpireEvents {
  /** The treasury changed: by how much, and where on the focus region the coins fly from or to (null: nowhere to show). */
  coins: { delta: number; total: number; at: CellKey | null; why: LumpReason | 'purse' | 'bought' | 'raid' | 'power' };
  /** Stock or the tray's known pieces changed. */
  stock: null;
  /** The earners or purses of the focus region changed (appraised again, collected, a sale's jingle). */
  earners: null;
  /** A sale was seen at an earner (the pouch jingles). */
  sale: string;
  requests: null;
  /** A rank was reached: the festival, then the gift ship (the town calls giftLanded when its crates are open). */
  rank: Rank;
  /** A keel was laid, moved on a stage, or its ship was launched. */
  keel: KeelState;
  /** The focus region changed (after the town was opened on it). */
  focus: RegionId;
  /** A raid is over: how, the coins its ship got away with, and the prize paid for repelling it (0 if none). */
  raid: { how: 'repelled' | 'looted' | 'sunk' | 'cut'; lost: number; prize: number };
}

/**
 * The empire as the living town (src/life/empire) and the interface see it. Made by the session
 * (src/empire/session); reached from a life system by `empireOf(stage)` (src/empire/stage.ts), which
 * is null in Free build, and then no empire system does anything.
 */
export interface EmpireStage {
  readonly state: Readonly<EmpireState>;
  readonly chart: Chart;
  readonly gate: EmpireGate;
  /** The focus region, and what the chart says of it. */
  readonly region: ChartRegion;
  /** The focus region is the player's. */
  readonly settled: boolean;
  /** Clock ms, and play seconds, as of this frame. */
  readonly now: number;
  readonly play: number;
  /** People of the focus region, and its workers (one per three). */
  readonly people: number;

  on<E extends keyof EmpireEvents>(event: E, fn: (payload: EmpireEvents[E]) => void): () => void;

  /** The focus region's earners, appraised from the newest plans. */
  earners(): readonly Earner[];
  /** Coins in a purse now. */
  purse(key: string): number;
  /** Every purse of the focus region with coins in it, orphans included. */
  purses(): readonly { key: string; at: CellKey; amount: number; full: boolean }[];
  /** Empties these purses into the treasury; returns the coins. */
  collect(keys: readonly string[]): number;
  /** A lump sum straight to the treasury (design 6.2). */
  pay(coins: number, why: LumpReason, at?: CellKey | null): void;
  /** A sale seen at an earner: show only. */
  sale(key: string): void;

  requests(): readonly OpenRequest[];
  /** A job's progress toward 'job' requests (a fish landed, a square mown). */
  jobDone(job: JobId, count: number): void;
  /** The player has seen a done request paid. */
  requestSeen(n: number): void;
  /** The gift ship's crates are open: the rank's pieces join the stock (any not yet given crate by crate). */
  giftLanded(rank: Rank): void;
  /**
   * One crate of a rank's gift has opened: that stock's pieces join the stock now (design 6.4: the player
   * builds while the rest come ashore). Added by the town owner (optional: a stage without it lands the
   * whole gift at giftLanded).
   */
  giftCrate?(rank: Rank, stock: StockId): void;

  readonly raid: {
    /** A raid is due now (the raid system then starts one as its own rules allow, and calls begun). */
    due(): boolean;
    /** A raid was sighted. Clears the undo history (design 6.6). */
    begun(): RaidTerms;
    /** A looter fills a sack at a purse (by key) or from the treasury (null). Returns the coins in the sack (0: nothing to take). */
    take(purse: string | null): number;
    /** A dropped or washed-up sack was tapped: its coins come back. */
    recovered(coins: number, at: CellKey | null): void;
    /** The ship got away with these sacks. */
    lost(coins: number): void;
    /** It is over. 'cut' gives every sack not yet lost or recovered back. Schedules the next. */
    ended(how: 'repelled' | 'looted' | 'sunk' | 'cut'): void;
    /** A raid is sighted or ashore (the player cannot leave the region). */
    readonly on: boolean;
  };

  /** A shipyard's slip: null when nothing is laid. `progress` runs 0 to 1 over clock time. */
  keel(yard: string): { kind: 'cog' | 'galleon'; progress: number } | null;
  layKeel(yard: string, kind: 'cog' | 'galleon'): boolean;
  /** The launch has been played: the ship is the player's from here. */
  launched(yard: string, at: SeaPos, heading: number): ShipState;

  /** Whether the player may leave the focus region just now (false during a raid, design 6.6; a job such as the helm does not hold them). */
  mayLeave(): boolean;
}

// ───────────────────────────────────────────────────────────────── jobs ──

export type JobId = 'fishing' | 'harvest' | 'helm' | 'cannon';

/** What the frame turns keys, mouse and touch into, once a frame. */
export interface JobInput {
  /** The main button, key (Space) or a touch on the right half: down now, went down this frame, came up this frame. */
  held: boolean;
  pressed: boolean;
  released: boolean;
  /** Look or aim: pointer movement this frame in CSS pixels (pointer lock on a desktop, a drag on touch). */
  dx: number;
  dy: number;
  /** Walk or steer: −1 to 1 each (WASD, arrows, or the left stick). */
  moveX: number;
  moveY: number;
}

export interface JobContext {
  readonly empire: EmpireStage;
  /** Sets the eye the frame draws from. */
  eye(pose: EyePose): void;
  /** One short line at the bottom of the screen (already through t()), or none. */
  hint(text: string | null): void;
  /** A thing held up to the eye for a moment with a caption (a fish and its name). */
  show(what: { title: string; detail?: string }, seconds: number): void;
  /** Ends the job (the frame calls end()). */
  leave(): void;
}

/** One job (design 9.6). Registered with the frame by its owner; started from a hand button over a resident, a tap on a cannon, the wheel. */
export interface Job<Target = unknown> {
  id: JobId;
  /** Called once: where the job happens. False: it cannot start there now. */
  start(ctx: JobContext, target: Target): boolean;
  /** Once a frame, with the clamped step in seconds. */
  step(dt: number, input: JobInput): void;
  end(): void;
}

// ──────────────────────────────────── the giant map in the view (design 9.5) ──

/** How much of a region other than the focus is drawn. */
export type RegionDetail = 'full' | 'masses' | 'outline';

/** A region other than the focus, for the view to draw at its place on the sea. */
export interface SeaRegion {
  id: RegionId;
  /** Its corner, in render space: columns from the focus region's corner (multiples of REGION). */
  offset: readonly [x: number, z: number];
  terrain: Terrain;
  /** Its plans when it has anything built (null: bare land as the terrain has it, with `trees`). */
  plans: { shape: ShapePlan; dressing: DressingPlan } | null;
  /** Changes whenever its terrain or plans do: the view redraws it only then. */
  version: number;
  /** Winter all year (a Snow island). */
  snow?: boolean;
}

export interface Vessel {
  id: number;
  kind: ShipKind | 'longship' | 'trader';
  /** Render space, columns; the hull's middle at the waterline. */
  x: number;
  z: number;
  /** Degrees, CameraPose.yaw's convention. */
  heading: number;
  /** 0 furled to 1 full. */
  sail: number;
  /** Columns per second (the wake). */
  speed: number;
  /** Lanterns lit. */
  lit?: boolean;
}

export interface Floating {
  id: number;
  kind: 'crate' | 'barrel' | 'bottle' | 'sack' | 'gulls' | 'rock' | 'fog' | 'whale' | 'serpent';
  x: number;
  z: number;
}

/** What the paper shows once the builder's camera has drawn back past six regions (design 8.3). */
export interface ChartPicture {
  /** Render-space corner of region 0. */
  origin: readonly [x: number, z: number];
  regions: readonly { id: RegionId; bounty: Bounty; name: string; yours: boolean; inked: boolean }[];
  /** Dotted lines of the player's ships under way, as render-space points. */
  routes: readonly (readonly [number, number])[][];
}

/**
 * The view's sea: `view.sea`, absent on a view that has none (and never opened in Free build).
 * Implemented in src/render/sea/. Everything is in RENDER SPACE: the focus region's corner is the
 * origin, so the focus town itself is drawn exactly as setTown draws it today.
 */
export interface SeaView {
  /**
   * Opens the sea (the slab's sides and paper go; the sea runs to the horizon; the camera may leave
   * the focus region) or closes it (null: the slab again, as Free build). `reveal` plays the wash-away
   * of the slab's edge over that many seconds (design 8.1); otherwise it is at once.
   */
  open(sea: { /** Render-space corner of region 0. */ origin: readonly [number, number]; reveal?: number } | null): void;
  /**
   * The focus has moved to another region: everything the view holds in render space (the camera's
   * target, the eye, regions, vessels) shifts by −delta columns, and the region now at the origin is
   * the one setTown is about to be called for. If the view was drawing that region from setRegions,
   * it keeps its drawing for setTown to adopt (the plans are the same objects).
   */
  refocus(delta: readonly [x: number, z: number]): void;
  /** Every region to draw other than the focus, nearest first. The view picks each one's detail within its budgets. */
  setRegions(regions: readonly SeaRegion[]): void;
  /** A stage for an awake region other than the focus (its movers are drawn at its offset); null when it is not being drawn. */
  stageFor(id: RegionId): LifeStage | null;
  setVessels(vessels: readonly Vessel[]): void;
  setFloating(things: readonly Floating[]): void;
  /** Regions not inked are mist on the water: the inked ones, by id. */
  setInked(inked: ReadonlySet<RegionId>): void;
  setChart(chart: ChartPicture | null): void;
  /** True while the builder's camera is drawn back far enough that the chart is what shows. */
  readonly charting: boolean;
  /** The region and local column under a point of the canvas (CSS pixels) on the sea's surface or the land; null off the sea. */
  pick(x: number, y: number): { region: RegionId; x: number; z: number } | null;
  /**
   * Added by seaview: how far in from each edge of the canvas (CSS pixels) the interface leaves the picture
   * clear; the chart's furniture keeps inside it. Default: 110 at the top and 120 at the bottom, 24 at the sides.
   */
  setSafeArea?(insets: { top: number; right: number; bottom: number; left: number }): void;
}

// ───────────────────────────── the Ledger's product and the Session's feed ──

/** The focus region as it now is: handed to the empire after it is opened, after every edit, and when each dressing arrives. */
export interface FocusFacts {
  region: RegionId;
  world: World;
  shape: ShapePlan;
  /** Null between an edit and its dressing: earners that need the dressing keep their last appraisal. */
  dressing: DressingPlan | null;
  /** The player's flagship lies in this region (the Flag may be planted). */
  flagshipHere: boolean;
}

/**
 * The whole empire's bookkeeping: `createEmpire` in src/empire/empire.ts (Ledger) returns one. It IS the
 * EmpireStage the town and the interface see; the session (src/empire/session) feeds it and saves it.
 * It never reads the clock, the DOM or storage: time comes in through tick().
 */
export interface Empire extends EmpireStage {
  /** Once a frame: clock ms and play seconds. Purses, requests, lightning, keels, traders, the raid schedule move on. */
  tick(now: number, play: number): void;
  /** The focus region's newest world and plans. Census, appraisal, staffing, requests done, almanac firsts, the rank. */
  see(facts: FocusFacts): void;
  /** Banks the focus region into its RegionState (before the focus moves, before a save). */
  bank(): void;
  /** The focus has moved (call bank() first, then see() once the region is open). */
  focus(to: RegionId): void;
  /** The state to save: banked, and safe to keep (a copy). */
  snapshot(): EmpireState;
}

/** Added to EmpireEvents by the Ledger: the undo history must be cleared now (a raid, a power, a paid mend began; design 6.6). */
export interface EmpireEvents {
  history: null;
}

/** Where empires are kept (src/empire/store.ts, Ledger): its own database, never the towns' (design 11). */
export interface EmpireStore {
  list(): Promise<{ id: string; name: string; updated: number; rank: Rank }[]>;
  load(id: string): Promise<EmpireState | null>;
  /** Keeps the record before this one as `<id>.prev` first. Never throws: resolves false when nothing could be written. */
  save(state: EmpireState): Promise<boolean>;
  remove(id: string): Promise<void>;
}
