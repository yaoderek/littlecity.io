// Where the air rises (Fighting 41): over land a little everywhere, in columns of warm air here and there on it, widely over
// a town, and most over a fire. The same places every time, so they can be learnt; thin streaks show them
// (./glider.show.ts). Pure. Owner: Fighting.

import { hash } from '@/core/rand';

export const LIFT = {
  /** Over any land (units a second); a column of it on an island: its strength and half its width (columns); one to about so many columns. */
  land: 0.5,
  spot: { up: 2.5, r: 7.5 },
  every: 15,
  town: { up: 3.2, r: 13 },
  fire: { up: 4.2, r: 7 },
  /** It gives out toward this height. */
  top: 38,
} as const;

export interface Warm {
  x: number;
  z: number;
  r: number;
  up: number;
}
type At = { x: number; z: number };

/** Every column of warm air within `far` of (x, z). */
export function warmNear(x: number, z: number, far: number, ground: (x: number, z: number) => number, towns: readonly At[], fires: readonly At[]): Warm[] {
  const out: Warm[] = [], n = LIFT.every;
  const near = (p: At, r: number): boolean => Math.hypot(p.x - x, p.z - z) < far + r;
  for (const t of towns) if (near(t, LIFT.town.r)) out.push({ x: t.x, z: t.z, ...LIFT.town });
  // (A fire of many blocks is one column of air.)
  for (const f of fires) if (near(f, LIFT.fire.r) && !out.some((o) => o.up === LIFT.fire.up && Math.hypot(o.x - f.x, o.z - f.z) < 5)) out.push({ x: f.x, z: f.z, ...LIFT.fire });
  for (let i = Math.floor((x - far) / n); i <= Math.floor((x + far) / n); i++) for (let j = Math.floor((z - far) / n); j <= Math.floor((z + far) / n); j++) {
    const h = hash(41, 'warm', i, j) >>> 0, px = (i + 0.2 + (0.6 * (h & 1023)) / 1023) * n, pz = (j + 0.2 + (0.6 * ((h >>> 10) & 1023)) / 1023) * n;
    if (![[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => ground(Math.floor(px + a!), Math.floor(pz + b!)) > 0)) continue;
    if (out.some((o) => Math.hypot(o.x - px, o.z - pz) < o.r * 0.8)) continue;
    out.push({ x: px, z: pz, ...LIFT.spot });
  }
  return out;
}

/** How fast the air rises at a point (units a second). */
export function risesAt(x: number, y: number, z: number, warm: readonly Warm[], land: boolean): number {
  let up = land ? LIFT.land : 0;
  for (const w of warm) {
    const d = Math.hypot(w.x - x, w.z - z) / w.r;
    if (d < 1) up = Math.max(up, w.up * (1 - d * d) ** 0.7);
  }
  return up * Math.max(0, Math.min(1, (LIFT.top - y) / 10));
}
