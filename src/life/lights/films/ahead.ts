// What a film is about to show from far off is drawn near as well as it will be seen, before it is seen (Platform 38). Owner: Slice.
//
// A cut looks another way than she did, and what stands there was till then its coarse far version, made to be seen from above: of a
// city that hangs in the air that is loose specks, for the second or two its own takes. So while the view flies in, and all through
// the film, the wonders the shots will show are asked for one after another (the view's `expectAt`), the first seen first.

import { eyeFocus } from '@/render/stream';
import { SLOTS } from '@/world/big/chart';
import { eyeAt, type Frame, type Shot } from './shots';

/** Seconds between the moments of the film looked at; how far off a wonder is seen (columns); degrees past the picture's edge that count as in it. */
const EACH = 0.4, SEEN = 260, EDGE = 6;
const RAD = Math.PI / 180;

export interface Asks {
  expectAt?(x: number, z: number, reach: number): void;
  expectWhole?(): boolean;
}
/** A wonder the film shows: from when, and how far round its middle it reaches. */
export interface Shown {
  id: string;
  x: number;
  z: number;
  reach: number;
  at: number;
}

/** The wonders the shots show, in the order they come into the picture. */
export function shownIn(shots: readonly Shot[], f: Frame, aspect: number): Shown[] {
  const out: Shown[] = [], end = shots[shots.length - 1]?.till ?? 0;
  for (let t = 0; t < end; t += EACH) {
    const e = eyeAt(shots, t, f, aspect), to = eyeFocus(e.eye, e.yaw);
    const ax = to[0] - e.eye[0], az = to[1] - e.eye[2], half = Math.atan(Math.tan((e.fov / 2) * RAD) * aspect) + EDGE * RAD;
    for (const s of SLOTS) {
      if (out.some((o) => o.id === s.id)) continue;
      const dx = s.x - e.eye[0], dz = s.z - e.eye[2], d = Math.hypot(dx, dz);
      if (d > SEEN || d < s.across / 2) continue;
      const off = Math.abs(Math.atan2(ax * dz - az * dx, ax * dx + az * dz));
      if (off < half + Math.atan(s.across / 2 / d)) out.push({ id: s.id, x: s.x, z: s.z, reach: s.across * 0.75, at: t });
    }
  }
  return out;
}

/** Asks for the next of them once the last asked for is there. */
export class Ahead {
  private readonly left: Shown[];
  private asked = false;

  constructor(shown: readonly Shown[]) {
    this.left = [...shown];
  }
  step(view: Asks | undefined): void {
    if (!this.left.length || !view?.expectAt || (this.asked && view.expectWhole?.() === false)) return;
    const s = this.left.shift()!;
    view.expectAt(s.x, s.z, s.reach);
    this.asked = true;
  }
}
