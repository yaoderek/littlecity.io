// The Great Lighthouse, first met (Slice 06). Owner: Slice.
//
//   It is dark. Evening falls as she comes, the windows of its town come on, the stars come out, and the tower over them
//   stays black. Its birds leave the dead lamp. Then, once, the lens answers her own light: a glint, and it is gone.
//   (It is never lit here: that is the end of the road, and hers to do.)

import { CELL_H } from '@/core/grid';
import { PHAROS } from '@/parts/lights/great/pharos';
import { PLATEAU } from '../../wonders/great-lighthouse';
import { herPlace } from '../her';
import { Birds, glow, Many, share } from './stagecraft';
import { defineWonder, type At } from './wonder';

/** When the lens answers. */
const GLINTS = [6.3, 10] as const;

export default defineWonder({
  of: 'great-lighthouse',
  seconds: 12,
  named: 8.6,
  still: 9.6,
  lifts: 34,
  shots: (s) => [
    { till: 4, from: { eye: [4, 2.8, s.off + 7], at: [0, s.top * 0.46, 0], fov: 32 }, to: { eye: [3.4, 3.4, s.off + 2], at: [0, s.top * 0.48, 0], fov: 32 } },
    // Up its drums to the dead lamp.
    { till: 7.9, from: s.round(20, s.r * 0.98, s.top * 0.34, s.top * 0.5, 50), to: s.round(12, s.r * 0.86, s.top * 0.7, s.top * 0.93, 46) },
    // Off its shore, all of it, over its own lit streets.
    { till: 12, move: 'rest', from: s.round(-24, s.r * 2.1, 5, s.top * 0.44, 50), to: s.round(-18, s.r * 2.3, 7, s.top * 0.45, 50) },
  ],
  plays(k, s) {
    const lamp = { x: s.x, y: PLATEAU * CELL_H + PHAROS.lamp, z: s.z }, core = new Many(k.stage, glow('#fff6da'), 1), rays = new Many(k.stage, glow('#ffe3a6'), 4);
    const perch: At[] = [];
    for (let i = 0; i < 14; i++) perch.push({ x: lamp.x + 8 * Math.cos(i * 1.9), y: lamp.y - 3.4, z: lamp.z + 8 * Math.sin(i * 1.9) });
    const birds = new Birds(k.stage, 42, { x: s.x, z: s.z, from: perch, at: 4.6, r: 19, high: s.top * 0.96, up: 9 });
    return {
      step(t) {
        let v = 0;
        for (const at of GLINTS) v = Math.max(v, share(t, at - 0.25, at) * (1 - share(t, at + 0.15, at + 1.1)) ** 2);
        if (v < 0.02) core.hide(0);
        else core.put(0, lamp.x, lamp.y, lamp.z, 0, 0.55 * v, 0.55 * v, 0.55 * v);
        // (A star's four thin points, turned to the eye that is off her side of it.)
        const to = Math.atan2(herPlace(k.stage, k.voyage).x - s.x, herPlace(k.stage, k.voyage).z - s.z);
        for (let i = 0; i < rays.n; i++) {
          const long = (i % 2 ? 1.7 : 3.4) * v;
          if (long < 0.1) rays.hide(i);
          else rays.turn(i, lamp.x, lamp.y, lamp.z, to, 0, (i * Math.PI) / 4, 0.07, long / 0.07);
        }
        birds.step(t);
      },
      evening: (t) => 0.92 * share(t, 0.2, 4),
      close() {
        for (const m of [core, rays, birds]) m.release();
      },
    };
  },
});
