// (Sea 21) One way alongside any pier, pure. Owner: Voyage (./voyage.ts `comeAlongside` runs it).
//
// Asked for a pier (its columns), she is laid beside it:
//
//   the place    beside one of its columns' open sides (water there), along the pier, a hand's width off, her whole
//                hull clear of land, docks and every other hull; the place where most of the pier runs along her side
//                first, then the nearest by water (`placesBy`)
//   the way      over the water (the sea's own path search, `seaPath`, as "Sail there" and the launch use it) from
//                where she lies to a point abreast of the place, out from the pier; round its corners if the open side
//                is the far one (`wayAlongside`)
//   coming in    at a walking pace along that way, her bow along it and round to the pier's line over the last
//                columns, then in sideways from abreast to the place (`stepAlongside`). A step that would lay her
//                deeper in what is solid or in another hull is tried holding her heading, then turning where she is;
//                held up too long, she cannot, and says so
//
// No clock and no chance: time comes in through `stepAlongside(…, dt)`.

import { distanceToLand, seaPath } from '@/world/big/finds';
import { depthIn, SOLID_TOL } from './solid';
import { deepestIn, directionOf, headingOf, turnFrom, type HullBox, type Solid } from './sailing';

/** Water between her side and the pier lying alongside (columns): a hand's width. */
export const HAND = 0.06;
/** Columns a second along the way: a walking pace. */
export const PACE = 1.3;
/** Columns a second the last move in, sideways. */
export const SIDE_PACE = 0.5;
/** Degrees a second her bow comes round, at most. */
export const TURN = 60;
/** How far out from the place she may come abreast of it before the move in (columns, nearest first). */
const ABREAST = [1.1, 1.6, 2.2, 3];
/** (Sea 23) How far back along the pier's line she may line up to come in end on (columns, nearest first). */
const ALONG = [1.6, 2.2, 3, 4];
/** Seconds she may be held up (no step clear) before she cannot. */
const HELD = 1.5;
/** Places tried for a way over the water (the best by distance and how well they lie along the pier). */
const TRIED = 8;

export interface Pose {
  x: number;
  z: number;
  heading: number;
}

/** A column of a pier. */
export interface Cell {
  x: number;
  z: number;
}

/** Where she will lie, where she comes abreast of it, and the way there over the water (points, hers first). */
export interface Lie {
  place: Pose;
  abreast: Pose;
  way: { x: number; z: number }[];
}

/** The pier's columns along her side lying at `p` (how well she lies along it). */
function alongPier(p: Pose, long: number, beam: number, cells: ReadonlySet<string>): number {
  const [fx, fz] = directionOf(p.heading);
  // Her side toward the pier: the columns just past it, a step at a time along her length.
  let n = 0;
  for (const s of [-1, 1]) {
    let here = 0;
    for (let a = -long / 2 + 0.25; a <= long / 2 - 0.25 + 1e-9; a += 0.5) {
      const ox = p.x + fx * a - fz * s * (beam / 2 + HAND + 0.5), oz = p.z + fz * a + fx * s * (beam / 2 + HAND + 0.5);
      if (cells.has(`${Math.floor(ox)},${Math.floor(oz)}`)) here++;
    }
    n = Math.max(n, here);
  }
  return n;
}

/**
 * Every place she may lie alongside the pier: beside each column's open side, along it, a hand's width off, clear of
 * what is solid and of `others`; with how many steps of her length the pier runs along her side.
 */
export function placesBy(cells: readonly Cell[], size: readonly [long: number, beam: number], solid: Solid, others: readonly HullBox[] = []): { p: Pose; along: number }[] {
  const [long, beam] = size;
  const set = new Set(cells.map((c) => `${c.x},${c.z}`));
  const off = 0.5 + beam / 2 + HAND;
  const out: { p: Pose; along: number }[] = [];
  const seen = new Set<string>();
  const planks = others.map((o) => plankOf(o, solid)).filter((q): q is Plank => q !== null);
  for (const c of cells) {
    const cx = c.x + 0.5, cz = c.z + 0.5;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (solid(cx + dx, cz + dz)) continue;
      for (const slide of [0, 0.5, -0.5, 1, -1]) {
        const x = cx + dx * off - dz * slide, z = cz + dz * off + dx * slide;
        for (const heading of [headingOf(-dz, dx), headingOf(dz, -dx)]) {
          const k = `${x.toFixed(2)},${z.toFixed(2)},${Math.round(heading)}`;
          if (seen.has(k)) continue;
          seen.add(k);
          const box = { x, z, heading, long, beam };
          if (depthIn(solid, box) > SOLID_TOL || deepestIn(box, others) > 0) continue;
          // (Never where another ship's gangway comes ashore across her.)
          if (planks.some((q) => crosses(q, box))) continue;
          out.push({ p: { x, z, heading }, along: alongPier(box, long, beam, set) });
        }
      }
    }
  }
  return out;
}

