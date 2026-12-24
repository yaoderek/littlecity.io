// The first sea serpent beaten (Slice 06). Owner: Slice. The kraken is dragged off her and sinks; the serpent is proud, and
// goes as it likes: it bows to her.
//
//   0 to 3 s      from her deck: it rears over her, taller than her mast, its frill spread, the sea running off it; then
//                 its frill folds, and its head begins to come down
//   3 to 5.9 s    beside her rail: its great head lowered level with her crew; it looks, its lids close, it bows, and one of
//                 them takes a hand to their hat
//   5.9 to 9 s    from over her quarter: all its length pours away under her keel, loop after loop, and the leaf of its
//                 tail last of all stands up out of the sea, and is gone
//
// The serpent shown is the film's own (../../fighting/serpent/acting.ts), its joints laid here along a line.

import { contentOf } from '@/empire/lights/shared/content';
import { wakeRing } from '@/life/boats/afloat';
import { clamp01, easeInOut, easeOut } from '@/life/motion/ease';
import type { PoseName } from '@/parts/people/pose';
import { stageSerpent, type Face, type Staged } from '../../fighting/serpent/acting';
import { BODY, JOINTS } from '../../fighting/serpent/body';
import lines from '../../fighting/serpent/serpent.lines';
import serpent, { SERPENT, type SerpentNow } from '../../fighting/serpent/serpent.rules';
import { Fx, splashAt } from '../../sea/acts/gun.show';
import { momentOf, soundAt } from '../../sound/hooks';
import { defineFilm, type FilmKit } from '../film';
import { Crew, herFrame, herShape, type HerShape } from '../her';
import { Line } from '../line';
import { pointOf, type Shot, type V3 } from '../shots';

const CUT = { bow: 3, away: 5.9, end: 9 } as const;
/** It stands tall, its frill folds; it shuts its eyes and bows; its length starts under her, its tail has gone. */
const AT = { tall: 1.5, folds: 1.9, shuts: 4.15, lifts: 5.5, gone: 8.5 } as const;

const share = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
const sizeOf = (k: FilmKit): number => SERPENT.size[k.kind] ?? 1;
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** Where it lies in each shot, told from her: its neck's foot, its head's back. */
const REAR = { foot: 6.6, ahead: 4.4 } as const;
/** Its head beside her: past her side, and along her. */
const BOW = { off: 3.15, ahead: -0.35 } as const;

function shots(k: FilmKit): readonly Shot[] {
  const z = sizeOf(k), her = herShape(k.stage, k.voyage), half = her.long / 2, side = her.half(0), up = her.rail(0);
  return [
    {
      till: CUT.bow,
      from: { eye: [-2.5 * z, up + 1.35 * z, -half - 2.7 * z], at: [2.6 * z, 3.0 * z, 2.2 * z], fov: 50 },
      to: { eye: [-2.9 * z, up + 1.15 * z, -half - 2.1 * z], at: [2.8 * z, 3.1 * z, 2.2 * z], fov: 50 },
    },
    {
      till: CUT.away,
      from: { eye: [side + 1.5 * z, up + 1.15 * z, BOW.ahead - 5.4 * z], at: [side + 0.95 * z, up + 0.5 * z, BOW.ahead], fov: 38 },
      to: { eye: [side + 1.25 * z, up + 0.95 * z, BOW.ahead - 4.7 * z], at: [side + 0.95 * z, up + 0.42 * z, BOW.ahead], fov: 38 },
    },
    {
      till: CUT.end,
      move: 'rest',
      from: { eye: [-6.4 * z, 4.3 * z, -half - 5.4 * z], at: [-1.3 * z, 0.3, 0.2 * z], fov: 46 },
      to: { eye: [-7.4 * z, 5.0 * z, -half - 5.8 * z], at: [-2.1 * z, 0.3, 0.2 * z], fov: 46 },
    },
  ];
}

/** Its line in the first two shots: from its head back down its neck, and away in loops. */
function reared(line: Line, z: number, head: V3, foot: readonly [number, number], t: number): void {
  const [a, u, h] = head, [fa, fh] = foot, da = a - fa, dh = h - fh;
  line.clear();
  // Its neck leaves its head backward, bellies out behind, and stands down into the sea.
  const P: readonly V3[] = [head, [a - da * 0.3 + 0.35 * z, u - 0.1 * z, h - dh * 0.3], [lerp(a, fa, 1.12), lerp(u, 0, 0.42), lerp(h, fh, 1.12)], [fa, -0.5 * z, fh]];
  for (let i = 0; i <= 24; i++) {
    const s = i / 24, q = 1 - s, w0 = q * q * q, w1 = 3 * q * q * s, w2 = 3 * q * s * s, w3 = s * s * s;
    line.add(w0 * P[0]![0] + w1 * P[1]![0] + w2 * P[2]![0] + w3 * P[3]![0], w0 * P[0]![1] + w1 * P[1]![1] + w2 * P[2]![1] + w3 * P[3]![1], w0 * P[0]![2] + w1 * P[1]![2] + w2 * P[2]![2] + w3 * P[3]![2]);
  }
  for (let i = 1; i <= 120; i++) {
    const d = i * 0.28 * z, bend = 0.55 * Math.sin(d * 0.11);
    line.add(fa + d * 0.8, z * (1.25 * Math.sin((d / z / BODY.wave) * Math.PI * 2 - 1.1 - t * 0.35) - 0.35) * Math.min(1, d / (1.6 * z)) - 0.5 * z * Math.max(0, 1 - d / (1.6 * z)), fh + d * (0.45 + bend * 0.4));
  }
}

