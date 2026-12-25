// How a tower comes down (Fighting 38). Owner: Lighthouses. Pure: seconds and world units, no drawing.
//
//   the hit    the stones near it burst out the way the blast throws them; what is under stays, its rim broken in steps
//   the lean   what stood over it has nothing under one side: it goes over the way the missile flew, a weight on a hinge at
//              the far edge of the break, so it starts slowly and ends fast, and the taller the slower (`LEAN`)
//   it breaks  at its stages, the top ones first: each piece goes on with the way and the turn it had
//   it lands   where a stone strikes, it comes loose, and the break runs up through the rest; stones bounce, tumble and
//              lie flat on the land, or go under with a splash
//   it rises   long after: every stone from where it lies back to its place, from the foot up (`riseAt`)

import { rand } from '@/core/rand';
import { about, between, multiplyRot, NO_TURN, partTurn, turned, type Rot } from '@/gen/damage/turn';
import type { Stage, Stone } from './cut';

const G = 9.5;
/** Seconds it stands cracked before it goes; how far over and how fast it starts (radians, a second); it leaves its hinge at `free`. */
export const LEAN = { crack: 0.55, start: 0.05, speed: 0.045, free: 1.02 } as const;
/** The first joint to give goes at this lean, each under it so much later (radians). */
const JOINT = { first: 0.3, each: 0.13 } as const;
/** How fast the break runs through what has struck (world units a second). */
const RUN = 26;
const STEP = 1 / 90;
/** It is all still by then, whatever happens (seconds). */
export const OVER = 16;

export interface FallWorld {
  /** The land's top at a point (world units), over the same middle as the stones; null: the sea. */
  ground(x: number, z: number): number | null;
  /** The sea's height there. */
  sea: number;
}
/** Something to see and hear: a stone or a stage strikes the land or the sea, or a joint gives. */
export interface FallEvent {
  kind: 'land' | 'sea' | 'joint';
  x: number;
  y: number;
  z: number;
  size: number;
}

type State = 'stands' | 'with' | 'loose' | 'lies' | 'gone';
interface Bit {
  state: State;
  body: Body | null;
  /** Its middle and its turn now. */
  at: [number, number, number];
  turn: Rot;
  v: [number, number, number];
  axis: [number, number, number];
  spin: number;
  /** In a body that has struck: when the break reaches it. */
  due: number;
  hops: number;
  /** Lying down: from this turn to that, since. */
  flat: Rot | null;
  since: number;
}
interface Body {
  bits: number[];
  /** It turns about `foot` (as it stood), which is `at` now, by `lean` toward the way it falls. */
  foot: [number, number, number];
  at: [number, number, number];
  v: [number, number, number];
  lean: number;
  w: number;
  hinged: boolean;
  /** How fast a lean grows on its own: 3 g / 2 L. */
  pull: number;
  joints: { y: number; at: number }[];
  struck: number | null;
}

export interface Fall {
  readonly t: number;
  /** Every stone lies, stands or is gone. */
  readonly still: boolean;
  /** The height it broke at, and the highest that stood over it. */
  readonly broke: number;
  readonly dir: readonly [number, number];
  /** The middle of what is still coming down (its own frame), or null. */
  middle(): [number, number, number] | null;
  step(dt: number, on: (e: FallEvent) => void): void;
  /** Stone `i` now, or null: under the sea. */
  pose(i: number): { at: readonly [number, number, number]; turn: Rot } | null;
  stands(i: number): boolean;
}

export interface Hit {
  /** Where, over the tower's own foot and middle. */
  x: number;
  y: number;
  z: number;
  /** The way it flew (level, a unit long). */
  dir: readonly [number, number];
  /** How far the stones burst. */
  reach: number;
}

