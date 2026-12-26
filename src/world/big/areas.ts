// The chart's named areas (Sea 49; Derek, 2026-12-26: "new area discovered, haverstock"). Owner: World.
//
// An area is a handful of islands and the water between, under one name: she sails into it and it is discovered
// (src/life/lights/sea/areas). Each has a middle; a column belongs to the area whose middle is nearest, its borders
// wandering a little so that none is a ruled line, and an island of the near sea lies whole in one area.
//
// The near sea (part 1) is made from what the seed put there: home, each town, the Red Sails' fort, the ruined capital, and the islands
// left far from all of those under plain old-sounding names of their own. Beyond it there is no area yet (-1).
//
// Kept on squares of AREA_CELL columns: a byte each, looked up at once. Pure; the same plan gives the same areas.

import { hash } from '@/core/rand';
import { nearAt, inNear, NEAR_SIZE, CHART_SIZE } from './chart';
import type { WorldPlan } from './empire-world';
import { TOWN_NAMES } from './towns';

/** Columns a side of the squares the areas are kept on. */
export const AREA_CELL = 4;
const N = CHART_SIZE / AREA_CELL;
/** Areas of the near sea at most, and how far (columns) an island lies from every other middle to have one of its own. */
const NEAR = { most: 8, apart: 58, land: 150, past: 84 } as const;
const NONE = 255;

/** Plain names for the areas with no town and no fort (proper names, as the towns' are: not translated). */
const AREA_NAMES: readonly string[] = ['Selwick', 'Ormsay', 'Skarrow', 'Fenholm', 'Gannet Holm', 'Tarnsea', 'Wexholm', 'Corsay', 'Dunnet', 'Larkholm', 'Merrow', 'Staveley'];

export interface Area {
  /** 'home', a town's id, 'fort:red-sails', 'capital', 'near-1' …: saved, never changed. */
  id: string;
  /** Its proper name; null: the interface has one of its own for it (home, the fort, the Great Lighthouse). */
  name: string | null;
  x: number;
  z: number;
}

export interface AreaMap {
  readonly list: readonly Area[];
  /** The area a column lies in (its place in `list`), or -1. */
  at(x: number, z: number): number;
  /** Every column of an area, the nearest to (x, z) first, and how far each is. */
  columns(i: number, x: number, z: number): { at: Uint32Array; far: Float32Array };
  /** The middle of all its columns: where its name is written on the map. */
  middle(i: number): { x: number; z: number };
}

/** How far a border wanders at a point (columns): long slow bends and a few short ones. */
const bendX = (x: number, z: number): number => 7 * Math.sin(z * 0.061 + 1.3) + 3.5 * Math.sin(z * 0.17 + x * 0.05);
const bendZ = (x: number, z: number): number => 7 * Math.sin(x * 0.057 + 4.1) + 3.5 * Math.sin(x * 0.15 - z * 0.06);

type Plan = Pick<WorldPlan, 'landing' | 'lands' | 'towns' | 'nations' | 'capital'>;

/** The middles of the near sea's areas. */
function nearAreas(plan: Plan): Area[] {
  const out: Area[] = [{ id: 'home', name: null, x: plan.landing.fire.x, z: plan.landing.fire.z }];
  for (const t of plan.towns ?? []) out.push({ id: t.id, name: t.name, x: t.x, z: t.z });
  for (const n of plan.nations ?? []) out.push({ id: `fort:${n.id}`, name: null, x: n.x, z: n.z });
  if (out.every((a) => Math.hypot(a.x - plan.capital.x, a.z - plan.capital.z) > NEAR.apart / 2)) out.push({ id: 'capital', name: null, x: plan.capital.x, z: plan.capital.z });
  const free = plan.lands.filter((l) => l.area >= NEAR.land && l.id !== plan.landing.land);
  const taken = new Set((plan.towns ?? []).map((t) => t.name)), names = AREA_NAMES.filter((n) => !taken.has(n) && !TOWN_NAMES.includes(n));
  const first = hash(plan.landing.fire.x, plan.landing.fire.z, 'area-names') >>> 0;
  for (let k = 0; out.length < NEAR.most; k++) {
    let best: (typeof free)[number] | null = null, far: number = NEAR.apart;
    for (const l of free) {
      const d = Math.min(...out.map((a) => Math.hypot(a.x - l.x, a.z - l.z)));
      if (d > far) [best, far] = [l, d];
    }
    if (!best) break;
    out.push({ id: `near-${k + 1}`, name: names[(first + k) % names.length]!, x: best.x, z: best.z });
  }
  return out;
}

