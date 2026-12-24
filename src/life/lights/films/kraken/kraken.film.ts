// The first kraken beaten (Slice 06). Owner: Slice.
//
//   0 to 3.1 s    low over her stern: the arm that lies across her deck, gripping; it goes slack, and slides off her the way
//                 it came, over the rail, its tip last; behind it its other arms are thrown up and fall away
//   3.1 to 6.4 s  its great eye, close, over the water: half shut, it opens, finds her, looks; then its lids come down
//                 and it goes under
//   6.4 to 9 s    from over her: the sea closes in rings, her crew cheer
//
// The kraken shown is the film's own (../../fighting/kraken/acting.ts), so it is the same film whatever hers was doing as it
// was beaten, and again from the Almanac. As it ends hers is gone, its hoard afloat where it went down.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { wakeRing } from '@/life/boats/afloat';
import { easeIn, easeInOut } from '@/life/motion/ease';
import type { PoseName } from '@/parts/people/pose';
import { Drape, stageKraken, type Staged } from '../../fighting/kraken/acting';
import lines from '../../fighting/kraken/kraken.lines';
import kraken, { KRAKEN, type Arm, type KrakenNow } from '../../fighting/kraken/kraken.rules';
import { LIMB } from '../../fighting/kraken/limb';
import { Fx, splashAt } from '../../sea/acts/gun.show';
import { momentOf, soundAt } from '../../sound/hooks';
import { defineFilm, type FilmKit } from '../film';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Frame, type Shot } from '../shots';

/** When each shot is over. */
const CUT = { eye: 3.1, sea: 6.4, end: 9 } as const;
/** The arm goes slack, begins to slide, is off her; its eye opens, its lids come down, it goes under, the sea has closed. */
const AT = { slack: 0.7, slide: 1.0, off: 2.8, opens: 3.35, shuts: 4.8, under: 5.1, closed: 6.9, cheer: 6.5 } as const;

const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));
const share = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
const sizeOf = (k: FilmKit): number => KRAKEN.size[k.kind] ?? 1;
/** Where its head lies: off her beam, a little ahead (columns, for a size of 1). */
const HEAD = { across: 6.3, ahead: 1.6 } as const;

function shots(k: FilmKit): readonly Shot[] {
  const z = sizeOf(k), her = herShape(k.stage, k.voyage), c = her.clear, half = her.long / 2, up = her.rail(c);
  // Its eye on her bow's side, as its head faces her.
  const hx = HEAD.across * z, hz = HEAD.ahead * z, d = Math.hypot(hx, hz), fx = -hx / d, fz = -hz / d;
  const e = [hx + (1.35 * fx + 1.56 * fz) * z, 2.15 * z, hz + (1.35 * fz - 1.56 * fx) * z] as const;
  return [
    {
      till: CUT.eye,
      from: { eye: [-2.5 * z - half * 0.35, up + 2.75 * z, c - half * 1.2 - 2.3 * z], at: [0.95 * z, up + 0.55 * z, c + 0.2], fov: 42 },
      to: { eye: [-3.0 * z - half * 0.35, up + 2.45 * z, c - half * 1.2 - 1.6 * z], at: [1.1 * z, up + 0.5 * z, c + 0.2], fov: 42 },
    },
    {
      till: CUT.sea,
      from: { eye: [e[0] - 4.9 * z, 1.95 * z, e[2] + 1.9 * z], at: [e[0], e[1] - 0.12 * z, e[2] - 0.55 * z], fov: 36 },
      to: { eye: [e[0] - 4.2 * z, 1.75 * z, e[2] + 1.5 * z], at: [e[0], e[1] - 0.3 * z, e[2] - 0.45 * z], fov: 36 },
    },
    {
      till: CUT.end,
      move: 'rest',
      from: { eye: [-4.6 * z - half * 0.4, 2.9 * z, -half - 2.2 * z], at: [1.6 * z, 0.45, c * 0.5], fov: 42 },
      to: { eye: [-5.4 * z - half * 0.4, 4.0 * z, -half - 2.9 * z], at: [2.0 * z, 0.35, c * 0.5], fov: 42 },
    },
  ];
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
    n: -1, t: 5, arms, armOf: 3, severs: 1, size: z, ending: 'won', endAt: 0, attacks: 1, attack: null, last: null, ink: null, turning: null, angry: 0, echo: null, shore: false, spear: null, speared: false,
    head: { x: head.x, z: head.z, phase: 'lurk', pt: 0, taken: 9, of: 10, hitAt: -Infinity, yaw, lane: null, next: null, roamed: 0, sated: false, more: false, ducks: 0, ballAt: -Infinity },
  };
}

