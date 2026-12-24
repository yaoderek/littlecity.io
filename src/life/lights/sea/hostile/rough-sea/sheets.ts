// (Sea 41) The storm's rain, in sheets. Derek, 2026-12-23: "Rain in sheets".
//
// As a storm gathers round her the wind it comes on is taken and kept; its sheets glide down that wind over the storm
// (src/render/rain-sheets.ts SHEET), the first of them reaching her as the storm breaks (SHEETS.lead), so she sees it
// come. The wind gusts, and leans the rain; in a sheet it blows hardest. Told once a frame, one object changed in place.

import { rainSheets, setRainSheets, SHEET, sheetAt, type RainSheets } from '@/render/rain-sheets';
import { STORM, type StormNow } from './rough-sea.rules';

export const SHEETS = {
  /** Seconds after the storm breaks that its first sheet reaches where she was. */
  lead: 1.5,
  /** The rain's lean, columns a second: at rest, more in a gust, more in a sheet. */
  lean: 2.6,
  gust: 2.4,
  sheet: 2.2,
} as const;

export interface Sheets {
  /** The storm these are of (its number; 0 none). */
  n: number;
  /** Where the first sheet is laid from, and columns its front is past that. */
  fromX: number;
  fromZ: number;
  run: number;
  told: RainSheets;
}

export const noSheets = (): Sheets => ({
  n: 0,
  fromX: 0,
  fromZ: 0,
  run: 0,
  told: { x: 0, z: 0, r: 0, k: 0, dirX: 1, dirZ: 0, along: 0, aside: 0, lean: SHEETS.lean, herX: 0, herZ: 0, plain: 0, flash: 0 },
});

/** One frame of them. `her`: her ship, else the view's middle; `plain`: the season's own rain here; `t`: a clock. */
export function stepSheets(s: Sheets, storm: Readonly<StormNow> | null, her: { x: number; z: number }, wind: { dirX: number; dirZ: number }, plain: number, flash: number, t: number, dt: number): void {
  if (!storm || storm.k <= 0) {
    if (s.n) clearSheets(s);
    return;
  }
  const o = s.told;
  if (s.n !== storm.n) {
    s.n = storm.n;
    [s.fromX, s.fromZ] = [her.x, her.z];
    const long = Math.hypot(wind.dirX, wind.dirZ) || 1;
    [o.dirX, o.dirZ] = [wind.dirX / long, wind.dirZ / long];
    s.run = (storm.t + (storm.phase === 'raging' ? STORM.gather : 0) - STORM.gather - SHEETS.lead) * SHEET.speed;
  } else s.run += SHEET.speed * dt;
  const vx = storm.x - s.fromX, vz = storm.z - s.fromZ;
  [o.x, o.z, o.r, o.k] = [storm.x, storm.z, storm.r, storm.k];
  o.along = vx * o.dirX + vz * o.dirZ - s.run;
  o.aside = vz * o.dirX - vx * o.dirZ;
  [o.herX, o.herZ, o.plain, o.flash] = [her.x, her.z, plain, flash];
  const gust = Math.max(0, Math.sin(t * 0.83) * 0.6 + Math.sin(t * 0.31 + 1.3) * 0.5);
  const want = SHEETS.lean + SHEETS.gust * gust + SHEETS.sheet * sheetAt(o, her.x, her.z);
  o.lean += (want - o.lean) * Math.min(1, dt / 0.9);
  if (rainSheets() !== o) setRainSheets(o);
}

export function clearSheets(s: Sheets): void {
  s.n = 0;
  if (rainSheets() === s.told) setRainSheets(null);
}

