// (Fighting 41) The small blast: the mortar's shell, the glider's bombs, a fire ship. It is the missile's own (Look 07,
// ../../../sea/missile/blast/shape.ts) laid at a third of its size and sooner over, and drawn by the same hand
// (src/render/blast-pass.ts): the flash, fire inside its billows, smoke rolling up into a little cap and thinning, earth and
// splinters thrown, a mark left on the land. Into the sea its billows are water: thrown up white with the fire inside for a
// moment, then falling back. Owner: Fighting.
//
// (Fighting 48) `trailPuff` leaves one billow in the air: a tail of them behind a plane shot down, of the same hand and
// the same room, so nothing is made for it.
//
// `readySmall` has its room and its shaders made ahead (a gun that can throw one asks); `smallBlast` sets one off.

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import { defineSystem, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import { groundOf } from '@/life/lights/sea/missile/blast/blast.show';
import { BEAT, layBlast, planBlast, type Ground } from '@/life/lights/sea/missile/blast/shape';
import { wentOff } from '../last-hit';
import { phoneSized } from '@/life/quality';
import { blastPicture, LOBE, MARKS, PIECE, setSmallBlasts, SMOKE, SPRAY, type BlastPicture } from '@/render/blasts';
import type { ShapePlan } from '@/resolve/plan';

/** Its size beside the missile's; at once at most; what each has room for; a mark's seconds, and how long it takes to go. */
const SMALL = { size: 0.3, most: 4, big: 152, bits: 190, pieces: 42, mark: 45, fades: 12 } as const;
/** Seconds until one into the sea has fallen back. */
const WET = 2.9;

export interface SmallBlast {
  x: number;
  /** What it came down on; null: the sea. */
  y: number | null;
  z: number;
  /** Times the mortar's own size (left out: 1). */
  big?: number;
  /** The way it flew, level (left out: straight down). */
  dir?: readonly [number, number];
  /** Its smoke gone within about two seconds, so what it did is seen (a ship breaking up under it); a number: that many times brisker. */
  brisk?: boolean | number;
}
interface Going {
  id: number;
  b: SmallBlast;
  plan: ReturnType<typeof planBlast>;
  g: Ground;
  y: number;
  k: number;
  wet: boolean;
  t: number;
  fresh: boolean;
}
interface State {
  shape: ShapePlan | null;
  picture: BlastPicture | null;
  /** Each is laid here first, at the missile's size. */
  sheet: BlastPicture | null;
  going: Going[];
  /** The marks left, the oldest first: seconds each has lain. */
  marks: { at: BlastPicture['scorch']; t: number }[];
  n: number;
  since: number;
  trail: Puff[];
  /** Whose eye flies among the bursts: none fills its picture. */
  eye: readonly [number, number, number] | null;
  air: { x: number; y: number; z: number; size: number; t: number }[];
}
interface Puff {
  x: number;
  y: number;
  z: number;
  size: number;
  hot: number;
  life: number;
  t: number;
  n: number;
  /** (Fighting 49) Dark smoke, of a burst in the air: this way it is thrown (columns a second). */
  thrown?: readonly [number, number, number];
}
/** Billows of a tail at once. */
const TRAIL = 120;
/** Seconds a burst in the air lights what is round it. */
const AIR = 0.16;
const states = new WeakMap<LifeStage, State>();

const EARTH = [[0.5, 0.37, 0.25], [0.62, 0.5, 0.35], [0.78, 0.72, 0.62]] as const, TIMBER = [[0.55, 0.39, 0.26], [0.68, 0.5, 0.33], [0.42, 0.3, 0.22]] as const;
const lessMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** How far the missile's own blast is on, `t` seconds into this one: soon over, its end more so. */
const paced = (t: number, brisk: boolean | number = false): number => 1.7 * t + 0.55 * Math.max(0, t - 1) ** 2 + (brisk ? 7 * Number(brisk) * Math.max(0, t - 0.45) ** 2 : 0);

/** Its room, its shapes and its shaders, before the first. */
export function readySmall(stage: LifeStage): void {
  const st = states.get(stage);
  if (!st || st.picture) return;
  const n = phoneSized() ? 2 : SMALL.most;
  st.picture = { ...blastPicture(n * SMALL.big, n * SMALL.bits, n * SMALL.pieces), marks: [] };
  st.sheet = blastPicture(SMALL.big, SMALL.bits, SMALL.pieces);
  setSmallBlasts(st.picture);
}

export function smallBlast(stage: LifeStage, b: SmallBlast): void {
  wentOff(stage);
  const st = states.get(stage);
  if (!st) return;
  readySmall(stage);
  const k = SMALL.size * (b.big ?? 1), real = groundOf(st), y = b.y ?? SEA_Y, under = real.at(b.x, b.z), wet = b.y === null;
  // (All of it is worked out round nought, at the missile's size.)
  const g: Ground = {
    at(x, z) {
      const q = real.at(b.x + x * k, b.z + z * k);
      return { y: (q.y - y) / k, water: q.water };
    },
    solid: (x, py, z) => real.solid(b.x + x * k, y + py * k, b.z + z * k),
  };
  const hull = under.water && !wet && y < SEA_Y + 3;
  const plan = planBlast({ id: 5000 + ++st.n, x: 0, y: 0.05 / k, z: 0, dir: b.dir ?? [0, 0], wall: false, colours: hull ? TIMBER : EARTH, eye: null, timber: hull, few: true, calm: lessMotion() }, g);
  if (st.going.length >= (phoneSized() ? 2 : SMALL.most)) st.going.shift();
  st.going.push({ id: st.n, b, plan, g, y, k, wet, t: 0, fresh: true });
  st.since = 1;
  if (wet || hull) for (const [r, far, life] of [[0.5, 5, 1.9], [0.3, 7, 2.5]] as const) wakeRing(stage, b.x, b.z, r * (b.big ?? 1), far * (b.big ?? 1), life);
  if (under.water) return;
  st.marks.push({ at: { x: b.x, y, z: b.z, r: 3.1 * (b.big ?? 1), k: 0, glow: 0 }, t: 0 });
  if (st.marks.length > MARKS) st.marks.shift();
}

/** One billow left in the air here: fire at first (`hot` 0-1), then smoke that swells, rises, thins and is gone. */
export function trailPuff(stage: LifeStage, x: number, y: number, z: number, size: number, hot = 0, life = 1.8): void {
  const st = states.get(stage);
  if (!st?.picture) return;
  if (st.trail.length >= TRAIL) st.trail.shift();
  st.trail.push({ x, y, z, size, hot, life, t: 0, n: ++st.n });
}
/** (Fighting 49) A shell that bursts in the air: a clap of fire in dark billows thrown apart, which hang and thin. `size` 1: about three columns across. */
export function airBurst(stage: LifeStage, x: number, y: number, z: number, size = 1): void {
  const st = states.get(stage);
  if (!st?.picture) return;
  const n = ++st.n, r = (k: string, i: number): number => rand(n, k, i) * 2 - 1, many = phoneSized() ? 5 : 8;
  for (let i = 0; i < many; i++) {
    if (st.trail.length >= TRAIL) st.trail.shift();
    const thrown = i ? [r('fx', i) * 3.4 * size, (r('fy', i) + 0.15) * 3.2 * size, r('fz', i) * 3.4 * size] as const : [0, 0, 0] as const;
    st.trail.push({ x, y, z, size: (i ? 0.46 + 0.2 * r('fs', i) : 0.74) * size, hot: i ? 0.86 : 1, life: 1.5 + 0.45 * r('fl', i), t: 0, n: ++st.n, thrown });
  }
  st.air.push({ x, y, z, size, t: 0 });
  st.since = 1;
}
/** The eye that flies among them (null: none does): what is close before it is drawn small. */
export const airEye = (stage: LifeStage, eye: readonly [number, number, number] | null): void => {
  const st = states.get(stage);
  if (st) st.eye = eye;
};
function tail(st: State, to: BlastPicture): void {
  for (const q of st.trail) {
    const at = to.bigs * LOBE, u = q.t / q.life;
    if (at + LOBE > to.big.length) return;
    const r = (k: string): number => rand(q.n, k), a = r('a') * Math.PI * 2, size = q.size * (0.45 + 0.75 * Math.sqrt(u));
    if (q.thrown) {
      // (Thrown out in a tenth of a second and stopped by the air; black, and grey only as it goes.)
      const w = 0.32 * (1 - Math.exp(-q.t * 9)), x = q.x + q.thrown[0] * w, y = q.y + q.thrown[1] * w + 0.25 * q.t, z = q.z + q.thrown[2] * w, d = st.eye ? Math.hypot(x - st.eye[0], y - st.eye[1], z - st.eye[2]) : 99, s = q.size * (0.55 + 0.45 * Math.min(1, q.t * 11) + 0.45 * u) * clamp((d - 1.4) / 5);
      if (s < 0.05) continue;
      to.big.set([x, y, z, s, 1, q.hot * smooth(1 - q.t / 0.42), 0.1 * u, SMOKE, Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4, 0.75 * clamp(1 - u * 1.9), a, r('r') * 0.8, clamp((u - 0.06) / 0.86), q.n % 3], at);
      to.bigs++;
      continue;
    }
    to.big.set([q.x, q.y + 0.9 * q.t, q.z, size, 1, q.hot * smooth(1 - q.t / 0.45), 0.12 + 0.3 * u, SMOKE, Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4, 0.5 * clamp(1 - u * 1.6), a, r('r') * 0.8, clamp((u - 0.12) / 0.8), q.n % 3], at);
    to.bigs++;
  }
}

/** (The picture tool) The ground as a blast has it. */
export const groundAt = (stage: LifeStage): Ground => groundOf(states.get(stage)!);

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (v: number): number => clamp(v) ** 2 * (3 - 2 * clamp(v));

/** Into the sea: a column of water shot up with the fire at its foot, a crown thrown off its head, a ring of spray run out round
 * it; then all of it falls back. */
function water(q: Going, to: BlastPicture): void {
  const { b, t } = q, n = b.big ?? 1, r = (...of: (string | number)[]): number => rand(q.id, ...of);
  const drop = (small: boolean, x: number, y: number, z: number, size: number, o: { tall?: number; heat?: number; torn?: number; lean?: readonly [number, number, number]; turn?: number; roll?: number; look: number }): void => {
    const a = small ? to.small : to.big, at = (small ? to.smalls : to.bigs) * LOBE;
    if (size <= 0.03 || (o.torn ?? 0) >= 1 || at + LOBE > a.length) return;
    a.set([b.x + x * n, SEA_Y + y * n, b.z + z * n, size * n, o.tall ?? 1, o.heat ?? 0, 0, SPRAY, ...(o.lean ?? [0, 1, 0]), clamp(1.1 - t * 1.6), o.turn ?? 0, o.roll ?? 0, o.torn ?? 0, o.look], at);
    if (small) to.smalls++;
    else to.bigs++;
  };
  // How high it stands: up in a third of a second, held, and down with its own weight.
  const rise = 1 - (1 - clamp(t / 0.42)) ** 3, sinks = Math.max(0, t - 0.75), high = 8 * rise - 2.1 * sinks * sinks, hot = smooth(1.3 - t / 0.42);
  const tear = clamp((t - 1.15) / 1.5);
  const jet = (i: number, x: number, y: number, z: number, size: number, f: number, a: number, tall: number): void =>
    drop(false, x, y, z, size * clamp(t * 9) * (1 - 0.3 * tear), { tall, heat: hot * (1.05 - 0.6 * f), torn: clamp(tear * 1.25 - 0.2 * r('t', i) + 0.3 * f * tear), lean: [Math.cos(a) * 0.55, 0.85, Math.sin(a) * 0.55], turn: a + t * 0.5, roll: 0.25, look: i });
  // The foot of it, a heap; and out of the heap jets, each to its own height, thin and apart at their tips.
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399963, out = 1.25 * Math.sqrt(i / 13) * (1 + 0.4 * sinks);
    jet(i, Math.cos(a) * out, Math.max(0, high) * 0.13 * (1 - i / 16), Math.sin(a) * out, 0.98 - 0.02 * i, 0.1, a, 1.05);
  }
  for (let n1 = 0; n1 < 17; n1++) {
    // (The middle ones tall and close, the outer ones low and leaning out: a spray, no fingers.)
    const far = Math.sqrt(n1 / 17), a = n1 * 2.399963 + 0.5 * r('ja', n1), own = (1.08 - 0.68 * far) * (0.84 + 0.32 * r('jh', n1)), fan = 0.1 + 2.1 * far * (0.8 + 0.4 * r('jf', n1));
    for (let c = 0; c < 6; c++) {
      const f = 1 - (1 - (c + 0.6) / 6) ** 1.35, y = high * own * f, out = 0.85 * far + fan * f ** 1.5 * (0.7 + 0.3 * rise + 0.35 * sinks);
      if (y > -0.3) jet(13 + n1 * 6 + c, Math.cos(a) * out, y, Math.sin(a) * out, (0.72 * (1 - f) ** 0.8 + 0.15) * (0.8 + 0.45 * r('js', n1, c)), f, a, 1.3 + 2.4 * f);
    }
  }
  // The crown: thrown off as it shoots up, each on its own way over and down, drawn long along it.
  for (let i = 0; i < 34; i++) {
    const a = i * 2.399963 + r('ca', i), from = 0.06 + 0.3 * r('cw', i), u = t - from;
    if (u <= 0) continue;
    const vy = 6.5 + 7 * r('cv', i), vr = 1.6 + 3.4 * r('cr', i), y = 1 + vy * u - 7.2 * u * u, x = 0.5 + vr * u;
    if (y < -0.3) continue;
    const vv = vy - 14.4 * u, long = Math.hypot(vr, vv);
    drop(true, Math.cos(a) * x, y, Math.sin(a) * x, (0.2 + 0.34 * r('cs', i) ** 2) * clamp(u * 7), { tall: -Math.min(2.6, 1 + long * 0.13), torn: clamp((u - 1) * 0.7), turn: Math.atan2(Math.cos(a), Math.sin(a)), roll: Math.acos(clamp((vv / long + 1) / 2) * 2 - 1), look: 0 });
  }
  // The ring: low, run out over the water, thinning as it goes.
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + 0.3 * r('ra', i), u = Math.max(0, t - 0.08), far = 0.9 + (i % 3 ? 3.1 : 2) * (1 - Math.exp(-u * 2.6)) * (0.8 + 0.35 * r('rr', i)), size = (0.5 + 0.5 * r('rs', i)) * clamp(u * 7) * (1 - 0.4 * tear);
    drop(false, Math.cos(a) * far, size * (0.25 + 0.75 * Math.max(0, Math.sin(Math.min(1, u / 0.8) * Math.PI))), Math.sin(a) * far, size, { tall: 0.8, torn: clamp((t - 0.45 - 0.5 * r('rt', i)) / 1.2), lean: [Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6], turn: a, look: i });
  }
}

