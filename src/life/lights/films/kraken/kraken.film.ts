// The first kraken beaten (Slice 06). Owner: Slice.
//
//   on the way in   the kraken she has just beaten goes on dying where it is; out of the sea beside her one last arm rises,
//                   and as the view comes down over her stern it falls across her deck
//   to 3.3 s        low over her stern: it grips; it goes slack, and slides off her the way it came, its tip last
//   3.3 to 6.2 s    the camera goes over the water to its great eye: half shut, it opens, finds her, looks; then its lids
//                   come down and it goes under
//   6.2 to 8.6 s    back over her: the sea closes in rings, her crew cheer; and on to her helm
//
// The kraken is hers, taken over from its rules as they have it: its arms, its head, where they are. Seen again from the
// Almanac it is the film's own (../../fighting/kraken/acting.ts). As it ends hers is gone, its hoard afloat where it went down.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { directionOf } from '@/empire/voyage/sailing';
import { easeIn, easeInOut } from '@/life/motion/ease';
import type { PoseName } from '@/parts/people/pose';
import { Drape, stageKraken, type Staged } from '../../fighting/kraken/acting';
import lines from '../../fighting/kraken/kraken.lines';
import kraken, { KRAKEN, type Arm, type KrakenNow } from '../../fighting/kraken/kraken.rules';
import { LIMB } from '../../fighting/kraken/limb';
import { Fx, splashAt } from '../../sea/acts/gun.show';
import { momentOf, soundAt } from '../../sound/hooks';
import { defineFilm, type FilmKit, type Place } from '../film';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Frame, type Shot } from '../shots';

/** When each shot is over, and how long the camera takes to the next. */
const CUT = { eye: 3.3, toEye: 1.0, sea: 6.1, toSea: 1.2, end: 8.6 } as const;
/** The last arm falls on her, has fallen; goes slack, begins to slide, is off her; its eye opens, its lids come down, it goes under, the sea has closed. */
const AT = { falls: -0.25, lies: 0.3, slack: 0.95, slide: 1.25, off: 3.0, opens: 3.9, shuts: 5.0, under: 5.3, closed: 6.9, cheer: 6.5 } as const;

const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));
const share = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
const sizeOf = (k: FilmKit): number => KRAKEN.size[k.kind] ?? 1;
/** Where its head lies: off her beam, a little ahead (columns, for a size of 1). */
const HEAD = { across: 6.3, ahead: 1.6 } as const;

/** The kraken she has just beaten, if it is still there. */
const beaten = (k: FilmKit): KrakenNow | null => {
  const now = k.still ? null : contentOf(k.empire, kraken)?.now;
  return now?.ending === 'won' ? now : null;
};
/** Where its head is from her: across (+ to starboard) and ahead (columns). */
function headFrom(k: FilmKit, at: Place, z: number): readonly [number, number] {
  const now = beaten(k);
  if (!now) return [HEAD.across * z, HEAD.ahead * z];
  const [fx, fz] = directionOf(at.heading), rx = now.head.x - at.x, rz = now.head.z - at.z;
  return [fx * rz - fz * rx, fx * rx + fz * rz];
}

function shots(k: FilmKit, at: Place): readonly Shot[] {
  const z = sizeOf(k), her = herShape(k.stage, k.voyage), c = her.clear, half = her.long / 2, up = her.rail(c);
  // Its eye on her bow's side, as its head faces her. (Told as though its head lay to starboard: the film is seen from that side.)
  const [a, hz] = headFrom(k, at, z), hx = Math.abs(a), d = Math.hypot(hx, hz) || 1, fx = -hx / d, fz = -hz / d;
  const e = [hx + (1.35 * fx + 1.56 * fz) * z, 2.15 * z, hz + (1.35 * fz - 1.56 * fx) * z] as const;
  // (An eye so far toward her from it, and so far to the side.)
  const by = (to: number, aside: number, y: number): readonly [number, number, number] => [e[0] + (fx * to + fz * aside) * z, y * z, e[2] + (fz * to - fx * aside) * z];
  const on = (to: number, aside: number, y: number): readonly [number, number, number] => [e[0] + (fx * to + fz * aside) * z, e[1] + y * z, e[2] + (fz * to - fx * aside) * z];
  return [
    {
      till: CUT.eye,
      from: { eye: [-2.5 * z - half * 0.35, up + 2.75 * z, c - half * 1.2 - 2.3 * z], at: [0.95 * z, up + 0.55 * z, c + 0.2], fov: 42 },
      to: { eye: [-3.0 * z - half * 0.35, up + 2.45 * z, c - half * 1.2 - 1.6 * z], at: [1.1 * z, up + 0.5 * z, c + 0.2], fov: 42 },
    },
    {
      till: CUT.sea,
      into: CUT.toEye,
      from: { eye: by(4.28, 3.05, 1.95), at: on(0.14, -0.53, -0.12), fov: 36 },
      to: { eye: by(3.7, 2.5, 1.75), at: on(0.11, -0.44, -0.3), fov: 36 },
    },
    {
      till: CUT.end,
      into: CUT.toSea,
      move: 'rest',
      from: { eye: [-4.6 * z - half * 0.4, 2.9 * z, -half - 2.2 * z], at: [1.6 * z, 0.45, c * 0.5], fov: 42 },
      to: { eye: [-5.4 * z - half * 0.4, 4.0 * z, -half - 2.9 * z], at: [2.0 * z, 0.35, c * 0.5], fov: 42 },
    },
  ];
}

