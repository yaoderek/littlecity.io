// The missile heard (Fighting 36, Look 06): it bursts from the sea and its motor catches, the roar of it and the air it tears, both
// rising as it nears what it will hit; the crack as it passes the speed of sound; what it slips past; its last seconds of fuel.
// The sounds are the Empire's (../../sound; the hit is heard there too). Owner: Sea.

import type { LifeStage } from '@/life/api';
import { loopAt, soundAt } from '../../sound/hooks';

export interface MissileSound {
  /** Each frame: speed 0 to 1.5 of cruising, how near the hit (0 to 1), fuel's share, the boost. */
  step(o: { speed: number; near: number; fuel: number; boost: boolean }): void;
  whoosh(): void;
  /** The sonic boom. */
  boom(): void;
  /** One of the last seconds; the last of them is higher. */
  beep(last: boolean): void;
  end(): void;
}

export function missileSound(stage: LifeStage): MissileSound {
  soundAt(stage, 'missile-ignite');
  let ended = false;
  return {
    step({ speed, near, fuel, boost }) {
      if (ended) return;
      const live = fuel > 0 ? Math.min(1, 0.45 + fuel * 2) : 0.06;
      loopAt(stage, 'rocket', (boost ? 1 : 0.72) * live, 0.16, { rate: 0.82 + 0.2 * speed + 0.3 * near * near, top: (boost ? 5200 : 2600) + 3000 * near });
      loopAt(stage, 'rush', Math.min(1.1, 0.42 * speed * speed + 0.35 * near), 0.2, { rate: 0.75 + 0.35 * speed + 0.5 * near * near });
    },
    whoosh: () => soundAt(stage, 'missile-pass'),
    boom: () => soundAt(stage, 'missile-boom'),
    beep: (last) => soundAt(stage, 'missile-tick', null, last ? { rate: 1.5, gain: 1.4 } : {}),
    end() {
      if (ended) return;
      ended = true;
      loopAt(stage, 'rocket', 0, 0.05);
      loopAt(stage, 'rush', 0, 0.05);
    },
  };
}
