// The mist's colours through the day (The Lights; Derek, 2026-12-09: the grey "was kind of aggressive and
// scary. It didn't feel cozy at all. If anything I wanted MORE cast", the reference Sky: Children of the
// Light). Pure: no Three.js, tested in Node; the view hands the result to the shaders (MIST_GLSL mistTone).
//
// The mist is warm, luminous cloud seen from above, never grey:
//
//   lit     the billows' sunlit tops            day: cream-white with a peach warmth
//   shade   their undersides, toward the land   day: a pale lavender-blue
//   rim     the sun-warmed lip along the banks  (its strength in `rim[3]`)
//
//   day     cream #fbf1e3 over lavender #d8d6ea, a warm white rim
//   dusk    gold-peach #f6d0aa over rose-mauve #c7a2bb (the sky's gold and pink)
//   night   moonlit blue-violet #454c80 over deep #2a2f5a: calm, dreamy, never black, a step under the lit town
//   dawn    pale rose #f6dad2 over soft lilac #c6bfdc, a gold rim
//
// They sit with the page: the cream is the paper's (#f2ede3) lit; the lavender is the sea's blue (#a7d1f0)
// gone toward the evening; the night's violet is the night grade's own blue, lifted so the cloud glows a
// step above the dark sea. The keys ease into each other exactly where the page's grade does (grade.ts).
// Settled snow makes it cooler and whiter; rain darkens and cools it a little; only a storm may make it
// brood (a greyer blue), and the lightning lights it. Each season lays a gentle cast of its own over the
// time of day (Derek, 2026-12-09: "the mist should follow the seasons, the night, the day"): spring fresh and
// rosy, summer warm cream (the keys as they are), autumn amber and gold, winter cool white-blue, the
// festival's lamplight warm along the banks by the town.

import type { TimeSignal } from '@/life/api';
import { partPhases } from '@/life/signals';
import { DUSK_PEAK } from './grade';
import { SEA_LIGHTS } from './mist';

export { SEA_LIGHTS };

type Rgb = [number, number, number];
export interface Cloud {
  lit: Rgb;
  shade: Rgb;
  /** The rim's colour and, last, how strongly it shows (0 to 1). */
  rim: [number, number, number, number];
}

