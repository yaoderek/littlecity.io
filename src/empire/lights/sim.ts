// The pacing simulator (plan, Stage 1's Rules row): model players play chapters 1 and 2 against the real
// rules, and say when the flag went up. Owner: Rules. Pure: time is simulated.
//
// What is real and what is modelled:
//  - REAL: every rule and number (createEmpire, tuning.ts); the town: each stage of the model player's
//    build order is a real town, resolved with its dressing by the game's own resolver, so producers,
//    chains, homes, discoveries and wants are what the game would find. Saving and restoring between
//    sittings goes through snapshot() and createEmpire().
//  - MODELLED: the player. It has a list of steps (a first house; a street of trees; a stall; an
//    orchard; homes for twelve; the flag) and builds the first, in order, it can afford, each piece in BUILD_SECONDS; buys a special piece as soon as it can; when
//    short of blocks it fells a tree (or buys blocks when it has gold to spare), when short of gold it
//    fishes, and while waiting (the night, settlers) it fishes; a go at a mini-game takes JOB_SECONDS
//    and goes as well as its seed says. It taps every ripe bubble.
//  - Three players: three sittings a day (10 minutes each, then away until the next); one 30-minute
//    sitting a day; never away.

import { key, keyX, keyZ, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import { packRuin } from '@/world/damage';
import type { Edit } from '@/core/world';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire, type Find, type Town } from '../lights-api';
import { ENTRIES } from '@/guide/entries';
import { recipeOf } from './home/discover';
import { skyAt } from './sky';
import { town } from './testing';
import { landFight, seaFight } from './fighting/war';
import { SHIPS } from './tuning';

/** Seconds of play a model player takes to place one piece (choosing the spot, turning the view): 1.5 was a machine's pace. */
export const BUILD_SECONDS = 3;
/** Seconds of play one go at a mini-game takes, walking there included. */
export const JOB_SECONDS = 30;
/** Chapter 3's voyage, in seconds of play at the helm: out to the wreck (it is seen on the way), the dive, on to
 * the beacon's headland and the landing, and home. The finds lie about 30 to 60 columns out (design 5's
 * wilds band); a skiff sails a column in about two seconds. */
export const SAIL = { toWreck: 60, dive: 40, toBeacon: 90, land: 20, home: 90 };
/** Chapter 4: seconds the crates take to go aboard; a raid's fight after the landing; the builders' mend. */
export const CRATE_SECONDS = 20;
export const RAID_FIGHT = 60;
export const MEND_SECONDS = 30;
/** The first house burnt out (2 by 2, one storey: four squares). */
const BURNT_SQUARES = 4;
/** The first survivor town (its seed, what it wants: apples, which the model's orchard makes). */
const SIM_TOWNS: Town[] = [{ id: 'near', name: 'Near', x: 140, z: 110, landmass: 2, seed: 5, makes: 'wool', wants: 'apples' }];
/** Seconds to repair the boat once paid for. */
export const BOAT_SECONDS = 20;
/** The finds the model player sails to (ids only matter to the rules). */
const SIM_FINDS: Find[] = [
  { id: 'wreck', kind: 'wreck', x: 100, z: 100, landmass: -1 },
  { id: 'beacon', kind: 'beacon', x: 130, z: 120, landmass: 1 },
];
/**
 * Trees standing in the fire's first light for the model to fell (the world puts four at the clearing's edge
 * to cut and more in the wooded shore it lights), and how many more each level of the fire brings into light.
 */
export const SIM_TREES = 6;
export const SIM_TREES_PER_LEVEL = 6;
/** The model taps a spar onto the first night's fire every this many seconds (or when it burns low): all five things come. */
export const SPAR_EVERY = 20;
/** The landing's fire, for the model (where it stands only matters to the light it answers). */
const SIM_FIRE = { x: 12, z: 12 };
/** Gold the model keeps when building up the fire (the stall and blocks come first). */
export const FIRE_KEPT = 40;
/**
 * Chapter 6: the model explores toward the Red Sails (a voyage with its cog) for this many seconds of play after
 * chapter 5 before they notice it; it sends "a few cogs with cannon and two squads"; the sail to their fort and
 * the landing take these many seconds.
 */
export const EXPLORE = 1200;
export const WAR_COGS = 3;
export const WAR_SQUADS = 2;
export const SAIL_TO_FORT = 180;
export const LANDING_SECONDS = 120;
const SIM_FORTS = [{ id: 'red-sails' as const, x: 200, z: 60 }];
/** A cog's price (the model lays one down as soon as it can): the rules' own. */
const SHIPS_PRICE_COG = SHIPS.cog.price;
/** Gold the model player keeps back when buying blocks. */
export const GOLD_KEPT = 10;

export type PlayerKind = 'sittings' | 'daily' | 'always';
export const PLAYERS: Record<PlayerKind, { sitting: number; gap: number }> = {
  sittings: { sitting: 10 * 60, gap: (24 * 3600) / 3 - 10 * 60 },
  daily: { sitting: 30 * 60, gap: 24 * 3600 - 30 * 60 },
  always: { sitting: Infinity, gap: 0 },
};

