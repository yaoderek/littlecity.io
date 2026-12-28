// A way round the land for a ship its own rules sail (Fighting 47). Pure. Owner: Fighting.
//
// The raiders steer straight for where they are bound and round what lies close ahead (`sailClear`). That is enough round
// a rock; in a bay, or before an island broader than they look, they lay against the shore for good: with a sea full of
// islands a Red Sails brig stood still by a cay minutes on end. So where the straight way is shut, a way is found over the
// sea in squares of CELL columns, and followed from bend to bend while it is needed.

type Sea = (x: number, z: number) => boolean;
interface P {
  x: number;
  z: number;
}

const CELL = 4;
/** Columns ahead looked at; how near its goal land does not count (a berth lies by a shore); seconds between looks; squares searched at the most. */
const WAY = { ahead: 60, end: 6, look: 1, again: 6, most: 14000, room: 3 } as const;

/** The squares a ship may be in, asked once each: kept by the sea they are of. */
const squares = new WeakMap<Sea, Map<number, boolean>>();
const id = (cx: number, cz: number): number => cx + cz * 4096;
function open(sea: Sea, cx: number, cz: number): boolean {
  if (cx < 0 || cz < 0) return false;
  let m = squares.get(sea);
  if (!m) squares.set(sea, (m = new Map()));
  const k = id(cx, cz), had = m.get(k);
  if (had !== undefined) return had;
  const x = cx * CELL + CELL / 2, z = cz * CELL + CELL / 2, r = WAY.room;
  let ok = true;
  for (let dz = -r; ok && dz <= r; dz += 1.5) for (let dx = -r; ok && dx <= r; dx += 1.5) ok = sea(Math.floor(x + dx), Math.floor(z + dz));
  m.set(k, ok);
  return ok;
}

/** The water is open from `a` toward `b`, `side` columns either side of the line, as far as `most`. */
function clear(sea: Sea, a: P, b: P, side: number, most: number): boolean {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
  if (d < 1) return true;
  const ux = dx / d, uz = dz / d;
  for (let s = 1.5; s < Math.min(most, d - WAY.end); s += 1.5) for (const o of [-side, 0, side]) if (!sea(Math.floor(a.x + ux * s - uz * o), Math.floor(a.z + uz * s + ux * o))) return false;
  return true;
}

/** The bends of a way from `a` to `b`, `b` last; null: none found. */
function find(sea: Sea, a: P, b: P): P[] | null {
  const at = (p: P): [number, number] => [Math.floor(p.x / CELL), Math.floor(p.z / CELL)];
  const [ax, az] = at(a), [bx, bz] = at(b), far = (x: number, z: number): number => Math.hypot(x - bx, z - bz);
  const cost = new Map<number, number>([[id(ax, az), 0]]), from = new Map<number, number>(), done = new Set<number>();
  // (A heap by the length so far and the way still to go as the gull flies.)
  const heap: { f: number; x: number; z: number }[] = [];
  const push = (n: { f: number; x: number; z: number }): void => {
    let i = heap.push(n) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p]!.f <= n.f) break;
      [heap[i], i] = [heap[p]!, p];
    }
    heap[i] = n;
  };
  const pop = (): { f: number; x: number; z: number } => {
    const top = heap[0]!, last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && heap[c + 1]!.f < heap[c]!.f) c++;
        if (heap[c]!.f >= last.f) break;
        [heap[i], i] = [heap[c]!, c];
      }
      heap[i] = last;
    }
    return top;
  };
  push({ f: far(ax, az), x: ax, z: az });
  while (heap.length && done.size < WAY.most) {
    const { x, z } = pop(), k = id(x, z);
    if (done.has(k)) continue;
    done.add(k);
    if (Math.abs(x - bx) <= 1 && Math.abs(z - bz) <= 1) {
      const way: P[] = [{ x: b.x, z: b.z }];
      for (let q = k; q !== id(ax, az); q = from.get(q)!) way.push({ x: (q % 4096) * CELL + CELL / 2, z: Math.floor(q / 4096) * CELL + CELL / 2 });
      return way.reverse();
    }
    // (Lying close to a shore it may leave by a square that is not all water.)
    const leaving = Math.hypot(x - ax, z - az) < 2;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = x + dx, nz = z + dz, n = id(nx, nz);
      if (done.has(n) || !(open(sea, nx, nz) || (leaving && sea(nx * CELL + 2, nz * CELL + 2)))) continue;
      if (dx && dz && !leaving && !(open(sea, x + dx, z) && open(sea, x, z + dz))) continue;
      const c = cost.get(k)! + Math.hypot(dx, dz);
      if (c >= (cost.get(n) ?? Infinity)) continue;
      cost.set(n, c);
      from.set(n, k);
      push({ f: c + far(nx, nz), x: nx, z: nz });
    }
  }
  return null;
}

/** Each ship's way, by its id: where it steers now for a goal. One of these to a helmsman. */
export class WaysRound {
  private readonly ways = new Map<string, { goal: P; way: P[]; lookAt: number; findAt: number; sea: Sea }>();

  /** Where a ship at `me` bound for `to` steers for, at `t` seconds of play: `to` itself while the way there is open. */
  toward(who: string, sea: Sea, me: P, to: P, beam: number, t: number): P {
    let w = this.ways.get(who);
    if (!w || t < w.lookAt - 60) this.ways.set(who, (w = { goal: { ...to }, way: [], lookAt: 0, findAt: 0, sea }));
    if (Math.hypot(to.x - w.goal.x, to.z - w.goal.z) > 12 || w.sea !== sea) Object.assign(w, { goal: { ...to }, way: [], lookAt: 0, sea });
    if (t >= w.lookAt) {
      w.lookAt = t + WAY.look;
      const side = beam / 2 + 0.8;
      if (clear(sea, me, to, side, w.way.length ? Infinity : WAY.ahead)) w.way.length = 0;
      else if (!w.way.length && t >= w.findAt) {
        w.findAt = t + WAY.again;
        w.way = find(sea, me, to) ?? [];
      }
      // (From bend to bend: on to the farthest of the next few it can lay straight for.)
      for (let i = Math.min(w.way.length - 1, 12); i > 0; i--)
        if (clear(sea, me, w.way[i]!, side, Infinity)) {
          w.way.splice(0, i);
          break;
        }
    }
    while (w.way.length > 1 && Math.hypot(w.way[0]!.x - me.x, w.way[0]!.z - me.z) < CELL) w.way.shift();
    return w.way.length > 1 ? w.way[0]! : to;
  }
}
