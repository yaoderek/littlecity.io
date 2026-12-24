// The Sea Wall, first met (Slice 06). Owner: Slice.
//
//   It has seen her: a beacon is lit on the tower nearest her, then the next, and the next, all along the wall; and its horn.

import { herPlace } from '../her';
import { place } from '@/life/motion/pose';
import { flameMesh, powderSmokeMesh } from '@/parts/lights/battle';
import { Fx } from '../../sea/acts/gun.show';
import { soundAt } from '../../sound/hooks';
import { glow, hash, Many, share } from './stagecraft';
import { defineWonder, type At } from './wonder';

/** The wall's line on its own map, and how far apart its beacons stand. */
const LINE = 30, EVERY = 5;

export default defineWonder({
  of: 'sea-wall',
  seconds: 10,
  named: 7.2,
  still: 8.4,
  shots: (s) => [
    { till: 3.2, from: { eye: [-4, 2.8, s.off + 7], at: [0, s.top * 0.3, 0], fov: 32 }, to: { eye: [-3, 3.1, s.off + 2], at: [0, s.top * 0.32, 0], fov: 32 } },
    // Along its crest, the fires coming on away from the eye.
    { till: 6.6, from: { eye: s.own(LINE - 13, 27, -5), at: s.own(LINE, 16, 30), fov: 46 }, to: { eye: s.own(LINE - 14, 28, -1), at: s.own(LINE, 15, 36), fov: 46 } },
    { till: 10, move: 'rest', from: { eye: s.own(-28, 13, 47), at: s.own(LINE, 14, 31), fov: 44 }, to: { eye: s.own(-34, 16, 49), at: s.own(LINE, 14, 31), fov: 44 } },
  ],
  plays(k, s) {
    const fires: At[] = [];
    for (let z = 2; z < s.across - 1; z += EVERY) {
      // (On the highest thing of the wall about there.)
      let best = 0, bx = LINE, bz = z;
      for (let x = LINE - 3; x <= LINE + 3; x++) for (let q = z - 2; q <= z + 2; q++) if (q >= 0 && q < s.across && s.roof(x, q) > best) [best, bx, bz] = [s.roof(x, q), x, q];
      if (best > 3) fires.push(s.world(bx, best, bz));
    }
    const flame = new Many(k.stage, flameMesh(), fires.length), glows = new Many(k.stage, glow('#ffbe63'), fires.length), fx = new Fx(k.stage);
    const on = (i: number): number => 1.5 + i * 0.42;
    let smoke = 0, blown = false;
    return {
      step(t, dt) {
        fx.step(dt);
        fires.forEach((p, i) => {
          const u = share(t, on(i), on(i) + 0.5);
          if (u <= 0) {
            flame.hide(i);
            glows.hide(i);
            return;
          }
          const z = 2.7 * (u + 0.5 * Math.sin(u * Math.PI)), lick = 1 + 0.14 * Math.sin(t * 13 + i * 2) + 0.08 * Math.sin(t * 21 + i);
          flame.put(i, p.x, p.y, p.z, t * 0.7 + i, z, z * lick * 1.25, z);
          glows.put(i, p.x, p.y + 0.35, p.z, 0, 0.2 * z, 0.26 * z, 0.2 * z);
        });
        smoke -= dt;
        if (smoke <= 0 && dt > 0) {
          smoke = 0.09;
          const i = Math.floor(hash(Math.floor(t * 50), 2) * fires.length), p = fires[i]!, look = i % 4;
          if (t > on(i) + 0.4)
            fx.play(`beacon${look}`, () => powderSmokeMesh(look), 2.6, (u, m) => {
              const z = 0.5 + 1.5 * u;
              place(p.x + 2.4 * u, p.y + 1.6 + 4.2 * u, p.z + 1.2 * u, i, z * (1 - u * 0.5), z * (1 - u * 0.5), z * (1 - u * 0.5), m);
            });
        }
        if (!blown && t > 1.3) {
          blown = true;
          soundAt(k.stage, 'horn', herPlace(k.stage, k.voyage), { rate: 0.7, gain: 0.8 });
        }
      },
      evening: (t) => 0.8 * share(t, 0.2, 2.6),
      close() {
        flame.release();
        glows.release();
        fx.release();
      },
    };
  },
});
