// What the talk with the shipwrecked is at (Sea 46), shared by its camera and words (./talk.show.ts) and the people it is
// with (./rescue.show.ts). Owner: Sea.

import type { LifeStage } from '@/life/api';

/** `ahoy` and `room`: on the rocks; `wait`: not now; `light`: the first aboard, one points the way; `cannon`: theirs is offered; `haul`: it comes over; `new`: it is hers. */
export type Beat = 'ahoy' | 'room' | 'wait' | 'light' | 'cannon' | 'haul' | 'new';

export interface Talk {
  beat: Beat | null;
  /** Seconds in the beat. */
  t: number;
  /** She was asked aboard: seconds since, or null. */
  yes: number | null;
  /** Their cannon comes with them. */
  gun: boolean;
}

/** Seconds the cannon is on its way over; when each steps aboard: the first since "Come aboard", the two others since it landed. */
export const HAUL = 2.3;
export const HOP = { first: 0.35, second: 0.5, third: 1.25, takes: 0.75 } as const;

const talks = new WeakMap<LifeStage, Talk>();
export function talkOf(stage: LifeStage): Talk {
  let t = talks.get(stage);
  if (!t) talks.set(stage, (t = { beat: null, t: 0, yes: null, gun: true }));
  return t;
}
