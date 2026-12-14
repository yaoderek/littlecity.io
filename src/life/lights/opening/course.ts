// Her course through the storm (Home 04b): over the real water, from the open sea to where the wreck lies. Pure. Owner: Home.
//
// The wreck lies where the world laid it (often up a narrow water), so her way in is found, not drawn: the
// cheapest way over water columns from the water beside the wreck out to open sea, keeping off the land where
// there is room, smoothed, and its last stretch run up onto the strand where the wreck's middle is.

export interface CoursePoint {
  x: number;
  z: number;
  /** Her heading there (radians, 0 along +z, as every yaw of the town's). */
  yaw: number;
}

export interface Course {
  /** Columns from her first place to the wreck. */
  readonly length: number;
  /** Columns along it she is still afloat: the water's edge, where she strikes (the rest is the strand, up to where the wreck lies). */
  readonly afloat: number;
  /** Where she is `s` columns along (clamped to its ends). */
  at(s: number): CoursePoint;
  /** The line itself, sea to strand. */
  readonly points: readonly { x: number; z: number }[];
}

/** She is seen for this many columns of water. */
export const COURSE_LENGTH = 21;
/** Columns round the wreck searched for her way. */
const R = 36;
/** The open sea begins this far from the wreck, where the land is this many columns off. */
const OUT = 19, OPEN = 3;

/**
 * Her course to `wreck` (the wreck's middle, world columns). `land(cx, cz)` is true where a column is land
 * (or outside the world). Never null: with no water near, a short straight run from the wreck's stern.
 */
