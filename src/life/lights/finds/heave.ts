// (Sea 17) She heaves to while her boat is away at a wreck: on E her way comes off (gone within `ROW.heave`
// seconds), "Sail there" is let go, and her helm's keys do not move her until the boat is aboard again; her sail
// then comes down of itself (../sea/boat.system.ts and the fleet's drawing furl a sail with no way on and no
// throttle). Held by making the helm's steer and throttle read 0 while it lasts, put back as plain values after.

import type { Voyage } from '@/empire/voyage/voyage';
import { ROW } from './road';

type Held = Pick<Voyage, 'steer' | 'throttle' | 'setCourse' | 'boat'>;

/** Heave her to: returns the step (her way taken off, each frame) and the letting go. */
export function heaveTo(v: Held): { step(dt: number): void; release(): void } {
  v.setCourse(null);
  const keys = ['steer', 'throttle'] as const;
  for (const k of keys) Object.defineProperty(v, k, { get: () => 0, set: () => {}, configurable: true, enumerable: true });
  const boat = v.boat as { speed: number; throttle: number };
  const from = boat.speed;
  let t = 0;
  let done = false;
  return {
    step(dt) {
      if (done) return;
      t += dt;
      // Eased off: no jolt at the start, none at the end.
      const k = Math.max(0, 1 - t / ROW.heave);
      const most = from * k * k;
      boat.speed = Math.sign(boat.speed) * Math.min(Math.abs(boat.speed), Math.abs(most));
      boat.throttle = 0;
    },
    release() {
      if (done) return;
      done = true;
      for (const k of keys) Object.defineProperty(v, k, { value: 0, writable: true, configurable: true, enumerable: true });
    },
  };
}
