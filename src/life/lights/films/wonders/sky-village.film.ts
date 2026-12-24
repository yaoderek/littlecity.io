// The Sky Village, first met (Slice 06). Owner: Slice.
//
//   It lights a lamp at every door for her, from the lowest ring in to the highest pillar, and lets paper lanterns go.

import { glow, hash, Lamps, Many, share } from './stagecraft';
import { defineWonder, type At } from './wonder';

const M = 32, STEP = 6, REACH = 4.25;

export default defineWonder({
  of: 'sky-village',
  seconds: 10.5,
  named: 7.6,
  still: 9,
  shots: (s) => [
    { till: 3.3, from: { eye: [-5, 2.8, s.off + 7], at: [0, s.top * 0.42, 0], fov: 32 }, to: { eye: [-4, 3.2, s.off + 2], at: [0, s.top * 0.44, 0], fov: 32 } },
    // Among its pillars, up past the bridges.
    { till: 6.8, from: s.round(20, s.r * 0.98, 5, s.top * 0.5, 60), to: s.round(14, s.r * 0.86, 9, s.top * 0.52, 60) },
    { till: 10.5, move: 'rest', from: s.round(-36, s.r * 2.1, s.top * 0.55, s.top * 0.52, 44), to: s.round(-27, s.r * 2.35, s.top * 0.66, s.top * 0.52, 44) },
  ],
  plays(k, s) {
    const lamps: (At & { on: number; size: number })[] = [], let_: At[] = [];
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const r = Math.hypot(i, j);
        if (r > REACH) continue;
        const x = M + i * STEP, z = M + j * STEP;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (hash(i * 9 + dx, j * 7 + dz) > 0.35) lamps.push({ ...s.world(x + dx * 1.2, s.roof(x, z) - 0.9, z + dz * 1.2), on: 1 + (REACH - r) * 1.05 + 0.5 * hash(i, j), size: 0.22 });
        let_.push(s.world(x, s.roof(x, z) + 0.4, z));
      }
    const top = s.world(M, s.roof(M, M) + 0.3, M);
    lamps.push({ ...top, on: 5.9, size: 0.9 });
    const lit = new Lamps(k.stage, lamps), paper = new Many(k.stage, glow('#ffb765'), 46);
    return {
      step(t) {
        lit.step(t);
        for (let i = 0; i < paper.n; i++) {
          const u = t - 4.4 - 3 * hash(i, 1), p = let_[(i * 7) % let_.length]!;
          if (u <= 0) {
            paper.hide(i);
            continue;
          }
          const z = 0.44 * Math.min(1, u * 2);
          paper.put(i, p.x + 0.7 * u + 0.5 * Math.sin(u + i), p.y + 0.9 * u + 0.16 * u * u, p.z + 0.35 * u + 0.5 * Math.cos(u * 0.8 + i), 0, z, z * 1.35, z);
        }
      },
      evening: (t) => 0.95 * share(t, 0.2, 2.8),
      close() {
        lit.release();
        paper.release();
      },
    };
  },
});
