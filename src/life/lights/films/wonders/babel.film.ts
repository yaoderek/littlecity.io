// The Babel Spire, first met (Slice 06). Owner: Slice.
//
//   Its street wakes: lights run up it from the harbour, all six turns, faster as they climb, and at the summit one great lamp.

import { Lamps, share } from './stagecraft';
import { defineWonder, type At } from './wonder';

const TURNS = 6;

export default defineWonder({
  of: 'babel',
  seconds: 10.5,
  named: 7.9,
  still: 9,
  shots: (s) => [
    { till: 3.1, from: { eye: [5, 9, s.off + 6], at: [0, s.top * 0.44, 0], fov: 33 }, to: { eye: [4.4, 10.5, s.off - 4], at: [0, s.top * 0.45, 0], fov: 33 } },
    // From its harbour's foot, up the whole height of it.
    { till: 7, from: s.round(14, s.r * 1.42, 3, s.top * 0.3, 58), to: s.round(8, s.r * 1.42, 7, s.top * 0.62, 58) },
    { till: 10.5, move: 'rest', from: s.round(-28, s.r * 2.6, s.top * 0.6, s.top * 0.52, 44), to: s.round(-20, s.r * 2.85, s.top * 0.7, s.top * 0.52, 44) },
  ],
  plays(k, s) {
    const lamps: (At & { on: number; size: number })[] = [], c = (s.across - 1) / 2, n = 300;
    for (let i = 0; i < n; i++) {
      const u = i / n, a = u * TURNS * Math.PI * 2, r = c * (0.96 - 0.66 * u), x = c + Math.cos(a) * r, z = c + Math.sin(a) * r;
      lamps.push({ ...s.world(x, s.roof(x, z) + 0.6, z), on: 1.2 + 5.6 * u ** 0.75, size: 0.26 });
    }
    const top = s.world(c, s.top / 0.8, c);
    lamps.push({ ...top, on: 7.0, size: 1.3 });
    const lit = new Lamps(k.stage, lamps);
    return {
      step: (t) => lit.step(t),
      evening: (t) => 0.55 * share(t, 0.2, 2.8),
      close: () => lit.release(),
    };
  },
});