export function areasOf(plan: Plan): AreaMap {
  const list = nearAreas(plan), cell = new Uint8Array(N * N).fill(NONE);
  const fire = plan.landing.fire, from = nearAt(inNear(fire.x, fire.z) ? 7 : 1);
  const nearest = (x: number, z: number): number => {
    let best = 0, d = Infinity;
    for (let i = 0; i < list.length; i++) {
      const e = (list[i]!.x - x) ** 2 + (list[i]!.z - z) ** 2;
      if (e < d) [best, d] = [i, e];
    }
    return best;
  };
  const c0 = from.x / AREA_CELL, r0 = from.z / AREA_CELL, side = NEAR_SIZE / AREA_CELL;
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const x = (c + 0.5) * AREA_CELL, z = (r + 0.5) * AREA_CELL, bx = x + bendX(x, z), bz = z + bendZ(x, z), i = nearest(bx, bz);
      // (Past the near sea only as far as an area is wide: no area ends in a ruled line.)
      if ((c >= c0 && r >= r0 && c < c0 + side && r < r0 + side) || Math.hypot(list[i]!.x - bx, list[i]!.z - bz) < NEAR.past) cell[r * N + c] = i;
    }
  // Each island whole, with the water by its shore (the largest last: home's own shore is home's).
  for (const l of [...plan.lands].sort((a, b) => a.area - b.area)) {
    const i = nearest(l.x, l.z), [x0, z0, x1, z1] = l.box, rx = (x1 - x0) / 2 + 3, rz = (z1 - z0) / 2 + 3, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (let r = Math.max(r0, Math.floor((mz - rz) / AREA_CELL)); r < r0 + side && r * AREA_CELL < mz + rz; r++)
      for (let c = Math.max(c0, Math.floor((mx - rx) / AREA_CELL)); c < c0 + side && c * AREA_CELL < mx + rx; c++) {
        // (A rounded box, not a square bite out of the water.)
        const dx = ((c + 0.5) * AREA_CELL - mx) / rx, dz = ((r + 0.5) * AREA_CELL - mz) / rz;
        if (dx ** 4 + dz ** 4 <= 1) cell[r * N + c] = i;
      }
  }
  const at = (x: number, z: number): number => {
    if (!(x >= 0 && z >= 0 && x < CHART_SIZE && z < CHART_SIZE)) return -1;
    const v = cell[Math.floor(z / AREA_CELL) * N + Math.floor(x / AREA_CELL)]!;
    return v === NONE ? -1 : v;
  };
  const middles = list.map((a) => ({ x: 0, z: 0, n: 0, of: a }));
  for (let k = 0; k < cell.length; k++) {
    const m = middles[cell[k]!];
    if (!m) continue;
    m.x += ((k % N) + 0.5) * AREA_CELL;
    m.z += (Math.floor(k / N) + 0.5) * AREA_CELL;
    m.n++;
  }
  return {
    list,
    at,
    middle: (i) => (middles[i]!.n ? { x: middles[i]!.x / middles[i]!.n, z: middles[i]!.z / middles[i]!.n } : { x: list[i]!.x, z: list[i]!.z }),
    columns(i, x, z) {
      const cells: number[] = [];
      for (let k = 0; k < cell.length; k++) if (cell[k] === i) cells.push(k);
      const n = cells.length * AREA_CELL * AREA_CELL, ids = new Uint32Array(n), far = new Float32Array(n);
      let most = 0, j = 0;
      for (const k of cells)
        for (let dz = 0; dz < AREA_CELL; dz++)
          for (let dx = 0; dx < AREA_CELL; dx++, j++) {
            const cx = (k % N) * AREA_CELL + dx, cz = Math.floor(k / N) * AREA_CELL + dz, d = Math.hypot(cx + 0.5 - x, cz + 0.5 - z);
            ids[j] = cx + cz * CHART_SIZE;
            far[j] = d;
            if (d > most) most = d;
          }
      // (Laid out by the column of distance: twenty thousand of them, no sort.)
      const start = new Uint32Array(Math.floor(most) + 2);
      for (let q = 0; q < n; q++) start[Math.floor(far[q]!) + 1]!++;
      for (let q = 1; q < start.length; q++) start[q]! += start[q - 1]!;
      const outAt = new Uint32Array(n), outFar = new Float32Array(n);
      for (let q = 0; q < n; q++) {
        const p = start[Math.floor(far[q]!)]!++;
        outAt[p] = ids[q]!;
        outFar[p] = far[q]!;
      }
      return { at: outAt, far: outFar };
    },
  };
}
