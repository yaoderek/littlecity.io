// The Floating Isles, first met (Slice 06). Owner: Slice.
//
//   They turn over her: one after another each isle leans, slow as a cloud, drifts on its chain and rights itself, its falls let go.

import { HUNG } from '../../fighting/wonder-fights/floating-isles/place';
import { stageIsles } from '../../fighting/wonder-fights/floating-isles/acting';
import { Birds, share, stillThere } from './stagecraft';
import { defineWonder } from './wonder';

export default defineWonder({
  of: 'floating-isles',
  seconds: 10.5,
  named: 7.6,
  still: 8.8,
  shots: (s) => [
    { till: 3.3, from: { eye: [-5, 2.8, s.off + 7], at: [0, s.top * 0.42, 0], fov: 32 }, to: { eye: [-4, 3.2, s.off + 2], at: [0, s.top * 0.44, 0], fov: 32 } },
    // Among them, at their own height, as they lean past.
    { till: 7, from: s.round(30, s.r * 1.12, s.top * 0.5, s.top * 0.56, 52), to: s.round(20, s.r * 1.0, s.top * 0.6, s.top * 0.58, 52) },
    { till: 10.5, move: 'rest', from: s.round(-30, s.r * 2.5, s.top * 0.74, s.top * 0.46, 42), to: s.round(-22, s.r * 2.75, s.top * 0.86, s.top * 0.46, 42) },
  ],
  plays(k, s) {
    const birds = new Birds(k.stage, 16, { x: s.x, z: s.z, from: HUNG.map((h) => ({ x: h.x, y: h.green + 1, z: h.z })), at: 3.2, r: 25, high: s.top * 0.8, up: 10 });
    let now = 0;
    stageIsles(k.stage, (i, out) => {
      // Each in its turn, round the ring; the highest last.
      const u = share(now, 0.7 + i * 0.75, 5.2 + i * 0.75), w = Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI);
      const still = stillThere();
      out.down = still * 1.5 * Math.sin(u * Math.PI) ** 2 * (i % 2 ? 1 : -0.8);
      out.tilt = still * 0.24 * w;
      out.way = i * 1.05 + u * 1.6;
    });
    return {
      step(t) {
        now = t;
        birds.step(t);
      },
      close() {
        stageIsles(k.stage, null);
        birds.release();
      },
    };
  },
});