/** The model player's build order, laid out by the seed (where the town stands on the clearing). */
function buildOrder(variant: number): ((b: TownBuilder) => void)[] {
  const v = variant % 100;
  const ox = 8 + (v % 4) * 4;
  const oz = 8 + (Math.floor(v / 4) % 3) * 4;
  // Compact (10 by 12 columns): it must fit the landing's lit cove (a fire of reach 10) as it grows.
  const steps: ((b: TownBuilder) => void)[] = [
    (b) => void b.house(ox, oz, { w: 2, d: 2 }), // the first roof: 4 blocks, 2 people
    (b) => {
      // A street with trees along it: free, and green for the homes.
      b.path(ox, oz + 3, ox + 9, oz + 3);
      for (let x = ox; x <= ox + 8; x += 2) b.put('tree', x, oz + 5);
    },
    (b) => void b.put('stall', ox + 3, oz + 2), // the stall, as soon as chapter 2 brings it
    (b) => {
      // An orchard behind the street (free trees: a grower, ripe bubbles, and a find).
      for (let x = ox + 1; x <= ox + 5; x += 2) for (let z = oz + 8; z <= oz + 10; z += 2) b.put('tree', x, z);
    },
    (b) => void b.house(ox + 4, oz, { w: 2, d: 2, floors: 2 }), // 8 blocks, 4 people
    (b) => void b.house(ox + 7, oz + 8, { w: 2, d: 2 }), // 4 blocks, 2 people
    (b) => void b.house(ox + 7, oz, { w: 2, d: 2, floors: 2 }), // 8 blocks, 4 people: homes for twelve
    (b) => void b.put('flag', ox + 1, oz + 2), // the flag
  ];
  // Chapter 5 (variants of 100 and more: the sea to the south, from z = 36): homes for eighty, green and fun
  // and pride and walls for their happiness, and a shipyard.
  if (variant >= 100) {
    const row = (z: number, from: number) => (b: TownBuilder) => {
      for (let i = from; i < from + 3; i++) b.house(4 + i * 4, z, { w: 2, d: 2, floors: 2, color: i % 8 });
    };
    steps.push(
      (b) => {
        // A second stall by the orchard, and a lane paved from the orchard to it: the first handcart.
        b.path(ox, oz + 7, ox + 8, oz + 7);
        b.put('stall', ox + 7, oz + 6);
      },
      row(22, 0),
      row(22, 3),
      (b) => {
        // Trees between the rows, and a stall among them: Home 03's homes are happy with goods sold near the door.
        for (let x = 4; x <= 39; x += 2) b.put('tree', x, 25);
        b.put('stall', 13, 25);
      },
      (b) => {
        // The shipyard: a warehouse, a lane to the shore, docks three wide and six long.
        b.house(21, 32, { w: 3, d: 2, floors: 2, color: 7 });
        b.path(19, 34, 29, 34);
        for (let x = 24; x <= 26; x++) for (let z = 36; z <= 41; z++) b.block('dock', x, 0, z);
      },
      row(22, 6),
      (b) => {
        // Kickabout greens for the new rows (each serves the 20 nearest), and a stall at the rows' east end.
        for (const x of [4, 9, 14]) {
          b.floor('field', x, 30, x + 2, 30);
          b.floor('field', x, 31, x, 32);
        }
        b.put('stall', 29, 25);
      },
      row(27, 0),
      row(27, 3),
      (b) => void b.house(30, 30, { w: 3, color: 5 }).tower(33, 30, { floors: 4 }), // a chapel
      row(27, 6),
      (b) => void b.fenceAround(36, 30, 42, 33, 'wall'),
      // Chapter 6: a barracks (a long house beside a fenced yard: the Pieces owner's recognised building; here
      // given its role by hand, see townOf) and a bridge (a lane over the water row the model is told of).
      (b) => void b.house(40, 22, { w: 3, d: 2, color: 3 }).fenceAround(40, 25, 42, 27),
      (b) => void b.path(4, 35, 9, 35),
    );
  }
  return steps;
}

/** The town with the steps in `mask` built (bit i: step i of the build order), resolved once and kept. */
const towns = new Map<string, ReturnType<typeof town>>();
function townOf(variant: number, mask: number): ReturnType<typeof town> {
  const k = `${variant}:${mask}`;
  let t = towns.get(k);
  if (!t) {
    const order = buildOrder(variant);
    towns.set(k, (t = withBarracks(town((b) => order.forEach((f, i) => mask & (1 << i) && f(b)), (variant % 100) + 1, terrainOf(variant)), variant, mask)));
  }
  return t;
}
/** The ground: the plain flat island, or (chapter 5's variants) with the sea to the south from z = 36, for a shipyard. */
function terrainOf(variant: number): 'flat' | ((t: TerrainBuilder) => void) {
  return variant >= 100 ? (t) => void t.flat(1).water(4, 36, 43, 43) : 'flat';
}
/** The chapter a step of the build order waits for (chapter 5's steps). */
const stepChapter = (i: number): number => (i >= 20 ? 6 : i >= 8 ? 5 : 0);
/** The barracks step, and the column its house stands on (its role is given by hand until Pieces recognises it). */
const BARRACKS_STEP = 20;
/** The row the model is told is water (a bridge laid over it): z = 35, the sea's edge. */
const BRIDGE_ROW = 35;
/** Gives the barracks its role in a resolved town that holds the barracks step. */
function withBarracks<T extends ReturnType<typeof town>>(t: T, variant: number, mask: number): T {
  if (variant < 100 || !(mask & (1 << BARRACKS_STEP))) return t;
  const id = t.shape.structureAt.get(key(40, 1, 22));
  if (id !== undefined) (t.shape.roles as unknown as Map<number, { role: string; rule: string }>).set(id, { role: 'barracks', rule: 'sim' });
  return t;
}

