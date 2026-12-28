// (Platform 31) Which far districts can be seen, for the resolver's background work (src/resolve/districts.ts
// DressFocus.wanted): a district beyond SHAPE_NEAR has its shape worked out only once some of its land, or land
// within SEEABLE_MARGIN of it, has been seen or lit, or it holds a wonder (seen through the cloud, render/mist.ts);
// without mist (the survey) every one. What lies under unexplored cloud waits until she comes near it, instead of the
// whole world being worked out in the first half minute of every session. Empire only (./lights-main.ts).

import { SLOTS, slotBox } from '@/world/big/chart';

/** Columns round a district within which a seen column makes it wanted (she sails or the light spreads toward it). */
export const SEEABLE_MARGIN = 64;
/** Columns a side of the coarse seen grid. */
const CELL = 16;
/** The coarse grid is made again at most this often (ms), when the field changed. */
const EVERY_MS = 1000;

export interface Seeable {
  wanted(box: readonly [number, number, number, number]): boolean;
  /** Goes up when the coarse grid was made again (the resolver asks again for districts not yet wanted). */
  version(): number;
}

/** `field`: the light field (bytes 0 unknown, else seen or clear); null: no mist, everything can be seen. */
export function seeableDistricts(field: { readonly size: number; readonly bytes: Uint8Array; readonly shown?: Uint8Array; readonly version: number } | null, now: () => number): Seeable {
  if (!field) return { wanted: () => true, version: () => 0 };
  const wonders = SLOTS.map(slotBox);
  const n = Math.ceil(field.size / CELL);
  const grid = new Uint8Array(n * n);
  let builtAt = -Infinity, fieldAt = -1, version = 0;
  const rebuild = (): void => {
    const t = now();
    if (field.version === fieldAt || t - builtAt < EVERY_MS) return;
    builtAt = t;
    fieldAt = field.version;
    const { size } = field, bytes = field.shown ?? field.bytes;
    grid.fill(0);
    // Every other column of every other row: a seen patch is far wider than that.
    for (let z = 0; z < size; z += 2) {
      const row = z * size, gz = ((z / CELL) | 0) * n;
      for (let x = 0; x < size; x += 2) if (bytes[row + x] !== 0) grid[gz + ((x / CELL) | 0)] = 1;
    }
    version++;
  };
  return {
    wanted([x0, z0, x1, z1]) {
      for (const [a, b, c, d] of wonders) if (a < x1 && c > x0 && b < z1 && d > z0) return true;
      const g0 = Math.max(0, Math.floor((x0 - SEEABLE_MARGIN) / CELL)), g1 = Math.min(n - 1, Math.floor((x1 + SEEABLE_MARGIN) / CELL));
      const h0 = Math.max(0, Math.floor((z0 - SEEABLE_MARGIN) / CELL)), h1 = Math.min(n - 1, Math.floor((z1 + SEEABLE_MARGIN) / CELL));
      for (let gz = h0; gz <= h1; gz++) for (let gx = g0; gx <= g1; gx++) if (grid[gz * n + gx]) return true;
      return false;
    },
    version() {
      rebuild();
      return version;
    },
  };
}