/** A gangway's line: from a hull's middle to the nearest shore or dock column. */
type Plank = { ax: number; az: number; bx: number; bz: number };

/** Where another ship's gangway would go ashore: her middle to the nearest solid column within four; null: none near. */
function plankOf(o: HullBox, solid: Solid): Plank | null {
  let best: Plank | null = null, d = Infinity;
  for (let dz = -4; dz <= 4; dz++)
    for (let dx = -4; dx <= 4; dx++) {
      const bx = Math.floor(o.x) + dx + 0.5, bz = Math.floor(o.z) + dz + 0.5;
      const e = Math.hypot(bx - o.x, bz - o.z);
      if (e < d && solid(bx, bz)) {
        d = e;
        best = { ax: o.x, az: o.z, bx, bz };
      }
    }
  return best;
}

/** The gangway's line passes through her rectangle (a little widened). */
function crosses(q: Plank, box: HullBox): boolean {
  const [fx, fz] = directionOf(box.heading);
  const local = (x: number, z: number): [number, number] => [(x - box.x) * fx + (z - box.z) * fz, -(x - box.x) * fz + (z - box.z) * fx];
  const [u0, v0] = local(q.ax, q.az), [u1, v1] = local(q.bx, q.bz);
  const hu = box.long / 2 + 0.2, hv = box.beam / 2 + 0.2;
  // (Liang-Barsky: the part of the line inside the rectangle.)
  let t0 = 0, t1 = 1;
  for (const [p, r] of [[-(u1 - u0), u0 + hu], [u1 - u0, hu - u0], [-(v1 - v0), v0 + hv], [v1 - v0, hv - v0]] as const) {
    if (p === 0) {
      if (r < 0) return false;
      continue;
    }
    const t = r / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}

/** The rectangle lies clear at every quarter column from `a` to `b` (her heading held). */
function clearLine(a: Pose, b: Pose, long: number, beam: number, solid: Solid, others: readonly HullBox[]): boolean {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(d / 0.25));
  for (let k = 0; k <= n; k++) {
    const box = { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n, heading: b.heading, long, beam };
    if (depthIn(solid, box) > SOLID_TOL || deepestIn(box, others) > 0) return false;
  }
  return true;
}

/**
 * Her place alongside the pier and the way there from `her` over the water (`mask`: 1 solid, the world's columns,
 * `size` a side), or null: no place fits, or none can be reached.
 */
export function wayAlongside(cells: readonly Cell[], her: Pose, hull: readonly [long: number, beam: number], solid: Solid, mask: Uint8Array, size: number, others: readonly HullBox[] = []): Lie | null {
  const [long, beam] = hull;
  const places = placesBy(cells, hull, solid, others);
  if (!places.length) return null;
  const most = Math.max(...places.map((q) => q.along));
  // (Along the pier first: each half column of her length with no pier beside it counts as a column and more of way.)
  const short = (q: { along: number }): number => (most - q.along) * 1.2;
  const rank = (q: { p: Pose; along: number }): number => Math.hypot(q.p.x - her.x, q.p.z - her.z) + short(q);
  const tried = places.sort((a, b) => rank(a) - rank(b)).slice(0, TRIED);
  const over = seaOf(her, beam, mask, size, others);
  let best: { lie: Lie; cost: number } | null = null;
  for (const q of tried) {
    // Abreast of the place, out from the pier: her hull clear there and all the way in.
    const c = cells.find((k) => Math.abs(k.x + 0.5 - q.p.x) < 0.5 + beam / 2 + HAND + 1.01 && Math.abs(k.z + 0.5 - q.p.z) < 0.5 + beam / 2 + HAND + 1.01);
    const [fx, fz] = directionOf(q.p.heading);
    // (Out: across her, away from the pier column she lies by.)
    let ox = -fz, oz = fx;
    if (c && (q.p.x - (c.x + 0.5)) * ox + (q.p.z - (c.z + 0.5)) * oz < 0) [ox, oz] = [-ox, -oz];
    let abreast: Pose | null = null;
    for (const a of ABREAST) {
      const p = { x: q.p.x + ox * a, z: q.p.z + oz * a, heading: q.p.heading };
      if (clearLine(p, q.p, long, beam, solid, others)) {
        abreast = p;
        break;
      }
    }
    if (!abreast) continue;
    const w = over(abreast);
    if (!w) continue;
    const cost = w.cost + short(q);
    if (!best || cost < best.cost) best = { lie: { place: q.p, abreast, way: w.way }, cost };
  }
  return best?.lie ?? null;
}

