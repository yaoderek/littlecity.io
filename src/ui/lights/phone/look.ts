// (Look 04) Whether the Empire's interface is laid out for a finger: a coarse pointer, or a window as narrow as a phone.
// A mouse at 1280 × 720 and up never matches: there everything is as it was. The class `lc-touch` on the interface's root
// (./phone.ts) is the same question asked by the style sheets. Owner: Look.

import { holds } from '@/life/lights/boxes';

export const TOUCH_LOOK = '(pointer: coarse), (max-width: 640px)';

export function touchLook(): boolean {
  return holds(TOUCH_LOOK);
}

/** (Home 41) A thumb's miss: a tap within this many pixels of a small thing's middle (a marked square, a tree) is on it. */
export const THUMB = 22;
