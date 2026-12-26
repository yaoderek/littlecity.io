// A tower coming down, heard (Fighting 38, Look 06): its foot gives, a rumble that grows while it goes, each great piece as it
// lands on the ground or in the sea. The sounds are the Empire's (../../sound). Owner: Lighthouses.

import type { LifeStage } from '@/life/api';
import { loopAt, soonAt, soundAt } from '../../sound/hooks';

export interface FallSound {
  /** How much is moving (0 to 1), each frame. */
  rumble(much: number): void;
  crash(big: number, wet: boolean, x: number, z: number): void;
  end(): void;
}

/** Seconds between two landings that are heard: more would be one noise. */
const APART = 0.13;

/** `big`: beside the Great Lighthouse (1). */
export function fallSound(stage: LifeStage, at: { x: number; z: number }, big: number): FallSound {
  const near = 0.55 + 0.45 * big, now = (): number => performance.now() / 1000;
  let last = -1;
  soonAt(stage, 'hits');
  soundAt(stage, 'fall-gives', at, { gain: near, rate: 1.25 - 0.25 * big });
  return {
    rumble: (much) => loopAt(stage, 'rumble', 0.9 * near * much, 0.36),
    crash(how, wet, x, z) {
      if (now() - last < APART) return;
      last = now();
      if (wet) soundAt(stage, 'splash-big', { x, z }, { gain: 1.6 * near * how, rate: 1 - 0.35 * how });
      else soundAt(stage, how > 0.45 ? 'fall-lands' : 'hit-stone', { x, z }, { gain: near * (0.3 + 0.7 * how), rate: 1.2 - 0.25 * how });
    },
    end: () => loopAt(stage, 'rumble', 0, 1),
  };
}
