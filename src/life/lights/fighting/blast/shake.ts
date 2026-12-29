// One jolt of the view (Fighting 27b): what strikes the ship she stands on hard enough is felt in the picture too, once,
// and is gone in half a second. The view comes to rest where it was: it never moves her look. The helm asks for it each
// frame (src/life/lights/sea/start.ts, `HelmTarget.shake`). Owner: Fighting.

/** Seconds it lasts; degrees at its strongest. */
export const SHAKE = { life: 0.55, pitch: 1.5, yaw: 0.8 } as const;

const shakes = new WeakMap<object, { t: number; amp: number }>();

/** The view jolts, once. One already going is not added to. */
export function shakeView(stage: object, amp = 1): void {
  const s = shakes.get(stage);
  if (s && s.t < SHAKE.life && s.amp >= amp) return;
  shakes.set(stage, { t: 0, amp });
}

/** How far the view is off its rest now (degrees: yaw, pitch), `dt` seconds on; null: at rest. */
export function viewShake(stage: object, dt: number): readonly [number, number] | null {
  const s = shakes.get(stage);
  if (!s) return null;
  s.t += dt;
  if (s.t >= SHAKE.life) {
    shakes.delete(stage);
    return null;
  }
  const u = s.t / SHAKE.life, k = s.amp * (1 - u) ** 2;
  return [SHAKE.yaw * k * Math.sin(s.t * 47 + 0.6), -SHAKE.pitch * k * Math.sin(s.t * 38)];
}

/** (Fighting 52) How hard harm is felt: `share` of her hull lost at one blow. A graze is a tremor, half of her a hard jolt. */
export const HARM = { least: 0.25, share: 4.5, most: 2 } as const;
export const harmShake = (share: number): number => (share > 0 ? Math.min(HARM.most, HARM.least + HARM.share * share) : 0);