/**
 * The way over the water from `her` to a point abreast (`over(abreast)`): the way and its cost (its length, and her
 * bow turned about at the end), or null: none. Another hull's columns, with room for her half beam round them, are
 * gone round where the water allows.
 */
function seaOf(her: Pose, beam: number, mask: Uint8Array, size: number, others: readonly HullBox[]): (abreast: Pose) => { way: { x: number; z: number }[]; cost: number } | null {
  const dl = distanceToLand(mask, size, 4);
  const cell = (x: number, z: number): number => Math.floor(x) + Math.floor(z) * size;
  const from = cell(her.x, her.z);
  const hulled = new Set<number>();
  for (const o of others) {
    const r = Math.hypot(o.long, o.beam) / 2 + beam / 2 + 0.3;
    const [fx, fz] = directionOf(o.heading);
    for (let z = Math.floor(o.z - r); z <= Math.floor(o.z + r); z++)
      for (let x = Math.floor(o.x - r); x <= Math.floor(o.x + r); x++) {
        const dx = x + 0.5 - o.x, dz = z + 0.5 - o.z;
        if (Math.abs(dx * fx + dz * fz) <= o.long / 2 + beam / 2 + 0.3 && Math.abs(-dx * fz + dz * fx) <= o.beam / 2 + beam / 2 + 0.3) hulled.add(cell(x + 0.5, z + 0.5));
      }
  }
  return (abreast) => {
    const goal = cell(abreast.x, abreast.z);
    let way: { x: number; z: number }[] | null = null;
    if (from === goal || Math.hypot(abreast.x - her.x, abreast.z - her.z) < 1.5) way = [{ x: her.x, z: her.z }, { x: abreast.x, z: abreast.z }];
    else
      for (const [clear, round] of [[2, true], [1, true], [1, false]] as const) {
        const p = seaPath(size, dl, (i) => (dl[i]! >= clear && !(round && hulled.has(i))) || i === from || i === goal, from, (i) => i === goal);
        if (!p) continue;
        way = [{ x: her.x, z: her.z }];
        for (let k = 2; k < p.length - 2; k += 2) way.push({ x: (p[k]! % size) + 0.5, z: Math.floor(p[k]! / size) + 0.5 });
        way.push({ x: abreast.x, z: abreast.z });
        break;
      }
    if (!way) return null;
    let len = 0;
    for (let k = 1; k < way.length; k++) len += Math.hypot(way[k]!.x - way[k - 1]!.x, way[k]!.z - way[k - 1]!.z);
    // (And the way she comes in: her bow along the last of the way, not turned about at the pier.)
    const last = way[way.length - 2]!, come = headingOf(abreast.x - last.x, abreast.z - last.z);
    return { way, cost: len + (Math.abs(turnFrom(come, abreast.heading)) / 90) * 2.5 };
  };
}

/**
 * (Sea 16h) The way in to one place she lies at (her berth): abreast of it on whichever side is clear, then sideways
 * in, as she comes alongside a pier. Null: no side clear, or no way there over the water.
 */
