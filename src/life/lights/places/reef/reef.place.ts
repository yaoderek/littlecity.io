// A reef and shoal (World card K1), 30 to 36 across: warm rock just over the water in a seeded maze, broken by
// cracks too narrow for any hull, sand bars along its edges, a few boulders standing a level higher, and one or two
// WAYS THROUGH, five columns wide, that a boat fits. Land only: her hull meets the rock as it meets any shore (it
// stops her a little off it and she slides along; no harm done: src/empire/voyage/sailing.ts `stepBoat`), and the
// sea's shallows and foam run round every rock and up every crack by themselves (src/render/shaders/sea.ts, from
// the distance to the shore), so the reef reads pale and white-laced on the water with no drawing of its own.
//
// Variants: 0 one way through, bending; 1 two ways, crossing; 2 (one in three) two ways meeting at a pool in its
// middle, where an old hull lies broken on two rocks, her mast down. Its `pier` mark is the first way's mouth, in
// open water just off the reef (where a scene lays her boat, src/life/lights/places/place.scene.ts `offPlace`).

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt, dice } from '../../wonders/kit';
import { broken, makePlace } from '../lib';

export const version = 2;

type Pt = readonly [number, number];

/** A way through: a bent line of points (its own map's columns) from one side of the reef to the other. */
interface Way {
  pts: readonly Pt[];
}

interface Shape {
  across: number;
  /** The reef's outline radius (columns from the middle). */
  r: number;
  ways: readonly Way[];
  /** A pool at the middle (radius), the wreck's. */
  pool?: number;
}

/** Half the width of a way: a channel six columns wide (her first boat is 1.25 abeam and 3.1 long, a galleon 1.5 and 6). */
const HALF_WAY = 3;

function shapes(): Shape[] {
  return [
    { across: 32, r: 14, ways: [{ pts: [[16, 0], [16, 7], [13, 13], [13, 19], [18, 25], [19, 32]] }] },
    {
      across: 36,
      r: 16,
      ways: [
        { pts: [[18, 0], [18, 8], [22, 15], [20, 23], [15, 29], [14, 36]] },
        { pts: [[0, 20], [8, 20], [14, 16], [24, 18], [29, 13], [36, 12]] },
      ],
    },
    {
      across: 32,
      r: 14,
      pool: 6.5,
      ways: [
        { pts: [[16, 0], [16, 8], [18, 12], [16, 16]] },
        { pts: [[16, 16], [21, 19], [24, 24], [29, 26], [32, 26]] },
      ],
    },
  ];
}

/** Distance from a point to a bent line. */
function toLine(x: number, z: number, pts: readonly Pt[]): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1]!, [bx, bz] = pts[i]!;
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

/**
 * The reef's land on its own map: height (0 water, 1 rock or sand just over it, 2 a boulder) and which of it is rock.
 * Seeded: the outline's wobble, the cracks, the inlets, the bars and boulders.
 */
