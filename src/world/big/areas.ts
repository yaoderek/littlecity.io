// The chart's named areas (Sea 49; Derek, 2026-12-26: "new area discovered, haverstock"). Owner: World.
//
// An area is a handful of islands and the water between, under one name: she sails into it and it is discovered
// (src/life/lights/sea/areas). Each has a middle; a column belongs to the area whose middle is nearest, its borders
// wandering a little so that none is a ruled line, and an island of the near sea lies whole in one area.
//
// The near sea is made from what the seed put there: home, each town, the Red Sails' fort, the ruined capital, and the islands
// left far from all of those under plain old-sounding names of their own. The other fifteen blocks of the chart are laid by
// hand (FAR): round each wonder, each region, and the land between them, a hundred and forty columns or so apart. No column
// of the chart is left out. (An Empire from before the chart, landing 1 to 3, has its near sea alone: no area past it.)
//
// Kept on squares of AREA_CELL columns: a byte each, looked up at once. Pure; the same plan gives the same areas.

import { hash } from '@/core/rand';
import { CHART_SIZE, designed, inNear } from './chart';
import type { WorldPlan } from './empire-world';
import { TOWN_NAMES } from './towns';

/** Columns a side of the squares the areas are kept on. */
export const AREA_CELL = 4;
const N = CHART_SIZE / AREA_CELL;
/** Areas of the near sea at most, and how far (columns) an island lies from every other middle to have one of its own. */
const NEAR = { most: 8, apart: 58, land: 150, wide: 92 } as const;
const NONE = 255;
/** (World 24) The Great Lighthouse's waters reach out past its ring (columns, squared: as if every column there lay so much nearer its middle). */
const GREAT_WIDE = 10000;

/** Plain names for the areas with no town and no fort (proper names, as the towns' are: not translated). */
const AREA_NAMES: readonly string[] = ['Selwick', 'Ormsay', 'Skarrow', 'Fenholm', 'Gannet Holm', 'Tarnsea', 'Wexholm', 'Corsay', 'Dunnet', 'Larkholm', 'Merrow', 'Staveley'];

/**
 * The areas past the near sea: a wonder's or a region's id (their names are the ones they have), else a plain name. Where the
 * chart lies now (landing 7 on). Order and ids are saved: add at the end, never change one.
 */
const FAR: readonly (readonly [id: string, x: number, z: number, name?: string])[] = [
  // The Drowned Reach, the Greenwood, and the crags north and east
  ['cathedral', 128, 92], ['sallowmere', 160, 216, 'Sallowmere'],
  ['greenhaven', 312, 74, 'Greenhaven'], ['world-tree', 424, 90], ['greenwood', 390, 214],
  ['greycrown', 562, 84, 'Greycrown'], ['upside-down', 646, 176], ['hangcliff', 744, 84, 'Hangcliff'],
  ['babel', 912, 110], ['blackreach', 822, 190, 'Blackreach'],
  // West and east of the near sea
  ['sky-village', 92, 408], ['stilt-shallows', 196, 318],
  ['straithead', 566, 312, 'Straithead'], ['sea-wall', 628, 440], ['strandfell', 698, 310, 'Strandfell'],
  ['iron-city', 868, 446], ['ironhead', 884, 306, 'Ironhead'],
  // The Banks, the Red Sails' own waters, the Middle, the Grey Court
  ['bankshead', 66, 592, 'Bankshead'], ['broadfen', 194, 580, 'Broadfen'], ['saltmere', 108, 716, 'Saltmere'],
  ['star-fortress', 340, 640], ['red-sails-waters', 456, 594], ['cinnabar', 430, 742, 'Cinnabar'],
  ['floating-isles', 650, 612], ['middleholm', 600, 728, 'Middleholm'],
  ['greycourt', 900, 606, 'Greycourt'], ['courtsmouth', 834, 740, 'Courtsmouth'], ['wingmoor', 974, 726, 'Wingmoor'],
  // The Wreck Coast, the Colossus, the Stacks, the far corner
  ['wreckwatch', 76, 860, 'Wreckwatch'], ['sundermere', 194, 900, 'Sundermere'],
  ['colossus', 398, 884], ['westquay', 300, 926, 'Westquay'], ['eastquay', 486, 950, 'Eastquay'],
  ['needle', 660, 832, 'Needlemouth'], ['skerrywatch', 672, 952, 'Skerrywatch'],
  ['great', 896, 890], ['lastland', 730, 1012, 'Lastland'],
];

export interface Area {
  /** 'home', a town's id, 'fort:red-sails', 'capital', 'near-1' …, one of FAR's: saved, never changed. */
  id: string;
  /** Its proper name; null: the interface has one of its own for it (home, the fort, a wonder, a region). */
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

type Plan = Pick<WorldPlan, 'landing' | 'lands' | 'towns' | 'nations' | 'capital'> & Partial<Pick<WorldPlan, 'wonders'>>;

/** The middles of the near sea's areas. */
function nearAreas(plan: Plan): Area[] {
  const out: Area[] = [{ id: 'home', name: null, x: plan.landing.fire.x, z: plan.landing.fire.z }];
  for (const t of plan.towns ?? []) if (!t.port) out.push({ id: t.id, name: t.name, x: t.x, z: t.z });
  for (const n of plan.nations ?? []) out.push({ id: `fort:${n.id}`, name: null, x: n.x, z: n.z });
  if (out.every((a) => Math.hypot(a.x - plan.capital.x, a.z - plan.capital.z) > NEAR.apart / 2)) out.push({ id: 'capital', name: 'Oldcourt', x: plan.capital.x, z: plan.capital.z });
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
  const near = nearAreas(plan), fire = plan.landing.fire, whole = (plan.wonders?.length ?? 0) > 0;
  const far: Area[] = whole ? FAR.map(([id, x, z, name]) => { const [ax, az] = inNear(fire.x, fire.z) ? [x, z] : designed(x, z); return { id, name: name ?? null, x: ax, z: az }; }) : [];
  // (World 26) And the ports of the far sea, each an area of its own.
  for (const t of plan.towns ?? []) if (t.port) far.push({ id: t.id, name: t.name, x: t.x, z: t.z });
  const list = [...near, ...far], cell = new Uint8Array(N * N).fill(NONE);
  const nearest = (x: number, z: number): number => {
    let best = 0, d = Infinity;
    for (let i = 0; i < list.length; i++) {
      const e = (list[i]!.x - x) ** 2 + (list[i]!.z - z) ** 2 - (list[i]!.id === 'great' ? GREAT_WIDE : 0);
      if (e < d) [best, d] = [i, e];
    }
    return best;
  };
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const x = (c + 0.5) * AREA_CELL, z = (r + 0.5) * AREA_CELL, bx = x + bendX(x, z), bz = z + bendZ(x, z), i = nearest(bx, bz);
      if (whole || Math.hypot(list[i]!.x - bx, list[i]!.z - bz) < NEAR.wide) cell[r * N + c] = i;
    }
  // Each island of the near sea whole, with the water by its shore (the largest last: home's own shore is home's).
  for (const l of [...plan.lands].sort((a, b) => a.area - b.area)) {
    const i = nearest(l.x, l.z), [x0, z0, x1, z1] = l.box, rx = (x1 - x0) / 2 + 3, rz = (z1 - z0) / 2 + 3, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (let r = Math.max(0, Math.floor((mz - rz) / AREA_CELL)); r < N && r * AREA_CELL < mz + rz; r++)
      for (let c = Math.max(0, Math.floor((mx - rx) / AREA_CELL)); c < N && c * AREA_CELL < mx + rx; c++) {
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
