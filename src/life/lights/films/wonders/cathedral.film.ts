// The Drowned Cathedral, first met (Slice 06). Owner: Slice.
//
//   Its bell sounds under the water: three times, each a ring that runs out over the sea from its nave, and at each one
//   the air it held comes up between its pillars.

import { herPlace } from '../her';
import { soundAt } from '../../sound/hooks';
import { hash, Rings, Risers, share } from './stagecraft';
import { defineWonder, type At } from './wonder';

/** When it tolls. */
const TOLLS = [1.1, 4.2, 7.6] as const;

export default defineWonder({
  of: 'cathedral',
  seconds: 11,
  named: 8.2,
  still: 8.6,
  shots: (s) => {
    const nave = s.own(30, 0, 31.5), spire = s.own(38.5, 0, 31.5);
    return [
      { till: 3.6, from: { eye: [-6, 2.6, s.off + 7], at: [0, s.top * 0.36, 0], fov: 30 }, to: { eye: [-5, 3, s.off + 2], at: [0, s.top * 0.38, 0], fov: 30 } },
      // In at its west door, low over its floor of sea, up the nave to the spire. (No farther: the way out would go through a wall.)
      { till: 7.2, from: { eye: s.own(6, 3.4, 31.5), at: [spire[0], s.top * 0.3, spire[2]], fov: 62 }, to: { eye: s.own(10, 3.8, 31.5), at: [spire[0], s.top * 0.36, spire[2]], fov: 62 } },
      { till: 11, move: 'rest', from: { eye: s.round(38, s.r * 1.75, s.top * 0.4, 0, 40).eye, at: [nave[0], s.top * 0.36, nave[2]], fov: 46 }, to: { eye: s.round(30, s.r * 2.05, s.top * 0.48, 0, 40).eye, at: [nave[0], s.top * 0.36, nave[2]], fov: 46 } },
    ];
  },
  plays(k, s) {
    const mid = s.world(30, 0, 31.5), air: (At & { to: number; on: number; size: number; long: number })[] = [];
    TOLLS.forEach((at, j) => {
      for (let i = 0; i < 26; i++) air.push({ ...s.world(18 + 24 * hash(i, j), 0.2, 27.5 + 8 * hash(j, i)), to: 0.9 + 0.8 * hash(i, 9), on: at + 0.2 + 1.6 * hash(i, j + 4), size: 0.1 + 0.16 * hash(i, 5), long: 0.9 });
    });
    const bubbles = new Risers(k.stage, air), rings = new Rings(k.stage, { x: mid.x, z: mid.z, at: TOLLS.flatMap((v) => [v, v + 0.35, v + 0.8]), from: 9, pace: 11, long: 4.4 });
    let rung = 0;
    return {
      step(t) {
        const last = TOLLS.filter((v) => v <= t).length;
        if (last > rung) {
          rung = last;
          // (Low and slow: it is a great bell, and there is a sea over it.)
          soundAt(k.stage, 'bell', herPlace(k.stage, k.voyage), { rate: 0.42, gain: 1.4 });
          soundAt(k.stage, 'bell', herPlace(k.stage, k.voyage), { rate: 0.63, gain: 0.5, wait: 0.05 });
        }
        rings.step(t);
        bubbles.step(t, 99);
      },
      evening: (t) => 0.5 * share(t, 0.2, 2.4),
      close() {
        bubbles.release();
        rings.release();
      },
    };
  },
});
