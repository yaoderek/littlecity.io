// Is a landing sound? (Home 04.) Pure: read by the 500-seed test and by the prepared scenes.
//
//   the wreck   lies on sand (its whole bed), with no river within a column of the hull: never on grass,
//               never across the stream's mouth
//   the fire    stands on level ground (its four neighbours at its height), with a free level patch of
//               3 by 3 within three columns of it
//   the roof    the guide's `roofSpot` finds a square (handed in: the guide is a later layer than this)
//   the strand  (Platform 06, a landing that lays its crates: landing 3) the sand the hull lies on, at the lowest
//               level, touches open water; nothing higher than a level within a column of the hull; the
//               water within a column and a half of it; and the six crates all on that strand, within six
//               columns of the wreck, none under the hull, none in the water
//
// `faults` answers what is wrong with a landing, in words (empty: sound).

import { columnIndex, inColumnBounds, keyX, keyZ } from '@/core/grid';
import { MAT } from '@/core/world';
import { MAT_RIVER } from '@/terrain/terrain2';
import { HULL_BEAM as BEAM, HULL_HALF, layBeach, lies, TIDE, type Beach, type Ground, type Laid } from '../beach';

export interface LandingWorld {
  terrain: Ground;
  landing: { fire: { x: number; z: number }; cove: { x: number; z: number }; wreck?: Laid | null };
  /** The cells of everything standing in the world (trees, the finds). */
  blocks: Iterable<number>;
  seed: number;
}

/** The guide's `roofSpot` (src/ui/lights/guide/spot.ts), by its shape. */
export type RoofSpot = (o: {
  fire: { x: number; z: number };
  wreck: { x: number; z: number };
  level: (x: number, z: number) => number;
  free: (x: number, z: number) => boolean;
}) => unknown;

export function faults(w: LandingWorld, roofSpot: RoofSpot, beach: Beach = layBeach(w.terrain, w.landing, w.seed)): string[] {
  const out: string[] = [];
  const g = w.terrain;
  const h = (x: number, z: number): number => (inColumnBounds(x, z) ? (g.height[columnIndex(x, z)] ?? 0) : 0);
  const taken = new Set<number>();
  for (const k of w.blocks) taken.add(columnIndex(keyX(k), keyZ(k)));
  const fx = w.landing.fire.x, fz = w.landing.fire.z;
  const fh = h(fx, fz);

  // The wreck's bed.
  const wr = beach.wreck;
  const on = lies(g, wr);
  if (on.grass > 0) out.push('the wreck lies on grass');
  if (on.wet > 0) out.push('the wreck lies in the water');
  if (on.river > 0) out.push('the wreck lies across the stream');

  // The fire's ground.
  if (fh <= 0) out.push('the fire stands in the water');
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, az]) => h(fx + ax!, fz + az!) !== fh)) out.push('the fire stands on a slope');
  let patch = false;
  for (let cz = fz - 3; cz <= fz + 3 && !patch; cz++) {
    for (let cx = fx - 3; cx <= fx + 3 && !patch; cx++) {
      let ok = true;
      for (let az = -1; az <= 1 && ok; az++) for (let ax = -1; ax <= 1 && ok; ax++) {
        const x = cx + ax, z = cz + az;
        if (h(x, z) !== fh || taken.has(columnIndex(x, z)) || (x === fx && z === fz)) ok = false;
      }
      patch = ok;
    }
  }
  if (!patch) out.push('no free level patch of 3 by 3 within three columns of the fire');

  // The first roof's square.
  const spot = roofSpot({ fire: w.landing.fire, wreck: { x: wr.x, z: wr.z }, level: h, free: (x, z) => !taken.has(columnIndex(x, z)) });
  if (!spot) out.push('no square for the first roof');
  if (w.landing.wreck?.tide) out.push(...strandFaults(g, beach));
  return out;
}

