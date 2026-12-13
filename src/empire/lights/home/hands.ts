// Lend a hand (Home 02): the walks behind jobs by one tap. Owner: Home. Pure.
//
// Every walk is counted in steps over the town's walking graph (src/resolve/nav.ts: one step per link, the
// same steps staffing and the chains count), never in a straight line. Without a walking graph (between an
// edit and its dressing) steps along the grid stand in, as staffing does.
//
// - `walkOut` goes out from many starts at once to a depth: how far every node is, and from which start.
// - `nearestFree` goes out from the work to the nearest node where a free person is, and answers the walk back.
// - `layOutSpars` lays the wreck's spars on the sand within SPARS.reach steps of the fire, spread apart.

import { type CellKey, DIR4, key, keyX, keyY, keyZ } from '@/core/grid';
import { rand } from '@/core/rand';
import type { NavGraph } from '@/resolve/plan';

let seenAt = new Int32Array(0);
let depth = new Int32Array(0);
let parent = new Int32Array(0);
let queue = new Int32Array(0);
let stamp = 0;

function scratch(n: number): void {
  if (seenAt.length >= n) return;
  seenAt = new Int32Array(n);
  depth = new Int32Array(n);
  parent = new Int32Array(n);
  queue = new Int32Array(n);
  stamp = 0;
}

/** The node a person stands on nearest column (x, z), within `r` columns (by the column, then the lowest), or null. */
export function nodeNear(nav: NavGraph, x: number, z: number, r = 3): number | null {
  let best: number | null = null;
  let bd = r * r + 1e-9;
  for (let i = 0; i < nav.nodes.length; i++) {
    const c = nav.nodes[i]!.cell;
    const d = (keyX(c) - x) ** 2 + (keyZ(c) - z) ** 2;
    if (d < bd || (d === bd && best !== null && keyY(c) < keyY(nav.nodes[best]!.cell))) {
      bd = d;
      best = i;
    }
  }
  return best;
}

/** The nodes a person may stand on to work at a cell (a tree, a spar, a door): the cell and its four sides, a level either way. */
export function besideCell(nav: NavGraph, c: CellKey): number[] {
  const out = new Set<number>();
  const x = keyX(c), y = keyY(c), z = keyZ(c);
  for (let dy = -1; dy <= 1; dy++) {
    if (y + dy < 0) continue;
    const here = nav.nodeAt.get(key(x, y + dy, z));
    if (here !== undefined) out.add(here);
    for (const [dx, dz] of DIR4) {
      const n = nav.nodeAt.get(key(x + dx, y + dy, z + dz));
      if (n !== undefined) out.add(n);
    }
  }
  return [...out];
}

/** Out from every start at once, `max` steps at most: each node reached, its steps and the start it came from. */
export function walkOut(nav: NavGraph, starts: readonly number[], max: number): Map<number, { steps: number; start: number }> {
  const out = new Map<number, { steps: number; start: number }>();
  const n = nav.nodes.length;
  if (n === 0) return out;
  scratch(n);
  stamp++;
  let head = 0, tail = 0;
  for (const s of starts) {
    if (s < 0 || s >= n || seenAt[s] === stamp) continue;
    seenAt[s] = stamp;
    depth[s] = 0;
    parent[s] = s;
    queue[tail++] = s;
    out.set(s, { steps: 0, start: s });
  }
  while (head < tail) {
    const node = queue[head++]!;
    const d = depth[node]!;
    if (d >= max) continue;
    const from = out.get(node)!.start;
    for (let i = nav.linkStart[node]!; i < nav.linkStart[node + 1]!; i++) {
      const l = nav.links[nav.linkOf[i]!]!;
      const o = l.a === node ? l.b : l.a;
      if (seenAt[o] === stamp) continue;
      seenAt[o] = stamp;
      depth[o] = d + 1;
      queue[tail++] = o;
      out.set(o, { steps: d + 1, start: from });
    }
  }
  return out;
}

/**
 * Out from the work's nodes to the nearest node `free` says has somebody free (within `max` steps): that node
 * and the walk from it to the work (cells, the person's end first). Null: nobody free within reach.
 */
export function nearestFree(nav: NavGraph, work: readonly number[], free: (node: number) => boolean, max: number): { node: number; walk: CellKey[] } | null {
  const n = nav.nodes.length;
  if (n === 0 || work.length === 0) return null;
  scratch(n);
  stamp++;
  let head = 0, tail = 0;
  for (const s of work) {
    if (s < 0 || s >= n || seenAt[s] === stamp) continue;
    seenAt[s] = stamp;
    depth[s] = 0;
    parent[s] = -1;
    queue[tail++] = s;
  }
  while (head < tail) {
    const node = queue[head++]!;
    if (free(node)) {
      // The walk: from the person's node back along the way the search came, to the work.
      const walk: CellKey[] = [];
      for (let k = node; k >= 0; k = parent[k]!) walk.push(nav.nodes[k]!.cell);
      return { node, walk };
    }
    const d = depth[node]!;
    if (d >= max) continue;
    for (let i = nav.linkStart[node]!; i < nav.linkStart[node + 1]!; i++) {
      const l = nav.links[nav.linkOf[i]!]!;
      const o = l.a === node ? l.b : l.a;
      if (seenAt[o] === stamp) continue;
      seenAt[o] = stamp;
      depth[o] = d + 1;
      parent[o] = node;
      queue[tail++] = o;
    }
  }
  return null;
}

/** Steps along the grid (no walking graph yet). */
export function gridSteps(a: CellKey, b: CellKey): number {
  return Math.abs(keyX(a) - keyX(b)) + Math.abs(keyZ(a) - keyZ(b));
}

/**
 * The spars: within `reach` steps of the fire, lying on sand where there is sand (else on open ground), at least
 * `min` steps from the fire and `apart` columns from each other; which of the places is drawn from the seed.
 */
export function layOutSpars(nav: NavGraph, fire: number, seed: number, n: number, o: { reach: number; min: number; apart: number }): CellKey[] {
  const out: CellKey[] = [];
  if (n <= 0) return out;
  const near = walkOut(nav, [fire], o.reach);
  const open = (i: number) => {
    const nd = nav.nodes[i]!;
    return !nd.clutter && nd.lift === undefined && nd.passage === undefined && (nd.surface === 'sand' || nd.surface === 'grass' || nd.surface === 'trail');
  };
  const ranked = [...near.entries()]
    .filter(([i, w]) => w.steps >= Math.min(o.min, o.reach) && open(i))
    .map(([i, w]) => ({ i, steps: w.steps, sand: nav.nodes[i]!.surface === 'sand', r: rand(seed, 'spar', nav.nodes[i]!.cell) }))
    // Sand first, then the nearer half of the reach, then the seed's draw.
    .sort((a, b) => Number(b.sand) - Number(a.sand) || Number(a.steps > o.reach / 2 + 2) - Number(b.steps > o.reach / 2 + 2) || a.r - b.r);
  for (const apart of [o.apart, 1]) {
    for (const c of ranked) {
      if (out.length >= n) break;
      const cell = nav.nodes[c.i]!.cell;
      if (out.includes(cell)) continue;
      if (out.some((p) => (keyX(p) - keyX(cell)) ** 2 + (keyZ(p) - keyZ(cell)) ** 2 < apart * apart)) continue;
      out.push(cell);
    }
    if (out.length >= n) break;
  }
  return out;
}
