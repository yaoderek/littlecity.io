// R at the helm: the next ship of hers (2026-12-25, Derek: "I don't know what the toggle is to switch between ships in my
// fleet": there was none). Of her ships that sail with her, or lie unmoored near, the next one round in the fleet's own
// order takes the helm where it is; the one she leaves joins her line, as any unmoored ship does. Pure: the shell
// (src/life/lights/sea/start.ts) takes the helm. Owner: Fighting.

export interface Near {
  key: string;
  x: number;
  z: number;
  heading: number;
  lies: 'helm' | 'home' | 'moored' | 'with' | 'sea';
}

/** Columns off her at the most: her fleet's own reach to join her (fleet.rules.ts FLEET.join). */
export const NEXT = { reach: 55 } as const;

/** The ship after `now` in the list, round and round, or null: no other near. `can`: afloat and hers to take. */
export function nextShip<T extends Near>(ships: readonly T[], now: string, at: { x: number; z: number }, can: (s: T) => boolean = () => true): T | null {
  const i = ships.findIndex((s) => s.key === now);
  for (let k = 1; k <= ships.length; k++) {
    const s = ships[(i + k + ships.length) % ships.length]!;
    if (s.key === now || !(s.lies === 'with' || s.lies === 'sea')) continue;
    if (!Number.isFinite(s.x) || !Number.isFinite(s.z) || Math.hypot(s.x - at.x, s.z - at.z) > NEXT.reach) continue;
    if (can(s)) return s;
  }
  return null;
}
