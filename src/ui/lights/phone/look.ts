// (Look 04) Whether the Empire's interface is laid out for a finger: a coarse pointer, or a window as narrow as a phone.
// A mouse at 1280 × 720 and up never matches: there everything is as it was. The class `lc-touch` on the interface's root
// (./phone.ts) is the same question asked by the style sheets. Owner: Look.

export const TOUCH_LOOK = '(pointer: coarse), (max-width: 640px)';

export function touchLook(): boolean {
  return typeof matchMedia === 'function' && matchMedia(TOUCH_LOOK).matches;
}