/** The town of `mask` with its first house burnt out (a raid's work). */
const burntTowns = new Map<string, ReturnType<typeof town>>();
function ruinedTownOf(variant: number, mask: number): ReturnType<typeof town> {
  const k = `${variant}:${mask}`;
  let t = burntTowns.get(k);
  if (!t) {
    const order = buildOrder(variant);
    const ox = 8 + ((variant % 100) % 4) * 4;
    const oz = 8 + (Math.floor((variant % 100) / 4) % 3) * 4;
    t = town((b) => {
      order.forEach((f, i) => mask & (1 << i) && f(b));
      for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) b.edit({ type: 'setRuin', cell: key(ox + dx, 1, oz + dz), ruin: packRuin({ stage: 3, cause: 'fire' }) });
    }, (variant % 100) + 1, terrainOf(variant));
    t = withBarracks(t, variant, mask);
    burntTowns.set(k, t);
  }
  return t;
}
/** The edits that build step `i` on the town of `mask`, and the special piece it needs. */
function stepOf(variant: number, mask: number, i: number): { edits: Edit[]; special: 'stall' | 'flag' | null } {
  const prev = townOf(variant, mask).world;
  const t = townOf(variant, mask | (1 << i)).world;
  const edits: Edit[] = [];
  let special: 'stall' | 'flag' | null = null;
  for (const [cell, b] of t.blocks) {
    if (prev.blocks.has(cell)) continue;
    edits.push({ type: 'placeBlock', cell, kind: b.kind, color: b.color, from: null });
    if (b.kind === 'stall' || b.kind === 'flag') special = b.kind;
  }
  for (const [cell, f] of t.floors) if (!prev.floors.has(cell)) edits.push({ type: 'placeFloor', cell, floor: f });
  for (const [edge, k] of t.edges) if (!prev.edges.has(edge)) edits.push({ type: 'placeEdge', edge, kind: k });
  return { edits, special };
}

/**
 * The model player's town as columns relative to its first house's corner, step by step (for checking
 * there is room for it on the real landing), and whether each step is a house (a small light).
 */
export function footprint(): { cols: [number, number][]; house: boolean }[] {
  const out: { cols: [number, number][]; house: boolean }[] = [];
  const n = buildOrder(0).length;
  let mask = 0;
  for (let i = 0; i < n; i++) {
    const { edits } = stepOf(0, mask, i);
    const cols = new Map<string, [number, number]>();
    let house = false;
    for (const e of edits) {
      if (e.type !== 'placeBlock' && e.type !== 'placeFloor') continue;
      cols.set(`${keyX(e.cell)},${keyZ(e.cell)}`, [keyX(e.cell) - 8, keyZ(e.cell) - 8]);
      if (e.type === 'placeBlock' && e.kind === 'house') house = true;
    }
    out.push({ cols: [...cols.values()], house });
    mask |= 1 << i;
  }
  return out;
}

export interface SimResult {
  seed: number;
  kind: PlayerKind;
  /** Minutes of play when chapter 2 began, and when the flag went up (chapter 3), or null if never within the cap. */
  chapter2: number | null;
  flag: number | null;
  sittings: number;
  people: number;
  rate: number;
  gold: number;
  /** Times the player stood with no blocks and no gold, and a felling paid every time. */
  broke: number;
  /** Chapter 3 (with `chapter3`): minutes of play when the boat was repaired, the wreck salvaged, the beacon relit, a Lighthouse affordable. */
  boatAt: number | null;
  wreckAt: number | null;
  relitAt: number | null;
  lighthouseAt: number | null;
  /** Chapter 4 (with `upTo` 4): minutes of play when the trader first landed, the first deal, the first raid, chapter 4 done. */
  traderAt: number | null;
  dealAt: number | null;
  raidAt: number | null;
  ch4At: number | null;
  /** Chapter 5 (with `upTo` 5): minutes of play at each milestone; an 8-hour return at chapter 5's start: its gold, and the chapter after it. */
  links0At: number | null;
  cartAt: number | null;
  yardAt: number | null;
  launchAt: number | null;
  routeAt: number | null;
  people80At: number | null;
  ch5At: number | null;
  away8: number;
  away8Chapter: number;
  /** Chapter 6's first half (with `upTo` 6): minutes of play at each milestone, the fleet sent, assaults sat through first, an 8-hour return at its start. */
  noticedAt: number | null;
  firstAssaultAt: number | null;
  squadAt: number | null;
  fleetAt: number | null;
  sailedAt: number | null;
  redAt: number | null;
  fleetMade: string;
  assaults: number;
  away8ch6: number;
  /** The steps in the order they were built. */
  order: number[];
  /** The first fifteen minutes: how many of them had something done in them; when the stall was bought, the first spar fed, the fire first built up; spars fed. */
  activeMinutes: number;
  stallAt: number | null;
  sparAt: number | null;
  fireAt: number | null;
  sparsFed: number;
  /** The longest stretch (seconds) of only passing the time with no boat on its way; seconds when nothing suggested could be made. */
  longestIdle: number;
  unmakeable: number;
  brokeFelled: number;
  /** At the flag: an hour away's gold, and five minutes of active play's. */
  awayHour: number;
  activeFive: number;
}

/**
 * Plays one model player from landfall until the flag goes up (or `capMinutes` of play); with `chapter3`, on
 * through chapter 3 (`upTo` 3) until the beacon is relit and a Lighthouse could be bought, or through chapter 4 (`upTo` 4):
 * trading with the first town each call, a raid on a town without a cannon burning its first house, mended. `log`, if given, gets a line
 * for each thing the player did (for reading a run).
 */
