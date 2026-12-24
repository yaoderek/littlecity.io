// The Iron City, first met (Slice 06). Owner: Slice.
//
//   Its great clock strikes, and the city goes to work: at every stroke all its stacks breathe out together, and more of its
//   windows burn, row on row, up to the Spire.

import { herPlace } from '../her';
import { place } from '@/life/motion/pose';
import { powderSmokeMesh } from '@/parts/lights/battle';
import { Fx } from '../../sea/acts/gun.show';
import { soundAt } from '../../sound/hooks';
import { chimneys } from '../../wonders/iron-city.plan';
import { hash, share } from './stagecraft';
import { defineWonder } from './wonder';

/** When its clock strikes. */
const STRIKES = [1.2, 2.9, 4.6, 6.3, 8.0] as const;
/** How much of the evening each brings. */
const STEPS = [0.42, 0.2, 0.14, 0.12, 0.12] as const;

export default defineWonder({
  of: 'iron-city',
  seconds: 11,
  named: 8.3,
  still: 9.4,
  shots: (s) => [
    { till: 3.6, from: { eye: [-5, 2.8, s.off + 7], at: [0, s.top * 0.34, 0], fov: 34 }, to: { eye: [-4, 3.2, s.off + 2], at: [0, s.top * 0.36, 0], fov: 34 } },
    // Over the wall and the works' roofs, the Spire behind them.
    { till: 7.3, from: s.round(24, s.r * 0.98, 15, s.top * 0.42, 50), to: s.round(18, s.r * 0.88, 19, s.top * 0.5, 50) },
    { till: 11, move: 'rest', from: s.round(-30, s.r * 1.7, s.top * 1.05, s.top * 0.34, 46), to: s.round(-23, s.r * 1.85, s.top * 1.16, s.top * 0.34, 46) },
  ],
  plays(k, s) {
    const fx = new Fx(k.stage);
    const stacks = chimneys().map((p) => s.world(p.x, p.top, p.z));
    let struck = 0;
    return {
      step(t, dt) {
        fx.step(dt);
        while (struck < STRIKES.length && t >= STRIKES[struck]!) {
          const n = struck++;
          soundAt(k.stage, 'bell', herPlace(k.stage, k.voyage), { rate: 0.55, gain: 1.1 });
          stacks.forEach((p, i) => {
            for (let j = 0; j < 3; j++) {
              const look = (i + j + n) % 4;
              fx.play(`stack${look}`, () => powderSmokeMesh(look), 3.2, (u, m) => {
                const z = (0.8 + 0.4 * hash(i, j)) * (0.4 + 1.7 * u) * (1 - u ** 4);
                place(p.x + 3.4 * u * u + 0.4 * j * u, p.y + 0.4 + 5.6 * (1 - (1 - u) ** 2) + j * 0.7, p.z + 1.5 * u * u, i + j, z, z, z, m);
              }, j * 0.16);
            }
          });
        }
      },
      // (The evening comes on a step at every stroke, and the city's own windows with it.)
      evening: (t) => 0.9 * STRIKES.reduce((sum, at, i) => sum + STEPS[i]! * share(t, at, at + 0.7), 0),
      close: () => fx.release(),
    };
  },
});