function reefLand(s: Shape, seed: number): { h: Uint8Array; rock: Uint8Array } {
  const A = s.across, mid = A / 2;
  const roll = dice(seed);
  const h = new Uint8Array(A * A), rock = new Uint8Array(A * A);
  // The outline: a circle wobbling by up to three columns, by angle.
  const lobes = Array.from({ length: 4 }, (_, i) => ({ k: i + 2, a: roll() * Math.PI * 2, amp: 0.6 + roll() * (i === 0 ? 2.2 : 1.2) }));
  const edge = (x: number, z: number): number => {
    const ang = Math.atan2(z - mid, x - mid);
    return s.r + lobes.reduce((n, l) => n + Math.sin(ang * l.k + l.a) * l.amp, 0) / 2;
  };
  // Cracks: straight runs one column wide, at seeded angles, splitting the rock into reefs too close for a hull.
  const cracks = Array.from({ length: Math.round(A * 0.3) }, () => {
    const a = roll() * Math.PI, cx = mid + (roll() - 0.5) * A * 0.7, cz = mid + (roll() - 0.5) * A * 0.7;
    const len = 2 + roll() * 4;
    return [[cx - Math.cos(a) * len, cz - Math.sin(a) * len], [cx + Math.cos(a) * len, cz + Math.sin(a) * len]] as Pt[];
  });
  // Inlets: short dead ends in from the rim, three columns wide, that a boat may nose into and must back out of.
  const inlets = Array.from({ length: 3 + Math.floor(roll() * 3) }, () => {
    const a = roll() * Math.PI * 2, d = 3 + roll() * 4;
    const ox = mid + Math.cos(a) * (s.r + 2), oz = mid + Math.sin(a) * (s.r + 2);
    return [[ox, oz], [ox - Math.cos(a) * (d + 2), oz - Math.sin(a) * (d + 2)]] as Pt[];
  });
  // Pools inside: still water ringed by rock.
  const pools = Array.from({ length: 5 + Math.floor(roll() * 3) }, () => [mid + (roll() - 0.5) * s.r * 1.4, mid + (roll() - 0.5) * s.r * 1.4, 1 + roll() * 1.2] as const);
  for (let z = 0; z < A; z++) {
    for (let x = 0; x < A; x++) {
      const cx = x + 0.5, cz = z + 0.5;
      const d = Math.hypot(cx - mid, cz - mid), e = edge(cx, cz);
      // Past the outline: the fringe, a rock here and there out to two columns beyond it.
      if (d > e) {
        if (d < e + 2.5 && roll() < 0.2) h[x + z * A] = 1;
        continue;
      }
      if (cracks.some((c) => toLine(cx, cz, c) < 0.36)) continue;
      if (inlets.some((c) => toLine(cx, cz, c) < 1.5)) continue;
      if (pools.some(([px, pz, pr]) => Math.hypot(cx - px, cz - pz) < pr)) continue;
      // A few holes, so the rock is broken up even where no crack runs.
      if (d > e - 2 && roll() < 0.1) continue;
      h[x + z * A] = 1;
    }
  }
  // The ways through, and the middle's pool, cleared last: nothing above stands in them.
  for (let z = 0; z < A; z++) {
    for (let x = 0; x < A; x++) {
      const cx = x + 0.5, cz = z + 0.5;
      if (s.ways.some((w) => toLine(cx, cz, w.pts) < HALF_WAY) || (s.pool && Math.hypot(cx - A / 2, cz - A / 2) < s.pool)) h[x + z * A] = 0;
    }
  }
  // (K1b) All of it rock at height 1, the lowest land there is: what stands higher, the heads, is drawn over it
  // (./reef.look.ts), and so is its awash top. No water is left that the world's dressing takes for a pond or an
  // inlet (reeds and lily pads grow there): a column of water with rock on three sides is made rock, again and
  // again until none is left, and so is any water no boat can reach from the open sea. The ways and the pool
  // are never filled.
  const at = (x: number, z: number): number => (x < 0 || z < 0 || x >= A || z >= A ? 0 : h[x + z * A]!);
  const keep = (x: number, z: number): boolean =>
    s.ways.some((w) => toLine(x + 0.5, z + 0.5, w.pts) < HALF_WAY + 0.5) || (s.pool !== undefined && Math.hypot(x + 0.5 - mid, z + 0.5 - mid) < s.pool + 0.5);
  for (let changed = true; changed; ) {
    changed = false;
    for (let z = 0; z < A; z++) {
      for (let x = 0; x < A; x++) {
        if (h[x + z * A] || keep(x, z)) continue;
        if ((at(x - 1, z) > 0 ? 1 : 0) + (at(x + 1, z) > 0 ? 1 : 0) + (at(x, z - 1) > 0 ? 1 : 0) + (at(x, z + 1) > 0 ? 1 : 0) >= 3) {
          h[x + z * A] = 1;
          changed = true;
        }
      }
    }
  }
  const sea = new Uint8Array(A * A), q: number[] = [];
  for (let i = 0; i < A; i++) {
    for (const [x, z] of [[i, 0], [i, A - 1], [0, i], [A - 1, i]] as const) {
      if (h[x + z * A] || sea[x + z * A]) continue;
      sea[x + z * A] = 1;
      q.push(x + z * A);
    }
  }
  while (q.length) {
    const c = q.pop()!, x = c % A, z = (c - x) / A;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const a = x + dx, b = z + dz;
      if (a < 0 || b < 0 || a >= A || b >= A || h[a + b * A] || sea[a + b * A]) continue;
      sea[a + b * A] = 1;
      q.push(a + b * A);
    }
  }
  for (let i = 0; i < A * A; i++) {
    if (!h[i] && !sea[i]) h[i] = 1;
    if (h[i]) rock[i] = 1;
  }
  return { h, rock };
}

/**
 * The old hull in the middle's pool: planks (dock pieces) lying north to south on its west side, clear of the ways
 * (which meet at its middle), her stern sunk, her bow broken, her mast (a fence run) down along her.
 */
function wreckIn(b: Parameters<Parameters<typeof makePlace>[4]>[0], mid: number): void {
  const x = mid - 5;
  const hull: [number, number][] = [[x, mid - 2], [x, mid + 4]];
  for (let z = mid - 1; z <= mid + 3; z++) hull.push([x - 1, z], [x + 1, z]);
  for (const [hx, hz] of hull) attempt(() => b.block('dock', hx, 0, hz));
  for (const [hx, hz] of [[x - 1, mid + 2], [x + 1, mid + 3], [x, mid + 4]] as const) broken(b, hx, 0, hz, 2);
  broken(b, x, 0, mid - 2, 1);
  for (let z = mid - 1; z <= mid + 2; z++) attempt(() => b.fenceEdge(x - 1, z, 'E', 'fence', 1));
}

export function make(variant: number, seed: number): Place {
  const all = shapes();
  const s = all[variant % all.length]!;
  const A = s.across;
  const { h, rock } = reefLand(s, seed);
  // The wreck's two rocks, by her bow and her stern.
  if (s.pool) for (const [x, z] of [[A / 2 - 6, A / 2 - 3], [A / 2 - 4, A / 2 + 5]] as const) h[x + z * A] = Math.max(1, h[x + z * A]!);
  const way = s.ways[0]!.pts;
  return makePlace(
    'reef',
    A,
    seed,
    (x, z) => h[x + z * A]!,
    (b): PlaceMark[] => {
      if (s.pool) wreckIn(b, A / 2);
      // Her way in: the first way's mouth, just off the reef.
      const [mx, mz] = way[0]!, [nx, nz] = way[1]!;
      const len = Math.hypot(nx - mx, nz - mz);
      const marks: PlaceMark[] = [{ kind: 'pier', x: Math.min(A - 1, Math.max(0, Math.round(mx + ((nx - mx) / len) * 1))), y: 0, z: Math.min(A - 1, Math.max(0, Math.round(mz + ((nz - mz) / len) * 1))) }];
      return marks;
    },
    (x, z) => rock[x + z * A] === 1 || h[x + z * A]! > 0,
  );
}

/** (For the scenes and tests) a variant's ways through, on its own map. */
export function waysOf(variant: number): readonly (readonly Pt[])[] {
  const all = shapes();
  return all[variant % all.length]!.ways.map((w) => w.pts);
}