export function wayInTo(place: Pose, her: Pose, hull: readonly [long: number, beam: number], solid: Solid, mask: Uint8Array, size: number, others: readonly HullBox[] = []): Lie | null {
  const [long, beam] = hull;
  const [fx, fz] = directionOf(place.heading);
  const over = seaOf(her, beam, mask, size, others);
  let best: { lie: Lie; cost: number } | null = null;
  for (const side of [1, -1]) {
    const ox = -fz * side, oz = fx * side;
    for (const a of ABREAST) {
      const abreast = { x: place.x + ox * a, z: place.z + oz * a, heading: place.heading };
      if (!clearLine(abreast, place, long, beam, solid, others)) continue;
      const w = over(abreast);
      if (w && (!best || w.cost < best.cost)) best = { lie: { place, abreast, way: w.way }, cost: w.cost };
      break;
    }
  }
  // (Sea 23) No room abreast (a pier down a narrow creek, the bank a beam off her other side): she comes in along
  // the pier's line instead, bow first from either end, and lies there whichever way her bow came.
  for (const turn of best ? [] : [0, 180]) {
    const heading = (place.heading + turn) % 360;
    const [gx, gz] = directionOf(heading);
    const at = { ...place, heading };
    for (const a of ALONG) {
      const abreast = { x: place.x - gx * a, z: place.z - gz * a, heading };
      if (!clearLine(abreast, at, long, beam, solid, others)) break;
      const w = over(abreast);
      if (!w) continue;
      if (!best || w.cost < best.cost) best = { lie: { place: at, abreast, way: w.way }, cost: w.cost };
      break;
    }
  }
  return best?.lie ?? null;
}

/** Coming alongside, step by step (`stepAlongside`). */
export interface Coming {
  lie: Lie;
  /** Lengths along the way to each point. */
  lens: number[];
  /** How far along the way she is (columns). */
  s: number;
  phase: 'way' | 'in' | 'work';
  /** Worked round (held up on the way): the poses she goes through, one at a time, to lie abreast (`workRound`). */
  work?: Pose[];
  /** The way round has been looked for once. */
  worked?: boolean;
  /** The move in: from where she was abreast, how far in (0 to 1). */
  from: Pose | null;
  u: number;
  /** Seconds held up with no step clear. */
  held: number;
}

export function comingOf(lie: Lie): Coming {
  const lens = [0];
  for (let k = 1; k < lie.way.length; k++) lens.push(lens[k - 1]! + Math.hypot(lie.way[k]!.x - lie.way[k - 1]!.x, lie.way[k]!.z - lie.way[k - 1]!.z));
  return { lie, lens, s: 0, phase: 'way', from: null, u: 0, held: 0 };
}

/** The point `s` columns along a way. */
function pointAt(way: readonly { x: number; z: number }[], lens: readonly number[], s: number): { x: number; z: number } {
  let k = 1;
  while (k < lens.length - 1 && lens[k]! < s) k++;
  const a = way[k - 1]!, b = way[k] ?? a;
  const u = Math.max(0, Math.min(1, (s - lens[k - 1]!) / (lens[k]! - lens[k - 1]! || 1)));
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
}

/**
 * A frame of coming alongside: `boat` moved along the way (its x, z, heading and speed written). 'going', 'done' (she
 * lies alongside, still) or 'cannot' (held up: she lies where she got to).
 */
