// The long race as it is sailed (Sea 44, second time): hers and the captains' boats by one and the same step (./dash.ts), the gusts, the
// running water, the leap, the rock that comes down and the waves it throws up. A captain has her own line and her own pace and never
// more than that: nothing hurries one who has fallen behind or holds back one who leads. Pure. Owner: Sea.

import { hullOf, type Boat, type Solid } from '@/empire/voyage/sailing';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import type { P2 } from './course';
import { grid, marks, wayAt, type Mark } from './courses';
import { DASH, hold, jostle, leeIn, newDash, paceOf, sail, type Dash, type Round, type Touch } from './dash';
import type { LongCourse, Slide } from './long.course';
import { onLine, type Pilot } from './pilot';
import { RACE, type Place, type RaceEnd, type RaceRun, type RaceTick, type Rock, type Sailed } from './run';
import { layShore, type Shore } from './shore';

export const LONG_RUN = {
  /** Seconds a missed gate costs. */
  missed: 3,
  /** A gust is caught within this far of its middle, by each boat once. */
  gust: 2.3,
  /** Rock from its ledge to the water, seconds; a boat under it is slowed this long. */
  falls: 0.95, hurt: 1.8,
  /** A wave: how fast it spreads, how long it lives, how wide its front is, and the push at its front. */
  wave: { speed: 8.5, life: 2.4, wide: 2.6, push: 17 },
} as const;

/** How much of the sloop's pace and of her handiness each kind has. */
const KINDS: Partial<Record<CraftKind, readonly [quick: number, handy: number]>> = {
  sloop: [1, 1], catamaran: [1.035, 0.9], skiff: [0.975, 1.12], whaler: [1.005, 0.96], steamer: [1.05, 0.86], pathfinder: [1.02, 0.94],
};
export const dashOf = (kind: CraftKind, x: number, z: number, h: number): Dash => {
  const [long, beam] = hullOf(kind), [quick, handy] = KINDS[kind] ?? [1, 1];
  return newDash(x, z, h, long, beam, quick, handy);
};

/** Rock coming down: seconds since its first crack; `down` once it lies in the water. */
export interface Falling {
  readonly slide: Slide;
  t: number;
  down: boolean;
}
export interface Wave {
  x: number;
  z: number;
  t: number;
  amp: number;
}
export interface LongTick extends RaceTick {
  /** What each boat touched: hers, or a captain's. */
  touched: { who: 'her' | Sailed; by: Touch }[];
  gusts: ('her' | Sailed)[];
  leapt: ('her' | Sailed)[];
  landed: ('her' | Sailed)[];
  /** Rock that began to crack. */
  cracked: Falling[];
  fell: Falling[];
  missed: boolean;
}
export interface LongRun extends RaceRun {
  readonly course: LongCourse;
  readonly hers: Dash;
  dash(s: Sailed): Dash;
  readonly falling: readonly Falling[];
  readonly waves: readonly Wave[];
  /** She took the shorter way (null: neither yet). */
  readonly short: boolean | null;
  /** Seconds missed gates cost her so far. */
  readonly fined: number;
  /** Which gusts blow for her yet. */
  readonly caught: ReadonlySet<P2>;
  readonly solid: readonly Round[];
  readonly shore: Shore;
  /** The way she is on, and how far along it. */
  path(): { line: readonly P2[]; i: number };
  go(dt: number, helm: { steer: number; throttle: number }): LongTick;
}
export const isLong = (r: RaceRun | null | undefined): r is LongRun => !!r && 'hers' in r;

let laid: { solid: Solid; shore: Shore } | null = null;
/** The course's shore, laid once. */
const shoreFor = (c: LongCourse, solid: Solid): Shore => {
  if (laid?.solid !== solid) {
    const xs = c.line.map((p) => p.x), zs = c.line.map((p) => p.z), n = 26;
    laid = { solid, shore: layShore(solid, Math.floor(Math.min(...xs)) - n, Math.floor(Math.min(...zs)) - n, Math.ceil(Math.max(...xs)) + n, Math.ceil(Math.max(...zs)) + n) };
  }
  return laid.shore;
};

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const on = (l: readonly P2[], i: number): P2 => {
  const n = Math.max(0, Math.min(l.length - 1.001, i)), k = Math.floor(n), u = n - k, a = l[k]!, b = l[k + 1]!;
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
};
const farFrom = (l: readonly P2[], i: number, p: P2): number => {
  const q = on(l, i);
  return Math.hypot(q.x - p.x, q.z - p.z);
};

