// Evening at Kalliste (World 26): the day goes down over the bay and the town lights its lamps for her, one by one from the
// quay, up the stair and along both arms to the crest, till the whole crater stands in lights round her. Owner: World.

import { CELL_H, key, keyX, keyY, keyZ } from '@/core/grid';
import { hash, Lamps, setStillThere } from '@/life/lights/films/wonders/stagecraft';
import { momentOf, soundAt } from '@/life/lights/sound/hooks';
import { nearPlace } from '@/world/big/near-places';
import { defineDeed, dusks } from '../deed-film';

/** The first lamp, and seconds a level of the cliff takes to be lit after the one below it. */
const FIRST = 1.7, LEVEL = 0.62;
const LONG = 11;

export default defineDeed({
  id: 'kalliste',
  seconds: LONG,
  named: 7.4,
  still: 9.5,
  shots: [
    { till: 4.4, from: [[47.5, 2.6, 41], [37.5, 5.4, 20], 44], to: [[46, 3.2, 36.5], [36.5, 5.6, 19], 44] },
    { till: LONG, into: 2.6, move: 'rest', from: [[39, 13, 60], [36.5, 3, 27], 46], to: [[36, 17.5, 66], [36, 2, 30], 46] },
  ],
  plays(k, x0, z0) {
    // A lantern by the south wall of a house, wherever that looks out over the bay.
    const p = nearPlace('kalliste'), built = new Set(p.blocks.map(([c]) => c)), at: { x: number; y: number; z: number; on: number; size: number }[] = [];
    for (const [c, b] of p.blocks) {
      if (b.kind !== 'house' && b.kind !== 'tower') continue;
      const x = keyX(c), y = keyY(c), z = keyZ(c), h = hash(x + y * 3, z);
      if (h < 0.45 || built.has(key(x, y, z + 1)) || (p.height[x + (z + 1) * p.across] ?? 0) > y) continue;
      at.push({ x: x0 + x + 0.25 + 0.5 * h, y: y * CELL_H + 0.62, z: z0 + z + 1.1, on: FIRST + LEVEL * (y - 1) + 1.1 * hash(z, x), size: 0.24 });
    }
    const lamps = new Lamps(k.stage, at), hour = dusks(-0.6, 4.2);
    let from: number | null = null, rung = -1, left: number | null = null, sung = false;
    return {
      step(t, _dt, signals) {
        from ??= signals.time.phase;
        lamps.step(t);
        if (k.still || t < 0) return;
        // (The churches' bells, one after another.)
        const n = Math.floor((t - 0.6) / 1.9);
        if (n > rung && n < 4 && t > 0.6) soundAt(k.stage, 'bell', { x: x0 + (n % 2 ? 17 : 38), z: z0 + (n % 2 ? 45 : 16) }, { gain: 0.8, rate: n % 2 ? 1.12 : 0.9 });
        rung = Math.max(rung, n);
        if (!sung && t > 5.2) {
          sung = true;
          momentOf(k.stage, 'light');
        }
        if (t > LONG) setStillThere(Math.max(0, 1 - (t - (left ??= t)) / 1.6));
      },
      hour: (t) => (from === null ? null : hour(t, from)),
      close() {
        lamps.release();
        setStillThere(1);
      },
    };
  },
});
