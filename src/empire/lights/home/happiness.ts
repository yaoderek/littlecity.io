// Happiness (design 7.4): five wants, each counted from the town's real plans and only once the town is
// big enough to feel it, judged per 20 people; happiness is their average. Owner: Rules. Pure.
//
//   food     kinds of food reaching stalls, inns and shops (a staffed stall or inn is one kind by itself:
//            the market's own), one kind wanted per 20 people
//   green    trees, gardens and parks near homes (within GREEN_NEAR columns of a house), GREEN_PER_20 per 20
//   fun      playing fields, bandstand, theatre, inn: each serves the 20 people of the homes nearest it
//            (Round A, mend 6), within FUN_REACH columns; the want is the share of homes served
//   pride    chapel, temple, clock tower, steeple, campanile, town hall, monuments (the Monument piece), the flag: one per 20
//   safety   walls (a square counts a tenth), cannons, a keep (two), and no ruins standing: one per 20

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import type { LightMask } from '../../light';
import { WANTS, type Want } from '../../lights-api';
import { landUse } from '@/rules/urban/land-use.fact';
import { householdOf } from '@/rules/life/people.lib';
import { FUN_REACH, FUN_SERVES, GREEN_NEAR, GREEN_PER_20, WANT_FROM, WALL_SQUARES_PER_GUARD } from '../tuning';

const FUN_ROLES = new Set(['football-pitch', 'basketball-court', 'tennis-court', 'bowling-green', 'boules-court', 'croquet-lawn', 'running-track', 'kickabout-green', 'bandstand', 'theatre', 'inn']);
const PRIDE_ROLES = new Set(['chapel', 'temple', 'clock-tower', 'steeple', 'campanile', 'town-hall', 'obelisk', 'flagstaff']);

/** What the plans hold for the wants (people and food come from the empire). */
export interface WantCounts {
  green: number;
  /** Places in homes that a fun place serves (each serves the 20 nearest), and places in homes in all. */
  fun: number;
  homeCap?: number;
  pride: number;
  /** Walls' squares, cannons and keeps, as guards; and ruined structures standing. */
  guards: number;
  ruins: number;
}

