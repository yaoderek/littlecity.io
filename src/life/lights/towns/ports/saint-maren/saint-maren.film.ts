// The bell of Saint Maren (World 26): under the abbey's walls she has its bell rung. The gulls go up from the spire, the
// sound runs out over the sands in rings, and her ships that hear it are whole. Owner: World.

import { CELL_H, keyX, keyY, keyZ } from '@/core/grid';
import { Birds, Rings, setStillThere } from '@/life/lights/films/wonders/stagecraft';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { nearPlace } from '@/world/big/near-places';
import { defineDeed } from '../deed-film';

const LONG = 9.5;
/** The strokes of the bell, seconds. */
const STROKES = [0.7, 2.6, 4.5, 6.4] as const;

export default defineDeed({
  id: 'saint-maren',
  seconds: LONG,
  named: 6.4,
  still: 7.6,
  shots: [
    { till: 3.6, from: [[59, 15.4, 33], [50.5, 15.8, 25], 42], to: [[60.5, 14.6, 34.5], [50.5, 15.2, 25], 42] },
    { till: LONG, into: 2.8, move: 'rest', from: [[72, 12, 60], [52, 7, 28], 46], to: [[77, 19, 74], [52, 4, 32], 48] },
  ],
  plays(k, x0, z0) {
    // The spire: the highest tower there is.
    let top = { x: 50, y: 0, z: 25 };
    for (const [c, b] of nearPlace('saint-maren').blocks) if (b.kind === 'tower' && keyY(c) > top.y) top = { x: keyX(c), y: keyY(c), z: keyZ(c) };
    const at = { x: x0 + top.x + 0.5, y: (top.y + 1) * CELL_H, z: z0 + top.z + 0.5 };
    const perch = [0, 1, 2, 3, 4, 5].map((i) => ({ x: at.x + Math.sin(i * 1.1) * 1.4, y: at.y - 1.5 - i * 0.7, z: at.z + Math.cos(i * 1.1) * 1.4 }));
    const birds = new Birds(k.stage, 16, { x: at.x, z: at.z, from: perch, at: STROKES[0], r: 12, high: at.y + 1, up: 5, size: 0.3 });
    const rings = new Rings(k.stage, { x: at.x, z: at.z, at: [...STROKES], from: 12, pace: 13, long: 5 });
    let rung = 0, sung = false, left: number | null = null;
    return {
      step(t) {
        birds.step(t);
        rings.step(t);
        if (k.still || t < 0) return;
        for (; rung < STROKES.length && t >= STROKES[rung]!; rung++) soundAt(k.stage, 'bell', { x: at.x, z: at.z }, { gain: 1.3, rate: 0.62 });
        if (!sung && t > 5) {
          sung = true;
          momentOf(k.stage, 'light');
        }
        if (t > LONG) setStillThere(Math.max(0, 1 - (t - (left ??= t)) / 1.4));
      },
      close() {
        birds.release();
        rings.release();
        setStillThere(1);
      },
    };
  },
});
