// (Sea 41) Rain in sheets: where a storm's bands of rain lie now, told once a frame by the sea
// (src/life/lights/sea/hostile/rough-sea/sheets.ts), read by the water (shaders/page-ground.ts `seaWild`) and by the rain
// itself (./sheet-rain.ts). Nothing told, nothing drawn. Free build never tells it. Owner: Sea.
//
// A sheet is a band across the wind, its front ragged and quick, its tail long and thin, gliding downwind over the storm;
// after it the rain is thin until the next. `sheetAt` here and the shader's (shaders/sheets.ts) are the same sum.

export const SHEET = {
  /** Columns from one sheet's front to the next one's, and how deep a sheet is. */
  every: 32,
  long: 17,
  /** Columns a second they glide. */
  speed: 4,
  /** The rain hangs this many columns past the storm's own rim, thinning. */
  past: 12,
} as const;

export interface RainSheets {
  /** The storm: its middle and radius (columns), and how far it has come (0 to 1). */
  x: number;
  z: number;
  r: number;
  k: number;
  /** The way they glide (a unit way). */
  dirX: number;
  dirZ: number;
  /** The storm's middle, measured from the first sheet's front along that way, and from the storm's first line across it. */
  along: number;
  aside: number;
  /** How hard the wind leans the rain: columns a second. */
  lean: number;
  /** Her ship, where drops are seen to burst on the deck and the sails. */
  herX: number;
  herZ: number;
  /** What rain the season itself lets fall here (0 to 1), beside the storm's. */
  plain: number;
  /** Lightning now (0 to 1). */
  flash: number;
}

let told: Readonly<RainSheets> | null = null;

/** (The same object may be told every frame, changed in place.) */
export function setRainSheets(s: Readonly<RainSheets> | null): void {
  told = s;
}
export const rainSheets = (): Readonly<RainSheets> | null => told;

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How near a sheet is to a point, to be heard by: rising softly from a few columns before one comes, to 1 in its heart. */
export function sheetNear(s: Readonly<RainSheets>, x: number, z: number): number {
  let sum = 0;
  // (The rain is heard from all round: what is upwind, coming, counts as what is here.)
  for (let i = -1; i <= 3; i++) sum += sheetAt(s, x - s.dirX * i * 3, z - s.dirZ * i * 3);
  return smooth(0, 3.4, sum);
}

/** How thick the rain is at a point: 0 between the sheets and outside the storm, to 1 in the heart of one. */
export function sheetAt(s: Readonly<RainSheets>, x: number, z: number): number {
  const vx = x - s.x, vz = z - s.z;
  const rim = 1 - smooth(s.r - 4, s.r + SHEET.past, Math.hypot(vx, vz));
  if (rim <= 0) return 0;
  const aside = vz * s.dirX - vx * s.dirZ + s.aside;
  const q = -(vx * s.dirX + vz * s.dirZ + s.along + 2.2 * Math.sin(aside * 0.13 + 0.7) + 1.1 * Math.sin(aside * 0.31 + 2.1));
  if (q <= 0) return 0;
  const i = Math.floor(q / SHEET.every), d = q - i * SHEET.every;
  const body = smooth(0, 1.6, d) * (1 - smooth(SHEET.long * 0.5, SHEET.long, d));
  return s.k * rim * body * (0.6 + 0.4 * smooth(-0.5, 0.4, Math.sin(aside * 0.17 + i * 2.4)));
}
