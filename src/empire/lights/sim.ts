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
import type { Edit } from '@/core/world';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire, type Find } from '../lights-api';
import { ENTRIES } from '@/guide/entries';
import { recipeOf } from './discover';
import { town } from './testing';

/** Seconds of play a model player takes to place one piece (choosing the spot, turning the view): 1.5 was a machine's pace. */
export const BUILD_SECONDS = 3;
/** Seconds of play one go at a mini-game takes, walking there included. */
export const JOB_SECONDS = 30;
/** Chapter 3's voyage, in seconds of play at the helm: out to the wreck (it is seen on the way), the dive, on to
 * the beacon's headland and the landing, and home. The finds lie about 30 to 60 columns out (design 5's
 * wilds band); a skiff sails a column in about two seconds. */
export const SAIL = { toWreck: 60, dive: 40, toBeacon: 90, land: 20, home: 90 };
/** Seconds to repair the boat once paid for. */
export const BOAT_SECONDS = 20;
/** The finds the model player sails to (ids only matter to the rules). */
const SIM_FINDS: Find[] = [
  { id: 'wreck', kind: 'wreck', x: 100, z: 100, landmass: -1 },
  { id: 'beacon', kind: 'beacon', x: 130, z: 120, landmass: 1 },
];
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
  const ox = 8 + (variant % 4) * 4;
  const oz = 8 + (Math.floor(variant / 4) % 3) * 4;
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
  return steps;
}

/** The town with the steps in `mask` built (bit i: step i of the build order), resolved once and kept. */
const towns = new Map<string, ReturnType<typeof town>>();
function townOf(variant: number, mask: number): ReturnType<typeof town> {
  const k = `${variant}:${mask}`;
  let t = towns.get(k);
  if (!t) {
    const order = buildOrder(variant);
    towns.set(k, (t = town((b) => order.forEach((f, i) => mask & (1 << i) && f(b)), variant + 1)));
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
  /** The steps in the order they were built. */
  order: number[];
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
 * through chapter 3 until the beacon is relit and a Lighthouse could be bought. `log`, if given, gets a line
 * for each thing the player did (for reading a run).
 */
export function simulate(seed: number, kind: PlayerKind, capMinutes = 60, log?: string[], chapter3 = false): SimResult {
  const variant = seed % 12;
  const steps = buildOrder(variant).length;
  const player = PLAYERS[kind];
  let now = 1_000_000;
  let play = 0;
  let e: Empire = createEmpire(seed, null, now);
  e.setFinds(SIM_FINDS);
  let built = 0;
  const order: number[] = [];
  const see = (mask: number) => {
    const t = townOf(variant, mask);
    e.see(t.world, t.shape, t.dressing, null);
  };
  see(0);
  const at: CellKey = key(10, 1, 10);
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
  const startJob = (j: 'fishing' | 'felling', toPassTime = false) => {
    say(toPassTime ? `${j}, waiting` : j);
    job = j;
    busy = JOB_SECONDS;
    waiting = toPassTime;
  };

  e.tick(now, play);
  const done = () => (chapter3 ? lighthouseAt !== null : flag !== null);
  while (play < capMinutes * 60 && !done()) {
    // A sitting ends: save, go away, come back.
    if (inSitting >= player.sitting) {
      const snap = JSON.parse(JSON.stringify(e.snapshot())) as unknown;
      now += player.gap * 1000;
      e = createEmpire(seed, snap, now);
      e.setFinds(SIM_FINDS);
      see(built);
      e.tick(now, play);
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
      break;
    }
    if (busy > 0) {
      busy--;
      if (busy === 0 && job) {
        e.jobPaid(job, quality(), at);
        job = null;
      }
      if (busy === 0 && then) {
        const f = then;
        then = null;
        f();
      }
      continue;
    }
    // Never stuck (Review Focus 3): with nothing at all, a tree can always be felled.
    if (e.blocks <= 0 && e.gold <= 0) {
      broke++;
      const before = e.blocks;
      busy = JOB_SECONDS;
      waiting = false;
      if (e.jobPaid('felling', quality(), at).blocks >= 1 && e.blocks > before) brokeFelled++;
      continue;
    }
    for (const r of e.ripe()) {
      const g = e.gather(r.key, 'tap');
      if (g) e.carried(g.id, g.stops.length - 1);
    }
    // The town asks always has something the player can make with what it holds.
    if (!e.suggestions().some((x) => recipeOf(ENTRIES.find((en) => en.id === x.entry)!).blocks <= e.blocks)) unmakeable++;
    if (e.chapter >= 3 && chapter3) {
      if (!e.boat.repaired) {
        if (e.repairBoat()) {
          boatAt = play / 60;
          say('repaired the boat');
          busy = BOAT_SECONDS;
          continue;
        }
        const short = e.boat.cost - e.blocks;
        let n = 0;
        while (n < short && e.blockPrice(n + 1) <= e.gold - GOLD_KEPT) n++;
        if (n > 0 && e.buyBlocks(n)) {
          say(`bought ${n} blocks`);
          continue;
        }
        startJob('felling');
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
      if (built & (1 << i)) continue;
      const step = stepOf(variant, built, i);
      if (step.special) {
        const tray = e.specials().find((x) => x.piece === step.special);
        if (!tray) continue; // not on the tray yet
        if (tray.held < 1) {
          if (e.gold >= tray.price && e.buySpecial(step.special)) {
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
  return { seed, kind, chapter2, flag, sittings, people: e.people, rate: e.rate, gold: e.gold, broke, brokeFelled, boatAt, wreckAt, relitAt, lighthouseAt, order, longestIdle, unmakeable, awayHour, activeFive };
}

/** Every kind of player on `seeds` seeds (through chapter 3 with `chapter3`). */
export function simulateAll(seeds = 20, chapter3 = false): SimResult[] {
  const out: SimResult[] = [];
  for (const kind of Object.keys(PLAYERS) as PlayerKind[]) for (let s = 1; s <= seeds; s++) out.push(simulate(s, kind, chapter3 ? 90 : 60, undefined, chapter3));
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
  return lines.join('\n');
}
