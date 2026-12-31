// Raiders steal her gold and run (Fighting 34). Pure: the numbers, and where they land and flee to; the attack's rules
// (./town-attack.rules.ts) run it. Derek, 2026-12-24: "a real threat. between 20-30% of your gold."
//
//   the boat    one ship that has lain off long enough puts a boat ashore: men run for the nearest place that earns, fill their
//               sacks, run back and row out. Walls in their way hold them up. Sink the ship first and nothing is taken.
//   the chase   the chest aboard, that ship runs for the open sea, slower than a cog, the rest turn away. Sunk, all of it
//               is hers again. A landing's longship runs the same way once it is off the beach.

import type { Attacker, AttackerKind, AttackKind } from './town-attack.rules';
import type { Target, TownSeen } from './town';
import { colOf } from './town';

export const ROB = {
  /** Seconds a ship lies firing before its boat puts out. Tuned by the order's table (docs/studio, Fighting 34). */
  after: { shelling: 55, night: 30, siege: 55, chase: Infinity } as Record<AttackKind, number>,
  /** Under many guns they hurry: this much sooner for each gun of the town's, never under `soonest`. */
  hurry: 6,
  soonest: 6,
  /** Columns a second rowing, and on foot; seconds filling the sacks; and longer for each Wall in the way, `walls` at most. */
  row: 1.5,
  run: 1.9,
  fill: 4,
  wall: 7,
  walls: 2,
  /** Columns up from the water they will go. */
  inland: 18,
  /** What earns is worth this many seconds more of a way to them than a house. */
  earns: 16,
  /** Her people drive them back to their boat this often, whatever stands. */
  folk: 0.15,
} as const;

export const CHASE = {
  /** Seconds they run at the least; then they are away once none of her ships is within `near` columns, and at `most` whatever. */
  least: 100,
  near: 18,
  most: 210,
  /** Columns a second (a cog: 2.2). */
  pace: { brig: 1.5, sloop: 1.6, great: 1.1, longship: 1.5 } as Record<AttackerKind, number>,
  /** Seconds a landing's longship may take to be off the beach; past it she is put on the open water off the town. */
  putOff: 45,
  /** Columns from them where "Sail home" lays her, on the town's side. */
  haven: 20,
  /** Seconds after it is over before the attack is. */
  after: 5,
} as const;

/** (Neighbours 10) A survivor town whose own ship this is: its name, and its seed (its colours). */
export interface ByTown {
  town: string;
  name: string;
  seed: number;
}

/** Gold on its way out to sea: whose hands, how much, and how it ended. */
export interface Loot {
  gold: number;
  /** The ship that has it (an attacker's id); null: a landing's longship still coming off the beach. */
  ship: string | null;
  kind: AttackerKind;
  x: number;
  z: number;
  heading: number;
  hits: number;
  taken: number;
  /** Seconds they have run. */
  t: number;
  end: 'won' | 'lost' | null;
  /** Seconds since it ended. */
  since: number;
  /** A landing's longship as it was drawn. */
  look?: number;
  /** (Neighbours 10) The town whose ships they are. */
  by?: ByTown;
}

/** The boat that goes for her gold. */
export interface RobBoat {
  ship: string;
  phase: 'out' | 'ashore' | 'back' | 'gone';
  /** Seconds in this phase, and how long it takes. */
  t: number;
  lasts: number;
  from: { x: number; z: number };
  shore: { x: number; z: number };
  /** What they rob, and seconds of the run there. */
  gold: { x: number; z: number; kind: string };
  run: number;
  /** Seconds the Walls in their way cost them. */
  walled: number;
  /** Driven back, or called back: nothing in it. */
  empty: boolean;
  folk: boolean;
}

/** Walls of hers between the shore and the gold (columns of Wall crossed), ROB.walls at most. */
export function wallsBetween(walls: ReadonlyMap<number, number>, a: { x: number; z: number }, b: { x: number; z: number }): number {
  if (walls.size === 0) return 0;
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  let n = 0, was = -1;
  for (let k = 0; k <= d; k += 0.5) {
    const c = colOf(a.x + ((b.x - a.x) / d) * k, a.z + ((b.z - a.z) / d) * k);
    if (c !== was && walls.has(c)) n++;
    was = c;
  }
  return Math.min(ROB.walls, n);
}