export default defineFilm({
  id: 'kraken',
  name: () => lines.line('kraken.card'),
  seconds: CUT.end,
  named: 6.7,
  still: 4.4,
  due(k) {
    const now = contentOf(k.empire, kraken)?.now;
    if (!now || now.ending !== 'won' || now.t - now.endAt < 0.55 || !k.voyage.helm) return null;
    const b = k.voyage.boat;
    return { x: b.x, z: b.z, heading: b.heading };
  },
  shots,
  open(k, f) {
    const { stage, voyage } = k, z = sizeOf(k), her = herShape(stage, voyage), c = her.clear;
    const kn = cast(z, f, c), fx = new Fx(stage), crew = new Crew(stage, her.crew), boat = voyage.boat as { speed: number };
    const speed = boat.speed, drape = new Drape(her.half(c) + 1.5 * z, her.half(c), her.rail(c), LIMB.r * 0.5 * z), q = new Float64Array(2), base = SEA_Y - 0.03;
    boat.speed = 0;
    let slide = 0, heave = 0, clock = 0, done = 0;
    const lay = (out: Float64Array, len: number): void => {
      // (As long as its way over her: it is stretched a little as it grips.)
      const n = out.length / 3 - 1, seg = Math.max(len, Math.min(len * 1.3, drape.long)) / n;
      for (let j = 0; j <= n; j++) {
        // (It trembles as it grips; limp, a slow wave is all that is left in it.)
        const s = j * seg - slide, u = j / n, grip = 1 - share(clock, AT.slack - 0.2, AT.slide);
        drape.at(s, q);
        const p = pointOf(f, [q[0]!, 0, c + 0.1 * Math.sin(u * 5 + clock * 1.3) * u + 0.018 * grip * Math.sin(clock * 37 + j)]);
        out[j * 3] = p[0];
        out[j * 3 + 1] = SEA_Y + q[1]! + (Math.abs(q[0]!) < her.half(c) + 0.6 ? heave : 0);
        out[j * 3 + 2] = p[2];
      }
    };
    const st: Staged = {
      k: kn, her: { x: f.x, z: f.z }, dt: 0, churns: true, made: false,
      act: { arm: 0, lay, hurry: true, head: { up: 0.9, lean: 0.35, roll: 0, open: 0.8, swell: 0, lid: 0.5, rate: 3, damp: 0.9, shade: 0.5, at: [f.x, 1.4, f.z], gaze: 0.4, away: 0.3, glare: 0.2 } },
    };
    stageKraken(stage, st);
    const once = (n: number, t: number, at: number, run: () => void): void => {
      if (done & (1 << n) || t < at) return;
      done |= 1 << n;
      run();
    };
    const splash = (across: number, ahead: number, size: number): void => {
      const p = pointOf(f, [across, 0, ahead]);
      splashAt(fx, stage, p[0], p[2], size);
      wakeRing(stage, p[0], p[2], 0.7 * size, 3 * size, 2.2);
    };
    const [hx, , hz] = pointOf(f, [HEAD.across * z, 0, HEAD.ahead * z]);
    return {
      ready: () => st.made,
      step(t, dt) {
        clock = t;
        fx.step(dt);
        st.dt = dt;
        st.act.hurry = t <= 0;
        const h = st.act.head, m = herFrame(stage, voyage);
        heave = m ? m[13]! - base : 0;
        // The arm over her: slack, then drawn off her by its own weight, slow at first.
        const limp = share(t, AT.slack, AT.slide + 0.5), off = share(t, AT.slide, AT.off);
        drape.set(easeInOut(limp));
        slide = (0.35 * off + 0.65 * easeIn(off)) * (LIMB.length * z * 1.3 + 1.6);
        for (const a of kn.arms) a.pt += dt;
        const fall = (i: number, at: number): void => {
          const a = kn.arms[i]!;
          if (t >= at && a.phase === 'up') [a.phase, a.pt] = ['dive', 0];
          else if (a.phase === 'dive' && a.pt >= KRAKEN.dying) a.phase = 'gone';
        };
        fall(1, 0.35);
        fall(2, 0.05);
        fall(3, 1.1);
        if (off >= 1) [kn.arms[0]!.phase, st.act.arm] = ['gone', -1];
        // Its head: spent behind the arm; then its eye; then down.
        const look = easeInOut(share(t, AT.opens, AT.opens + 0.75)), shut = easeInOut(share(t, AT.shuts, AT.shuts + 0.8)), down = easeIn(share(t, AT.under, AT.closed));
        h.up = (t < CUT.eye - 0.4 ? 0.95 - 0.5 * share(t, 0, 2.2) : 0.42) - 4.6 * down;
        h.lean = 0.3 - 0.22 * share(t, 1.2, 3) + 0.25 * down;
        h.roll = f.side * (0.12 + 0.2 * share(t, 0.8, 3) + 0.3 * down);
        h.open = 0.85 * (1 - share(t, 0.3, 2.6)) + 0.1;
        h.swell = -0.1 * share(t, 2, 6);
        h.lid = 0.12 + 0.68 * look - 1.15 * shut;
        h.gaze = Math.max(0.15, look);
        h.glare = 0.16 * (1 - look);
        h.shade = 0.5 * (1 - share(t, AT.closed - 0.4, AT.closed + 0.6));
        h.rate = down > 0 ? 4 : 2.6;
        [h.at[0], h.at[1], h.at[2]] = [f.x, 1.5 * z, f.z];
        st.churns = t < AT.closed - 0.6;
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
        once(5, t, CUT.sea - 0.05, () => momentOf(stage, 'won'));
        const pose: readonly PoseName[] = t < AT.slide + 0.5 ? COWER : t < AT.cheer ? STARE : CHEER;
        crew.step(m, pose, hx, hz, dt);
      },
      close() {
        stageKraken(stage, null);
        crew.release();
        fx.release();
        boat.speed = speed;
        contentOf(k.empire, kraken)?.over();
      },
    };
  },
});

const COWER: readonly PoseName[] = ['cover', 'panic', 'cover'];
const STARE: readonly PoseName[] = ['look', 'stand', 'look'];
const CHEER: readonly PoseName[] = ['cheer', 'cheer', 'wave'];