const hex = (h: string): Rgb => {
  const n = Number.parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const key = (lit: string, shade: string, rim: string, strength: number): Cloud => ({ lit: hex(lit), shade: hex(shade), rim: [...hex(rim), strength] });

export const CLOUD = {
  day: key('#fbf1e3', '#d8d6ea', '#fff4e0', 0.55),
  dusk: key('#f6d0aa', '#c7a2bb', '#ffd79a', 0.6),
  night: key('#454c80', '#2a2f5a', '#6c75b4', 0.35),
  dawn: key('#f6dad2', '#c6bfdc', '#ffe1b8', 0.5),
};
/** Each season's cast: what it multiplies the lit tops, the undersides and the rim by (summer: nothing). */
const SEASON_CAST = {
  spring: { lit: [1.0, 0.975, 0.985], shade: [1.02, 0.98, 1.0], rim: [1.0, 0.95, 0.96] },
  autumn: { lit: [1.0, 0.95, 0.84], shade: [1.03, 0.97, 0.88], rim: [1.0, 0.93, 0.78] },
  winter: { lit: [0.97, 0.99, 1.03], shade: [0.95, 0.98, 1.05], rim: [0.97, 0.99, 1.03] },
};
/** The festival's lamplight on the banks by the town (the rim's colour, and how much more it shows). */
const FESTIVAL_RIM: [number, number, number] = [1.0, 0.8, 0.5];
/**
 * Rain: the cloud a little dimmer and cooler, still warm cream-rose over lavender with its rim (art-3 fix 7:
 * never the flat grey-lavender; no more than 12% darker than clear).
 */
const RAIN = key('#e9dfd6', '#c3bfd6', '#f2dcc2', 0.45);
/** Settled snow: whiter and cooler. A storm: the one time it broods. */
// (Snow: a step darker and cooler than the snow on the land, its lit edge warm, so the border is found.)
const SNOW = key('#dcd6ea', '#c4bfd8', '#f3d9b0', 0.85);
// (A storm broods with colour: deep violet-blue, the warm rim kept.)
const STORM = key('#8f8ab8', '#6c679a', '#e8bb8c', 0.45);

const DAWN_PEAK = 0.6;
const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
const mix3 = (a: readonly number[], b: readonly number[], t: number): number[] => a.map((v, i) => v + (b[i]! - v) * t);
const blend = (a: Cloud, b: Cloud, t: number): Cloud => ({ lit: mix3(a.lit, b.lit, t) as Rgb, shade: mix3(a.shade, b.shade, t) as Rgb, rim: mix3(a.rim, b.rim, t) as Cloud['rim'] });

/**
 * The cloud's colours for a moment of the day (as the page's grade moves through it), with the weather:
 * `snow` settled snow 0 to 1, `storm` 0 to 1 (rain under an overcast sky).
 */
/** The weather and the year as the cloud answers them (all 0 to 1). */
export interface CloudSky {
  snow?: number;
  storm?: number;
  rain?: number;
  flash?: number;
  spring?: number;
  autumn?: number;
  winter?: number;
  festival?: number;
}

/**
 * Sea, order 03: what the mist's shaders are told of the sea (render/mist.ts MIST_GLSL, `seaEdge`), while the
 * Empire's sea is up: the lights whose water is lit (columns; `reach` how far it lies) and how heavy the sea is
 * where the boat is (0 to 1). The view reads it each frame (`seaLook`) and sets the mist's own uniforms from it
 * (Sea 03e: `uSeaLights`, `uSeaHeavy`, `uSeaLamp` in render/index.ts). Null (Free build, and the Empire before
 * its sea is up): no sea is told, the picture exactly as it was.
 */
export interface SeaLook {
  lights: readonly { x: number; z: number; reach: number }[];
  heavy: number;
}
let seaTold: SeaLook | null = null;
export function setSeaLook(look: SeaLook | null): void {
  seaTold = look;
}
/** What the sea last told the view (null: no sea). */
export function seaLook(): SeaLook | null {
  return seaTold;
}
/** Half columns a light's x or z is carried in by `seaInto` (the 1024 chart). */
export const SEA_HALVES = 2048;

/**
 * Sea 03's first carriage, which nothing drawn reads any more (Sea 03e): the sea's numbers in the whole part of
 * a cloud's nine colour numbers, each v becoming 2 + n + v / 2, n a whole number under 16384. Light k is in
 * numbers 2k and 2k + 1 (lit r g b, shade r g b, rim r g, in that order): its x and z in half columns (0 to
 * 2047: the whole 1024 chart, Platform 14d; it stopped at 511 before) and its reach (0 to 63) split three bits
 * to each; the rim's blue carries `heavy` in 63 steps. The same nine numbers, nothing more held: at 16386 a
 * float32 still keeps the colour to 1/256. Kept, with
 * `cloudAt`'s last line, only because src/life/lights/sea/horizon.test.ts still asserts it (the order's Asks).
 */
export function seaInto(c: Cloud, look: SeaLook): Cloud {
  const n = new Array<number>(9).fill(0);
  look.lights.slice(0, SEA_LIGHTS).forEach((l, k) => {
    const reach = Math.max(0, Math.min(63, Math.round(l.reach)));
    const half = (v: number): number => Math.max(0, Math.min(SEA_HALVES - 1, Math.round(v * 2)));
    n[2 * k] = half(l.x) + SEA_HALVES * (reach & 7);
    n[2 * k + 1] = half(l.z) + SEA_HALVES * (reach >> 3);
  });
  n[8] = Math.round(Math.max(0, Math.min(1, look.heavy)) * 63);
  const put = (v: number, i: number): number => 2 + n[i]! + Math.max(0, Math.min(1, v)) / 2;
  return {
    lit: c.lit.map((v, i) => put(v, i)) as Rgb,
    shade: c.shade.map((v, i) => put(v, 3 + i)) as Rgb,
    rim: [put(c.rim[0], 6), put(c.rim[1], 7), put(c.rim[2], 8), c.rim[3]],
  };
}

/**
 * `cloudPlain` with the sea's numbers packed into it while a sea is told (`seaInto`). The view draws from
 * `cloudPlain`; this is what the tests of the first carriage call.
 */
export function cloudAt(time: Pick<TimeSignal, 'part' | 'phase'>, snowOrSky: number | CloudSky = 0, stormArg = 0): Cloud {
  const c = cloudPlain(time, snowOrSky, stormArg);
  return seaTold ? seaInto(c, seaTold) : c;
}

/** The sky over the Empire's sea at a time (./shaders/day-sky.ts): `warm`, how far it is in the evening's (or morning's) colours, 0 by
 *  day; `dim`, how far its light has gone as night comes (or has yet to come), 1 at night. */
export function skyAt(time: Pick<TimeSignal, 'part' | 'phase'>): { warm: number; dim: number } {
  if (time.part === 'day') return { warm: 0, dim: 0 };
  if (time.part === 'night') return { warm: 1, dim: 1 };
  const span = partPhases()[time.part];
  const within = Math.min(1, Math.max(0, (time.phase - span.start) / (span.end - span.start)));
  const w = time.part === 'dusk' ? within : 1 - within;
  return { warm: smooth(Math.min(1, w / 0.45)), dim: smooth(Math.min(1, Math.max(0, (w - 0.45) / 0.5))) };
}

/** The cloud's colours themselves (see above `CloudSky`): each number 0 to 1, whatever the sea has told. */
export function cloudPlain(time: Pick<TimeSignal, 'part' | 'phase'>, snowOrSky: number | CloudSky = 0, stormArg = 0): Cloud {
  const sky: CloudSky = typeof snowOrSky === 'number' ? { snow: snowOrSky, storm: stormArg } : snowOrSky;
  const snow = sky.snow ?? 0, storm = sky.storm ?? 0;
  const span = partPhases()[time.part];
  const within = Math.min(1, Math.max(0, (time.phase - span.start) / (span.end - span.start)));
  const k = CLOUD;
  let c: Cloud;
  if (time.part === 'day') c = blend(k.day, k.dusk, 0.25 * smooth((within - 0.9) / 0.1));
  else if (time.part === 'dusk') c = within < DUSK_PEAK ? blend(k.day, k.dusk, 0.25 + 0.75 * smooth(within / DUSK_PEAK)) : blend(k.dusk, k.night, smooth((within - DUSK_PEAK) / (1 - DUSK_PEAK)));
  else if (time.part === 'night') c = k.night;
  else c = within < DAWN_PEAK ? blend(k.night, k.dawn, smooth(within / DAWN_PEAK)) : blend(k.dawn, k.day, smooth((within - DAWN_PEAK) / (1 - DAWN_PEAK)));
  // (Snow whitens the day's cloud; at night it only cools it a little.)
  const light = (c.lit[0] + c.lit[1] + c.lit[2]) / 3;
  // (Snow-white land and the cloud must not merge: the cloud stays a cool blue a step under the snow.)
  if (snow > 0) c = blend(c, SNOW, Math.min(1, snow) * 0.8 * smooth((light - 0.3) / 0.4));
  if ((sky.rain ?? 0) > 0) c = blend(c, RAIN, Math.min(1, sky.rain!) * smooth((light - 0.3) / 0.4));
  if (storm > 0) c = blend(c, STORM, Math.min(1, storm) * 0.85 * smooth((light - 0.25) / 0.4));
  // At night rain and a storm deepen it instead (the day's greys would lighten it).
  const dark = 1 - smooth((light - 0.25) / 0.4);
  const deepen = 1 - dark * (0.28 * Math.min(1, storm) + 0.12 * Math.min(1, sky.rain ?? 0));
  if (deepen < 1) c = { lit: c.lit.map((v) => v * deepen) as Rgb, shade: c.shade.map((v) => v * deepen) as Rgb, rim: c.rim };
  // The year's cast, gently, by day and by night alike.
  for (const s of ['spring', 'autumn', 'winter'] as const) {
    const w = Math.min(1, Math.max(0, sky[s] ?? 0));
    if (w <= 0) continue;
    const k = SEASON_CAST[s];
    const by = (v: number[], m: number[]): number[] => v.map((x, i) => x * (1 + (m[i]! - 1) * w));
    c = { lit: by(c.lit, k.lit) as Rgb, shade: by(c.shade, k.shade) as Rgb, rim: [...by(c.rim.slice(0, 3), k.rim), c.rim[3]] as Cloud['rim'] };
  }
  const fest = Math.min(1, Math.max(0, sky.festival ?? 0));
  if (fest > 0) c = { ...c, rim: [...mix3(c.rim.slice(0, 3), FESTIVAL_RIM, 0.6 * fest), Math.min(1, c.rim[3] + 0.3 * fest)] as Cloud['rim'] };
  // The lightning lights the cloud for its moment.
  const flash = Math.min(1, Math.max(0, sky.flash ?? 0));
  if (flash > 0) {
    // (A warm flash: the lightning lights the cloud from within.)
    const up = (v: number[]): number[] => v.map((x, i) => x + ([1.0, 0.93, 0.82][i]! - x) * flash * 0.7);
    c = { lit: up(c.lit) as Rgb, shade: up(c.shade) as Rgb, rim: c.rim };
  }
  return c;
}