export function simulate(seed: number, kind: PlayerKind, capMinutes = 60, log?: string[], upTo: 2 | 3 | 4 | 5 | 6 = 2): SimResult {
  const chapter3 = upTo >= 3;
  // Chapter 5 is played on its own ground (the sea to the south) with four layouts.
  const variant = upTo >= 5 ? 100 + (seed % 4) : seed % 12;
  const steps = buildOrder(variant).length;
  const player = PLAYERS[kind];
  let now = 1_000_000;
  let play = 0;
  let e: Empire = createEmpire(seed, null, now);
  e.setFinds(SIM_FINDS);
  e.setFire(SIM_FIRE.x, SIM_FIRE.z);
  let built = 0;
  const order: number[] = [];
  const see = (mask: number) => {
    const t = townOf(variant, mask);
    e.see(t.world, t.shape, t.dressing, null);
  };
  see(0);
  const seeRuined = () => {
    const t = ruinedTownOf(variant, built);
    e.see(t.world, t.shape, t.dressing, null);
  };
  /** The sky as the shell reports it each tick (the first night is the sky's: dark at 1.5 min, dawn at 3.25). */
  const lookUp = () => {
    const k = skyAt(play);
    e.sky(k.part, k.progress);
  };
  const at: CellKey = key(10, 1, 10);
  /** The trees in the light the model fells, in turn (a stump waits to grow back): the woods of the clearing. */
  const woods: CellKey[] = Array.from({ length: SIM_TREES + SIM_TREES_PER_LEVEL * 3 }, (_, i) => key(30 + (i % 10), 1, 30 + Math.floor(i / 10)));
  const nextTree = (): CellKey => {
    // The fire's light holds a few trees; each level built up brings more out of the mist.
    const stumps = new Set(e.stumps().map((t) => t.at));
    const lit = woods.slice(0, SIM_TREES + SIM_TREES_PER_LEVEL * e.fire.level);
    return lit.find((c) => !stumps.has(c)) ?? lit[0]!;
  };
  let busy = 0;
  let job: 'fishing' | 'felling' | null = null;
  let goes = 0;
  let chapter2: number | null = null;
  let flag: number | null = null;
  // Chapter 3: what is done when the current busy stretch ends; where the boat is; when each thing happened.
  let then: (() => void) | null = null;
  let trip: 'home' | 'out' | 'salvaged' = 'home';
  let boatAt: number | null = null;
  let wreckAt: number | null = null;
  let relitAt: number | null = null;
  let lighthouseAt: number | null = null;
  let flagSnap: { snap: unknown; now: number; built: number } | null = null;
  let sittings = 1;
  let inSitting = 0;
  let broke = 0;
  let brokeFelled = 0;
  const quality = () => 0.3 + 0.7 * rand(seed, 'quality', goes++);
  const say = (what: string) => log?.push(`${(play / 60).toFixed(2)} min: ${what} (blocks ${e.blocks}, gold ${e.gold}, people ${e.people}/${e.homes}, rate ${e.rate.toFixed(2)})`);
  // Waiting: a job taken up only to pass the time (everything built, or the next piece not yet on the tray).
  let waiting = false;
  let idleRun = 0;
  let longestIdle = 0;
  let unmakeable = 0;
  // The first fifteen minutes: seconds of each minute the player did something (built, bought, fed the fire,
  // a job, a tap), and when the stall was bought, the fire first fed (spar or gold), the fire built up.
  const busyMinute = new Array<number>(15).fill(0);
  let stallAt: number | null = null;
  let sparAt: number | null = null;
  let fireAt: number | null = null;
  let sparsFed = 0;
  let lastSpar = -Infinity;
  const acted = () => {
    const m = Math.floor((play - 1) / 60);
    if (m < 15) busyMinute[m] = Math.max(busyMinute[m]!, 1);
  };
  const startJob = (j: 'fishing' | 'felling', toPassTime = false) => {
    say(toPassTime ? `${j}, waiting` : j);
    job = j;
    busy = JOB_SECONDS;
    waiting = toPassTime;
  };

  lookUp();
    e.tick(now, play);
  const done = () => (upTo === 6 ? redAt !== null : upTo === 5 ? ch5At !== null : upTo === 4 ? ch4At !== null : chapter3 ? lighthouseAt !== null : flag !== null);
  // Chapter 4: the trader, crates being carried, the raid under way, the mend owed.
  let traderAt: number | null = null;
  let dealAt: number | null = null;
  let raidAt: number | null = null;
  let ch4At: number | null = null;
  // Chapter 5: the first link at work, the first handcart, the shipyard, the first ship launched, the first route, 80 people, chapter 5 done.
  let links0At: number | null = null;
  let cartAt: number | null = null;
  let yardAt: number | null = null;
  let launchAt: number | null = null;
  let routeAt: number | null = null;
  let people80At: number | null = null;
  let ch5At: number | null = null;
  let ch5Snap: { snap: unknown; now: number; built: number } | null = null;
  // Chapter 6: when the Red Sails noticed, the first squad, the fleet ready (and what it is), sailed, beaten;
  // the assaults sat through; the assault under way and the expedition's next step.
  let noticedAt: number | null = null;
  let squadAt: number | null = null;
  let fleetAt: number | null = null;
  let sailedAt: number | null = null;
  let redAt: number | null = null;
  let firstAssaultAt: number | null = null;
  let assaults = 0;
  let fleetMade = '';
  let assaultOn: { id: number; endsAt: number } | null = null;
  let voyage: { step: 'battle' | 'land'; at: number } | null = null;
  let ch6Snap: { snap: unknown; now: number; built: number } | null = null;
  let crates: { id: number; last: number; at: number }[] = [];
  let raidOn: { id: number; endsAt: number } | null = null;
  let mendOwed = false;
  let mendEndsAt: number | null = null;
  let ruined = false;
  const listen = () => {
    e.on('trader', () => {
      traderAt ??= play / 60;
      say('the trader landed');
    });
    e.on('traded', () => (dealAt ??= play / 60));
    e.on('assault', (p) => {
      firstAssaultAt ??= play / 60;
      assaults++;
      assaultOn = { id: p.id, endsAt: play + p.landsIn + RAID_FIGHT };
      say(`the Red Sails' assault: ${p.ships} longships, ${p.raiders} raiders`);
    });
    e.on('raid', (p) => {
      raidAt ??= play / 60;
      raidOn = { id: p.id, endsAt: play + p.landsIn + RAID_FIGHT };
      say(`a raid: ${p.raiders} raiders${p.warned ? ', warned' : ''}`);
    });
  };
  if (upTo >= 4) {
    e.setTowns(SIM_TOWNS);
    listen();
  }
  if (upTo >= 6) e.setNations(SIM_FORTS);
  while (play < capMinutes * 60 && !done()) {
    // A sitting ends: save, go away, come back.
    if (inSitting >= player.sitting) {
      const snap = JSON.parse(JSON.stringify(e.snapshot())) as unknown;
      now += player.gap * 1000;
      e = createEmpire(seed, snap, now);
      e.setFinds(SIM_FINDS);
      e.setFire(SIM_FIRE.x, SIM_FIRE.z);
      if (upTo >= 4) {
        e.setTowns(SIM_TOWNS);
        listen();
      }
      if (upTo >= 6) {
        e.setNations(SIM_FORTS);
        if (ch5At !== null) e.setWater((_x, z) => z === BRIDGE_ROW);
        assaultOn = null;
        // An expedition under way when the sitting ended is taken up where it was.
        const ex = e.expedition();
        voyage = !ex ? null : ex.phase === 'landing' ? { step: 'land', at: play + LANDING_SECONDS } : { step: 'battle', at: play + SAIL_TO_FORT };
        if (ex && ex.phase === 'battle') e.battleOver('red-sails', { theirsLost: 0, oursLost: [], won: false });
      }
      see(built);
      if (ruined) seeRuined();
      lookUp();
    e.tick(now, play);
      crates = [];
      if (mendEndsAt !== null) mendEndsAt = play;
      sittings++;
      inSitting = 0;
      busy = 0;
      job = null;
      then = null;
      if (trip === 'out') trip = 'home'; // a voyage left mid-way starts again from home
    }
    play += 1;
    now += 1000;
    inSitting += 1;
    lookUp();
    e.tick(now, play);
    if (chapter2 === null && e.chapter >= 2) chapter2 = play / 60;
    // Nothing to do: only passing the time, and no boat on its way.
    if (busy > 0 && waiting && e.boatDue === null) longestIdle = Math.max(longestIdle, ++idleRun);
    else idleRun = 0;
    if (e.chapter >= 3 && flag === null) {
      flag = play / 60;
      flagSnap = { snap: JSON.parse(JSON.stringify(e.snapshot())) as unknown, now, built };
      if (!chapter3) break;
    }
    if (relitAt !== null && lighthouseAt === null && e.gold >= (e.specials().find((x) => x.piece === 'lighthouse')?.price ?? Infinity)) {
      lighthouseAt = play / 60;
      say('a Lighthouse is affordable');
      if (upTo === 3) break;
    }
    if (upTo >= 4 && e.chapter >= 4) {
      if (e.chapter >= 5 && ch4At === null) {
        ch4At = play / 60;
        say('chapter 4 done');
        if (upTo === 4) break;
        ch5Snap = { snap: JSON.parse(JSON.stringify(e.snapshot())) as unknown, now, built };
      }
      // Chapter 5's milestones.
      if (upTo >= 5) {
        if (links0At === null && e.links().length > 0) links0At = play / 60;
        if (cartAt === null && e.links().some((l) => l.cart)) cartAt = play / 60;
        if (yardAt === null && e.yards().length > 0) yardAt = play / 60;
        if (launchAt === null && e.ships().some((x) => x.state !== 'building')) launchAt = play / 60;
        if (routeAt === null && e.ships().some((x) => x.state === 'route')) routeAt = play / 60;
        if (people80At === null && e.people >= 80) people80At = play / 60;
      }
      if (e.chapter >= 6 && ch5At === null) {
        ch5At = play / 60;
        say('chapter 5 done');
        if (upTo === 5) break;
        ch6Snap = { snap: JSON.parse(JSON.stringify(e.snapshot())) as unknown, now, built };
        e.setWater((_x, z) => z === BRIDGE_ROW);
      }
      // Chapter 6's milestones and its war: the Red Sails notice once the model has sailed out toward them.
      if (upTo >= 6 && e.chapter >= 6) {
        if (!e.nations()[0]?.noticed && ch5At !== null && play / 60 - ch5At >= EXPLORE / 60) {
          e.notice('red-sails');
          noticedAt = play / 60;
          say('the Red Sails have noticed us');
        }
        if (squadAt === null && e.squads().some((q) => q.state !== 'training')) squadAt = play / 60;
        if (e.nations()[0]?.beaten) {
          redAt = play / 60;
          say('the Red Sails are beaten');
          break;
        }
        const a = assaultOn as { id: number; endsAt: number } | null;
        if (a && play >= a.endsAt) {
          // The town's guns and squads save half, the player's hands the rest: with a squad at home nothing burns.
          const guarded = e.squads().some((q) => q.state === 'ready' || q.state === 'aboard');
          e.assaultOver(a.id, { repelled: true, burnt: guarded ? 0 : 1, stolen: !guarded });
          assaultOn = null;
          if (!guarded) {
            ruined = true;
            seeRuined();
            mendOwed = true;
          }
          say(`the assault is beaten off${guarded ? '' : ': a house burnt'}`);
        }
        // The expedition, once sailed: the sea fight, the landing, the beacon (the model's fights, war.ts).
        if (voyage && play >= voyage.at) {
          const v = voyage;
          voyage = null;
          if (v.step === 'battle') {
            const theirs = e.battleBegun('red-sails');
            const ships = e.ships().filter((x) => e.fleet().includes(x.id) || x.id === e.flagship);
            const flag = ships.find((x) => x.id === e.flagship);
            const fight = seaFight(ships.map((x) => x.guns ?? 0), flag?.guns ?? 0, theirs);
            // Their shot falls on the ships with no squads aboard first (the squads stay with the flagship's side).
            const order = ships.filter((x) => x.id !== e.flagship).sort((p, q) => (p.aboard?.length ?? 0) - (q.aboard?.length ?? 0));
            const lost = order.slice(0, fight.oursLost).map((x) => x.id);
            e.battleOver('red-sails', { theirsLost: fight.theirsLost, oursLost: fight.won ? lost : ships.map((x) => x.id), won: fight.won });
            say(`the sea fight: ${fight.won ? 'won' : 'lost'} (${theirs} of theirs, ${lost.length} of ours lost)`);
            if (fight.won) voyage = { step: 'land', at: play + LANDING_SECONDS };
          } else {
            e.landing('red-sails');
            const garrison = e.nations()[0]!.garrison;
            const ashore = e.squads().filter((q) => q.state === 'ashore').length;
            if (landFight(ashore, garrison)) {
              e.fortTaken('red-sails');
              say('their beacon relit');
            } else {
              e.fortLost('red-sails');
              say('the landing failed');
            }
          }
        }
      }
      e.touched(play); // the model is at the game all through its sittings
      // Both deals of each call, as soon as they can be paid (the blocks keep a little gold back).
      const h = e.traderHere();
      if (h)
        h.deals.forEach((d, i) => {
          if (d.done) return;
          if (d.kind === 'sell-blocks' && e.gold < d.price + GOLD_KEPT) return;
          const r = e.deal(h.town, i);
          if (r.ok && r.gathering) crates.push({ id: r.gathering.id, last: r.gathering.stops.length - 1, at: play + CRATE_SECONDS });
          if (r.ok) say(`a deal: ${d.kind}`);
        });
      for (const c of crates.filter((c) => c.at <= play)) e.carried(c.id, c.last);
      crates = crates.filter((c) => c.at > play);
      // The raid plays out: a town with no cannon loses its first house and a little gold.
      const on = raidOn as { id: number; endsAt: number } | null; // set by the raid event's listener
      if (on && play >= on.endsAt) {
        const loss = e.raidOver(on.id, { repelled: true, burnt: 1, stolen: true });
        raidOn = null;
        // No loss: the raid was called off when a sitting ended in the middle of it (it comes again).
        if (loss) {
          ruined = true;
          seeRuined();
          mendOwed = true;
          say(`the raid is over: ${loss.stolen} gold stolen, a house burnt`);
        } else say('the raid was called off');
      }
      if (mendEndsAt !== null && play >= mendEndsAt) {
        mendEndsAt = null;
        ruined = false;
        see(built); // mended: the house stands again
        say('mended');
      }
    }
    // The first night: a spar on the fire whenever it burns low (Round A, proposal 5).
    if (e.spars > 0 && (e.glow < 1 || play - lastSpar >= SPAR_EVERY)) {
      const g = e.feedSpar();
      if (g) {
        sparsFed++;
        lastSpar = play;
        sparAt ??= play / 60;
        acted();
        say(`a spar on the fire: ${g}`);
      }
    }
    // Build up the fire when the gold is there and nothing in the build order wants it more (proposal 1); not
    // from out at sea (a voyage's gold is the beacon's: spent on the fire meanwhile, the beacon went unpaid).
    if (e.chapter >= 2 && e.fire.price !== null && e.gold >= e.fire.price + FIRE_KEPT && then === null) {
      const l = e.feedFire();
      if (l) {
        fireAt ??= play / 60;
        acted();
        say(`built up the fire: reach ${l.reach}`);
      }
    }
    if (busy > 0 || job) acted();
    if (busy > 0) {
      busy--;
      if (busy === 0 && job) {
        e.jobPaid(job, quality(), job === 'felling' ? nextTree() : at);
        job = null;
      }
      if (busy === 0 && then) {
        const f = then;
        then = null;
        f();
      }
      continue;
    }
    if (busy > 0 || job) acted();
    // Never stuck (Review Focus 3): with nothing at all, a tree can always be felled.
    if (e.blocks <= 0 && e.gold <= 0) {
      broke++;
      const before = e.blocks;
      busy = JOB_SECONDS;
      waiting = false;
      if (e.jobPaid('felling', quality(), nextTree()).blocks >= 1 && e.blocks > before) brokeFelled++;
      continue;
    }
    for (const r of e.ripe()) {
      const g = e.gather(r.key, 'tap');
      if (g) {
        e.carried(g.id, g.stops.length - 1);
        acted();
      }
    }
    // The town asks always has something the player can make with what it holds.
    if (!e.suggestions().some((x) => recipeOf(ENTRIES.find((en) => en.id === x.entry)!).blocks <= e.blocks)) unmakeable++;
    if (upTo >= 4 && e.chapter >= 4) {
      if (mendOwed) {
        const pr = e.mendPrice(BURNT_SQUARES);
        const paid = e.blocks >= pr.blocks ? e.payMend(BURNT_SQUARES, 'blocks') : e.gold >= pr.gold + GOLD_KEPT && e.payMend(BURNT_SQUARES, 'gold');
        if (paid) {
          mendOwed = false;
          mendEndsAt = play + MEND_SECONDS;
          say('paid for the mend');
          continue;
        }
        startJob('felling');
        continue;
      }
      if (!(upTo >= 5 && e.chapter >= 5)) {
        startJob('fishing'); // trading, saving, a load of fish for the trader
        continue;
      }
      if (upTo >= 6 && e.chapter >= 6 && !voyage) {
        // Chapter 6: two squads, three cogs (one already trading), then the fleet sails.
        const barracks = e.barracks()[0];
        const squads = e.squads();
        if (barracks && squads.length < WAR_SQUADS && barracks.can && e.gold >= barracks.price + GOLD_KEPT && e.train(barracks.key)) {
          say('a squad in training');
          continue;
        }
        const cogs = e.ships().filter((x) => x.kind === 'cog');
        const yard6 = e.yards()[0];
        if (yard6 && cogs.length < WAR_COGS && yard6.building === null && e.gold >= SHIPS_PRICE_COG + GOLD_KEPT && e.buildShip(yard6.key, 'cog')) {
          say('a war cog on the slip');
          continue;
        }
        const ready = squads.filter((q) => q.state === 'ready' || q.state === 'aboard');
        const afloat = cogs.filter((x) => x.state !== 'building');
        // It strikes while their fort is weakened by a beaten assault: "a few cogs with cannon and two squads".
        const red = e.nations()[0];
        if (red?.noticed && red.weakenedFor > SAIL_TO_FORT + LANDING_SECONDS && ready.length >= WAR_SQUADS && afloat.length >= WAR_COGS) {
          fleetAt ??= play / 60;
          e.setFlagship(afloat[0]!.id);
          for (const c of afloat) e.setFleet(c.id, true);
          ready.forEach((q, i) => e.board(q.id, afloat[i % afloat.length]!.id));
          if (e.sendFleet('red-sails')) {
            sailedAt ??= play / 60;
            fleetMade = `${afloat.length} cogs, ${ready.length} squads`;
            voyage = { step: 'battle', at: play + SAIL_TO_FORT };
            say(`the fleet sails: ${fleetMade}`);
            busy = SAIL_TO_FORT + LANDING_SECONDS;
            waiting = false; // at sea with the fleet, not passing the time
            continue;
          }
        }
      }
      // Chapter 5: a cog on the slip as soon as there is a shipyard and the gold; once launched, a route.
      const yard = e.yards()[0];
      if (yard && e.ships().length === 0 && e.gold >= SHIPS_PRICE_COG + GOLD_KEPT && e.buildShip(yard.key, 'cog')) {
        say('a cog on the slip');
        continue;
      }
      const idle = upTo >= 6 && e.chapter >= 6 ? undefined : e.ships().find((x) => x.state === 'idle');
      const friend = e.towns().find((t) => t.stance === 'friendly');
      if (idle && friend && e.sendTrader(idle.id, friend.id)) {
        say('a cog on her route');
        continue;
      }
    }
    if (e.chapter >= 3 && chapter3 && !(upTo >= 5 && e.chapter >= 5)) {
      if (!e.boat.repaired) {
        if (e.repairBoat()) {
          boatAt = play / 60;
          say('repaired the boat');
          busy = BOAT_SECONDS;
          continue;
        }
        startJob('fishing'); // the mend is paid in gold
        continue;
      }
      // Her lamp oil (she cannot cast off without it) and the grapnel (for the wreck), bought once each.
      const kitLack = (['oil', 'grapnel'] as const).find((p) => !e.kit[p]);
      if (kitLack) {
        if (e.fitOut(kitLack)) say(`fitted out: ${kitLack}`);
        else startJob('fishing');
        continue;
      }
      if (relitAt === null && trip === 'home') {
        // Out to the wreck: seen on the way, dived on.
        say('sailing to the wreck');
        trip = 'out';
        busy = SAIL.toWreck + SAIL.dive;
        waiting = false;
        then = () => {
          e.found('wreck');
          e.salvage('wreck');
          wreckAt = play / 60;
          trip = 'salvaged';
          say('salvaged the wreck');
        };
        continue;
      }
      if (relitAt === null && (trip as string) === 'salvaged') {
        // On to the beacon when the gold will be there on arrival; else home to fish meanwhile.
        if (e.gold + e.rate * SAIL.toBeacon >= e.beaconPrice) {
          say('sailing to the beacon');
          busy = SAIL.toBeacon + SAIL.land;
          waiting = false;
          then = () => {
            e.found('beacon');
            if (e.relight('beacon')) {
              relitAt = play / 60;
              say('relit the beacon');
            }
            trip = 'home';
            busy = SAIL.home;
          };
          continue;
        }
        startJob('fishing');
        continue;
      }
      if (relitAt === null) {
        startJob('fishing');
        continue;
      }
      startJob('fishing'); // saving for the Lighthouse
      continue;
    }
    // The first step, in order, that can be built now; else what the first one on the tray lacks.
    let lack: { why: 'blocks' | 'gold'; edits: Edit[] } | null = null;
    let did = false;
    for (let i = 0; i < steps && !did; i++) {
      if (built & (1 << i) || stepChapter(i) > e.chapter) continue;
      const step = stepOf(variant, built, i);
      if (step.special) {
        const tray = e.specials().find((x) => x.piece === step.special);
        if (!tray) continue; // not on the tray yet
        if (tray.held < 1) {
          if ((e.gold >= tray.price || e.priceInBlocks(step.special) !== null) && e.buySpecial(step.special)) {
            if (step.special === 'stall') stallAt ??= play / 60;
            acted();
            say(`bought a ${step.special}`);
            did = true;
          } else lack ??= { why: 'gold', edits: step.edits };
          continue;
        }
      }
      const r = e.allows(step.edits);
      if (r.ok && r.edits.length === step.edits.length) {
        built |= 1 << i;
        order.push(i);
        see(built);
        say(`built step ${i + 1}`);
        busy = Math.ceil(step.edits.length * BUILD_SECONDS);
        waiting = false;
        job = null;
        did = true;
      } else lack ??= { why: 'blocks', edits: step.edits };
    }
    if (did) continue;
    if (lack?.why === 'blocks') {
      // Buys what it can of the shortfall, keeping a little gold back; fells for the rest.
      const short = lack.edits.filter((x) => x.type === 'placeBlock').length - e.blocks;
      let n = 0;
      while (n < short && e.blockPrice(n + 1) <= e.gold - GOLD_KEPT) n++;
      if (n > 0 && e.buyBlocks(n)) {
        say(`bought ${n} blocks`);
        continue;
      }
      startJob('felling');
    } else if (lack?.why === 'gold') startJob('fishing');
    else startJob('fishing', true); // all built, or the rest not yet on the tray: passing the time
  }
  let away8ch6 = 0;
  if (ch6Snap) {
    const back = createEmpire(seed, ch6Snap.snap, ch6Snap.now + 8 * 3600_000);
    back.on('away', (p) => (away8ch6 = p.gold));
    const t6 = townOf(variant, ch6Snap.built);
    back.setTowns(SIM_TOWNS); // the shell gives the towns before the return is paid (chapter 5's return does the same)
    back.see(t6.world, t6.shape, t6.dressing, null);
    back.tick(ch6Snap.now + 8 * 3600_000, 0);
  }
  // Coming back after 8 hours at chapter 5's start: what it buys, and whether it finishes the chapter (it must not).
  let away8 = 0;
  let away8Chapter = 0;
  if (ch5Snap) {
    const back = createEmpire(seed, ch5Snap.snap, ch5Snap.now + 8 * 3600_000);
    back.on('away', (p) => (away8 = p.gold));
    const t5 = townOf(variant, ch5Snap.built);
    back.setTowns(SIM_TOWNS);
    back.see(t5.world, t5.shape, t5.dressing, null);
    back.tick(ch5Snap.now + 8 * 3600_000, 0);
    back.tick(ch5Snap.now + 8 * 3600_000 + 1000, 1);
    away8Chapter = back.chapter;
  }
  // At the flag: an hour away against five minutes of active play.
  let awayHour = 0;
  let activeFive = 0;
  if (flagSnap) {
    const { snap, now, built } = flagSnap;
    const back = createEmpire(seed, snap, now + 3600_000);
    back.on('away', (p) => (awayHour = p.gold));
    const last = townOf(variant, built);
    back.see(last.world, last.shape, last.dressing, null);
    back.tick(now + 3600_000, 0);
    const active = createEmpire(seed, snap, now);
    active.see(last.world, last.shape, last.dressing, null);
    const g0 = active.gold;
    active.tick(now, 0);
    for (let s = 1; s <= 300; s++) {
      active.tick(now + s * 1000, s);
      if (s % JOB_SECONDS === 0) active.jobPaid('fishing', 1, at);
      for (const r of active.ripe()) {
        const g = active.gather(r.key, 'tap');
        if (g) active.carried(g.id, g.stops.length - 1);
      }
    }
    activeFive = active.gold - g0;
  }
  return { seed, kind, chapter2, flag, sittings, people: e.people, rate: e.rate, gold: e.gold, broke, brokeFelled, activeMinutes: busyMinute.filter((x) => x > 0).length, stallAt, sparAt, fireAt, sparsFed, boatAt, wreckAt, relitAt, lighthouseAt, traderAt, dealAt, raidAt, ch4At, links0At, cartAt, yardAt, launchAt, routeAt, people80At, ch5At, away8, away8Chapter, noticedAt, firstAssaultAt, squadAt, fleetAt, sailedAt, redAt, fleetMade, assaults, away8ch6, order, longestIdle, unmakeable, awayHour, activeFive };
}