/** One boat's way along the course: how far, and by which of the two ways. */
class Along {
  at = 0;
  short: boolean | null = null;
  /** How far along the shorter way, in its own points. */
  private s = 0;
  constructor(private c: LongCourse) {}
  step(p: P2): void {
    const { from, to, line } = this.c.short, main = this.c.line;
    if (this.short) {
      this.s = onLine(line, this.s, p, 7);
      this.at = Math.max(this.at, from + (this.s / (line.length - 1)) * (to - from));
      if (this.s >= line.length - 2) {
        this.short = false;
        this.at = to;
      } else if (farFrom(main, this.at, p) < farFrom(line, this.s, p) - 6) this.short = null;
      return;
    }
    const n = onLine(main, this.at, p, 7);
    // (At the parting: whichever she is nearer to, once they lie well apart.)
    if (this.short === null && this.at >= from - 2) {
      const s = onLine(line, Math.max(0, this.s), p, 7), a = farFrom(line, s, p), b = farFrom(main, n, p);
      this.s = s;
      if (s > 2.5 && a < b - 1.5) {
        this.short = true;
        return;
      }
      if (n > from + 5 && b < a - 1.5) this.short = false;
    }
    this.at = Math.max(this.at, n);
  }
  /** The way on from here: the line it is on and how far along that. */
  way(short: boolean): { line: readonly P2[]; i: number } {
    const { from, to, line } = this.c.short;
    if (this.short) return { line, i: this.s };
    if (short && this.short === null && this.at >= from - 1 && this.at < to) return { line, i: Math.max(0, this.at - from) };
    return { line: this.c.line, i: this.at };
  }
}

/** The water's own way at a place, for a boat so far along. */
export function flowAt(c: LongCourse, at: number, x: number, z: number, out: [number, number]): [number, number] {
  out[0] = out[1] = 0;
  for (const s of c.streams) {
    const k = Math.min(1, (at - s.from) / 2, (s.to - at) / 2);
    if (k <= 0) continue;
    if (s.round) {
      const dx = x - s.round.x, dz = z - s.round.z, d = Math.hypot(dx, dz) || 1, w = Math.min(1, (d - s.near) / 2, (s.far - d) / 5);
      if (w <= 0) continue;
      // (The way she goes round it: from its south, by the east, to the north.)
      out[0] += (dz / d) * s.pull * k * w;
      out[1] += (-dx / d) * s.pull * k * w;
    } else {
      const p = on(c.line, at), [ux, uz] = wayAt(c.line, Math.round(at)), side = Math.abs((x - p.x) * -uz + (z - p.z) * ux), w = Math.min(1, (s.half - side) / 2);
      if (w <= 0) continue;
      const pull = s.pull * k * w * (0.5 + 0.7 * ((at - s.from) / (s.to - s.from)));
      out[0] += ux * pull;
      out[1] += uz * pull;
    }
  }
  return out;
}

interface Mate {
  s: Sailed;
  d: Dash;
  along: Along;
  short: boolean;
  /** Columns to starboard of her line she is making for now. */
  side: number;
  caught: Set<P2>;
  /** Seconds without way, and seconds of backing off yet. */
  still: number;
  back: number;
}

