// The clouds that lift her (Fighting 48): gold underneath, white on top, always hung in the same places, so they can be learnt. Flown
// into, one swells round her, throws her up and on, and gives some of her time back; then it is spent a while and grows again.
// Pure. Owner: Fighting. Drawn by src/render/air-clouds.ts (`setHelps`).

import { CELL_H, SEA_Y } from '@/core/grid';
import { hash } from '@/core/rand';
import { HELP, type AirHelp } from '@/render/air';
import type { Plane } from './fly';

export const CLOUDS = {
  /** One to about so many columns; the lowest and the highest its middle hangs (world units over the sea), and over the land. */
  every: 58,
  low: 12,
  high: 21,
  over: 9,
  /** Seen from this far (columns). */
  far: 170,
  /** Seconds it is spent, and takes to grow again; to swell, and to come apart. */
  spent: 22,
  grows: 5,
  swells: 0.35,
  goes: 1.1,
  /** How near its middle counts as in it, for its size: along the wind and across, and up. */
  wide: 0.62,
  tall: 0.42,
} as const;

export interface Lift extends AirHelp {
  /** Since when it is spent (seconds of the clock); null: whole. */
  taken: number | null;
}

/** Where they hang near a place. `strip`: one hangs a little way off its end, the first anybody meets. */
function hung(x: number, z: number, size: number, ground: (x: number, z: number) => number, strip: { x: number; z: number; ax: number; az: number }): { n: number; x: number; y: number; z: number }[] {
  const out: { n: number; x: number; y: number; z: number }[] = [], e = CLOUDS.every, far = CLOUDS.far;
  const over = (px: number, pz: number, y: number): number => {
    let top = 0;
    for (const [a, b] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]] as const) top = Math.max(top, ground(Math.floor(px + a), Math.floor(pz + b)) * CELL_H);
    return Math.max(y, top + CLOUDS.over);
  };
  const first = { x: strip.x + strip.ax * 62, z: strip.z + strip.az * 62 };
  out.push({ n: 1, x: first.x, y: over(first.x, first.z, SEA_Y + CLOUDS.low), z: first.z });
  for (let i = Math.floor((x - far) / e); i <= Math.floor((x + far) / e); i++) for (let j = Math.floor((z - far) / e); j <= Math.floor((z + far) / e); j++) {
    const h = hash(48, 'lift', i, j) >>> 0, px = (i + 0.2 + (0.6 * (h & 255)) / 255) * e, pz = (j + 0.2 + (0.6 * ((h >>> 8) & 255)) / 255) * e;
    if (px < 20 || pz < 20 || px > size - 20 || pz > size - 20 || Math.hypot(px - x, pz - z) > far || Math.hypot(px - first.x, pz - first.z) < 40) continue;
    // (None over the strip itself: it would hide the way home.)
    if (Math.hypot(px - strip.x, pz - strip.z) < 26) continue;
    out.push({ n: 2 + (((i & 1023) << 10) | (j & 1023)), x: px, y: over(px, pz, SEA_Y + CLOUDS.low + (CLOUDS.high - CLOUDS.low) * ((h >>> 16) & 255) / 255), z: pz });
  }
  return out;
}

export interface Sky {
  /** Those near her now, as they are told to the renderer. */
  readonly near: readonly Lift[];
  /** The one that took her this step, or null. `now`: seconds. */
  step(p: Plane, now: number, dt: number, flies: boolean): Lift | null;
}
export function liftsOver(size: number, ground: (x: number, z: number) => number, strip: { x: number; z: number; ax: number; az: number }): Sky {
  const all = new Map<number, Lift>();
  let near: Lift[] = [], at = { x: -1e9, z: -1e9 };
  return {
    get near() {
      return near;
    },
    step(p, now, dt, flies) {
      if (Math.hypot(p.x - at.x, p.z - at.z) > 12) {
        at = { x: p.x, z: p.z };
        near = hung(p.x, p.z, size, ground, strip).map((q) => {
          let l = all.get(q.n);
          if (!l) all.set(q.n, (l = { ...q, much: 1, swell: 0, taken: null }));
          return l;
        });
      }
      let met: Lift | null = null;
      for (const l of near) {
        if (l.taken === null) {
          const d = Math.hypot(p.x - l.x, p.z - l.z) / (HELP.size * CLOUDS.wide), up = (p.y - l.y) / (HELP.size * CLOUDS.tall);
          if (flies && Math.hypot(d, up) < 1) {
            l.taken = now;
            met = l;
          }
          continue;
        }
        const t = now - l.taken;
        l.swell += ((t < CLOUDS.goes ? 1 : 0) - l.swell) * (1 - Math.exp(-dt / CLOUDS.swells));
        l.much = t < CLOUDS.goes ? 1 : t < CLOUDS.spent ? Math.max(0, 1 - (t - CLOUDS.goes) / 1.2) : Math.min(1, (t - CLOUDS.spent) / CLOUDS.grows);
        if (t > CLOUDS.spent + CLOUDS.grows) Object.assign(l, { taken: null, much: 1, swell: 0 });
      }
      return met;
    },
  };
}
