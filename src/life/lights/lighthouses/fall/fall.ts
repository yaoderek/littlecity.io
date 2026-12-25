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
import type { Cut, Stone } from './cut';

const G = 9.5;
/** Seconds it stands cracked before it goes (a small one `small` more: the fireball is as big as it is); how far over and how fast it starts (radians, a second); it leaves its hinge at `free`. */
export const LEAN = { crack: 0.55, small: 0.75, start: 0.05, speed: 0.045, free: 1.02 } as const;
/** The first joint to give goes at this lean, each under it so much later (radians). */
const JOINT = { first: 0.24, each: 0.11 } as const;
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
  /** It came down with the rest of a stage, not by itself. */
  whole?: boolean;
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
  /** What it goes over about, and since when. */
  axis: [number, number, number];
  from: number;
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
  /** Seconds since the last blow. */
  readonly since: number;
  /** Every stone lies, stands or is gone. */
  readonly still: boolean;
  /** The height it is broken off at. */
  readonly broke: number;
  /** The way it goes over (the last that felled anything). */
  readonly dir: readonly [number, number];
  /** The middle of what is still coming down (its own frame), or null. */
  middle(): [number, number, number] | null;
  /** A blast on it, standing, falling or down: as many as come, at any time. */
  blow(hit: Hit): void;
  /** What has been cut loose of something built: these stones go together. */
  topple(m: Mass, way: readonly [number, number]): void;
  step(dt: number, on: (e: FallEvent) => void): void;
  /** Stone `i` now, or null: under the sea. */
  pose(i: number): Lay | null;
  /** Where it came to rest, the sea's floor too. */
  lay(i: number): Lay;
  stands(i: number): boolean;
}
export interface Lay {
  at: readonly [number, number, number];
  turn: Rot;
}