export function startLong(course: LongCourse, solid: Solid, kind: CraftKind, more: readonly Round[] = []): LongRun {
  const shore = shoreFor(course, solid), all = marks(course), slots = grid(course, course.rivals.length + 1), last = all[all.length - 1]!, lip = course.leap;
  const [lx, lz] = wayAt(course.line, lip.at);
  const rounds: Round[] = [...course.stacks, ...more];
  const put = (i: number, k: CraftKind): Dash => {
    const s = slots[i]!;
    return dashOf(k, s.x, s.z, Math.atan2(-s.heading[0], -s.heading[1]));
  };
  const deg = (h: number): number => ((((h * 180) / Math.PI) % 360) + 360) % 360;
  const her = put(course.rivals.length, kind), along = new Along(course), caught = new Set<P2>();
  const mates: Mate[] = course.rivals.map((rival, i) => {
    const d = put(i, rival.kind), pilot: Pilot = { at: 0, stuck: 0, back: 0, wait: 0, aim: { x: d.x, z: d.z } };
    const s: Sailed = { rival, boat: { x: d.x, z: d.z, heading: deg(d.h), speed: 0, throttle: 0 }, pilot, time: null, off: null, hurt: 0, slow: 1, taken: 0, sunk: null };
    // (Finn and Marten know the Teeth; the two broad boats go round.)
    return { s, d, along: new Along(course), short: rival.kind === 'sloop', side: rival.side ?? 0, caught: new Set<P2>(), still: 0, back: 0 };
  });
  const byBoat = new Map(mates.map((m) => [m.s, m]));
  const falling: Falling[] = [], waves: Wave[] = [], rocks: Rock[] = [], fallen = new Set<Slide>();
  let t: number = -RACE.count, done = 0, fined = 0, over: RaceEnd | null = null, place: number = mates.length + 1, was: P2 = { x: her.x, z: her.z }, wasOver = false;
  const past = (m: Mark, p: P2): number => (p.x - m.x) * m.ux + (p.z - m.z) * m.uz;
  const flow: [number, number] = [0, 0];

  /** Where she is on the ledge: over 0 and up to 1 at its lip, 0 off it. */
  const ledge = (d: Dash): number => {
    const dx = d.x - lip.x, dz = d.z - lip.z, a = dx * lx + dz * lz, side = Math.abs(dx * -lz + dz * lx);
    return a <= 0 && a > -lip.run && side < lip.half ? 1 + a / lip.run : 0;
  };
  /** One boat's step, whoever's: what carries it, its own way, what it runs on to. */
  const move = (d: Dash, w: Along, steer: number, throttle: number, share: number, got: Set<P2>, who: 'her' | Sailed, out: LongTick, dt: number): void => {
    const wasUp = d.air, on0 = ledge(d);
    flowAt(course, w.at, d.x, d.z, flow);
    for (const v of waves) {
      const dx = d.x - v.x, dz = d.z - v.z, r = Math.hypot(dx, dz) || 1, front = 1 + v.t * LONG_RUN.wave.speed, k = 1 - Math.abs(r - front) / LONG_RUN.wave.wide;
      if (k <= 0) continue;
      // (It carries whoever it catches out before it, and on along her way if that is away from it.)
      const push = LONG_RUN.wave.push * v.amp * k * (1 - v.t / LONG_RUN.wave.life) * dt;
      d.vx += (dx / r) * push;
      d.vz += (dz / r) * push;
      if ((dx * d.vx + dz * d.vz) / r > 3) d.gust = Math.max(d.gust, 0.5 * v.amp);
    }
    sail(d, steer, throttle, share, wasUp ? [0, 0] : flow, dt);
    // The ledge: she runs up it and is thrown off its lip.
    const now = ledge(d);
    if (!wasUp) {
      if (now > 0 && d.vx * lx + d.vz * lz > 2) d.up = Math.min(now * lip.high, d.up + dt * 7);
      else if (on0 > 0.55 && d.up > lip.high * 0.4 && now === 0 && past({ ...last, x: lip.x, z: lip.z, ux: lx, uz: lz }, d) > 0) {
        d.rise = lip.up;
        d.air = true;
        out.leapt.push(who);
      } else d.up = 0;
    } else if (d.up <= 0) {
      d.up = d.rise = 0;
      d.air = false;
      d.gust = Math.max(d.gust, 0.9);
      out.landed.push(who);
    }
    const hit = hold(d, shore, rounds);
    if (hit) {
      out.touched.push({ who, by: hit });
      d.since = 0;
    }
    for (const g of course.gusts) if (!got.has(g) && d.up < 1 && Math.hypot(g.x - d.x, g.z - d.z) < LONG_RUN.gust) {
      got.add(g);
      d.gust = DASH.gust;
      out.gusts.push(who);
    }
  };

  /** A captain's helm: along her line, a little to the side she likes, round whoever is in the way, to a gust close by. */
  const steerOf = (m: Mate, i: number): number => {
    const { d, s } = m, { line, i: n } = m.along.way(m.short), u = paceOf(d), ahead = (s.rival.look * 0.55 + u * 0.42) / 3;
    const [ux, uz] = wayAt(line, Math.round(n + ahead)), fx = -Math.sin(d.h), fz = -Math.cos(d.h);
    let want = s.rival.side ?? 0;
    for (const g of course.gusts) {
      if (m.caught.has(g)) continue;
      const dx = g.x - d.x, dz = g.z - d.z, a = dx * fx + dz * fz, p = on(line, n + a / 3), [wx, wz] = wayAt(line, Math.round(n + a / 3)), side = (g.x - p.x) * -wz + (g.z - p.z) * wx;
      if (a > 0 && a < 15 && Math.abs(side) < 3.2) want = side;
    }
    // (The ledge taken straight, by who is quick enough.)
    if (n > lip.at - 7 && n < lip.at + 1 && line === course.line) want = Math.max(-1.6, Math.min(1.6, want));
    for (const o of [her, ...mates.map((q) => q.d)]) {
      if (o === d) continue;
      const dx = o.x - d.x, dz = o.z - d.z, a = dx * fx + dz * fz, side = dx * -fz + dz * fx;
      if (a < 0.5 || a > 6.5 || Math.abs(side) > 2.4 || paceOf(o) > u - 0.25) continue;
      want += side > 0 ? -2.6 : 2.6;
    }
    // (Nor right in her wake for long: a rival astern of her comes up on one side of her, to be seen and to pass.)
    {
      const dx = her.x - d.x, dz = her.z - d.z, a = dx * fx + dz * fz, side = dx * -fz + dz * fx;
      if (a > 0.5 && a < 8 && Math.abs(side) < 2.6) want += (side > 0 ? -1 : 1) * (2.8 - Math.abs(side));
    }
    for (const q of falling) if (!q.down && q.t > q.slide.wait * 0.6) {
      const dx = q.slide.to.x - d.x, dz = q.slide.to.z - d.z, a = dx * fx + dz * fz, side = dx * -fz + dz * fx;
      if (a > 0 && a < 12 && Math.abs(side) < q.slide.r + 1.4) want += side > 0 ? -2.4 : 2.4;
    }
    for (const q of rounds) {
      const dx = q.x - d.x, dz = q.z - d.z, a = dx * fx + dz * fz, side = dx * -fz + dz * fx, room = q.r + d.r + 0.5;
      if (a > 0 && a < 9 && Math.abs(side) < room) want += side > 0 ? side - room : side + room;
    }
    m.side += (Math.max(-4, Math.min(4, want)) - m.side) * 0.06;
    const p = on(line, n + ahead);
    let ax = p.x - uz * m.side, az = p.z + ux * m.side;
    const room = shore.off(ax, az), need = d.r + 0.8;
    if (room < need) {
      const o: [number, number] = [0, 0];
      shore.away(ax, az, o);
      ax += o[0] * (need - room);
      az += o[1] * (need - room);
    }
    // (Each a little unsteady in her own time, so no two races between them are quite a line of ducks.)
    const to = wrap(Math.atan2(-(ax - d.x), -(az - d.z)) - d.h) + Math.sin(t * (0.5 + i * 0.13) + i * 2) * 0.035;
    return Math.max(-1, Math.min(1, -to * 2.6 + d.w * 0.22));
  };

  const run: LongRun = {
    course, marks: all, rivals: mates.map((m) => m.s), rocks, maw: null, hers: her, falling, waves, caught, solid: rounds, shore,
    dash: (s) => byBoat.get(s)!.d,
    path: () => along.way(false),
    get t() { return t; },
    get done() { return done; },
    get lap() { return 1; },
    get next() { return all[done] ?? null; },
    get at() { return along.at; },
    get place() { return place as Place; },
    get pace() { return 1; },
    get lee() { return her.lee; },
    get over() { return over; },
    get short() { return along.short; },
    get fined() { return fined; },
    shoot: () => null,
    holed: () => {},
    aims: () => false,
    step: () => ({ told: [], down: [], struck: [], lashed: [], gate: false }),
    go(dt0, helm) {
      const out: LongTick = { told: [], down: [], struck: [], lashed: [], gate: false, touched: [], gusts: [], leapt: [], landed: [], cracked: [], fell: [], missed: false };
      if (over === 'off') return out;
      const parts = Math.max(1, Math.ceil(dt0 / 0.02)), dt = dt0 / parts;
      for (let q = 0; q < parts; q++) tick(dt, helm, out);
      return out;
    },
  };
  const tick = (dt: number, helm: { steer: number; throttle: number }, out: LongTick): void => {
    t += dt;
    if (t < 0) return;
    // The water's own things first: rock coming down, and its waves.
    if (!over) for (const s of course.slides) if (along.at >= s.on && !fallen.has(s)) {
      fallen.add(s);
      const f: Falling = { slide: s, t: 0, down: false };
      falling.push(f);
      out.cracked.push(f);
    }
    for (const f of falling) {
      f.t += dt;
      if (f.down || f.t < f.slide.wait + LONG_RUN.falls) continue;
      f.down = true;
      out.fell.push(f);
      const { to, r, wave } = f.slide;
      rounds.push({ x: to.x, z: to.z, r: r * 0.82 });
      waves.push({ x: to.x, z: to.z, t: 0, amp: wave });
      for (const [d, who] of [[her, 'her'], ...mates.map((m) => [m.d, m.s])] as [Dash, 'her' | Sailed][]) if (Math.hypot(d.x - to.x, d.z - to.z) < r + d.r) {
        d.hurt = LONG_RUN.hurt;
        out.struck.push(who);
      }
    }
    for (let i = waves.length - 1; i >= 0; i--) if ((waves[i]!.t += dt) > LONG_RUN.wave.life) waves.splice(i, 1);
    const fleet = [her, ...mates.map((m) => m.d)];
    for (const d of fleet) {
      const lee = d.up > 0 ? 0 : Math.max(0, ...fleet.map((o) => (o === d ? 0 : leeIn(d, o))));
      d.lee += (lee - d.lee) * Math.min(1, dt * (lee > d.lee ? DASH.draw : 0.8));
    }
    was = { x: her.x, z: her.z };
    move(her, along, helm.steer, over ? Math.min(helm.throttle, 0.6) : helm.throttle, 1, caught, 'her', out, dt);
    mates.forEach((m, i) => {
      const { s, d } = m, home = s.time !== null, lies = home ? course.rest[mates.filter((q) => q.s.time !== null && q.s.time < s.time!).length] : null;
      if (lies) {
        // Home: on to where she lies to, out of the way.
        const far = Math.hypot(lies.x - d.x, lies.z - d.z), to = wrap(Math.atan2(-(lies.x - d.x), -(lies.z - d.z)) - d.h);
        move(d, m.along, far < 2 ? 0 : Math.max(-1, Math.min(1, -to * 2)), far < 3 ? 0 : Math.min(0.55, far / 14), 1, m.caught, s, out, dt);
        if (far < 3) {
          d.vx *= 1 - dt * 2;
          d.vz *= 1 - dt * 2;
        }
      } else {
        const turn = Math.abs(d.w), helm = steerOf(m, i);
        m.still = paceOf(d) < 1.3 && t > 3 ? m.still + dt : 0;
        if (m.still > 0.7) [m.still, m.back] = [0, 0.7];
        m.back = Math.max(0, m.back - dt);
        move(d, m.along, helm, m.back > 0 ? -1 : 1, s.rival.pace * (1 + (s.rival.straight ?? 0) * (0.25 - Math.min(0.5, turn))), m.caught, s, out, dt);
      }
      m.along.step(d);
      s.pilot.at = m.along.at;
      if (!home && past(last, d) >= 0 && m.along.at >= last.at - 1.5) s.time = t;
    });
    for (let i = 0; i < fleet.length; i++) for (let k = i + 1; k < fleet.length; k++) {
      const hit = jostle(fleet[i]!, fleet[k]!);
      if (!hit) continue;
      const pair = [i, k].map((n): 'her' | Sailed => (n === 0 ? 'her' : mates[n - 1]!.s));
      if (fleet[i]!.since > 0.35 || fleet[k]!.since > 0.35) out.touched.push({ who: i === 0 ? 'her' : pair[0]!, by: hit });
      fleet[i]!.since = fleet[k]!.since = 0;
    }
    for (const m of mates) Object.assign(m.s.boat as Boat, { x: m.d.x, z: m.d.z, heading: deg(m.d.h), speed: paceOf(m.d) });
    if (over) {
      if (!wasOver) wasOver = true;
      return;
    }
    along.step(her);
    // Her gates: through one, or past it and fined for it.
    const m = all[done]!, side = Math.abs((her.x - m.x) * -m.uz + (her.z - m.z) * m.ux);
    if (past(m, was) < 0 && past(m, her) >= 0 && side <= m.half + 1.6) {
      done++;
      out.gate = true;
    } else if (along.at > m.at + 2.5 && m !== last) {
      done++;
      fined += LONG_RUN.missed;
      out.missed = true;
    } else if (m === last && along.at >= m.at - 0.5 && past(m, her) >= 0 && side < 16) {
      done++;
      out.gate = true;
    }
    if (done >= all.length) {
      t += fined;
      over = 'home';
      place = 1 + mates.filter((q) => q.s.time !== null && q.s.time <= t).length;
    } else {
      place = 1 + mates.filter((q) => q.s.time !== null || q.along.at > along.at).length;
      if (farFrom(course.line, along.at, her) > RACE.lost && along.short !== true) over = 'off';
      if (t > RACE.long) over = 'off';
    }
  };
  return run;
}