export function stepAlongside(c: Coming, boat: Pose & { speed: number }, hull: readonly [long: number, beam: number], solid: Solid, others: readonly HullBox[], dt: number): 'going' | 'done' | 'cannot' {
  const [long, beam] = hull;
  const deep = (q: Pose): number => Math.max(depthIn(solid, { ...q, long, beam }), deepestIn({ ...q, long, beam }, others));
  const now = deep(boat);
  const ok = (q: Pose): boolean => deep(q) <= Math.max(SOLID_TOL, now) + 1e-9;
  const turnTo = (from: number, to: number): number => {
    const d = turnFrom(from, to);
    return (((from + Math.sign(d) * Math.min(Math.abs(d), TURN * dt)) % 360) + 360) % 360;
  };
  const { lie, lens } = c;
  const len = lens[lens.length - 1]!;
  let want: Pose;
  if (c.phase === 'way') {
    const left = len - c.s;
    // Her bow along the way (a point a little ahead), round to the pier's line over the last columns.
    const ahead = pointAt(lie.way, lens, c.s + 1.5);
    const aim = left < 2 || Math.hypot(ahead.x - boat.x, ahead.z - boat.z) < 0.3 ? lie.place.heading : headingOf(ahead.x - boat.x, ahead.z - boat.z);
    const heading = turnTo(boat.heading, aim);
    // Eased off and on; she makes little way while her bow is far off it.
    const off = Math.abs(turnFrom(heading, aim));
    const pace = PACE * Math.max(0.25, Math.min(1, (c.s + 0.5) / 2, (left + 0.3) / 2)) * Math.max(0, 1 - off / 75);
    const s = Math.min(len, c.s + pace * dt);
    want = { ...pointAt(lie.way, lens, s), heading };
    // (Her bow held from coming round where she is: a little way on along it as she is, and round again from there.)
    const creep = { ...pointAt(lie.way, lens, Math.min(len, c.s + PACE * 0.3 * dt)), heading: boat.heading };
    const step = [want, { x: want.x, z: want.z, heading: boat.heading }, { x: boat.x, z: boat.z, heading }, creep].find(ok);
    if (step) {
      boat.speed = Math.hypot(step.x - boat.x, step.z - boat.z) / Math.max(dt, 1e-6);
      [boat.x, boat.z, boat.heading] = [step.x, step.z, step.heading];
      // (Held up only while she makes no way along it: turning where she is, the way blocked.)
      const on = step === creep ? Math.min(len, c.s + PACE * 0.3 * dt) : step.x === want.x && step.z === want.z ? s : c.s;
      c.held = step === want || on > c.s ? 0 : c.held + dt;
      c.s = on;
    } else c.held += dt;
    if (c.s >= len - 1e-6 && Math.abs(turnFrom(boat.heading, lie.place.heading)) < 0.5) {
      boat.heading = lie.place.heading;
      c.phase = 'in';
      c.from = { x: boat.x, z: boat.z, heading: boat.heading };
      c.held = 0;
    }
  } else if (c.phase === 'work') {
    stepWork(c, boat, dt);
    return 'going';
  } else {
    const from = c.from!;
    const d = Math.hypot(lie.place.x - from.x, lie.place.z - from.z) || 1e-6;
    const u = Math.min(1, c.u + (SIDE_PACE * dt) / d);
    const e = u * u * (3 - 2 * u);
    want = { x: from.x + (lie.place.x - from.x) * e, z: from.z + (lie.place.z - from.z) * e, heading: lie.place.heading };
    if (ok(want)) {
      boat.speed = Math.hypot(want.x - boat.x, want.z - boat.z) / Math.max(dt, 1e-6);
      [boat.x, boat.z, boat.heading] = [want.x, want.z, want.heading];
      c.u = u;
      c.held = 0;
    } else c.held += dt;
    if (c.u >= 1) {
      boat.speed = 0;
      return 'done';
    }
  }
  if (c.held > HELD) {
    // Held up (a narrow creek, her bow the wrong way at the pier): back out, turn where there is room, and come in.
    const round = c.worked ? null : workRound(boat, lie.place, long, beam, ok, solid, others);
    c.worked = true;
    if (!round) {
      boat.speed = 0;
      return 'cannot';
    }
    c.work = round.poses;
    lie.place = { ...lie.place, heading: round.heading };
    c.phase = 'work';
    c.held = 0;
  }
  return 'going';
}

/** A frame along the worked-round poses (`c.work`): bow round first, then a little way on or astern. */
function stepWork(c: Coming, boat: Pose & { speed: number }, dt: number): void {
  const next = c.work![0];
  if (!next) {
    c.phase = 'in';
    c.from = { x: boat.x, z: boat.z, heading: boat.heading };
    c.u = 0;
    boat.speed = 0;
    return;
  }
  const d = turnFrom(boat.heading, next.heading);
  if (Math.abs(d) > 1e-6) {
    boat.heading = (((boat.heading + Math.sign(d) * Math.min(Math.abs(d), TURN * dt)) % 360) + 360) % 360;
    boat.speed = 0;
  } else {
    const far = Math.hypot(next.x - boat.x, next.z - boat.z);
    const go = Math.min(far, PACE * 0.6 * dt);
    if (far > 1e-6) [boat.x, boat.z] = [boat.x + ((next.x - boat.x) * go) / far, boat.z + ((next.z - boat.z) * go) / far];
    boat.speed = go / Math.max(dt, 1e-6);
  }
  if (Math.abs(turnFrom(boat.heading, next.heading)) < 1e-6 && Math.hypot(next.x - boat.x, next.z - boat.z) < 1e-6) {
    boat.heading = next.heading;
    c.work!.shift();
  }
}

const WORK_STEP = 0.5;
const WORK_TURN = 15;
const WORK_MOST = 40000;

/**
 * The way round when the way in is held up: half columns on or astern and turns of 15° where she lies, from `boat`
 * to a pose with her bow along the pier (either way, her hull the same both ways) and a clear line in to `place`.
 * Null if there is none near.
 */
