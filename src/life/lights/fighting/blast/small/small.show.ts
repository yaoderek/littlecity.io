// (Fighting 41) The small blast: the mortar's shell, the glider's bombs, a fire ship. It is the missile's own (Look 07,
// ../../../sea/missile/blast/shape.ts) laid at a third of its size and sooner over, and drawn by the same hand
// (src/render/blast-pass.ts): the flash, fire inside its billows, smoke rolling up into a little cap and thinning, earth and
// splinters thrown, a mark left on the land. Into the sea its billows are water: thrown up white with the fire inside for a
// moment, then falling back. Owner: Fighting.
//
// `readySmall` has its room and its shaders made ahead (a gun that can throw one asks); `smallBlast` sets one off.

import { SEA_Y } from '@/core/grid';
import { defineSystem, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/boats/afloat';
import { groundOf } from '@/life/lights/sea/missile/blast/blast.show';
import { BEAT, layBlast, planBlast, type Ground } from '@/life/lights/sea/missile/blast/shape';
import { phoneSized } from '@/life/quality';
import { blastPicture, LOBE, MARKS, PIECE, setSmallBlasts, SPRAY, type BlastPicture } from '@/render/blasts';
import type { ShapePlan } from '@/resolve/plan';

/** Its size beside the missile's; at once at most; what each has room for; a mark's seconds, and how long it takes to go. */
const SMALL = { size: 0.3, most: 4, big: 108, bits: 190, pieces: 42, mark: 45, fades: 12 } as const;
/** Seconds until one into the sea has fallen back. */
const WET = 3.6;

export interface SmallBlast {
  x: number;
  /** What it came down on; null: the sea. */
  y: number | null;
  z: number;
  /** Times the mortar's own size (left out: 1). */
  big?: number;
  /** The way it flew, level (left out: straight down). */
  dir?: readonly [number, number];
}
interface Going {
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
}
const states = new WeakMap<LifeStage, State>();

const EARTH = [[0.5, 0.37, 0.25], [0.62, 0.5, 0.35], [0.78, 0.72, 0.62]] as const, TIMBER = [[0.55, 0.39, 0.26], [0.68, 0.5, 0.33], [0.42, 0.3, 0.22]] as const;
const lessMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** How far the missile's own blast is on, `t` seconds into this one: soon over, its end more so. */
const paced = (t: number): number => 1.7 * t + 0.55 * Math.max(0, t - 1) ** 2;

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
  st.going.push({ b, plan, g, y, k, wet, t: 0, fresh: true });
  st.since = 1;
  if (wet || hull) for (const [r, far, life] of [[0.5, 5, 1.9], [0.3, 7, 2.5]] as const) wakeRing(stage, b.x, b.z, r * (b.big ?? 1), far * (b.big ?? 1), life);
  if (under.water) return;
  st.marks.push({ at: { x: b.x, y, z: b.z, r: 3.1 * (b.big ?? 1), k: 0, glow: 0 }, t: 0 });
  if (st.marks.length > MARKS) st.marks.shift();
}

const clamp = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (v: number): number => clamp(v) ** 2 * (3 - 2 * clamp(v));

/** One of them, from the sheet it was laid on into the picture of all: at its place, its size. */
function put(q: Going, from: BlastPicture, to: BlastPicture): void {
  const { k, b, y, wet, t } = q, falls = wet ? 1 - 0.86 * smooth((t - 1) / 1.9) : 1, tears = wet ? clamp((t - 1.5) / (WET - 1.7)) : 0;
  const lobes = (a: Float32Array, n: number, into: Float32Array, at: number): number => {
    for (let i = 0; i < n * LOBE && at * LOBE + LOBE <= into.length; i += LOBE) {
      const o = at++ * LOBE;
      for (let c = 0; c < LOBE; c++) into[o + c] = a[i + c]!;
      into[o] = b.x + a[i]! * k;
      into[o + 1] = y + a[i + 1]! * k * falls;
      into[o + 2] = b.z + a[i + 2]! * k;
      into[o + 3] = a[i + 3]! * k;
      if (!wet) continue;
      into[o + 5] = a[i + 5]! * smooth(1.25 - t / 0.55);
      into[o + 7] = SPRAY;
      into[o + 11] = a[i + 11]! * clamp(1 - t);
      into[o + 14] = Math.max(a[i + 14]!, tears * (0.75 + 0.5 * ((i * 0.618) % 1)));
    }
    return at;
  };
  to.bigs = lobes(from.big, from.bigs, to.big, to.bigs);
  to.smalls = lobes(from.small, from.smalls, to.small, to.smalls);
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
  const f = from.fire, l = from.flash, burns = f.k * (wet ? clamp(1 - t / 0.8) : 1);
  if (burns > to.fire.k) Object.assign(to.fire, { x: b.x + f.x * k, y: y + f.y * k, z: b.z + f.z * k, k: burns, reach: 60 * k });
  // (Its flash is no blink of the whole page: they come by threes.)
  if (l.star > 0 || l.white > 0) Object.assign(to.flash, { x: b.x + l.x * k, y: y + l.y * k + 0.3, z: b.z + l.z * k, star: l.star * k * 0.75, turn: l.turn + b.x, white: l.white * 0.32 });
  if (from.shell.r > 0) Object.assign(to.shell, { r: from.shell.r * k, k: from.shell.k * 0.6 });
}

export default defineSystem<State>({
  id: 'lights.fighting.small-blast',
  order: 48,
  create(ctx) {
    const st: State = { shape: null, picture: null, sheet: null, going: [], marks: [], n: 0, since: 0 };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    const p = st.picture;
    if (!p || (!st.going.length && !st.marks.length && !p.bigs && !p.fire.k)) return;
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
    st.going = st.going.filter((q) => (q.wet ? q.t < WET : paced(q.t) < BEAT.gone));
    // On twos, as the missile's; what has only just gone off, on ones.
    const young = Math.min(9, ...st.going.map((q) => q.t));
    if ((st.since += dt) < (young < 0.25 ? 0 : young < 1.2 ? 1 / 24 : 1 / 12) - 0.004) return;
    st.since = 0;
    p.bigs = p.smalls = p.thrown = 0;
    p.fire.k = p.flash.star = p.flash.white = p.shell.r = p.shell.k = 0;
    p.fresh = true;
    for (const q of st.going) {
      q.fresh = false;
      layBlast(q.plan, paced(q.t), q.g, signals.wind(q.b.x, q.b.z), st.sheet!);
      put(q, st.sheet!, p);
    }
  },
  dispose(st, ctx) {
    states.delete(ctx.stage);
    if (st.picture) setSmallBlasts(null);
  },
});