/** Counts the town's green, fun, pride and safety on clear land. */
export function countWants(
  shape: ShapePlan,
  mask: LightMask | null,
  ruined: ReadonlySet<StructureId>,
  inTown?: (x: number, z: number) => boolean,
  /** Only the player's own things are a want's material (own.ts); absent: everything. */
  owns: (cells: readonly CellKey[]) => boolean = () => true,
): WantCounts {
  // On clear land, and (Stage 4, a second town by Flag) in the town being counted.
  const lit = (x: number, z: number) => (!mask || mask.clear(x, z)) && (!inTown || inTown(x, z));
  const out: WantCounts = { green: 0, fun: 0, pride: 0, guards: 0, ruins: 0, homeCap: 0 };
  const funAt: { x: number; z: number; left: number }[] = [];
  // Columns near homes (a grid over the homes' bounds: a Set of every column near every home cost half of see()).
  const R = GREEN_NEAR;
  const houseCols = new Set<number>();
  let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house' || ruined.has(s.id) || s.cells.length === 0 || !lit(keyX(s.cells[0]!), keyZ(s.cells[0]!)) || !owns(s.cells)) continue;
    for (const c of s.cells) {
      const x = keyX(c), z = keyZ(c);
      houseCols.add(x | (z << 10));
      if (x < bx0) bx0 = x;
      if (z < bz0) bz0 = z;
      if (x > bx1) bx1 = x;
      if (z > bz1) bz1 = z;
    }
  }
  const gx0 = Math.max(0, bx0 - R), gz0 = Math.max(0, bz0 - R);
  const gw = houseCols.size ? bx1 + R - gx0 + 1 : 0, gh = houseCols.size ? bz1 + R - gz0 + 1 : 0;
  const near = new Uint8Array(gw * gh);
  for (const col of houseCols) {
    const x = col & 1023, z = col >> 10;
    for (let dz = -R; dz <= R; dz++) {
      const nz = z + dz - gz0;
      if (nz < 0) continue;
      for (let dx = -R; dx <= R; dx++) if (dx * dx + dz * dz <= R * R && x + dx - gx0 >= 0) near[x + dx - gx0 + nz * gw] = 1;
    }
  }
  const isNear = (x: number, z: number) => x >= gx0 && z >= gz0 && x - gx0 < gw && z - gz0 < gh && near[x - gx0 + (z - gz0) * gw] === 1;
  let wallSquares = 0;
  for (const [cell, b] of shape.world.blocks) {
    const x = keyX(cell), z = keyZ(cell);
    if (!lit(x, z)) continue;
    if ((b.kind === 'tree' || b.kind === 'wall' || b.kind === 'cannon' || b.kind === 'flag' || b.kind === 'monument') && !owns([cell])) continue;
    if (b.kind === 'tree' && !b.ruin && isNear(x, z)) out.green++;
    else if (b.kind === 'wall') wallSquares++;
    else if (b.kind === 'cannon' && !b.ruin) out.guards++;
    else if ((b.kind === 'flag' || b.kind === 'monument') && !b.ruin) out.pride++;
  }
  for (const [cell, f] of shape.world.floors) if (f === 'garden' && isNear(keyX(cell), keyZ(cell)) && lit(keyX(cell), keyZ(cell))) out.green++;
  for (const f of landUse(shape.facts).fields) if (f.kind === 'park' && f.cells.length > 0 && lit(keyX(f.cells[0]!), keyZ(f.cells[0]!))) out.green += Math.ceil(f.cells.length / 2);
  for (const e of shape.world.edges.values()) if (e === 'wall') wallSquares++;
  out.guards += wallSquares / WALL_SQUARES_PER_GUARD;
  for (const [id, r] of shape.roles) {
    const s = shape.structures.get(id);
    if (!s || s.cells.length === 0 || ruined.has(id) || !lit(keyX(s.cells[0]!), keyZ(s.cells[0]!)) || !owns(s.cells)) continue;
    if (FUN_ROLES.has(r.role)) {
      let sx = 0, sz = 0;
      for (const c of s.cells) {
        sx += keyX(c);
        sz += keyZ(c);
      }
      funAt.push({ x: sx / s.cells.length, z: sz / s.cells.length, left: FUN_SERVES });
    }
    if (PRIDE_ROLES.has(r.role)) out.pride++;
    if (r.role === 'keep') out.guards += 2;
  }
  out.ruins = ruined.size;
  // Each household goes to the nearest fun place with room, nearest households first.
  const households: { d: number; n: number; x: number; z: number }[] = [];
  for (const st of shape.structures.values()) {
    if (st.kind !== 'house' || st.cells.length === 0 || ruined.has(st.id) || !lit(keyX(st.cells[0]!), keyZ(st.cells[0]!)) || !owns(st.cells)) continue;
    const n = householdOf(st);
    out.homeCap! += n;
    const x = keyX(st.cells[0]!), z = keyZ(st.cells[0]!);
    let d = Infinity;
    for (const f of funAt) d = Math.min(d, (f.x - x) ** 2 + (f.z - z) ** 2);
    households.push({ d, n, x, z });
  }
  if (funAt.length > 0) {
    households.sort((a, b) => a.d - b.d);
    for (const h of households) {
      let best: (typeof funAt)[number] | null = null;
      let bd = FUN_REACH * FUN_REACH;
      for (const f of funAt) {
        const d = (f.x - h.x) ** 2 + (f.z - h.z) ** 2;
        if (f.left > 0 && d <= bd) {
          bd = d;
          best = f;
        }
      }
      if (!best) continue;
      const n = Math.min(h.n, best.left);
      best.left -= n;
      out.fun += n;
    }
  }
  return out;
}

/** How well each want is met, 0–1, or null while the town is too small to feel it (or before the first raid). */
export function wantsOf(c: WantCounts, people: number, foodKinds: number, raided: boolean): Record<Want, number | null> {
  const per20 = Math.max(1, people / 20);
  const score = (have: number, perTwenty: number) => Math.max(0, Math.min(1, have / (perTwenty * per20)));
  const out: Record<Want, number | null> = { food: null, green: null, fun: null, pride: null, safety: null };
  if (people >= WANT_FROM.food) out.food = score(foodKinds, 1);
  if (people >= WANT_FROM.green) out.green = score(c.green, GREEN_PER_20);
  if (people >= WANT_FROM.fun) out.fun = c.homeCap ? Math.max(0, Math.min(1, c.fun / c.homeCap)) : score(c.fun, 1);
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
