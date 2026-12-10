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
//   night   moonlit blue-violet #58609a over deep #343a6e: calm, dreamy, never black
//   dawn    pale rose #f6dad2 over soft lilac #c6bfdc, a gold rim
//
// They sit with the page: the cream is the paper's (#f2ede3) lit; the lavender is the sea's blue (#a7d1f0)
// gone toward the evening; the night's violet is the night grade's own blue, lifted so the cloud glows a
// step above the dark sea. The keys ease into each other exactly where the page's grade does (grade.ts).
// Settled snow makes it cooler and whiter; only a storm may make it brood (a greyer blue).

import type { TimeSignal } from '@/life/api';
import { partPhases } from '@/life/signals';
import { DUSK_PEAK } from './grade';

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
  night: key('#58609a', '#343a6e', '#7d86c4', 0.35),
  dawn: key('#f6dad2', '#c6bfdc', '#ffe1b8', 0.5),
};
/** Settled snow: whiter and cooler. A storm: the one time it broods. */
const SNOW = key('#f6f8fb', '#dde3ee', '#ffffff', 0.4);
const STORM = key('#b3b6c6', '#7f8599', '#c9ccd8', 0.15);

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
export function cloudAt(time: Pick<TimeSignal, 'part' | 'phase'>, snow = 0, storm = 0): Cloud {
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
  if (snow > 0) c = blend(c, SNOW, Math.min(1, snow) * 0.6 * smooth((light - 0.3) / 0.4));
  if (storm > 0) c = blend(c, STORM, Math.min(1, storm) * 0.7 * smooth((light - 0.25) / 0.4));
  return c;
}