/** One of them, from the sheet it was laid on into the picture of all: at its place, its size. */
function put(q: Going, from: BlastPicture, to: BlastPicture): void {
  const { k, b, y, wet, t } = q;
  // What still burns inside lights its smoke a while longer than the missile's: it is seen for less time.
  const lit = 0.85 * clamp(1.25 - t / 4);
  const lobes = (a: Float32Array, n: number, into: Float32Array, at: number): number => {
    for (let i = 0; i < n * LOBE && at * LOBE + LOBE <= into.length; i += LOBE) {
      const o = at++ * LOBE;
      for (let c = 0; c < LOBE; c++) into[o + c] = a[i + c]!;
      into[o] = b.x + a[i]! * k;
      into[o + 2] = b.z + a[i + 2]! * k;
      into[o + 3] = a[i + 3]! * k;
      into[o + 1] = y + a[i + 1]! * k;
      // (Never quite pale: it thins out as smoke, not as a cloud.)
      into[o + 6] = a[i + 6]! * 0.55;
      into[o + 11] = Math.max(a[i + 11]!, lit);
    }
    return at;
  };
  if (wet) water(q, to);
  else {
    to.bigs = lobes(from.big, from.bigs, to.big, to.bigs);
    to.smalls = lobes(from.small, from.smalls, to.small, to.smalls);
  }
  for (let i = 0; i < from.thrown * PIECE; i += PIECE) {
    // (Off the water only sparks fly.)
    if ((wet && from.pieces[i + 12]! < 1.5) || to.thrown * PIECE + PIECE > to.pieces.length) continue;
    const o = to.thrown++ * PIECE;
    for (let c = 0; c < PIECE; c++) to.pieces[o + c] = from.pieces[i + c]!;
    to.pieces[o] = b.x + from.pieces[i]! * k;
    to.pieces[o + 1] = y + from.pieces[i + 1]! * k;
    to.pieces[o + 2] = b.z + from.pieces[i + 2]! * k;
    to.pieces[o + 3] = from.pieces[i + 3]! * k * 1.25;
  }
  const f = from.fire, l = from.flash, burns = wet ? f.k * clamp(1 - t / 0.8) : Math.max(f.k, 0.6 * lit);
  if (burns > to.fire.k) Object.assign(to.fire, { x: b.x + f.x * k, y: y + f.y * k, z: b.z + f.z * k, k: burns, reach: 60 * k });
  // (Its flash is no blink of the whole page: they come by threes.)
  if (l.star > 0 || l.white > 0) Object.assign(to.flash, { x: b.x + l.x * k, y: y + l.y * k + 0.3, z: b.z + l.z * k, star: l.star * k * 0.75, turn: l.turn + b.x, white: l.white * 0.32 });
  if (from.shell.r > 0) Object.assign(to.shell, { r: from.shell.r * k, k: from.shell.k * 0.6 });
}