/** Where it goes down for good, off her far side. */
const goes = (side: number, z: number): number => -(side + 5.2 * z);

/** Its line in the last: over from her far side, deep under her keel, up in a last loop and down through the sea. */
function away(line: Line, z: number, side: number, half: number): void {
  line.clear();
  const from = 17 * z, to = goes(side, z), n = 150;
  for (let i = 0; i <= n; i++) {
    const a = lerp(to, from, i / n), out = Math.abs(a) - side - 0.9 * z;
    const loops = z * (1.3 * Math.cos(((a - to) / (6.2 * z)) * Math.PI * 2 - 1.9) - 0.15);
    // (Never up through her: it is deep wherever her hull is.)
    const y = out < 1.6 * z ? lerp(-1.9 * z, loops, easeInOut(clamp01(out / (1.6 * z)))) : loops;
    // (Over a last steep one it goes, so its tail's leaf stands up as it is drawn down.)
    const last = 1.1 * z * Math.exp(-(((a - to) / z - 1.1) ** 2) / 1.1);
    line.add(a, y + last, 0.35 * half + 1.5 * z * Math.sin(a * 0.2));
  }
}

export default defineFilm({
  id: 'serpent',
  name: () => lines.line('serpent.name'),
  seconds: CUT.end,
  named: 6.5,
  still: 4.0,
  due(k) {
    const now = contentOf(k.empire, serpent)?.now;
    if (!now || now.ending !== 'won' || now.t - now.endAt < 0.7 || !k.voyage.helm) return null;
    const b = k.voyage.boat;
    return { x: b.x, z: b.z, heading: b.heading };
  },
  shots,
  open(k, f) {
    const { stage, voyage } = k, z = sizeOf(k), her: HerShape = herShape(stage, voyage), side = her.half(0), rail = her.rail(0);
    const fx = new Fx(stage), crew = new Crew(stage, her.crew), boat = voyage.boat as { speed: number }, speed = boat.speed;
    boat.speed = 0;
    const joints = new Float64Array(JOINTS * 3), line = new Line(200), q = new Float64Array(3);
    const face: Face = { jaw: 0.1, frill: 1, lids: 0.9, turn: 0, nod: 0, tilt: 0, eyeX: 0, eyeY: 0 };
    const kn = {
      n: -1, t: 5, phase: 'up', pt: 0, x: f.x, z: f.z, yaw: 0, v: 0, taken: 9, of: 10, hitAt: -Infinity, hitOn: -1, size: z, joints, signs: 1, sunk: 0, dir: 1,
      lane: null, coiling: null, coil: null, shade: null, sweeping: null, tail: null, struck: false, ending: null, endAt: 0, attack: null, last: null,
    } as unknown as SerpentNow;
    const st: Staged = { k: kn, her: { x: f.x, z: f.z }, face, dt: 0 };
    stageSerpent(stage, st);
    const gap = BODY.gap * z, long = gap * (JOINTS - 1);
    let frames = 0;
    let done = 0, drip = 0;
    const once = (n: number, t: number, at: number, run: () => void): void => {
      if (done & (1 << n) || t < at) return;
      done |= 1 << n;
      run();
    };
    /** Its joints along the line from `s0` columns down it. */
    const lay = (s0: number): void => {
      for (let i = 0; i < JOINTS; i++) {
        line.at(s0 + i * gap, q);
        const p = pointOf(f, [q[0]!, 0, q[2]!]);
        joints[i * 3] = p[0];
        joints[i * 3 + 1] = q[1]!;
        joints[i * 3 + 2] = p[2];
      }
      kn.x = joints[0]!;
      kn.z = joints[2]!;
    };
    const splash = (a: number, h: number, size: number): void => {
      const p = pointOf(f, [a, 0, h]);
      splashAt(fx, stage, p[0], p[2], size);
      wakeRing(stage, p[0], p[2], 0.7 * size, 3 * size, 2.2);
    };
    return {
      ready: () => frames > 3,
      step(t, dt) {
        frames++;
        st.dt = dt;
        kn.t += dt;
        fx.step(dt);
        drip -= dt;
        if (t < CUT.bow) {
          // It rears over her, and stands; then its frill folds, and it begins to come down.
          const tall = easeOut(share(t, -0.6, AT.tall)), down = easeInOut(share(t, AT.folds + 0.35, CUT.bow + 0.9)), sway = 0.28 * Math.sin(t * 1.3) * z;
          const u = lerp(2.2, 5.7, tall) * z * (1 - 0.42 * down);
          reared(line, z, [lerp(4.9, 3.6, down) * z, u, 3.3 * z + sway], [REAR.foot * z, REAR.ahead * z], t);
          lay(0);
          face.frill = lerp(1, 0.08, easeInOut(share(t, AT.folds, AT.folds + 0.9)));
          face.jaw = t < 1.3 ? 0.75 * (1 - share(t, 0.7, 1.3)) + 0.1 : 0.08;
          face.lids = lerp(0.72, 1, share(t, AT.folds, AT.folds + 0.6));
          face.nod = -0.32 * tall + 0.1 * down;
          face.tilt = 0.06 * Math.sin(t * 1.1);
          // (The sea runs off it.)
          if (drip <= 0 && t < 2 && dt > 0) {
            drip = 0.22;
            splash(REAR.foot * z + 0.5 * Math.sin(t * 9), REAR.ahead * z + 0.5 * Math.cos(t * 9), 0.55);
          }
        } else if (t < CUT.away) {
          const come = easeOut(share(t, CUT.bow - 0.5, 4.0)), bow = easeInOut(share(t, AT.shuts - 0.1, AT.shuts + 0.75)), lift = easeInOut(share(t, AT.lifts - 0.1, CUT.away + 0.5));
          const u = rail + (0.95 - 0.55 * come - 0.34 * bow + 0.3 * lift) * z, a = side + (BOW.off + 0.5 * (1 - come) + 0.5 * lift) * z;
          reared(line, z, [a, u, BOW.ahead], [a + 3.1 * z, BOW.ahead + 1.7 * z], t);
          lay(0);
          face.frill = 0.06;
          face.jaw = 0.05;
          face.lids = lerp(0.95, 0, easeInOut(share(t, AT.shuts, AT.shuts + 0.5))) + 0.8 * lift;
          face.nod = 0.05 - 0.42 * bow + 0.25 * lift;
          face.tilt = 0;
        } else {
          // All its length goes by under her; its head is long down.
          const u = share(t, CUT.away - 0.2, AT.gone);
          away(line, z, side, her.long / 2);
          lay(lerp(-long * 0.24, -long - 1.8 * z, 1 - (1 - u) ** 1.6));
          face.lids = 1;
        }
        // It faces her (its yaw is the way its neck carries it).
        kn.yaw = t < CUT.away ? Math.atan2(f.x - kn.x, f.z - kn.z) : Math.atan2(joints[0]! - joints[9]!, joints[2]! - joints[11]!);
        if (t >= CUT.bow && t < CUT.away) {
          const p = pointOf(f, [0, 0, BOW.ahead]);
          kn.yaw = Math.atan2(p[0] - kn.x, p[2] - kn.z);
          [st.her.x, st.her.z] = [p[0], p[2]];
        }
        once(0, t, 0.05, () => soundAt(stage, 'serpent-up', { x: kn.x, z: kn.z }, { gain: 0.7 }));
        once(1, t, AT.folds, () => soundAt(stage, 'serpent-call', { x: f.x, z: f.z }, { gain: 0.8, rate: 0.72 }));
        once(2, t, CUT.away + 0.1, () => soundAt(stage, 'serpent-dive', { x: f.x, z: f.z }, { gain: 0.8 }));
        once(3, t, AT.gone - 0.1, () => {
          splash(goes(side, z), 0.35 * (her.long / 2) + 1.5 * z * Math.sin(goes(side, z) * 0.2), 1);
          momentOf(stage, 'won');
        });
        crew.step(herFrame(stage, voyage), t < 1.6 ? AWED : t < AT.shuts ? STILL : t < CUT.away ? GREET : FAREWELL, kn.x, kn.z, dt);
      },
      close() {
        stageSerpent(stage, null);
        crew.release();
        fx.release();
        boat.speed = speed;
        contentOf(k.empire, serpent)?.over();
      },
    };
  },
});

const AWED: readonly PoseName[] = ['cover', 'look'];
const STILL: readonly PoseName[] = ['stand', 'look'];
const GREET: readonly PoseName[] = ['stand', 'hat'];
const FAREWELL: readonly PoseName[] = ['wave', 'hat'];