/** Where a boat from a ship at `s` lands, and what its men go for: the shortest trip, what earns first. Null: no shore they can use. */
export function landingFrom(s: { x: number; z: number }, targets: readonly Target[], wet: (x: number, z: number) => boolean, blocked: (x: number, z: number) => boolean = () => false): { shore: { x: number; z: number }; gold: Target } | null {
  let best: { shore: { x: number; z: number }; gold: Target } | null = null, score = Infinity;
  for (const t of targets) {
    const d = Math.hypot(t.x - s.x, t.z - s.z), ux = (t.x - s.x) / (d || 1), uz = (t.z - s.z) / (d || 1);
    let shore: { x: number; z: number; k: number } | null = null, cut = false, held = 0;
    for (let k = 0.5; k <= d; k += 0.5) {
      const x = s.x + ux * k, z = s.z + uz * k, w = wet(x, z);
      if (w && k > 2.5 && blocked(x, z)) held = 30;
      if (!w && !shore) shore = { x: x - ux * 0.5, z: z - uz * 0.5, k };
      else if (w && shore) cut = true;
    }
    if (!shore || cut || d - shore.k > ROB.inland) continue;
    const v = shore.k / ROB.row + (2 * (d - shore.k)) / ROB.run - (t.rate > 0 ? ROB.earns : 0) + held;
    if (v < score) [best, score] = [{ shore: { x: shore.x, z: shore.z }, gold: t }, v];
  }
  return best;
}

/** Open water far from the town to run for from `s`: the longest clear way out, away from the town. */
export function fleeTo(s: { x: number; z: number }, town: { x: number; z: number }, open: (x: number, z: number) => boolean): { x: number; z: number } | null {
  const ax = s.x - town.x, az = s.z - town.z, al = Math.hypot(ax, az) || 1;
  let best: { x: number; z: number } | null = null, score = -Infinity;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a);
    let far = 0;
    for (let k = 3; k <= 180; k += 3) {
      if (!open(s.x + ux * k, s.z + uz * k)) break;
      far = k;
    }
    if (far < 6) continue;
    const v = Math.min(far, 150) + 70 * ((ux * ax + uz * az) / al);
    if (v > score) [best, score] = [{ x: s.x + ux * (far - 2), z: s.z + uz * (far - 2) }, v];
  }
  return best;
}

/** How safe her gold is behind what stands. */
export type Safety = 'none' | 'poor' | 'fair' | 'good';
/** What guards it, counted, and what would help most now. */
export interface GoldSafety {
  is: Safety;
  cannons: number;
  /** (Fighting 40) Mortars, of either kind. */
  mortars: number;
  towers: number;
  walls: number;
  ships: number;
  next: 'cannon' | 'tower' | 'wall' | null;
}
/**
 * How safe: the hits a second her guns land against the hulls a common attack on a town of this size brings (`hulls`), as the
 * order's table has it (Fighting 34): under `poor` most attacks get through, from `good` hardly any.
 */
export const SAFE = { fair: 0.014, good: 0.024, ship: 0.12, wall: 1.15 } as const;
export function safetyOf(t: Pick<TownSeen, 'guns' | 'walls'>, o: { hulls: number; ships: number; power: (g: TownSeen['guns'][number]) => number }): GoldSafety {
  const n = (k: string): number => t.guns.filter((g) => g.kind === k).length;
  const walls = t.walls.size;
  const might = (t.guns.reduce((a, g) => a + o.power(g), 0) + o.ships * SAFE.ship) * (walls >= 6 ? SAFE.wall : 1);
  const r = might / Math.max(1, o.hulls);
  const is: Safety = might <= 0 ? 'none' : r < SAFE.fair ? 'poor' : r < SAFE.good ? 'fair' : 'good';
  const cannons = n('cannon') + n('longgun') + n('greatgun') + n('seafort'), mortars = n('mortar') + n('greatmortar'), towers = n('tower') + n('keep');
  return { is, cannons, mortars, towers, walls, ships: o.ships, next: is === 'good' ? null : cannons === 0 || cannons <= towers * 2 ? 'cannon' : towers === 0 ? 'tower' : walls < 6 ? 'wall' : 'cannon' };
}

/** Seconds a ship lies off a town of so many guns before its boat goes. */
export const robAfter = (kind: AttackKind, guns: number): number => Math.max(ROB.soonest, ROB.after[kind] - ROB.hurry * guns);

/** The ship that lies firing longest and may send its boat: a siege's great ship alone, else the first to have lain `after` seconds. */
export function robberOf(kind: AttackKind, ships: readonly Attacker[], after: number): Attacker | null {
  let best: Attacker | null = null;
  for (const s of ships) if (s.mode === 'fires' && s.t >= after && (kind !== 'siege' || s.kind === 'great') && (!best || s.t > best.t)) best = s;
  return best;
}