/**
 * Hers, taken over as it is, and the arm that falls on her: one gone under already (whole, if there is one), or one it had
 * not shown, comes up beside her; else the one nearest her.
 */
function taken(now: KrakenNow, foot: { x: number; z: number }, yaw: number): { kn: KrakenNow; last: Arm } {
  const kn: KrakenNow = { ...now, arms: now.arms.map((a) => ({ ...a, aim: null, sweep: null, holds: null })), head: { ...now.head, lane: null }, attack: null, turning: null, ink: null, spear: null };
  const under = kn.arms.filter((a) => a.phase === 'gone');
  let last = under.find((a) => a.taken < kn.armOf) ?? null;
  if (!last && kn.arms.length < 8) kn.arms.push((last = { ...kn.arms[0]!, i: kn.arms.length, phase: 'gone' }));
  last ??= under[0] ?? null;
  if (last) Object.assign(last, { x: foot.x, z: foot.z, yaw, phase: 'rise', pt: 0, taken: 0, hitAt: -Infinity, fresh: false, moved: false });
  else last = kn.arms.reduce((p, q) => (Math.hypot(q.x - foot.x, q.z - foot.z) < Math.hypot(p.x - foot.x, p.z - foot.z) ? q : p));
  return { kn, last };
}

/** The film's own kraken: its head off her beam, one arm over her, three about it, two severed. */
function cast(z: number, f: Frame, c: number): KrakenNow {
  const spot = (across: number, ahead: number): { x: number; z: number } => {
    const [x, , zz] = pointOf(f, [across, 0, ahead]);
    return { x, z: zz };
  };
  const head = spot(HEAD.across * z, HEAD.ahead * z);
  const yaw = Math.atan2(f.x - head.x, f.z - head.z);
  const spots: readonly (readonly [number, number])[] = [[2.2 * z, c], [4.2 * z, HEAD.ahead * z + 3.6 * z], [7.4 * z, HEAD.ahead * z - 3.6 * z], [9.0 * z, HEAD.ahead * z + 3.2 * z], [9, 0], [8, 1]];
  const arms: Arm[] = spots.map(([a, b], i) => {
    const p = spot(a, b);
    return { i, x: p.x, z: p.z, phase: i < 4 ? 'up' : 'gone', pt: 0, taken: i < 4 ? 1 : 3, hitAt: -Infinity, yaw: Math.atan2(f.x - p.x, f.z - p.z), aim: null, sweep: null, fresh: false, moved: false, holds: null };
  });
  return {
    n: -1, t: 5, arms, armOf: 3, severs: 1, size: z, ending: 'won', endAt: 0, attacks: 1, attack: null, last: null, ink: null, turning: null, angry: 0, echo: null, shore: false, stuck: 0, spear: null, speared: false,
    head: { x: head.x, z: head.z, phase: 'lurk', pt: 0, taken: 9, of: 10, hitAt: -Infinity, yaw, lane: null, next: null, roamed: 0, sated: false, more: false, ducks: 0, ballAt: -Infinity },
  };
}