/** Every kind of player on `seeds` seeds, through chapter `upTo`'s end (2: the flag). */
export function simulateAll(seeds = 20, upTo: 2 | 3 | 4 | 5 | 6 = 2): SimResult[] {
  const out: SimResult[] = [];
  for (const kind of Object.keys(PLAYERS) as PlayerKind[]) for (let s = 1; s <= seeds; s++) out.push(simulate(s, kind, upTo === 2 ? 60 : upTo >= 5 ? 320 : 120, undefined, upTo));
  return out;
}

/** The pacing table: per kind of player, minutes of play to chapter 2 and to the flag (min, median, max). */
export function pacingTable(results: readonly SimResult[]): string {
  const med = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)]!;
  };
  const f = (x: number) => x.toFixed(1);
  const lines = ['| Player | Chapter 2 begins (min) | Flag raised (min) | Longest wait (s) | Sittings | People | Rate at the flag (/s) | An hour away vs 5 min active (gold) |', '|---|---|---|---|---|---|---|---|'];
  for (const kind of Object.keys(PLAYERS) as PlayerKind[]) {
    const rs = results.filter((r) => r.kind === kind);
    const c2 = rs.map((r) => r.chapter2 ?? Infinity);
    const fl = rs.map((r) => r.flag ?? Infinity);
    lines.push(
      `| ${kind} | ${f(Math.min(...c2))} / ${f(med(c2))} / ${f(Math.max(...c2))} | ${f(Math.min(...fl))} / ${f(med(fl))} / ${f(Math.max(...fl))} | ${Math.max(...rs.map((r) => r.longestIdle))} | ${med(rs.map((r) => r.sittings))} | ${med(rs.map((r) => r.people))} | ${med(rs.map((r) => r.rate)).toFixed(2)} | ${Math.round(med(rs.map((r) => r.awayHour)))} vs ${Math.round(med(rs.map((r) => r.activeFive)))} |`,
    );
  }
  if (results.some((r) => r.relitAt !== null)) {
    lines.push('', '| Player | Boat repaired (min) | Wreck salvaged | Beacon relit | A Lighthouse affordable |', '|---|---|---|---|---|');
    for (const kind of Object.keys(PLAYERS) as PlayerKind[]) {
      const rs = results.filter((r) => r.kind === kind);
      const col = (pick: (r: SimResult) => number | null) => {
        const xs = rs.map((r) => pick(r) ?? Infinity);
        return `${f(Math.min(...xs))} / ${f(med(xs))} / ${f(Math.max(...xs))}`;
      };
      lines.push(`| ${kind} | ${col((r) => r.boatAt)} | ${col((r) => r.wreckAt)} | ${col((r) => r.relitAt)} | ${col((r) => r.lighthouseAt)} |`);
    }
  }
  if (results.some((r) => r.ch4At !== null)) {
    lines.push('', '| Player | Chapter 4 begins | Trader first lands | First deal | First raid | Chapter 4 done | Done after chapter 3 |', '|---|---|---|---|---|---|---|');
    for (const kind of Object.keys(PLAYERS) as PlayerKind[]) {
      const rs = results.filter((r) => r.kind === kind);
      const col = (pick: (r: SimResult) => number | null) => {
        const xs = rs.map((r) => pick(r) ?? Infinity);
        return `${f(Math.min(...xs))} / ${f(med(xs))} / ${f(Math.max(...xs))}`;
      };
      lines.push(
        `| ${kind} | ${col((r) => r.relitAt)} | ${col((r) => r.traderAt)} | ${col((r) => r.dealAt)} | ${col((r) => r.raidAt)} | ${col((r) => r.ch4At)} | ${col((r) => (r.ch4At === null || r.relitAt === null ? null : r.ch4At - r.relitAt))} |`,
      );
    }
  }
  return lines.join('\n');
}
