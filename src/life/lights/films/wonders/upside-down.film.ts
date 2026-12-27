// The Upside-Down City, first met (Slice 06). Owner: Slice.
//
//   Here things fall up. The sea under it lets go of its water: drops rise off it all round the crag, faster and faster, past
//   the city and into the sky, and its birds fall upward after them.

import { wakeRing } from '@/life/lights/sea/wake.show';
import { Birds, hash, Risers } from './stagecraft';
import { defineWonder, type At } from './wonder';

export default defineWonder({
  of: 'upside-down',
  seconds: 10.5,
  named: 7.6,
  still: 8.8,
  shots: (s) => [
    { till: 3.3, from: { eye: [4, 2.8, s.off + 7], at: [0, s.top * 0.45, 0], fov: 33 }, to: { eye: [3.5, 3.2, s.off + 2], at: [0, s.top * 0.46, 0], fov: 33 } },
    // Under it, off the crag's foot, looking up at the hanging streets.
    { till: 6.8, from: s.round(24, s.r * 0.86, 1.7, s.top * 0.44, 66), to: s.round(18, s.r * 0.8, 2.6, s.top * 0.56, 66) },
    { till: 10.5, move: 'rest', from: s.round(-30, s.r * 2.5, s.top * 0.34, s.top * 0.5, 44), to: s.round(-22, s.r * 2.75, s.top * 0.42, s.top * 0.5, 44) },
  ],
  plays(k, s) {
    const at: (At & { to: number; on: number; size: number; long: number })[] = [], crag: At[] = [];
    for (let i = 0; i < 260; i++) {
      const a = i * 2.39996, r = s.r * (0.36 + 0.62 * hash(i, 1));
      at.push({ x: s.x + Math.cos(a) * r, y: 0.4, z: s.z + Math.sin(a) * r, to: s.top * (0.75 + 0.5 * hash(i, 2)), on: 0.8 + 4.6 * hash(i, 3), size: 0.13 + 0.15 * hash(i, 4), long: 3.4 + 1.6 * hash(i, 5) });
    }
    for (let i = 0; i < 8; i++) crag.push({ x: s.x + 7 * Math.cos(i), y: 6, z: s.z + 7 * Math.sin(i) });
    const drops = new Risers(k.stage, at), birds = new Birds(k.stage, 18, { x: s.x, z: s.z, from: crag, at: 3.6, r: 27, high: s.top * 0.85, up: 10 });
    let ring = 0;
    return {
      step(t, dt) {
        drops.step(t, 99);
        birds.step(t);
        // (Where a drop leaves the sea it leaves a ring.)
        ring += dt;
        if (ring > 0.16 && t > 0.8) {
          ring = 0;
          const p = at[Math.floor(hash(Math.floor(t * 60), 6) * at.length)]!;
          wakeRing(k.stage, p.x, p.z, 0.25, 1.6, 1.4);
        }
      },
      close() {
        drops.release();
        birds.release();
      },
    };
  },
});
