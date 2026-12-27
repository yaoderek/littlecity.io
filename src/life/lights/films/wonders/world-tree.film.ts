// The World Tree, first met (Slice 06). Owner: Slice.
//
//   It breathes: a slow wind goes out of its crown, its leaves on it, twice, and its birds go up and wheel round it.

import { CELL_H } from '@/core/grid';
import { crownParts } from '@/life/lights/wonders/world-tree/leaves';
import { C } from '@/life/lights/wonders/world-tree/shape';
import { Birds, Leaves } from './stagecraft';
import { blow, defineWonder, type At } from './wonder';

export default defineWonder({
  of: 'world-tree',
  seconds: 11,
  named: 7.9,
  still: 9,
  shots: (s) => [
    { till: 3.5, from: { eye: [5, 3.4, s.off + 7], at: [0, s.top * 0.44, 0], fov: 32 }, to: { eye: [4, 4, s.off + 2], at: [0, s.top * 0.46, 0], fov: 32 } },
    { till: 7.2, from: s.round(26, s.r * 0.98, 3.2, s.top * 0.62, 58), to: s.round(19, s.r * 0.86, 4.6, s.top * 0.68, 58) },
    { till: 11, move: 'rest', from: s.round(-34, s.r * 2.5, s.top * 0.42, s.top * 0.5, 40), to: s.round(-24, s.r * 2.75, s.top * 0.52, s.top * 0.5, 40) },
  ],
  plays(k, s) {
    // (Off the tops of its leaves, as they are drawn.)
    const crown = crownParts().flat().map((m, i): At => s.world(C + m.x + Math.cos(i * 2.4) * m.w * 0.6, (m.y + m.h * 0.9) / CELL_H, C + m.z + Math.sin(i * 2.4) * m.w * 0.6));
    const leaves = new Leaves(k.stage, 210, { from: crown, at: [1, 4.3, 7.4], wind: [0.8, 0.6], size: 1.7, long: 5 }, ['#8db56a', '#b9cf7c', '#e9c96f']);
    const birds = new Birds(k.stage, 34, { x: s.x, z: s.z, from: crown, at: 4.1, r: 24, high: s.top * 0.8, up: 14, size: 1.1 });
    return {
      step(t, _dt, signals) {
        // (Out, and in again: two breaths and the start of a third.)
        blow(signals, 0.95 * Math.max(0, Math.sin((t - 0.6) * 1.9)) ** 0.7);
        leaves.step(t);
        birds.step(t);
      },
      close() {
        leaves.release();
        birds.release();
      },
    };
  },
});
