// (Sea 40) Smoke from a funnel or a stack of hers: the game's own drawn cloud, left where it rose, swelling and leaning
// downwind till it thins to nothing (as the Iron Fleet's funnels': ../fighting/foes/iron-fleet/iron-fleet.show.ts), so a
// ship under way trails a line of it astern. Each puff one pooled instance (src/life/fx/fx.ts). Owner: Sea.

import type { LifeStage } from '@/life/api';
import { lifeFocus } from '@/life/focus';
import { fxOf } from '@/life/fx/fx';
import { place } from '@/life/motion/pose';

const PUFF = { actor: 'puff', variant: 'smoke' } as const;

/** Beyond this many columns from the view's middle nothing smokes. */
const SEEN = 120;
/** Near enough to the view to smoke. */
export function smokeSeen(x: number, z: number): boolean {
  const f = lifeFocus();
  return !f || (f.x - x) ** 2 + (f.z - z) ** 2 <= SEEN * SEEN;
}

/** One puff from (x, y, z); `size` its biggest, `rise` how far it climbs, `life` seconds; `n` turns each a little. */
export function smokePuff(stage: LifeStage, x: number, y: number, z: number, wind: { dirX: number; dirZ: number; strength: number }, n: number, size: number, rise: number, life: number): void {
  const wx = wind.dirX, wz = wind.dirZ, carry = 2.2 * (0.5 + wind.strength);
  fxOf(stage).play(PUFF, life, (t, m) => {
    const grow = Math.min(1, t / 0.5), fade = t > 0.75 ? (1 - t) / 0.25 : 1;
    const s = size * (0.24 + 0.76 * grow) * fade;
    place(x + wx * carry * t, y + rise * (1 - (1 - t) * (1 - t)), z + wz * carry * t, n * 2.3, s, s * 0.9, s, m);
  });
}

/** A gun's puff blown out along (dx, dz) from a muzzle, `size` at its biggest. */
export function gunPuff(stage: LifeStage, x: number, y: number, z: number, dx: number, dz: number, size: number, delay: number): void {
  for (let i = 0; i < 3; i++) {
    const out = 0.4 + i * 0.55, big = size * (1 - i * 0.18);
    fxOf(stage).play(PUFF, 1.7 - i * 0.2, (t, m) => {
      const roll = 1 - (1 - Math.min(1, t * 1.7)) ** 3, s = big * (0.25 + 0.75 * roll) * (t > 0.6 ? (1 - t) / 0.4 : 1);
      place(x + dx * out * roll * size * 1.4, y + 0.1 * i + t * 0.45, z + dz * out * roll * size * 1.4, i * 1.9, s, s * 0.85, s, m);
    }, { smooth: true, delay: delay + i * 0.04 });
  }
}
