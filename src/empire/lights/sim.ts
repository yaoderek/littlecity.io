// The pacing simulator (plan, Stage 1's Rules row): model players play chapters 1 and 2 against the real
// rules, and say when the flag went up. Owner: Rules. Pure: time is simulated.
//
// What is real and what is modelled:
//  - REAL: every rule and number (createEmpire, tuning.ts); the town: each stage of the model player's
//    build order is a real town, resolved with its dressing by the game's own resolver, so producers,
//    chains, homes, discoveries and wants are what the game would find. Saving and restoring between
//    sittings goes through snapshot() and createEmpire().
//  - MODELLED: the player. It builds a fixed order (a first house; a street of trees; homes; a stall;
//    homes for twelve; the flag), each piece in BUILD_SECONDS; buys a special piece as soon as it can; when
//    short of blocks it fells a tree (or buys blocks when it has gold to spare), when short of gold it
//    fishes, and while waiting (the night, settlers) it fishes; a go at a mini-game takes JOB_SECONDS
//    and goes as well as its seed says. It taps every ripe bubble.
//  - Three players: three sittings a day (10 minutes each, then away until the next); one 30-minute
//    sitting a day; never away.

import { key, type CellKey } from '@/core/grid';
import { rand } from '@/core/rand';
import type { Edit } from '@/core/world';
import type { TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire } from '../lights-api';
import { town } from './testing';

/** Seconds of play a model player takes to place one piece. */
export const BUILD_SECONDS = 1.5;
/** Seconds of play one go at a mini-game takes, walking there included. */
export const JOB_SECONDS = 30;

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
  const steps: ((b: TownBuilder) => void)[] = [
    (b) => void b.house(ox, oz, { w: 2, d: 2 }), // the first roof: 4 blocks, 2 people
    (b) => {
      // A street with trees along it: free, and green for the homes.
      b.path(ox, oz + 4, ox + 14, oz + 4);
      for (let x = ox; x <= ox + 12; x += 2) b.put('tree', x, oz + 6);
    },
    (b) => void b.house(ox + 6, oz, { w: 2, d: 2, floors: 2 }), // 8 blocks, 4 people
    (b) => void b.house(ox + 10, oz, { w: 2, d: 2, floors: 2 }), // 8 blocks, 4 people
    (b) => void b.put('stall', ox + 4, oz + 3), // the stall
    (b) => void b.house(ox + 14, oz, { w: 2, d: 2 }), // 4 blocks, 2 people: homes for twelve
    (b) => void b.put('flag', ox + 2, oz + 3), // the flag
  ];
  return steps;
}

interface Stage {
  t: ReturnType<typeof town>;
  /** The edits from the stage before. */
  edits: Edit[];
  special: 'stall' | 'flag' | null;
}
const stagesCache = new Map<number, Stage[]>();
/** The resolved towns of a build order, each with the edits that make it from the one before. */
function stagesOf(variant: number): Stage[] {
  let out = stagesCache.get(variant);
  if (out) return out;
  const order = buildOrder(variant);
  out = [{ t: town(() => {}, variant + 1), edits: [], special: null }];
  for (let i = 1; i <= order.length; i++) {
    const t = town((b) => order.slice(0, i).forEach((f) => f(b)), variant + 1);
    const prev = out[i - 1]!.t.world;
    const edits: Edit[] = [];
    let special: Stage['special'] = null;
    for (const [cell, b] of t.world.blocks) {
      if (prev.blocks.has(cell)) continue;
      edits.push({ type: 'placeBlock', cell, kind: b.kind, color: b.color, from: null });
      if (b.kind === 'stall' || b.kind === 'flag') special = b.kind;
    }
    for (const [cell, f] of t.world.floors) if (!prev.floors.has(cell)) edits.push({ type: 'placeFloor', cell, floor: f });
    for (const [edge, k] of t.world.edges) if (!prev.edges.has(edge)) edits.push({ type: 'placeEdge', edge, kind: k });
    out.push({ t, edits, special });
  }
  stagesCache.set(variant, out);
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
  brokeFelled: number;
  /** At the flag: an hour away's gold, and five minutes of active play's. */
  awayHour: number;
  activeFive: number;
}