/** A mass with nothing under it any more. */
export interface Mass {
  stones: number[];
  /** Where it broke off: its height, the middle of the break and how far out from that it hinges. */
  at: number;
  mid: readonly [number, number];
  r: number;
  /** Nothing holds it at all. */
  drop: boolean;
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

/** A whole tower, standing, ready to be hit. */
export function towerFall(stones: readonly Stone[], cut: Cut, world: FallWorld, seed: number): Fall {
  const stages = cut.stages.map((s) => ({ ...s, y0: s.y0 * cut.scale, y1: s.y1 * cut.scale, r: s.r * cut.scale }));
  /** How big it is beside the Great Lighthouse (1). */
  const big = Math.min(1, stages[0]!.r / 8), foot = stages[0]!.y0, crack = LEAN.crack + LEAN.small * (1 - big);
  const bits: Bit[] = stones.map((s) => ({ state: 'stands', body: null, at: [...s.from], turn: NO_TURN, v: [0, 0, 0], axis: [1, 0, 0], spin: 0, due: Infinity, hops: 0, flat: null, since: 0 }));
  let bodies: Body[] = [];
  let t = 0, spare = 0, hits = 0, struckAt = 0, broke = stages[stages.length - 1]!.y1, dir: readonly [number, number] = [0, 1];

  const blow = (hit: Hit): void => {
    const n = ++hits, [dx, dz] = hit.dir;
    struckAt = t;
    let high = -Infinity;
    for (let i = 0; i < bits.length; i++) if (bits[i]!.state === 'stands') high = Math.max(high, stones[i]!.from[1] + stones[i]!.half * 0.5);
    const stage = stages.find((s) => hit.y < s.y1) ?? stages[stages.length - 1]!, R = stage.r;
    /** Hit at the foot, all of it goes but its lowest stones. */
    const at = Math.max(foot + (stages[0]!.y1 - foot) * 0.45, hit.y);
    // The bodies it catches on their way down break where it caught them.
    const cut = new Map<Body, number>();
    bits.forEach((b, i) => {
      if (b.state === 'gone' || b.hops === 9) return;
      const d = Math.hypot(b.at[0] - hit.x, b.at[1] - hit.y, b.at[2] - hit.z);
      if (d >= hit.reach) return;
      // (A thin tower: only the side struck bursts; the far side carries what is over it as it goes.)
      if (b.state === 'stands' && R < hit.reach * 1.2 && b.at[0] * dx + b.at[2] * dz > -R * 0.15) return;
      if (b.body) cut.set(b.body, Math.max(cut.get(b.body) ?? -Infinity, stones[i]!.from[1]));
      // Thrown out from the hit, most of them back the way it came and to the sides.
      const k = 1 - d / hit.reach, out = 7 + 13 * k * (0.6 + 0.8 * rand(seed, 'out', i, n)), l = Math.max(0.5, d), o = b.state === 'stands' ? 5 : 0;
      b.v = [((b.at[0] - hit.x) / l) * out - dx * 5 + stones[i]!.out[0] * o, 3 + 9 * rand(seed, 'up', i, n), ((b.at[2] - hit.z) / l) * out - dz * 5 + stones[i]!.out[2] * o];
      Object.assign(b, { state: 'loose', body: null, hops: 0, flat: null });
      tumble(b, i, seed + n);
    });
    for (const [b, y] of cut) {
      b.bits = b.bits.filter((i) => bits[i]!.body === b);
      if (!b.bits.length) continue;
      breakOff(b, y, () => {});
      if (b.hinged) free(b);
    }
    bodies = bodies.filter((b) => b.bits.length);
    if (at >= high) return;
    const over = bits.flatMap((b, i) => {
      if (b.state !== 'stands') return [];
      const s = stones[i]!, side = (s.from[0] * dx + s.from[2] * dz) / Math.max(1, R);
      // (The rim: highest on the far side, where it hinged.)
      return s.from[1] > at + ((side > 0 ? 1.4 : 2.4) * side * Math.min(1, R / (6 * big)) + (rand(seed, 'rim', i) - 0.5) * 2.6) * big ? [i] : [];
    });
    broke = at;
    dir = hit.dir;
    if (!over.length) return;
    goes(over, at, R * 0.8, [0, 0], dir);
  };

  /** These stones go over that way as one, hinged at height `at`, `e` out from `mid`; `drop`: nothing holds them, they just fall. */
  function goes(over: number[], at: number, e: number, mid: readonly [number, number], [dx, dz]: readonly [number, number], drop = false): void {
    const top = Math.max(...over.map((i) => stones[i]!.from[1] + stones[i]!.half)), L = Math.max(1, top - at);
    // The joints of the stages over the break; a long stage has one in its middle too.
    const joints = stages.flatMap((s) => (s.y1 - s.y0 > 12 * big ? [s.y0, (s.y0 + s.y1) / 2] : [s.y0])).filter((y) => y > at + 4 * big && y < top - 4 * big).sort((a, b) => b - a)
      .map((y, k) => ({ y, at: JOINT.first + JOINT.each * k + 0.06 * rand(seed, 'joint', k) }));
    const f: [number, number, number] = [mid[0] + dx * e, at, mid[1] + dz * e];
    const body: Body = { bits: over, axis: [dz, 0, -dx], from: t, foot: f, at: [...f], v: [0, 0, 0], lean: 0, w: 0, hinged: true, pull: (1.5 * G) / L, joints, struck: null };
    for (const i of over) Object.assign(bits[i]!, { state: 'with', body });
    bodies.push(body);
    if (!drop) return;
    free(body);
    body.w = 0.06 + 0.1 * rand(seed, 'drop', over.length, at);
  }

  function tumble(b: Bit, i: number, s: number): void {
    const a = rand(s, 'axis', i) * Math.PI * 2, l = Math.hypot(b.v[0], b.v[2]) || 1;
    // (Rolling the way it goes, more or less.)
    const x = b.v[2] / l + Math.cos(a) * 0.5, y = 0.3 * Math.sin(a * 3), z = -b.v[0] / l + Math.sin(a) * 0.5, n = Math.hypot(x, y, z) || 1;
    b.axis = [x / n, y / n, z / n];
    b.spin = Math.min(4.5, 0.9 + (2.2 * Math.hypot(...b.v)) / Math.max(2, stones[i]!.half * 2.6)) * (0.6 + 0.8 * rand(s, 'spin', i));
  }
  const turnOf = (b: Body): Rot => about(b.axis, b.lean + (b.hinged && t - b.from < crack ? Math.sin(t * 60) * 0.0035 : 0));
  const placeIn = (b: Body, r: Rot, p: readonly number[]): [number, number, number] => {
    const q = turned(r, [p[0]! - b.foot[0], p[1]! - b.foot[1], p[2]! - b.foot[2]]);
    return [b.at[0] + q[0], b.at[1] + q[1], b.at[2] + q[2]];
  };
  /** The speed of a point (now at `p`) of a body. */
  const speedAt = (b: Body, p: readonly number[]): [number, number, number] => {
    const rx = p[0]! - b.at[0], ry = p[1]! - b.at[1], rz = p[2]! - b.at[2], w = b.w, axis = b.axis;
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
    off.w *= 0.4 + 0.12 * rand(seed, 'lag', Math.round(y));
    // (And a little out along itself: a gap opens between them.)
    const up1 = turned(turnOf(b), [0, 1, 0]);
    for (let k = 0; k < 3; k++) off.v[k]! += up1[k]! * 2.4 * big ** 0.5;
    bodies.push(off);
    const p = placeIn(b, turnOf(b), [0, y, 0]);
    on({ kind: 'joint', x: p[0], y: p[1], z: p[2], size: 6 * big });
  };
  const loosen = (i: number, b: Body, share: number): void => {
    const q = bits[i]!;
    q.v = speedAt(b, q.at).map((v, k) => v * share + (rand(seed, 'jit', i, k) - 0.5) * 3) as [number, number, number];
    q.state = 'loose';
    q.body = null;
    tumble(q, i, seed);
  };
  const strike = (i: number, on: (e: FallEvent) => void, whole = false): 'none' | 'land' | 'sea' => {
    const q = bits[i]!, s = stones[i]!, g = world.ground(q.at[0], q.at[2]);
    if (g === null) {
      if (q.at[1] > world.sea) return 'none';
      on({ kind: 'sea', x: q.at[0], y: world.sea, z: q.at[2], size: s.half, whole });
      return 'sea';
    }
    return q.at[1] - s.half * 0.45 > g ? 'none' : 'land';
  };
  const tick = (dt: number, on: (e: FallEvent) => void): void => {
    t += dt;
    for (const b of [...bodies]) {
      if (b.hinged) {
        if (t - b.from >= crack) {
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
        const q = bits[i]!, foot = b.hinged && (b.lean < 0.5 || stones[i]!.from[1] < b.foot[1] + 9 * big);
        // (Over its hinge its lowest stones grind on the ground: that breaks nothing.)
        const hit = foot ? 'none' : strike(i, on, true);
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
    get since() {
      return t - struckAt;
    },
    get still() {
      return t - struckAt > OVER || !bits.some((q) => q.state === 'with' || q.state === 'loose');
    },
    get broke() {
      return broke;
    },
    get dir() {
      return dir;
    },
    middle() {
      let x = 0, y = 0, z = 0, n = 0;
      for (const q of bits) {
        if (q.state !== 'with' && (q.state !== 'loose' || q.hops > 0)) continue;
        x += q.at[0];
        y += q.at[1];
        z += q.at[2];
        n++;
      }
      return n ? [x / n, y / n, z / n] : null;
    },
    blow,
    topple(m, way) {
      struckAt = t;
      dir = way;
      broke = m.at;
      const ids = m.stones.filter((i) => bits[i]!.state === 'stands');
      if (ids.length) goes(ids, m.at, m.r, m.mid, way, m.drop);
    },
    step(dt, on) {
      for (spare += Math.min(dt, 0.1); spare >= STEP; spare -= STEP) tick(STEP, on);
    },
    pose: (i) => (bits[i]!.state === 'gone' ? null : bits[i]!),
    lay: (i) => bits[i]!,
    stands: (i) => bits[i]!.state === 'stands',
  };
}

/** Seconds a stone takes back to its place, and all of them. */
export const RISE = { one: 1.5, all: 13 } as const;

/** A stone on its way back up, `t` seconds into the rising: from where it lay (`lay`) to its place. */
export function riseAt(s: Stone, order: number, lay: Lay, t: number): { at: [number, number, number]; turn: Rot; k: number } {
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