export function fellTower(stones: readonly Stone[], stages: readonly Stage[], hit: Hit, world: FallWorld, seed: number): Fall {
  const [dx, dz] = hit.dir, top = stages[stages.length - 1]!.y1, foot = stages[0]!.y0;
  const axis: [number, number, number] = [dz, 0, -dx];
  const stage = stages.find((s) => hit.y < s.y1) ?? stages[stages.length - 1]!;
  /** Hit at the foot, all of it goes but its lowest stones. */
  const broke = Math.max(foot + (stages[0]!.y1 - foot) * 0.45, Math.min(hit.y, top - 1));
  const R = stage.r;
  const bits: Bit[] = stones.map((s, i) => {
    const d = Math.hypot(s.from[0] - hit.x, s.from[1] - hit.y, s.from[2] - hit.z);
    const side = (s.from[0] * dx + s.from[2] * dz) / Math.max(1, R);
    // (The rim: highest on the far side, where it hinged.)
    const rim = broke + (side > 0 ? 1.4 : 2.4) * side * Math.min(1, R / 6) + (rand(seed, 'rim', i) - 0.5) * 2.6;
    const state: State = d < hit.reach ? 'loose' : s.from[1] <= rim ? 'stands' : 'with';
    const b: Bit = { state, body: null, at: [...s.from], turn: NO_TURN, v: [0, 0, 0], axis: [1, 0, 0], spin: 0, due: Infinity, hops: 0, flat: null, since: 0 };
    if (state === 'loose') {
      // Thrown out from the hit, most of them back the way it came and to the sides.
      const k = 1 - d / hit.reach, out = 7 + 13 * k * (0.6 + 0.8 * rand(seed, 'out', i)), l = Math.max(0.5, d);
      b.v = [((s.from[0] - hit.x) / l) * out - dx * 5 + s.out[0] * 5, 3 + 9 * rand(seed, 'up', i), ((s.from[2] - hit.z) / l) * out - dz * 5 + s.out[2] * 5];
      tumble(b, i, seed);
    }
    return b;
  });
  let bodies: Body[] = [];
  const over = bits.flatMap((b, i) => (b.state === 'with' ? [i] : []));
  let mark = 0;
  if (over.length) {
    const high = Math.max(...over.map((i) => stones[i]!.from[1] + stones[i]!.half)), L = Math.max(3, high - broke), e = R * 0.8;
    const joints: Body['joints'] = [];
    // The joints of the stages over the break; a long stage has one in its middle too.
    const ys = stages.flatMap((s) => (s.y1 - s.y0 > 12 ? [s.y0, (s.y0 + s.y1) / 2] : [s.y0])).filter((y) => y > broke + 4 && y < high - 4).sort((a, b) => b - a);
    ys.forEach((y, k) => joints.push({ y, at: JOINT.first + JOINT.each * k + 0.06 * rand(seed, 'joint', k) }));
    const f: [number, number, number] = [dx * e, broke, dz * e];
    const body: Body = { bits: over, foot: f, at: [...f], v: [0, 0, 0], lean: 0, w: 0, hinged: true, pull: (1.5 * G) / L, joints, struck: null };
    for (const i of over) bits[i]!.body = body;
    bodies.push(body);
  }
  let t = 0, spare = 0;

  function tumble(b: Bit, i: number, s: number): void {
    const a = rand(s, 'axis', i) * Math.PI * 2, l = Math.hypot(b.v[0], b.v[2]) || 1;
    // (Rolling the way it goes, more or less.)
    const x = b.v[2] / l + Math.cos(a) * 0.5, y = 0.3 * Math.sin(a * 3), z = -b.v[0] / l + Math.sin(a) * 0.5, n = Math.hypot(x, y, z) || 1;
    b.axis = [x / n, y / n, z / n];
    b.spin = Math.min(4.5, 0.9 + (2.2 * Math.hypot(...b.v)) / Math.max(2, stones[i]!.half * 2.6)) * (0.6 + 0.8 * rand(s, 'spin', i));
  }
  const turnOf = (b: Body): Rot => about(axis, b.lean + (b.hinged && t < LEAN.crack ? Math.sin(t * 60) * 0.0035 : 0));
  const placeIn = (b: Body, r: Rot, p: readonly number[]): [number, number, number] => {
    const q = turned(r, [p[0]! - b.foot[0], p[1]! - b.foot[1], p[2]! - b.foot[2]]);
    return [b.at[0] + q[0], b.at[1] + q[1], b.at[2] + q[2]];
  };
  /** The speed of a point (now at `p`) of a body. */
  const speedAt = (b: Body, p: readonly number[]): [number, number, number] => {
    const rx = p[0]! - b.at[0], ry = p[1]! - b.at[1], rz = p[2]! - b.at[2], w = b.w;
    return [b.v[0] + w * (axis[1] * rz - axis[2] * ry), b.v[1] + w * (axis[2] * rx - axis[0] * rz), b.v[2] + w * (axis[0] * ry - axis[1] * rx)];
  };
  /** Lets go of the hinge: from here it turns about its own middle. */
  const free = (b: Body): void => {
    let x = 0, y = 0, z = 0;
    for (const i of b.bits) {
      const f = stones[i]!.from;
      x += f[0];
      y += f[1];
      z += f[2];
    }
    const n = b.bits.length || 1, c: [number, number, number] = [x / n, y / n, z / n], at = placeIn(b, turnOf(b), c), v = speedAt(b, at);
    Object.assign(b, { foot: c, at, v, hinged: false });
  };
  const breakOff = (b: Body, y: number, on: (e: FallEvent) => void): void => {
    const up = b.bits.filter((i) => stones[i]!.from[1] > y);
    if (!up.length || up.length === b.bits.length) return;
    const off: Body = { ...b, bits: up, foot: [...b.foot], at: [...b.at], v: [...b.v], joints: b.joints.filter((j) => j.y > y) };
    b.bits = b.bits.filter((i) => stones[i]!.from[1] <= y);
    b.joints = b.joints.filter((j) => j.y < y);
    for (const i of up) bits[i]!.body = off;
    free(off);
    // (It lags: the part under it goes on faster, and they come apart.)
    off.w *= 0.72 + 0.12 * rand(seed, 'lag', Math.round(y));
    bodies.push(off);
    const p = placeIn(b, turnOf(b), [0, y, 0]);
    on({ kind: 'joint', x: p[0], y: p[1], z: p[2], size: R });
  };
  const loosen = (i: number, b: Body, share: number): void => {
    const q = bits[i]!;
    q.v = speedAt(b, q.at).map((v, k) => v * share + (rand(seed, 'jit', i, k) - 0.5) * 3) as [number, number, number];
    q.state = 'loose';
    q.body = null;
    tumble(q, i, seed);
  };
  const strike = (i: number, on: (e: FallEvent) => void): 'none' | 'land' | 'sea' => {
    const q = bits[i]!, s = stones[i]!, g = world.ground(q.at[0], q.at[2]);
    if (g === null) {
      if (q.at[1] > world.sea) return 'none';
      on({ kind: 'sea', x: q.at[0], y: world.sea, z: q.at[2], size: s.half });
      return 'sea';
    }
    return q.at[1] - s.half * 0.45 > g ? 'none' : 'land';
  };
  const tick = (dt: number, on: (e: FallEvent) => void): void => {
    t += dt;
    for (const b of [...bodies]) {
      if (b.hinged) {
        if (t < LEAN.crack) {
          b.lean = 0;
        } else {
          if (b.lean === 0) [b.lean, b.w] = [LEAN.start * 0.2, LEAN.speed];
          b.w += b.pull * Math.sin(b.lean + LEAN.start) * dt;
          b.lean += b.w * dt;
        }
        if (b.lean > LEAN.free) free(b);
      } else {
        b.v[1] -= G * dt;
        for (let k = 0; k < 3; k++) b.at[k]! += b.v[k]! * dt;
        b.lean += b.w * dt;
      }
      const j = b.joints[0];
      if (j && b.lean > j.at) breakOff(b, j.y, on);
    }
    for (const b of bodies) {
      const r = turnOf(b);
      for (const i of b.bits) {
        const q = bits[i]!;
        q.at = placeIn(b, r, stones[i]!.from);
        q.turn = r;
      }
      let first: number[] | null = null;
      for (const i of b.bits) {
        const q = bits[i]!, hit = strike(i, on);
        if (hit === 'none') {
          if (t < q.due) continue;
          loosen(i, b, 0.7);
        } else {
          first ??= q.at;
          if (hit === 'land') on({ kind: 'land', x: q.at[0], y: q.at[1], z: q.at[2], size: stones[i]!.half });
          loosen(i, b, 0.6);
          if (hit === 'sea') sink(q);
        }
      }
      b.bits = b.bits.filter((i) => bits[i]!.body === b);
      // The break runs on through the rest from where it struck.
      if (first && b.struck === null) {
        b.struck = t;
        for (const i of b.bits) {
          const p = bits[i]!.at;
          bits[i]!.due = t + Math.hypot(p[0] - first[0]!, p[1] - first[1]!, p[2] - first[2]!) / RUN;
        }
      }
    }
    bodies = bodies.filter((b) => b.bits.length);
    bits.forEach((q, i) => {
      if (q.state === 'loose') fly(q, i, dt, on);
      else if (q.state === 'lies' && q.flat && t - q.since < 0.4) q.turn = partTurn(q.turn, q.flat, Math.min(1, dt * 14));
    });
  };
  const sink = (q: Bit): void => {
    q.hops = 9;
    q.v = [q.v[0] * 0.25, -3.4, q.v[2] * 0.25];
    q.spin *= 0.4;
  };
  const fly = (q: Bit, i: number, dt: number, on: (e: FallEvent) => void): void => {
    const s = stones[i]!;
    if (q.hops === 9) {
      // Going down under the sea.
      for (let k = 0; k < 3; k++) q.at[k]! += q.v[k]! * dt;
      q.turn = multiplyRot(about(q.axis, q.spin * dt), q.turn);
      if (q.at[1] < world.sea - s.half * 1.8) q.state = 'gone';
      return;
    }
    const was: [number, number, number] = [...q.at];
    q.v[1] -= G * dt;
    for (let k = 0; k < 3; k++) q.at[k]! += q.v[k]! * dt;
    q.turn = multiplyRot(about(q.axis, q.spin * dt), q.turn);
    const g = world.ground(q.at[0], q.at[2]);
    if (g === null) {
      if (strike(i, on) === 'sea') sink(q);
      return;
    }
    const low = q.at[1] - s.half * 0.42;
    if (low > g) return;
    // Into a terrace's side: thrown back off it.
    if (g - low > s.half * 0.9 + 0.6 && Math.hypot(q.v[0], q.v[2]) > 0.5) {
      const before = world.ground(was[0], was[2]);
      if (before !== null && before < g - 0.5) {
        q.at[0] = was[0];
        q.at[2] = was[2];
        q.v[0] *= -0.25;
        q.v[2] *= -0.25;
        return;
      }
    }
    if (q.hops === 0) on({ kind: 'land', x: q.at[0], y: g, z: q.at[2], size: s.half });
    q.hops++;
    if (q.hops > 3 || q.v[1] > -2.2) {
      // It lies down on its broad side.
      const n = turned(q.turn, s.out), l = between(n, [0, n[1] < 0 ? -1 : 1, 0]);
      q.state = 'lies';
      q.at[1] = g + s.thin * 0.35;
      q.flat = multiplyRot(l, q.turn);
      q.since = t;
      return;
    }
    q.at[1] = g + s.half * 0.42;
    q.v = [q.v[0] * 0.5, -q.v[1] * (0.18 + 0.12 * rand(seed, 'hop', i, q.hops)), q.v[2] * 0.5];
    q.spin *= 0.55;
  };
  return {
    get t() {
      return t;
    },
    get still() {
      return t > OVER || !bits.some((q) => q.state === 'with' || q.state === 'loose');
    },
    broke,
    dir: [dx, dz],
    middle() {
      let x = 0, y = 0, z = 0, n = 0;
      bits.forEach((q) => {
        if (q.state !== 'with' && (q.state !== 'loose' || q.hops > 0)) return;
        x += q.at[0];
        y += q.at[1];
        z += q.at[2];
        n++;
      });
      mark = n;
      return mark ? [x / n, y / n, z / n] : null;
    },
    step(dt, on) {
      for (spare += Math.min(dt, 0.1); spare >= STEP; spare -= STEP) tick(STEP, on);
    },
    pose: (i) => (bits[i]!.state === 'gone' ? null : bits[i]!),
    stands: (i) => bits[i]!.state === 'stands',
  };
}

/** Seconds a stone takes back to its place, and all of them. */
export const RISE = { one: 1.5, all: 13 } as const;

/** A stone on its way back up, `t` seconds into the rising: from where it lay (`lay`; null: the sea under its place) to its place. */
export function riseAt(s: Stone, order: number, lay: { at: readonly number[]; turn: Rot }, t: number): { at: [number, number, number]; turn: Rot; k: number } {
  const from = order * (RISE.all - RISE.one), u = Math.max(0, Math.min(1, (t - from) / RISE.one));
  const k = u * u * (3 - 2 * u), up = Math.max(2, s.half) * 4 * u * (1 - u);
  // Up first, then over: it clears what already stands.
  const h = 1 - (1 - u) ** 2.4;
  return {
    at: [lay.at[0]! + (s.from[0] - lay.at[0]!) * k, lay.at[1]! + (s.from[1] - lay.at[1]!) * h + up * (1 - k), lay.at[2]! + (s.from[2] - lay.at[2]!) * k],
    turn: partTurn(lay.turn, NO_TURN, Math.min(1, u * 1.25)),
    k: u,
  };
}