export default defineSystem<State>({
  id: 'lights.fighting.small-blast',
  order: 48,
  create(ctx) {
    const st: State = { shape: null, picture: null, sheet: null, going: [], marks: [], n: 0, since: 0, trail: [], eye: null, air: [] };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    const p = st.picture;
    if (!p || (!st.going.length && !st.marks.length && !st.trail.length && !p.bigs && !p.fire.k)) return;
    for (const q of st.marks) {
      q.t += dt;
      q.at.k = clamp((q.t - 0.1) * 6) * clamp((SMALL.mark - q.t) / SMALL.fades);
      q.at.glow = clamp(1 - q.t / 11);
    }
    st.marks = st.marks.filter((q) => q.t < SMALL.mark);
    p.marks = st.marks.map((q) => q.at);
    p.clock += dt;
    // (The first frame of one is the hit itself, however long that frame was.)
    for (const q of st.going) if (!q.fresh) q.t += q.t < 0.2 ? Math.min(dt, 1 / 30) : dt;
    st.going = st.going.filter((q) => (q.wet ? q.t < WET : paced(q.t, q.b.brisk) < BEAT.gone));
    for (const q of st.trail) q.t += dt;
    if (st.trail.length) st.trail = st.trail.filter((q) => q.t < q.life);
    for (const q of st.air) q.t += dt;
    if (st.air.length) st.air = st.air.filter((q) => q.t < AIR + dt);
    // On twos, as the missile's; what has only just gone off, on ones.
    const young = Math.min(9, ...st.going.map((q) => q.t));
    if ((st.since += dt) < (young < 0.25 ? 0 : young < 1.2 || st.trail.length ? 1 / 24 : 1 / 12) - 0.004) return;
    st.since = 0;
    p.bigs = p.smalls = p.thrown = 0;
    p.fire.k = p.flash.star = p.flash.white = p.shell.r = p.shell.k = 0;
    p.fresh = true;
    for (const q of st.going) {
      q.fresh = false;
      layBlast(q.plan, paced(q.t, q.b.brisk), q.g, signals.wind(q.b.x, q.b.z), st.sheet!);
      put(q, st.sheet!, p);
    }
    tail(st, p);
    for (const q of st.air) {
      const k = clamp(1 - q.t / AIR);
      if (k > p.fire.k) Object.assign(p.fire, { x: q.x, y: q.y, z: q.z, k: 0.9 * k, reach: 14 * q.size });
      if (k * 0.9 > p.flash.star) Object.assign(p.flash, { x: q.x, y: q.y, z: q.z, star: 0.9 * k * q.size, turn: q.x });
    }
  },
  dispose(st, ctx) {
    states.delete(ctx.stage);
    if (st.picture) setSmallBlasts(null);
  },
});