function workRound(boat: Pose, place: Pose, long: number, beam: number, ok: (q: Pose) => boolean, solid: Solid, others: readonly HullBox[]): { poses: Pose[]; heading: number } | null {
  const pad = 6;
  const [x0, x1] = [Math.min(boat.x, place.x) - pad, Math.max(boat.x, place.x) + pad];
  const [z0, z1] = [Math.min(boat.z, place.z) - pad, Math.max(boat.z, place.z) + pad];
  const headingAt = (k: number): number => (((boat.heading + k * WORK_TURN) % 360) + 360) % 360;
  const key = (x: number, z: number, k: number): string => `${Math.round(x * 4)},${Math.round(z * 4)},${k}`;
  interface Node { x: number; z: number; k: number; cost: number; back: Node | null; turned?: number }
  const heap: Node[] = [];
  const push = (n: Node): void => {
    heap.push(n);
    for (let i = heap.length - 1; i > 0; ) {
      const j = (i - 1) >> 1;
      if (heap[j]!.cost <= heap[i]!.cost) break;
      [heap[i], heap[j]] = [heap[j]!, heap[i]!];
      i = j;
    }
  };
  const pop = (): Node => {
    const top = heap[0]!, last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l]!.cost < heap[m]!.cost) m = l;
        if (r < heap.length && heap[r]!.cost < heap[m]!.cost) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m]!, heap[i]!];
        i = m;
      }
    }
    return top;
  };
  // (Lying there, her bow round to the pier's line either way, and in clear from there.)
  const inFrom = (n: Node): number | null => {
    if (Math.hypot(place.x - n.x, place.z - n.z) > 2.5) return null;
    const h = headingAt(n.k);
    const to = [place.heading, (place.heading + 180) % 360].sort((a, b) => Math.abs(turnFrom(h, a)) - Math.abs(turnFrom(h, b)))[0]!;
    const d = turnFrom(h, to);
    if (Math.abs(d) > WORK_TURN / 2 + 1e-6) return null;
    for (let a = 5; a < Math.abs(d); a += 5) if (!ok({ x: n.x, z: n.z, heading: h + Math.sign(d) * a })) return null;
    const at = { x: n.x, z: n.z, heading: to };
    return ok(at) && clearLine(at, { ...place, heading: to }, long, beam, solid, others) ? to : null;
  };
  const seen = new Map<string, number>();
  push({ x: boat.x, z: boat.z, k: 0, cost: 0, back: null });
  seen.set(key(boat.x, boat.z, 0), 0);
  for (let n = 0; heap.length && n < WORK_MOST; n++) {
    const at = pop();
    if ((seen.get(key(at.x, at.z, at.k)) ?? Infinity) < at.cost) continue;
    const to = inFrom(at);
    if (to !== null) {
      const poses: Pose[] = [];
      for (let q: Node | null = at; q; q = q.back) poses.unshift({ x: q.x, z: q.z, heading: headingAt(q.k) });
      poses.shift();
      poses.push({ x: at.x, z: at.z, heading: to });
      return { poses, heading: to };
    }
    const h = headingAt(at.k);
    const [fx, fz] = directionOf(h);
    const moves: { x: number; z: number; k: number; cost: number; sweep: Pose[] }[] = [];
    for (const [sign, cost] of [[1, WORK_STEP], [-1, WORK_STEP * 1.5]] as const) {
      const x = at.x + fx * WORK_STEP * sign, z = at.z + fz * WORK_STEP * sign;
      moves.push({ x, z, k: at.k, cost, sweep: [{ x: (at.x + x) / 2, z: (at.z + z) / 2, heading: h }, { x, z, heading: h }] });
    }
    for (const t of [1, -1]) {
      const k = (((at.k + t) % (360 / WORK_TURN)) + 360 / WORK_TURN) % (360 / WORK_TURN);
      const sweep: Pose[] = [];
      for (let a = 5; a <= WORK_TURN; a += 5) sweep.push({ x: at.x, z: at.z, heading: h + t * a });
      moves.push({ x: at.x, z: at.z, k, cost: 0.3, sweep });
    }
    for (const m of moves) {
      if (m.x < x0 || m.x > x1 || m.z < z0 || m.z > z1) continue;
      const cost = at.cost + m.cost, id = key(m.x, m.z, m.k);
      if ((seen.get(id) ?? Infinity) <= cost) continue;
      if (!m.sweep.every(ok)) continue;
      seen.set(id, cost);
      push({ x: m.x, z: m.z, k: m.k, cost, back: at });
    }
  }
  return null;
}