export function stormCourse(land: (cx: number, cz: number) => boolean, wreck: { x: number; z: number; yaw: number }, length = COURSE_LENGTH): Course {
  const N = 2 * R + 1, ox = Math.floor(wreck.x) - R, oz = Math.floor(wreck.z) - R;
  const solid = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) solid[j * N + i] = land(ox + i, oz + j) ? 1 : 0;
  // How far each water column is from land (capped): she keeps to the middle of a water.
  const CAP = 5;
  const off = new Uint8Array(N * N).fill(CAP);
  let ring: number[] = [];
  for (let c = 0; c < N * N; c++) if (solid[c]) {
    off[c] = 0;
    ring.push(c);
  }
  for (let d = 1; d < CAP && ring.length; d++) {
    const next: number[] = [];
    for (const c of ring) {
      const i = c % N, j = (c - i) / N;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const n = b * N + a;
        if (off[n]! > d) {
          off[n] = d;
          next.push(n);
        }
      }
    }
    ring = next;
  }
  const far = (c: number): number => Math.hypot((c % N) + ox + 0.5 - wreck.x, Math.floor(c / N) + oz + 0.5 - wreck.z);
  // The water beside the wreck.
  let start = -1, near = Infinity;
  for (let c = 0; c < N * N; c++) {
    if (solid[c]) continue;
    const d = far(c);
    if (d < near) {
      near = d;
      start = c;
    }
  }
  const line: { x: number; z: number }[] = [];
  if (start >= 0 && near < 8) {
    // The cheapest way out (a small heap; the window is 73 columns square).
    const cost = new Float32Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1);
    const heap: number[] = [start];
    cost[start] = 0;
    const up = (k: number): void => {
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (cost[heap[p]!]! <= cost[heap[k]!]!) break;
        [heap[p], heap[k]] = [heap[k]!, heap[p]!];
        k = p;
      }
    };
    const down = (): void => {
      let k = 0;
      for (;;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < heap.length && cost[heap[l]!]! < cost[heap[m]!]!) m = l;
        if (r < heap.length && cost[heap[r]!]! < cost[heap[m]!]!) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k]!, heap[m]!];
        k = m;
      }
    };
    const done = new Uint8Array(N * N);
    let goal = -1, best = start;
    while (heap.length) {
      const c = heap[0]!;
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        down();
      }
      if (done[c]) continue;
      done[c] = 1;
      if (far(c) > far(best)) best = c;
      if (far(c) >= OUT && off[c]! >= OPEN) {
        goal = c;
        break;
      }
      const i = c % N, j = (c - i) / N;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const n = b * N + a;
        if (solid[n] || done[n]) continue;
        // Never between two corners of land.
        if (di && dj && (solid[j * N + a] || solid[b * N + i])) continue;
        const o = off[n]!;
        const step = Math.hypot(di, dj) * (1 + 3 / (o * o));
        if (cost[c]! + step < cost[n]!) {
          cost[n] = cost[c]! + step;
          from[n] = c;
          heap.push(n);
          up(heap.length - 1);
        }
      }
    }
    for (let c = goal >= 0 ? goal : best; c >= 0; c = from[c]!) line.push({ x: (c % N) + ox + 0.5, z: Math.floor(c / N) + oz + 0.5 });
  }
  if (line.length < 2) {
    // No water found: from astern of where she lies.
    line.length = 0;
    line.push({ x: wreck.x - Math.sin(wreck.yaw) * length, z: wreck.z - Math.cos(wreck.yaw) * length });
  }
  line.push({ x: wreck.x, z: wreck.z });
  // Smoothed: a boat's line, not a staircase of columns. The ends stay.
  let pts = line;
  for (let pass = 0; pass < 4; pass++) {
    pts = pts.map((p, k) => {
      const a = pts[k - 1], b = pts[k + 1];
      return a && b ? { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 } : p;
    });
  }
  // By length, and only its last stretch.
  let run: number[] = [0];
  for (let k = 1; k < pts.length; k++) run.push(run[k - 1]! + Math.hypot(pts[k]!.x - pts[k - 1]!.x, pts[k]!.z - pts[k - 1]!.z));
  const whole = run[run.length - 1]!;
  const skip = Math.max(0, whole - length);
  const spot = (s: number): { x: number; z: number } => {
    const d = Math.min(whole, Math.max(0, s));
    let k = 1;
    while (k < run.length - 1 && run[k]! < d) k++;
    const a = pts[k - 1]!, b = pts[k]!, span = run[k]! - run[k - 1]! || 1, u = (d - run[k - 1]!) / span;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
  };
  if (skip > 0) {
    const first = spot(skip);
    const keep = pts.filter((_, k) => run[k]! > skip);
    pts = [first, ...keep];
    run = [0];
    for (let k = 1; k < pts.length; k++) run.push(run[k - 1]! + Math.hypot(pts[k]!.x - pts[k - 1]!.x, pts[k]!.z - pts[k - 1]!.z));
  }
  const total = run[run.length - 1]!;
  const on = (s: number): { x: number; z: number } => {
    const d = Math.min(total, Math.max(0, s));
    let k = 1;
    while (k < run.length - 1 && run[k]! < d) k++;
    const a = pts[k - 1]!, b = pts[k]!, span = run[k]! - run[k - 1]! || 1, u = (d - run[k - 1]!) / span;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
  };
  // The water's edge: the last of her course with water under her, less half her own length.
  let edge = total;
  while (edge > 0 && land(Math.floor(on(edge).x), Math.floor(on(edge).z))) edge -= 0.1;
  return {
    length: total,
    // (No water at all: she comes the whole way as she can.)
    afloat: edge <= 0 ? total : Math.max(0, edge - 0.4),
    points: pts,
    at(s) {
      const d = Math.min(total, Math.max(0, s));
      const p = on(d), a = on(Math.max(0, d - 0.8)), b = on(Math.min(total, d + 0.8));
      return { x: p.x, z: p.z, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    },
  };
}

/** Half her hull's length, middle to stem (columns: the fishing boat's 1.1 at the wreck's scale of 2.9, and a hair). */
export const BOW_REACH = 1.65;

/**
 * Columns along `course` her middle is, `sail` of the way through her run in and `struck` of the way through
 * being thrown up the strand (both 0 to 1). Home 05e: afloat, her middle keeps her bow's length short of the
 * water's edge, so her stem is never on the sand before she strikes; the strike throws her the rest.
 */
export function hullAlong(course: Course, sail: number, struck: number): number {
  const reach = Math.max(0, course.afloat - BOW_REACH);
  // (Thrown: fast at first, then settling.)
  const k = 1 - (1 - struck) * (1 - struck);
  return reach * sail + (course.length - reach) * k;
}