/** (Platform 06.) What is wrong with the strand of a landing that lays its crates. */
function strandFaults(g: Ground, beach: Beach): string[] {
  const out: string[] = [];
  const wr = beach.wreck;
  const dx = Math.sin(wr.yaw), dz = Math.cos(wr.yaw), rx = dz, rz = -dx;
  const h = (x: number, z: number): number => (inColumnBounds(Math.floor(x), Math.floor(z)) ? (g.height[columnIndex(Math.floor(x), Math.floor(z))] ?? 0) : 0);
  const mat = (x: number, z: number): number => g.material[columnIndex(x, z)] ?? -1;
  const sandy = (x: number, z: number): boolean => inColumnBounds(x, z) && h(x, z) === 1 && mat(x, z) === MAT.sand;
  // The strand: the sand at the lowest level joined to the hull's bed (within eight columns of it).
  const strand = new Set<string>();
  const q: [number, number][] = [];
  for (let a = -HULL_HALF + 0.2; a <= HULL_HALF - 0.2 + 1e-6; a += 0.35) {
    for (let c = -BEAM + 0.15; c <= BEAM - 0.15 + 1e-6; c += 0.31) {
      const x = Math.floor(wr.x + dx * a + rx * c), z = Math.floor(wr.z + dz * a + rz * c);
      if (sandy(x, z) && !strand.has(`${x},${z}`)) {
        strand.add(`${x},${z}`);
        q.push([x, z]);
      }
    }
  }
  let touches = false;
  for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i]!;
    for (const [nx, nz] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] as const) {
      if (inColumnBounds(nx, nz) && h(nx, nz) === 0 && mat(nx, nz) !== MAT_RIVER) touches = true;
      if (strand.has(`${nx},${nz}`) || !sandy(nx, nz) || Math.hypot(nx + 0.5 - wr.x, nz + 0.5 - wr.z) > 8) continue;
      strand.add(`${nx},${nz}`);
      q.push([nx, nz]);
    }
  }
  if (!touches) out.push('the strand does not touch the water');
  // At the water's level: nothing higher than a level within a column of the hull, and the water near.
  let high = 0, water = Infinity;
  for (let a = -HULL_HALF - 1.5; a <= HULL_HALF + 1.5 + 1e-6; a += 0.25) {
    for (let c = -BEAM - 1.5; c <= BEAM + 1.5 + 1e-6; c += 0.25) {
      const x = wr.x + dx * a + rx * c, z = wr.z + dz * a + rz * c;
      const off = Math.max(Math.abs(a) - HULL_HALF, Math.abs(c) - BEAM, 0);
      const hh = h(x, z);
      if (hh >= 2 && off <= 1) high++;
      if (hh === 0 && mat(Math.floor(x), Math.floor(z)) !== MAT_RIVER) water = Math.min(water, off);
    }
  }
  if (high > 0) out.push('the ground rises over a level within a column of the wreck');
  if (water > 1.5) out.push('the wreck lies more than a column and a half from the water');
  // The six crates.
  const crates = beach.pile.filter((p) => p.load === 'crate');
  if (crates.length !== TIDE) out.push(`${crates.length} crates, not ${TIDE}`);
  for (const [i, p] of crates.entries()) {
    const { x, z } = p.at;
    if (h(x, z) <= 0 || [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].some(([ox, oz]) => h(x + ox!, z + oz!) <= 0)) out.push(`crate ${i} is in the water`);
    else if (!strand.has(`${Math.floor(x)},${Math.floor(z)}`)) out.push(`crate ${i} is off the strand`);
    if (Math.hypot(x - wr.x, z - wr.z) > 6) out.push(`crate ${i} lies more than six columns from the wreck`);
    const along = (x - wr.x) * dx + (z - wr.z) * dz, across = (x - wr.x) * rx + (z - wr.z) * rz;
    if (Math.abs(along) < HULL_HALF + 0.2 && Math.abs(across) < BEAM + 0.25) out.push(`crate ${i} is under the hull`);
  }
  return out;
}