/** Plays one model player from landfall until the flag goes up (or `capMinutes` of play). */
/** `log`, if given, gets a line for each thing the player did (for reading a run). */
export function simulate(seed: number, kind: PlayerKind, capMinutes = 60, log?: string[]): SimResult {
  const stages = stagesOf(seed % 12);
  const player = PLAYERS[kind];
  let now = 1_000_000;
  let play = 0;
  let e: Empire = createEmpire(seed, null, now);
  let stage = 0;
  const see = (k: number) => e.see(stages[k]!.t.world, stages[k]!.t.shape, stages[k]!.t.dressing, null);
  see(0);
  const at: CellKey = key(10, 1, 10);
  let busy = 0;
  let job: 'fishing' | 'felling' | null = null;
  let goes = 0;
  let chapter2: number | null = null;
  let flag: number | null = null;
  let sittings = 1;
  let inSitting = 0;
  let broke = 0;
  let brokeFelled = 0;
  const quality = () => 0.3 + 0.7 * rand(seed, 'quality', goes++);
  const say = (what: string) => log?.push(`${(play / 60).toFixed(2)} min: ${what} (blocks ${e.blocks}, gold ${e.gold}, people ${e.people}/${e.homes}, rate ${e.rate.toFixed(2)})`);
  const startJob = (j: 'fishing' | 'felling') => {
    say(j);
    job = j;
    busy = JOB_SECONDS;
  };

  e.tick(now, play);
  while (play < capMinutes * 60 && flag === null) {
    // A sitting ends: save, go away, come back.
    if (inSitting >= player.sitting) {
      const snap = JSON.parse(JSON.stringify(e.snapshot())) as unknown;
      now += player.gap * 1000;
      e = createEmpire(seed, snap, now);
      see(stage);
      e.tick(now, play);
      sittings++;
      inSitting = 0;
      busy = 0;
      job = null;
    }
    play += 1;
    now += 1000;
    inSitting += 1;
    e.tick(now, play);
    if (chapter2 === null && e.chapter >= 2) chapter2 = play / 60;
    if (e.chapter >= 3) {
      flag = play / 60;
      break;
    }
    if (busy > 0) {
      busy--;
      if (busy === 0 && job) {
        e.jobPaid(job, quality(), at);
        job = null;
      }
      continue;
    }
    // Never stuck (Review Focus 3): with nothing at all, a tree can always be felled.
    if (e.blocks <= 0 && e.gold <= 0) {
      broke++;
      const before = e.blocks;
      busy = JOB_SECONDS;
      if (e.jobPaid('felling', quality(), at).blocks >= 1 && e.blocks > before) brokeFelled++;
      continue;
    }
    for (const r of e.ripe()) {
      const g = e.gather(r.key, 'tap');
      if (g) e.carried(g.id, g.stops.length - 1);
    }
    const next = stages[stage + 1];
    if (!next) {
      startJob('fishing'); // all built: waiting on settlers
      continue;
    }
    if (next.special) {
      const tray = e.specials().find((s) => s.piece === next.special);
      if (!tray || tray.held < 1) {
        if (tray && e.gold >= tray.price && e.buySpecial(next.special)) {
          say(`bought a ${next.special}`);
          continue;
        }
        startJob('fishing');
        continue;
      }
    }
    const r = e.allows(next.edits);
    if (r.ok && r.edits.length === next.edits.length) {
      stage++;
      see(stage);
      say(`built stage ${stage}`);
      busy = Math.ceil(next.edits.length * BUILD_SECONDS);
      continue;
    }
    const why = r.ok ? 'blocks' : r.why;
    if (why === 'blocks') {
      const short = next.edits.filter((x) => x.type === 'placeBlock').length - e.blocks;
      if (short > 0 && e.gold >= e.blockPrice(short) + 30 && e.buyBlocks(short)) {
        say(`bought ${short} blocks`);
        continue;
      }
      startJob('felling');
      continue;
    }
    startJob('fishing');
  }
  // At the flag: an hour away against five minutes of active play.
  let awayHour = 0;
  let activeFive = 0;
  if (flag !== null) {
    const snap = JSON.parse(JSON.stringify(e.snapshot())) as unknown;
    const back = createEmpire(seed, snap, now + 3600_000);
    back.on('away', (p) => (awayHour = p.gold));
    back.see(stages[stage]!.t.world, stages[stage]!.t.shape, stages[stage]!.t.dressing, null);
    back.tick(now + 3600_000, 0);
    const active = createEmpire(seed, snap, now);
    active.see(stages[stage]!.t.world, stages[stage]!.t.shape, stages[stage]!.t.dressing, null);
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
  return { seed, kind, chapter2, flag, sittings, people: e.people, rate: e.rate, gold: e.gold, broke, brokeFelled, awayHour, activeFive };
}

/** Every kind of player on `seeds` seeds. */
export function simulateAll(seeds = 20): SimResult[] {
  const out: SimResult[] = [];
  for (const kind of Object.keys(PLAYERS) as PlayerKind[]) for (let s = 1; s <= seeds; s++) out.push(simulate(s, kind));
  return out;
}

/** The pacing table: per kind of player, minutes of play to chapter 2 and to the flag (min, median, max). */
export function pacingTable(results: readonly SimResult[]): string {
  const med = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)]!;
  };
  const f = (x: number) => x.toFixed(1);
  const lines = ['| Player | Chapter 2 begins (min) | Flag raised (min) | Sittings | People | Rate at the flag (/s) | An hour away vs 5 min active (gold) |', '|---|---|---|---|---|---|---|'];
  for (const kind of Object.keys(PLAYERS) as PlayerKind[]) {
    const rs = results.filter((r) => r.kind === kind);
    const c2 = rs.map((r) => r.chapter2 ?? Infinity);
    const fl = rs.map((r) => r.flag ?? Infinity);
    lines.push(
      `| ${kind} | ${f(Math.min(...c2))} / ${f(med(c2))} / ${f(Math.max(...c2))} | ${f(Math.min(...fl))} / ${f(med(fl))} / ${f(Math.max(...fl))} | ${med(rs.map((r) => r.sittings))} | ${med(rs.map((r) => r.people))} | ${med(rs.map((r) => r.rate)).toFixed(2)} | ${Math.round(med(rs.map((r) => r.awayHour)))} vs ${Math.round(med(rs.map((r) => r.activeFive)))} |`,
    );
  }
  return lines.join('\n');
}
