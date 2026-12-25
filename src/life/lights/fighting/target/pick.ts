// T at the helm (Fighting 17, Derek 2026-12-16: "press T to target specific ships, to direct your fleet a bit more"):
// the enemy ship nearest her crosshair is her fleet's target (../fleet/fleet.rules.ts `focus`). Pressed again with
// that one still the nearest, the next in sight (nearest the crosshair after it; alone, it stays); with no enemy ship
// within PICK.near of the crosshair, none. "In sight": afloat, not beaten, within FOCUS.reach of her and on the screen.
// `choose` is the plain rule (tested); `pickAt` asks the page.

import type { EyePose } from '@/render/api';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import { eyeToScreen } from '@/life/lights/sea/eye';
import gun from '@/life/lights/sea/acts/gun.rules';
import fleet, { FOCUS } from '../fleet/fleet.rules';
import lesson, { LESSON_FOE } from '../fleet-lesson/fleet-lesson.rules';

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
  // Nothing near the crosshair: none.
  if (!first || first.d > PICK.near) return null;
  // Pressed again over hers: the next in sight (the next nearest the crosshair); alone, it stays hers.
  if (first.id === now) return by[1]?.id ?? now;
  return first.id;
}

/** T pressed with the crosshair at (x, y) (CSS pixels on the canvas, `w` × `h`), seen through `eye`: the new target. */
export function pickAt(empire: Empire, her: { x: number; z: number }, eye: EyePose, x: number, y: number, w: number, h: number): string | null {
  const f = contentOf(empire, fleet), g = contentOf(empire, gun);
  if (!f || !g) return null;
  const seen: Seen[] = [];
  for (const foe of g.foes()) {
    if (!foe.afloat || foe.taken >= foe.hits || Math.hypot(foe.x - her.x, foe.z - her.z) > FOCUS.reach) continue;
    // (Fighting 35: a gun up on a tower where it is seen, not at the foot of its rock.)
    const p = eyeToScreen(eye, [foe.x, foe.muzzle !== undefined && foe.long === undefined ? foe.muzzle : 0.6, foe.z], w, h);
    if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue;
    seen.push({ id: foe.id, d: Math.hypot(p[0] - x, p[1] - y) });
  }
  // (Home 34) Asked for the longship of the lesson, one in sight is enough: a new hand's aim is not measured.
  const asked = contentOf(empire, lesson)?.phase === 'target' && seen.some((s) => s.id === LESSON_FOE);
  const next = asked ? LESSON_FOE : choose(f.focused, seen);
  f.focus(next);
  return next;
}
