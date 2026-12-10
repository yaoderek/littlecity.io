// Happiness (design 7.4): five wants, each counted from the town's real plans and only once the town is
// big enough to feel it, judged per 20 people; happiness is their average. Owner: Rules. Pure.
//
//   food     kinds of food reaching stalls, inns and shops (a staffed stall or inn is one kind by itself:
//            the market's own), one kind wanted per 20 people
//   green    trees, gardens and parks near homes (within GREEN_NEAR columns of a house), GREEN_PER_20 per 20
//   fun      playing fields, bandstand, theatre, inn: one per 20
//   pride    chapel, temple, clock tower, steeple, campanile, town hall, monuments, the flag: one per 20
//   safety   walls (a square counts a tenth), cannons, a keep (two), and no ruins standing: one per 20

import { keyX, keyZ } from '@/core/grid';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import type { LightMask } from '../light';
import { WANTS, type Want } from '../lights-api';
import { landUse } from '@/rules/urban/land-use.fact';
import { GREEN_NEAR, GREEN_PER_20, WANT_FROM, WALL_SQUARES_PER_GUARD } from './tuning';

const FUN_ROLES = new Set(['football-pitch', 'basketball-court', 'tennis-court', 'bowling-green', 'boules-court', 'croquet-lawn', 'running-track', 'kickabout-green', 'bandstand', 'theatre', 'inn']);
const PRIDE_ROLES = new Set(['chapel', 'temple', 'clock-tower', 'steeple', 'campanile', 'town-hall', 'obelisk', 'flagstaff']);

/** What the plans hold for the wants (people and food come from the empire). */
export interface WantCounts {
  green: number;
  fun: number;
  pride: number;
  /** Walls' squares, cannons and keeps, as guards; and ruined structures standing. */
  guards: number;
  ruins: number;
}

/** Counts the town's green, fun, pride and safety on clear land. */
export function countWants(shape: ShapePlan, mask: LightMask | null, ruined: ReadonlySet<StructureId>): WantCounts {
  const lit = (x: number, z: number) => !mask || mask.clear(x, z);
  const out: WantCounts = { green: 0, fun: 0, pride: 0, guards: 0, ruins: 0 };
  // Columns near homes.
  const near = new Set<number>();
  const R = GREEN_NEAR;
  const houseCols = new Set<number>();
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house' || ruined.has(s.id)) continue;
    for (const c of s.cells) houseCols.add(keyX(c) | (keyZ(c) << 10));
  }
  for (const col of houseCols) {
    const x = col & 1023, z = col >> 10;
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dz * dz <= R * R && x + dx >= 0 && z + dz >= 0) near.add((x + dx) | ((z + dz) << 10));
  }
  const isNear = (x: number, z: number) => near.has(x | (z << 10));
  let wallSquares = 0;
  for (const [cell, b] of shape.world.blocks) {
    const x = keyX(cell), z = keyZ(cell);
    if (!lit(x, z)) continue;
    if (b.kind === 'tree' && !b.ruin && isNear(x, z)) out.green++;
    else if (b.kind === 'wall') wallSquares++;
    else if (b.kind === 'cannon' && !b.ruin) out.guards++;
    else if (b.kind === 'flag' && !b.ruin) out.pride++;
  }
  for (const [cell, f] of shape.world.floors) if (f === 'garden' && isNear(keyX(cell), keyZ(cell)) && lit(keyX(cell), keyZ(cell))) out.green++;
  for (const f of landUse(shape.facts).fields) if (f.kind === 'park') out.green += Math.ceil(f.cells.length / 2);
  for (const e of shape.world.edges.values()) if (e === 'wall') wallSquares++;
  out.guards += wallSquares / WALL_SQUARES_PER_GUARD;
  for (const [id, r] of shape.roles) {
    const s = shape.structures.get(id);
    if (!s || s.cells.length === 0 || ruined.has(id) || !lit(keyX(s.cells[0]!), keyZ(s.cells[0]!))) continue;
    if (FUN_ROLES.has(r.role)) out.fun++;
    if (PRIDE_ROLES.has(r.role)) out.pride++;
    if (r.role === 'keep') out.guards += 2;
  }
  out.ruins = ruined.size;
  return out;
}

/** How well each want is met, 0–1, or null while the town is too small to feel it (or before the first raid). */
export function wantsOf(c: WantCounts, people: number, foodKinds: number, raided: boolean): Record<Want, number | null> {
  const per20 = Math.max(1, people / 20);
  const score = (have: number, perTwenty: number) => Math.max(0, Math.min(1, have / (perTwenty * per20)));
  const out: Record<Want, number | null> = { food: null, green: null, fun: null, pride: null, safety: null };
  if (people >= WANT_FROM.food) out.food = score(foodKinds, 1);
  if (people >= WANT_FROM.green) out.green = score(c.green, GREEN_PER_20);
  if (people >= WANT_FROM.fun) out.fun = score(c.fun, 1);
  if (people >= WANT_FROM.pride) out.pride = score(c.pride, 1);
  if (raided) out.safety = score(c.guards, 1) * (c.ruins > 0 ? 0.5 : 1);
  return out;
}

/** Happiness 0–100: the average of the wants counted; a town feeling none of them yet is at `start`. */
export function happinessOf(wants: Readonly<Record<Want, number | null>>, start: number): number {
  let sum = 0;
  let n = 0;
  for (const w of WANTS) {
    const v = wants[w];
    if (v === null) continue;
    sum += v;
    n++;
  }
  return n === 0 ? start : Math.round((100 * sum) / n);
}

/** The want met least (the first in WANTS among equals), or null when none is counted. */
export function lowestOf(wants: Readonly<Record<Want, number | null>>): Want | null {
  let low: Want | null = null;
  for (const w of WANTS) {
    const v = wants[w];
    if (v !== null && (low === null || v < wants[low]!)) low = w;
  }
  return low;
}
