// A drawn tower cut into the stones it breaks into (Fighting 38). Owner: Lighthouses. Pure.
//
// Its drawing is a shell: here each stage is cut into rings a few courses high, each ring into blocks round the axis with
// toothed joints, laid as bricks are (a ring's joints over the middles of the one below). Each block is closed to the
// thickness of a real wall, its broken faces pale, and carries its wedge of the floor it stood on. Every face of the
// drawing goes to one block, uncut in its place: all of them together are the tower again, to the last window.

import { hashCombine, rand } from '@/core/rand';
import { mergeQuads, solidWall } from '@/gen/damage/masonry';
import { area, backOf, bounds, centroid, clip, normalOf, polysSteps, Soup, vert, type Poly } from '@/gen/damage/poly';
import { AIRBORNE } from '@/gen/airborne';
import { PATTERN, type MeshData } from '@/gen/mesh';
import { DAMAGE_COLORS, rgb } from '@/style/damage';

/** One stage of a tower, from its foot up: how its wall breaks. Heights over the tower's own foot (world units). */
export interface Stage {
  name: string;
  y0: number;
  y1: number;
  /** Rings of stone, and blocks in a ring. */
  rings: number;
  round: number;
  /** Its wall's radius, and how thick (0: glass and iron, closed from behind only). */
  r: number;
  wall: number;
}

export interface Stone {
  stage: number;
  /** Its middle as it stood, half its greatest size, and half its thickness. */
  from: [number, number, number];
  half: number;
  thin: number;
  /** Its thin way (out from the axis), a unit long. */
  out: [number, number, number];
  mesh: MeshData;
}

const TAU = Math.PI * 2;
/** Courses in a ring: its joints step in and out by TOOTH of a block at each. */
const COURSES = 3, TOOTH = 0.13;
/** Faces smaller than this go whole to one block. */
const SMALL = 1.1;
/** Faces cut between two rests (a slice of a frame). */
const PART = 40;
const FLOOR = '#b48a5e', FLOOR_EDGE = '#8a6646';

/** How a tower is cut: its stages in its drawing's own units, and world units for each of them. */
export interface Cut {
  stages: readonly Stage[];
  scale: number;
}

