// (Home 46) A container ship's way over the water: wide of the shore, of what is built on the water and of the ships that lie there,
// for she is ten columns long. Laid once a trip, as she casts off. Owner: Home. Pure.

export interface Pt {
  x: number;
  z: number;
}
/** A hull lying still: its middle, its heading as it is drawn, half its length and half its beam. */
export interface Lying extends Pt {
  yaw: number;
  half: number;
  beam: number;
}
export interface Water {
  open(x: number, z: number): boolean;
  size: number;
  lying: readonly Lying[];
  /** Another's way over it, to keep off. */
  lane?: readonly Pt[];
}

/** What a column costs her by how many it is from the nearest that is not open water; the last for all farther. */
const NEAR = [Infinity, 45, 16, 5, 2, 1] as const;
/** What water a ship lies on, or close by one, costs her: she goes round if there is any way round. */
const SHIP = 70;
/** And the lane of a way the other way, this near. */
const LANE = { cost: 9, near: 3 } as const;
/** Columns round the two ends her way is looked for in. */
const ROUND = 26;

/** What every column of a box costs her, and the cheapest ways from one of them to all the others. */
export function waysFrom(w: Water, from: Pt, to: readonly Pt[]): { cost(p: Pt): number; path(p: Pt): Pt[] } {
  const xs = [from, ...to].map((p) => Math.floor(p.x)), zs = [from, ...to].map((p) => Math.floor(p.z));
  const x0 = Math.max(0, Math.min(...xs) - ROUND), x1 = Math.min(w.size - 1, Math.max(...xs) + ROUND), z0 = Math.max(0, Math.min(...zs) - ROUND), z1 = Math.min(w.size - 1, Math.max(...zs) + ROUND);
  const W = x1 - x0 + 1, H = z1 - z0 + 1, N = W * H;
  const at = (p: Pt): number => (Math.floor(p.x) < x0 || Math.floor(p.x) > x1 || Math.floor(p.z) < z0 || Math.floor(p.z) > z1 ? -1 : Math.floor(p.x) - x0 + (Math.floor(p.z) - z0) * W);
  // How far each column is from the shore, a ring at a time.
  const off = new Uint8Array(N).fill(NEAR.length - 1);
  let ring: number[] = [];
  for (let i = 0; i < N; i++) if (!w.open(x0 + (i % W), z0 + Math.floor(i / W))) ring.push(((off[i] = 0), i));
  for (let r = 1; r < NEAR.length - 1; r++) {
    const next: number[] = [];
    for (const i of ring)
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = (i % W) + dx, z = Math.floor(i / W) + dz, j = x + z * W;
        if (x < 0 || z < 0 || x >= W || z >= H || off[j]! <= r) continue;
        off[j] = r;
        next.push(j);
      }
    ring = next;
  }
  const price = Float32Array.from(off, (d) => NEAR[d]!);
  for (const s of w.lying) {
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw), R = Math.ceil(s.half + 3);
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      if (Math.abs(dx * sin + dz * cos) > s.half + 1.5 || Math.abs(dx * cos - dz * sin) > s.beam + 1.8) continue;
      const i = at({ x: s.x + dx, z: s.z + dz });
      if (i >= 0) price[i] = Math.max(price[i]!, SHIP);
    }
  }
  const near = new Uint8Array(N);
  for (const q of w.lane ?? [])
    for (let dz = -LANE.near; dz <= LANE.near; dz++) for (let dx = -LANE.near; dx <= LANE.near; dx++) {
      const i = at({ x: q.x + dx, z: q.z + dz });
      if (i < 0 || near[i]) continue;
      near[i] = 1;
      price[i]! += LANE.cost;
    }
  const cost = new Float64Array(N).fill(Infinity), back = new Int32Array(N).fill(-1), start = at(from);
  const heap: [number, number][] = [];
  const push = (c: number, i: number): void => {
    let k = heap.push([c, i]) - 1;
    for (let up = (k - 1) >> 1; k > 0 && heap[up]![0] > heap[k]![0]; k = up, up = (k - 1) >> 1) [heap[k], heap[up]] = [heap[up]!, heap[k]!];
  };
  const pop = (): [number, number] => {
    const top = heap[0]!, last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ; ) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
        if (m === k) break;
        [heap[k], heap[m]] = [heap[m]!, heap[k]!];
        k = m;
      }
    }
    return top;
  };
  if (start >= 0) push((cost[start] = 0), start);
  while (heap.length) {
    const [c, i] = pop();
    if (c > cost[i]!) continue;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = (i % W) + dx, z = Math.floor(i / W) + dz, j = x + z * W;
      if ((!dx && !dz) || x < 0 || z < 0 || x >= W || z >= H) continue;
      const n = c + price[j]! * (dx && dz ? Math.SQRT2 : 1);
      if (n < cost[j]!) push((cost[j] = n), ((back[j] = i), j));
    }
  }
  return {
    cost: (p) => (at(p) < 0 ? Infinity : cost[at(p)]!),
    path(p) {
      const out: Pt[] = [];
      for (let i = at(p); i >= 0; i = back[i]!) out.push({ x: x0 + (i % W) + 0.5, z: z0 + Math.floor(i / W) + 0.5 });
      return out;
    },
  };
}

/** Points about one column apart (SeaRoute keeps every third and cuts the corners). */
export function dense(pts: readonly Pt[]): Pt[] {
  const out = [pts[0]!];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!, n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z)));
    for (let j = 1; j <= n; j++) out.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n });
  }
  return out;
}

/** Leaving or coming in backward: how far of her way she goes so, and over how much more she swings about. */
export const BACKING = { for: 13, swing: 16 } as const;
/** How far round from the way she goes she points, `s` columns from the quay on a side she backs along. */
export function backed(s: number): number {
  const u = Math.max(0, Math.min(1, (s - BACKING.for) / BACKING.swing));
  return Math.PI * (1 - u * u * (3 - 2 * u));
}