export default defineFilm({
  id: 'kraken',
  name: () => lines.line('kraken.card'),
  seconds: CUT.end,
  named: 6.7,
  still: 4.75,
  passes: true,
  due(k) {
    const now = contentOf(k.empire, kraken)?.now;
    if (!now || now.ending !== 'won' || now.t - now.endAt < 0.55 || !k.voyage.helm) return null;
    const b = k.voyage.boat;
    return { x: b.x, z: b.z, heading: b.heading };
  },
  side: (k, at) => (beaten(k) ? (headFrom(k, at, 1)[0] < 0 ? -1 : 1) : null),
  shots,
  open(k, f, again) {
    const { stage, voyage } = k, z = sizeOf(k), her = herShape(stage, voyage), c = her.clear, real = again ? null : beaten(k);
    const foot = her.half(c) + 1.5 * z, spot = pointOf(f, [foot, 0, c]), toHer = Math.atan2(f.x - spot[0], f.z - spot[2]);
    const own = cast(z, f, c), { kn, last } = real ? taken(real, { x: spot[0], z: spot[2] }, toHer) : { kn: own, last: own.arms[0]! };
    const fx = new Fx(stage), crew = new Crew(stage, her.crew);
    const drape = new Drape(foot, her.half(c), her.rail(c), LIMB.r * 0.5 * z), q = new Float64Array(2), base = SEA_Y - 0.03;
    let slide = 0, heave = 0, clock = 0, done = 0, left = Infinity, spent = 0;
    const lay = (out: Float64Array, len: number): void => {
      // (As long as its way over her: it is stretched a little as it grips.)
      const n = out.length / 3 - 1, seg = Math.max(len, Math.min(len * 1.3, drape.long)) / n;
      for (let j = 0; j <= n; j++) {
        // (It trembles as it grips; limp, a slow wave is all that is left in it.)
        const s = j * seg - slide, u = j / n, grip = share(clock, AT.lies - 0.1, AT.lies + 0.2) * (1 - share(clock, AT.slack - 0.2, AT.slide));
        drape.at(s, q);
        const p = pointOf(f, [q[0]!, 0, c + 0.1 * Math.sin(u * 5 + clock * 1.3) * u + 0.018 * grip * Math.sin(clock * 37 + j)]);
        out[j * 3] = p[0];
        out[j * 3 + 1] = SEA_Y + q[1]! + (Math.abs(q[0]!) < her.half(c) + 0.6 ? heave : 0);
        out[j * 3 + 2] = p[2];
      }
    };
    const st: Staged = {
      k: kn, her: { x: f.x, z: f.z }, dt: 0, churns: true, made: false,
      act: { arm: last.i, lay, hold: real ? 0 : 1, hurry: !real, head: { up: real ? 0.5 : 0.9, lean: 0.35, roll: 0, open: 0.8, swell: 0, lid: 0.5, rate: 3, damp: 0.9, shade: 0.5, at: [f.x, 1.4, f.z], gaze: 0.4, away: 0.3, glare: 0.2 } },
    };
    if (real) kn.head.phase = 'lurk';
    stageKraken(stage, st);
    const once = (n: number, t: number, at: number, run: () => void): void => {
      if (done & (1 << n) || t < at || left <= t) return;
      done |= 1 << n;
      run();
    };
    const splash = (across: number, ahead: number, size: number): void => {
      const p = pointOf(f, [across, 0, ahead]);
      splashAt(fx, stage, p[0], p[2], size);
      wakeRing(stage, p[0], p[2], 0.7 * size, 3 * size, 2.2);
    };
    return {
      ready: () => st.made,
      step(t, dt) {
        clock = t;
        fx.step(dt);
        st.dt = dt;
        st.her.x = f.x;
        st.her.z = f.z;
        kn.t += real ? dt : 0;
        const { act } = st, h = act.head, m = herFrame(stage, voyage), hx = kn.head.x, hz = kn.head.z;
        if (!real) act.hurry = t <= 0;
        heave = m ? m[13]! - base : 0;
        // The arm over her: slack, then drawn off her by its own weight, slow at first.
        const limp = share(t, AT.slack, AT.slide + 0.5), off = share(t, AT.slide, AT.off);
        drape.set(easeInOut(limp));
        slide = (0.35 * off + 0.65 * easeIn(off)) * (LIMB.length * z * 1.3 + 1.6);
        if (real) act.hold = t > left ? Math.max(0, act.hold! - dt * 4) : easeIn(share(t, AT.falls, AT.lies));
        for (const a of kn.arms) a.pt += dt * (a === last && a.phase === 'rise' ? 1.25 : 1);
        if (last.phase === 'rise' && last.pt >= KRAKEN.rise) [last.phase, last.pt] = ['up', 0];
        const fall = (i: number, at: number): void => {
          const a = kn.arms[i]!;
          if (!real && t >= at && a.phase === 'up') [a.phase, a.pt] = ['dive', 0];
        };
        fall(1, 0.35);
        fall(2, 0.05);
        fall(3, 1.1);
        for (const a of kn.arms) {
          if (a.phase === 'dive' && a.pt >= (kn.ending === 'won' ? KRAKEN.dying : KRAKEN.dive)) a.phase = 'gone';
          else if (a.phase === 'beaten' && a.pt >= KRAKEN.beaten) a.phase = 'gone';
        }
        if (off >= 1 && act.arm >= 0) [last.phase, act.arm] = ['gone', -1];
        // Its head: spent behind the arm; then its eye; then down.
        const gone = t > left ? share(t, left, left + 1.1) : 0;
        const look = easeInOut(share(t, AT.opens, AT.opens + 0.75)), shut = Math.max(gone, easeInOut(share(t, AT.shuts, AT.shuts + 0.8))), down = Math.max(easeIn(gone), easeIn(share(t, AT.under, AT.closed)));
        h.up = (t < CUT.eye - 0.4 ? 0.95 - 0.5 * share(t, 0, 2.2) : 0.42) - 4.6 * down;
        h.lean = 0.3 - 0.22 * share(t, 1.2, 3) + 0.25 * down;
        h.roll = f.side * (0.12 + 0.2 * share(t, 0.8, 3) + 0.3 * down);
        h.open = 0.85 * (1 - share(t, 0.3, 2.6)) + 0.1;
        h.swell = -0.1 * share(t, 2, 6);
        h.lid = 0.12 + 0.68 * look - 1.15 * shut;
        h.gaze = Math.max(0.15, look);
        h.glare = 0.16 * (1 - look);
        spent = t > left ? share(t, left + 0.6, left + 1.6) : share(t, AT.closed - 0.4, AT.closed + 0.6);
        h.shade = 0.5 * (1 - spent);
        h.rate = down > 0 ? 4 : 2.6;
        [h.at[0], h.at[1], h.at[2]] = [f.x, 1.5 * z, f.z];
        // (Beaten, it turns the last of the way to face her.)
        const turn = Math.atan2(f.x - hx, f.z - hz) - kn.head.yaw, near = turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI));
        kn.head.yaw += near * Math.min(1, dt * 2.2);
        st.churns = t < Math.min(left, AT.closed - 0.6);
        if (real)
          once(6, t, AT.lies - 0.06, () => {
            // It lands on her with its weight.
            splash(-her.half(c) - 0.4, c, 1);
            splash(her.half(c) + 0.7, c, 0.8);
            soundAt(stage, 'kraken-blow', { x: f.x, z: f.z }, { gain: 0.8, rate: 0.65 });
          });
        once(0, t, AT.slide + 1.15, () => splash(her.half(c) + 0.7, c, 0.8));
        once(1, t, AT.off - 0.12, () => {
          splash(1.7 * z, c, 0.9);
          soundAt(stage, 'kraken-blow', { x: f.x, z: f.z }, { gain: 0.5, rate: 0.8 });
        });
        once(2, t, AT.slack, () => soundAt(stage, 'kraken-call', { x: hx, z: hz }, { gain: 0.8, rate: 0.78 }));
        once(3, t, AT.under + 0.35, () => {
          kn.head.phase = 'sink';
          soundAt(stage, 'kraken-blow', { x: hx, z: hz }, { gain: 0.7, rate: 0.7 });
        });
        once(4, t, AT.closed, () => (kn.head.phase = 'gone'));
        once(5, t, AT.cheer, () => momentOf(stage, 'won'));
        const pose: readonly PoseName[] = t < AT.falls - 0.5 ? STARE : t < AT.slide + 0.5 ? COWER : t < AT.cheer ? STARE : CHEER;
        crew.step(m, pose, hx, hz, dt);
      },
      leave(skipped) {
        crew.leave();
        // (Its rules are done with it now, its bar with them: what still shows of it is the film's.)
        contentOf(k.empire, kraken)?.over();
        if (!skipped) return;
        // Whatever of it is still up goes under at once, by itself.
        left = clock;
        kn.ending = 'fled';
        for (const a of kn.arms) if (a.phase !== 'gone') [a.phase, a.pt] = ['dive', 0];
      },
      after: () => !crew.gone || fx.count > 0 || (left < Infinity && (spent < 1 || kn.arms.some((a) => a.phase !== 'gone'))),
      close() {
        stageKraken(stage, null);
        crew.release();
        fx.release();
        contentOf(k.empire, kraken)?.over();
      },
    };
  },
});

const COWER: readonly PoseName[] = ['cover', 'panic', 'cover'];
const STARE: readonly PoseName[] = ['look', 'stand', 'look'];
const CHEER: readonly PoseName[] = ['cheer', 'cheer', 'wave'];
