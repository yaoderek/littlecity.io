// The Star Fortress, first met (Slice 06). Owner: Slice.
//
//   It salutes her with a round from each of its five points, one after another round the star: smoke, the guns, and five
//   columns of sea. It could have hit her.

import { place } from '@/life/motion/pose';
import { powderSmokeMesh } from '@/parts/lights/battle';
import { plunge } from '../../fighting/wonder-fights/water';
import { Fx } from '../../sea/acts/gun.show';
import { soundAt } from '../../sound/hooks';
import { hash } from './stagecraft';
import { defineWonder, type Sight } from './wonder';

/** The way its first point points on its own map (radians). */
const AIM = -Math.PI / 2;

/** Its middle and its points on its own map (its recipe's). */
const MX = 31.5, MZ = 34, TIP = 27.5, UP = 9.5;
/** When each fires. */
const FIRES = [1.4, 3.9, 4.55, 5.2, 5.85] as const;

export default defineWonder({
  of: 'star-fortress',
  seconds: 10,
  named: 7.4,
  still: 8.6,
  shots: (s) => {
    const near = tips(s)[0]!, d = Math.hypot(near[0], near[2]) || 1;
    return [
      { till: 3.2, from: { eye: [4, 2.8, s.off + 6], at: [0, s.top * 0.3, 0], fov: 30 }, to: { eye: [3.4, 3.1, s.off - 5], at: [0, s.top * 0.32, 0], fov: 30 } },
      // High over one of its points, the star laid out under.
      { till: 7, from: { eye: [near[0] + 6, s.top * 1.3, near[2] + 26], at: [0, 2, 2], fov: 50 }, to: { eye: [near[0] + 3, s.top * 1.42, near[2] + 25], at: [0, 2, 0], fov: 50 } },
      { till: 10, move: 'rest', from: { eye: [near[0] + 15, 7, near[2] + 17], at: [near[0] / d * 8, s.top * 0.34, near[2] / d * 8], fov: 48 }, to: { eye: [near[0] + 17, 8.5, near[2] + 20], at: [near[0] / d * 8, s.top * 0.36, near[2] / d * 8], fov: 48 } },
    ];
  },
  plays(k, s) {
    const fx = new Fx(k.stage), all = tips(s).map((p) => ({ p, w: s.world(MX + Math.cos(p[3]) * TIP, UP, MZ + Math.sin(p[3]) * TIP) }));
    let fired = 0;
    const falls: { at: number; x: number; z: number }[] = [];
    return {
      step(t, dt) {
        fx.step(dt);
        while (fired < FIRES.length && t >= FIRES[fired]!) {
          const { p, w } = all[fired]!, ax = Math.cos(p[3]), az = Math.sin(p[3]), n = fired;
          for (let i = 0; i < 9; i++) {
            const look = i % 4, far = 1.4 + 3.4 * hash(i, n), side = (hash(n, i) - 0.5) * 2.2;
            fx.play(`salute${look}`, () => powderSmokeMesh(look), 2.4 + hash(i, 4), (u, m) => {
              const out = far * (1 - (1 - u) ** 3), z = (0.9 + 1.7 * hash(i, 7)) * (0.35 + 0.9 * Math.min(1, u * 3)) * (1 - u ** 3);
              place(w.x + ax * out - az * side * u, w.y + 0.3 + 1.9 * u * hash(i, 8), w.z + az * out + ax * side * u, i, z, z, z, m);
            });
          }
          soundAt(k.stage, n === 0 ? 'cannon-far' : 'cannon', { x: k.voyage.boat.x, z: k.voyage.boat.z }, { gain: n === 0 ? 0.9 : 0.55, rate: 0.85 });
          falls.push({ at: t + 1.1, x: w.x + ax * 19, z: w.z + az * 19 });
          fired++;
        }
        while (falls.length && t >= falls[0]!.at) {
          const f = falls.shift()!;
          plunge(fx, k.stage, f.x, f.z, 0.9);
        }
      },
      close: () => fx.release(),
    };
  },
});

/** Its points in the film's frame, the one nearest her first and so round the star; the way each points (radians on its own map). */
function tips(s: Sight): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < 5; i++) {
    const a = AIM + (i / 5) * Math.PI * 2, p = s.own(MX + Math.cos(a) * TIP, UP, MZ + Math.sin(a) * TIP);
    out.push([p[0], p[1], p[2], a]);
  }
  const best = out.reduce((b, p, i) => (p[2] > out[b]![2] ? i : b), 0);
  return [...out.slice(best), ...out.slice(0, best)];
}
