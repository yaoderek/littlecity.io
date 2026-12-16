// T at the helm (Fighting 17, Derek 2026-12-16: "press T to target specific ships, to direct your fleet a bit more"):
// the enemy ship nearest her crosshair is her fleet's target (../fleet/fleet.rules.ts `focus`). Pressed again with
// that one still the nearest, the next in sight (nearest the crosshair after it); with only that one in sight, or no
// enemy ship near the crosshair, none. "In sight": afloat, not beaten, within FOCUS.reach of her and on the screen.
// `choose` is the plain rule (tested); `pickAt` asks the page.

import type { EyePose } from '@/render/api';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { eyeToScreen } from '@/life/lights/sea/eye';
import gun from '@/life/lights/sea/acts/gun.rules';
import fleet, { FOCUS } from '../fleet/fleet.rules';

/** A ship within this many CSS pixels of the crosshair (her middle as seen) is near it; none nearer, T clears. */
export const PICK = { near: 220 } as const;

/** An enemy ship in sight as the screen shows it. */
export interface Seen {
  id: string;
  /** CSS pixels from the crosshair. */
  d: number;
}

/** The target T gives: `now` her fleet's target, `seen` the ships in sight. */
export function choose(now: string | null, seen: readonly Seen[]): string | null {
  const by = [...seen].sort((a, b) => a.d - b.d || (a.id < b.id ? -1 : 1));
  const first = by[0];
  if (!first || (first.d > PICK.near && !(now && by.some((s) => s.id === now)))) return null;
  if (now && first.id === now) return by.length > 1 ? by[1]!.id : null;
  if (now && by.some((s) => s.id === now) && first.d > PICK.near) {
    // (Nothing near the crosshair but hers: the next in sight after hers.)
    const i = by.findIndex((s) => s.id === now);
    return by.length > 1 ? by[(i + 1) % by.length]!.id : null;
  }
  return first.id;
}

/** T pressed with the crosshair at (x, y) (CSS pixels on the canvas, `w` × `h`), seen through `eye`: the new target. */
export function pickAt(empire: Empire, her: { x: number; z: number }, eye: EyePose, x: number, y: number, w: number, h: number): string | null {
  const f = contentOf(empire, fleet), g = contentOf(empire, gun);
  if (!f || !g) return null;
  const seen: Seen[] = [];
  for (const foe of g.foes()) {
    if (!foe.afloat || foe.taken >= foe.hits || Math.hypot(foe.x - her.x, foe.z - her.z) > FOCUS.reach) continue;
    const p = eyeToScreen(eye, [foe.x, 0.6, foe.z], w, h);
    if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue;
    seen.push({ id: foe.id, d: Math.hypot(p[0] - x, p[1] - y) });
  }
  const next = choose(f.focused, seen);
  f.focus(next);
  return next;
}
