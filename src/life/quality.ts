// How much life a device can afford, for systems that have a cheaper way.
// (Platform 36) In the Empire the graphics level says it (src/render/levels.ts): a phone's screen is small, not weak by
// itself, and a weak machine may have a large one. The Free game goes by what it always did: a phone-sized viewport, and
// the lowest quality levels (the governor's rough levels, src/render/quality.ts: a device that could not otherwise be
// played). The app says which level it is at (src/app/main.ts); tests and the picture tools never do, so they get the
// full version.

import { detail } from '@/render/levels';

let low = false;

/** The app: the view has gone down to (or come back up from) a rough level. */
export function setLifeLow(on: boolean): void {
  low = on;
}

/** True where the least is to be drawn: the lowest graphics level; in the Free game one of the view's roughest. */
export function lifeLow(): boolean {
  const d = detail();
  return d ? d.amount === 'least' : low;
}

/** True on a phone-sized viewport (the crowd's test): how large things are drawn and said. For what a device can do: `fewer`. */
export function phoneSized(): boolean {
  const g = globalThis as { innerWidth?: number; innerHeight?: number };
  return typeof g.innerWidth === 'number' && typeof g.innerHeight === 'number' && Math.min(g.innerWidth, g.innerHeight) < 600;
}

/** True where less than all is to be drawn: a graphics level under High; in the Free game a phone, or a rough level. */
export function fewer(): boolean {
  const d = detail();
  return d ? d.amount !== 'many' : phoneSized() || low;
}

/** The same, for what in the Free game goes by a phone's screen alone. */
export function fewerThanDesk(): boolean {
  const d = detail();
  return d ? d.amount !== 'many' : phoneSized();
}