/** The tower's stones, in world units; a yield wherever a frame may end. */
export function* cutTower(mesh: MeshData, { stages, scale }: Cut, seed: number): Generator<void, Stone[]> {
  const drawn = yield* polysSteps(mesh);
  yield;
  const faces = mergeQuads(drawn);
  yield;
  if (scale !== 1) for (const p of faces) for (const v of p.v) for (let i = 0; i < 3; i++) v[i]! /= scale;
  yield;
  const groups = new Map<number, Poly[]>();
  const add = (id: number, p: Poly): void => {
    const l = groups.get(id);
    if (l) l.push(p);
    else groups.set(id, [p]);
  };
  const last = stages.length - 1;
  const stageAt = (y: number): number => {
    for (let i = 0; i < last; i++) if (y < stages[i]!.y1) return i;
    return last;
  };
  const tall = (s: Stage): number => (s.y1 - s.y0) / (s.rings * COURSES);
  /** Where block `k` of a ring begins, in one of its courses (radians). */
  const joint = (si: number, ring: number, course: number, k: number): number => {
    const s = stages[si]!, w = TAU / s.round;
    return (k + (ring % 2) * 0.5 + (course % 2 ? TOOTH : -TOOTH) + 0.12 * rand(seed, 'joint', si, ring, ((k % s.round) + s.round) % s.round)) * w;
  };
  const idOf = (si: number, ring: number, k: number): number => si * 10000 + ring * 100 + k;
  const blockAt = (si: number, c: number, a: number): number => {
    const s = stages[si]!, ring = Math.floor(c / COURSES), course = c % COURSES;
    for (let k = 0; k < s.round; k++) {
      const a0 = joint(si, ring, course, k), a1 = joint(si, ring, course, k + 1);
      if ((((a - a0) % TAU) + TAU) % TAU < a1 - a0) return idOf(si, ring, k);
    }
    return idOf(si, ring, 0);
  };
  const courseAt = (si: number, y: number): number => {
    const s = stages[si]!;
    return Math.max(0, Math.min(s.rings * COURSES - 1, Math.floor((y - s.y0) / tall(s))));
  };
  let n = 0;
  for (const p of faces) {
    if (++n % PART === 0) yield;
    const b = bounds(p), m = centroid(p), si = stageAt(m[1]), s = stages[si]!;
    if (Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < SMALL) {
      add(blockAt(si, courseAt(si, m[1]), Math.atan2(m[2], m[0])), p);
      continue;
    }
    const h = tall(s), c0 = courseAt(si, b[1] + 1e-5), c1 = Math.max(c0, courseAt(si, b[4] - 1e-5));
    // The way round it spans.
    let lo = 0, hi = 0;
    const a0 = Math.atan2(m[2], m[0]);
    for (const v of p.v) {
      const d = Math.atan2(Math.sin(Math.atan2(v[2]!, v[0]!) - a0), Math.cos(Math.atan2(v[2]!, v[0]!) - a0));
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    const round = hi - lo > 2.2;
    for (let c = c0; c <= c1; c++) {
      let row: Poly | null = p;
      if (c > c0) row = clip(row, 0, -1, 0, s.y0 + c * h);
      if (row && c < c1) row = clip(row, 0, 1, 0, -(s.y0 + (c + 1) * h));
      if (!row) continue;
      const ring = Math.floor(c / COURSES), course = c % COURSES;
      for (let k = 0; k < s.round; k++) {
        const j0 = joint(si, ring, course, k), j1 = joint(si, ring, course, k + 1);
        if (!round) {
          // (Out of its span altogether.)
          const at = (((j0 - (a0 + lo)) % TAU) + TAU) % TAU, end = at + (j1 - j0);
          if (at > hi - lo && end < TAU) continue;
        }
        const q = clip(row, Math.sin(j0), 0, -Math.cos(j0), 0), t = q && clip(q, -Math.sin(j1), 0, Math.cos(j1), 0);
        if (t && area(t) > 1e-5) add(idOf(si, ring, k), t);
      }
    }
  }
  yield;
  const colors = { broken: rgb(DAMAGE_COLORS.broken), inside: rgb('#b9a68f') }, floor = rgb(FLOOR), edge = rgb(FLOOR_EDGE);
  const out: Stone[] = [];
  const axis = { cx: 0, cz: 0 };
  // (Platform 43: a rest within each stone, not after six of them, 20 ms in one frame on the missile's way in.)
  for (const [id, polys] of groups) {
    yield;
    const si = Math.floor(id / 10000), ring = Math.floor((id % 10000) / 100), k = id % 100, s = stages[si]!;
    const y0 = s.y0 + (ring * (s.y1 - s.y0)) / s.rings, y1 = y0 + (s.y1 - s.y0) / s.rings, mid = (joint(si, ring, 0, k) + joint(si, ring, 0, k + 1) + joint(si, ring, 1, k) + joint(si, ring, 1, k + 1)) / 4;
    const way: [number, number, number] = [Math.cos(mid), 0, Math.sin(mid)];
    const ink = 1 + (hashCombine(seed, id) % 60000);
    const soup = new Soup();
    const put = (p: Poly): void => soup.add({ v: p.v, pattern: p.pattern | AIRBORNE, ink: p.ink });
    // The wall proper: what faces out, and is more than a trimming.
    const wall = s.wall > 0 ? polys.filter((p) => {
      const nn = normalOf(p), c = centroid(p), r = Math.hypot(c[0], c[2]);
      return Math.abs(nn[1]) < 0.35 && r > s.r * 0.6 && r < s.r * 1.12 && (nn[0] * c[0] + nn[2] * c[2]) / r > 0.6 && area(p) > 0.12;
    }) : [];
    for (const p of polys) put(p);
    yield;
    if (wall.length) {
      // (Closed only where it was cut: a window's own edge has its reveal already.)
      const cutHere = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => {
        const y = (a[1]! + b[1]!) / 2, f = (y - s.y0) / tall(s);
        if (Math.abs(a[1]! - b[1]!) < 1e-3) return Math.abs(f - Math.round(f)) < 0.02;
        const an = Math.atan2((a[2]! + b[2]!) / 2, (a[0]! + b[0]!) / 2), c = courseAt(si, y) % COURSES;
        return [k, k + 1].some((q) => Math.abs(Math.sin(an - joint(si, ring, c, q))) < 0.01);
      };
      for (const p of solidWall(wall, axis, s.wall, colors, ink, (a, b) => !cutHere(a, b))) put(p);
      yield;
    }
    for (const p of polys) if ((s.wall === 0 || Math.abs(normalOf(p)[1]) >= 0.35) && area(p) > 0.3) put({ ...backOf(p, 0.16, colors.inside, ink), pattern: PATTERN.none });
    // Its wedge of floor: seen in the stump, and what a falling stage shows from under.
    if (s.wall > 0 && y1 - y0 > 1) {
      const a0 = mid - Math.PI / s.round, a1 = mid + Math.PI / s.round, R = s.r - s.wall, am = mid, t = Math.min(0.5, s.r * 0.06), y = y0 + 0.02;
      const at = (a: number, r: number, h: number): [number, number, number] => [Math.cos(a) * r, h, Math.sin(a) * r];
      const top = [at(a1, R, y + t), at(am, R, y + t), at(a0, R, y + t), at(a0, R * 0.12, y + t), at(a1, R * 0.12, y + t)];
      put({ v: top.map((v) => vert(v, [0, 1, 0], floor)), pattern: PATTERN.planks, ink });
      put({ v: [...top].reverse().map(([x, , z]) => vert([x, y, z], [0, -1, 0], edge)), pattern: PATTERN.none, ink });
    }
    yield;
    const m = soup.build(), p = m.position;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3]!, p[i]!);
      hi[i % 3] = Math.max(hi[i % 3]!, p[i]!);
    }
    const from: [number, number, number] = [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2];
    // (Drawn about its own middle.)
    for (let i = 0; i < p.length; i++) p[i] = (p[i]! - from[i % 3]!) * scale;
    out.push({ stage: si, from: [from[0] * scale, from[1] * scale, from[2] * scale], half: (Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) / 2) * scale, thin: Math.max(0.25, s.wall) * scale, out: way, mesh: m });
  }
  return out;
}
