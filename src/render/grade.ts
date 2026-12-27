// The dusk grade (Look, Stage 1): what the time of day does to the picture.
// Pure, so it is unit-tested without a renderer.
//
// The composite shader multiplies the whole drawing, paper included, by
// `tint`, adds `lift`, and draws lines in `ink`. So night is the same
// drawing on dark blue paper, not a dimmed 3D scene: the line stays the
// darkest thing on the page and the lit windows are the brightest.

import { parseColor } from '@/gen/mesh';
import type { TimeSignal } from '@/life/api';
import { partPhases } from '@/life/signals';
import { GRADE } from '@/style/look';

export type Rgb = [number, number, number];

export interface Grade {
  /** Multiplies faces turned to the light, and the bare paper (sRGB, 0–1 per channel). */
  tint: Rgb;
  /** Multiplies faces turned away from the light. */
  shade: Rgb;
  /** Saturation before the tint (keeps materials apart in hue under a strong tint). */
  chroma: number;
  /** A curve on brightness before the tint: above 1 keeps pale things up and drops mid-tones. */
  contrast: number;
  /** Multiplies the sea alone. */
  sea: number;
  /** Added after the tint. */
  lift: Rgb;
  /** The ink line colour. */
  ink: Rgb;
  /** Colour saturation after the tint: 1 leaves it alone. */
  sat: number;
  /** Cast shadows: how steeply the light falls (the tangent of its height), and how dark they are. */
  slope: number;
  cast: number;
  /** 0 by day to 1 at night: how lit the windows and lamps are. Leads the darkness a little. */
  glow: number;
  /** 0 by day to 1 in full night: stars. */
  stars: number;
  /**
   * The Empire's dusk, night and dawn only (Home 05d): what green things are multiplied by on top of the tint, so
   * grass stays green under an apricot light. Absent: nothing (Free build always).
   */
  leaf?: Rgb;
}

const rgb = (hex: string): Rgb => {
  const [r, g, b] = parseColor(hex);
  return [r / 255, g / 255, b / 255];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

interface Key {
  tint: Rgb;
  shade: Rgb;
  chroma: number;
  contrast: number;
  sea: number;
  lift: Rgb;
  ink: Rgb;
  sat: number;
  slope: number;
  cast: number;
  /** Green things' own share of the light, on top of the tint (the Empire's half-way stops only). */
  leaf?: Rgb;
}

// ── the Empire's own night (Home 05) ────────────────────────────────────
// Free build's night is the values of src/style/look.ts and never these. An Empire's first night is spent
// sitting by a fire, so its dark is deeper and warmer in hue: indigo on the faces turned to the sky, plum on
// those turned away, so that amber firelight and lit windows are the brightest things on the page; and its
// dawn comes up warm (below). Only an Empire's town turns these on (src/life/lights/shore/
// firepool.system.ts), and turns them off as it goes.
// (Look 09) Green things keep a share of the moon: under the indigo alone a wood fell to one black mass, no crown to be told from another.
const NIGHT_LEAF: Rgb = [1, 1.5, 1.28];
const EMPIRE_NIGHT: Key = { tint: rgb('#4f4aa8'), shade: rgb('#3d2c78'), chroma: 1, contrast: 2.6, sea: 0.62, lift: rgb('#150b26'), ink: rgb('#120a28'), sat: 0.98, slope: GRADE.nightSlope, cast: GRADE.nightCast, leaf: NIGHT_LEAF };
// Home 05b: the Empire's dawn and dusk are three steps each, never one blend. A straight blend of indigo and a
// pale peach passes through grey-violet (the dullest frame of the first morning); these go by way of colours
// that are each warm and full: at dawn rose first (the sea takes it before the land: `sea` above 1), then
// apricot, then gold on the grass with the day's long shadows, then the day; at dusk the same going down.
// Each stop is [how far through the stretch, the key there]; between stops the keys are blended straight.
const ROSE: Key = { tint: rgb('#c96c96'), shade: rgb('#804392'), chroma: 0.92, contrast: 1.9, sea: 1.12, lift: rgb('#1c0a1c'), ink: rgb('#241030'), sat: 1.06, slope: 0.5, cast: 0.45 };
// Home 05d: one multiply cannot keep sand apricot and grass green (green under apricot is khaki). So at the
// half-way stop green things have a share of their own, `leaf`: less of the red and more of the green, which
// lands the grass where the gold stop has it while the sand and the paper stay apricot. It fades in from the
// stop before and out to the stop after with the rest of the key.
const LEAF: Rgb = [0.91, 1.24, 1.07];
const APRICOT: Key = { tint: rgb('#ffb486'), shade: rgb('#c97c98'), chroma: 1.2, contrast: 1.5, sea: 1.06, lift: rgb('#10060a'), ink: rgb('#3a2030'), sat: 1.06, slope: 0.5, cast: 0.62, leaf: LEAF };
const GOLD: Key = { tint: rgb('#ffe2a6'), shade: rgb('#e6b7a4'), chroma: 1.25, contrast: 1.2, sea: 1, lift: rgb('#070302'), ink: rgb('#402c2c'), sat: 1.04, slope: 0.55, cast: 0.7 };
// (World 21, the director, 2026-12-26: "warm and cosy, not plum") The last of the light, when the lamps are lit: a warm
// rose-gold on what faces the sky and a clear dusk blue on what turns away, so an island keeps its top and its sides
// apart, green things stay green, and amber windows still stand out of it.
const LAMPLIT: Key = { tint: rgb('#d79c86'), shade: rgb('#6d68a6'), chroma: 1.15, contrast: 1.6, sea: 0.96, lift: rgb('#0e080c'), ink: rgb('#2a1c30'), sat: 1.06, slope: 0.8, cast: 0.42, leaf: [0.93, 1.16, 1.05] };
type Stop = readonly [number, Key];
/** The Empire's dawn, night to day: rose at a quarter, apricot at a half, gold at three quarters. */
const dawnStops = (k: Record<'day' | 'night', Key>): Stop[] => [[0, k.night], [0.25, ROSE], [0.5, APRICOT], [0.75, GOLD], [1, k.day]];
/** The Empire's dusk, day to night: gold, apricot, lamplit (the day's last stretch already leans a quarter to `lean`). */
const duskStops = (k: Record<'day' | 'night', Key>, lean: Key): Stop[] => [[0, lean], [0.28, GOLD], [0.52, { ...APRICOT, tint: rgb('#fcae84'), shade: rgb('#a97ba4'), contrast: 1.4, sea: 1.02, sat: 1.1 }], [0.78, LAMPLIT], [1, k.night]];
function along(stops: Stop[], w: number): Key {
  for (let i = 1; i < stops.length; i++) {
    const [w0, a] = stops[i - 1]!, [w1, b] = stops[i]!;
    if (w <= w1 || i === stops.length - 1) return blend(a, b, Math.min(1, Math.max(0, (w - w0) / (w1 - w0))));
  }
  return stops[0]![1];
}
let empireNight = false;
/** An Empire's town is on the page (true) or gone (false): its night and dawn are its own. Free build never calls this. */
export function useEmpireNight(on: boolean): void {
  empireNight = on;
}
/** True while the Empire's own night is in use (tests). */
export const empireNightOn = (): boolean => empireNight;

function keys(): Record<'day' | 'dusk' | 'night' | 'dawn', Key> {
  if (empireNight) return { ...freeKeys(), night: EMPIRE_NIGHT };
  return freeKeys();
}
function freeKeys(): Record<'day' | 'dusk' | 'night' | 'dawn', Key> {
  return {
    day: { tint: rgb(GRADE.dayTint), shade: rgb(GRADE.dayShade), chroma: GRADE.dayChroma, contrast: GRADE.dayContrast, sea: GRADE.daySea, lift: rgb(GRADE.dayLift), ink: rgb(GRADE.dayInk), sat: GRADE.daySat, slope: GRADE.daySlope, cast: GRADE.dayCast },
    dusk: { tint: rgb(GRADE.duskTint), shade: rgb(GRADE.duskShade), chroma: GRADE.duskChroma, contrast: GRADE.duskContrast, sea: GRADE.duskSea, lift: rgb(GRADE.duskLift), ink: rgb(GRADE.duskInk), sat: GRADE.duskSat, slope: GRADE.duskSlope, cast: GRADE.duskCast },
    night: { tint: rgb(GRADE.nightTint), shade: rgb(GRADE.nightShade), chroma: GRADE.nightChroma, contrast: GRADE.nightContrast, sea: GRADE.nightSea, lift: rgb(GRADE.nightLift), ink: rgb(GRADE.nightInk), sat: GRADE.nightSat, slope: GRADE.nightSlope, cast: GRADE.nightCast },
    dawn: { tint: rgb(GRADE.dawnTint), shade: rgb(GRADE.dawnShade), chroma: GRADE.dawnChroma, contrast: GRADE.dawnContrast, sea: GRADE.dawnSea, lift: rgb(GRADE.dawnLift), ink: rgb(GRADE.dawnInk), sat: GRADE.dawnSat, slope: GRADE.dawnSlope, cast: GRADE.dawnCast },
  };
}
const ONE: Rgb = [1, 1, 1];
const blend = (a: Key, b: Key, t: number): Key => ({
  ...(a.leaf || b.leaf ? { leaf: mix(a.leaf ?? ONE, b.leaf ?? ONE, t) } : {}),
  tint: mix(a.tint, b.tint, t),
  shade: mix(a.shade, b.shade, t),
  chroma: a.chroma + (b.chroma - a.chroma) * t,
  contrast: a.contrast + (b.contrast - a.contrast) * t,
  sea: a.sea + (b.sea - a.sea) * t,
  lift: mix(a.lift, b.lift, t),
  ink: mix(a.ink, b.ink, t),
  sat: a.sat + (b.sat - a.sat) * t,
  slope: a.slope + (b.slope - a.slope) * t,
  cast: a.cast + (b.cast - a.cast) * t,
});

/** Where the peach of dusk and the pink of dawn peak inside their stretch (0–1). */
export const DUSK_PEAK = 0.42;
const DAWN_PEAK = 0.6;

/** The grade for a moment of the dusk cycle. */
export function gradeAt(time: TimeSignal): Grade {
  const k = keys();
  const span = partPhases()[time.part];
  const within = Math.min(1, Math.max(0, (time.phase - span.start) / (span.end - span.start)));
  let key: Key;
  if (time.part === 'day') {
    // The last stretch of the day already leans warm, so dusk does not switch on.
    key = blend(k.day, k.dusk, 0.25 * smooth((within - 0.9) / 0.1));
  } else if (time.part === 'dusk') {
    if (empireNight) key = along(duskStops(k, blend(k.day, k.dusk, 0.25)), within);
    else key = within < DUSK_PEAK ? blend(k.day, k.dusk, 0.25 + 0.75 * smooth(within / DUSK_PEAK)) : blend(k.dusk, k.night, smooth((within - DUSK_PEAK) / (1 - DUSK_PEAK)));
  } else if (time.part === 'night') {
    key = k.night;
  } else if (empireNight) {
    key = along(dawnStops(k), within);
  } else {
    key = within < DAWN_PEAK ? blend(k.night, k.dawn, smooth(within / DAWN_PEAK)) : blend(k.dawn, k.day, smooth((within - DAWN_PEAK) / (1 - DAWN_PEAK)));
  }
  const dark = 1 - time.light;
  return {
    ...key,
    // Windows come on while there is still colour in the sky and go off late at dawn.
    glow: smooth((dark - 0.3) / 0.45),
    stars: smooth((dark - 0.62) / 0.33),
  };
}

const lum = (c: Rgb): number => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

/** How green a colour of the drawing is, 0 to 1: grass, leaves and reeds 1; sand, timber, paper and the sea 0. */
export function leafy(c: Rgb): number {
  return smooth(((c[1] - Math.max(c[0], c[2])) / Math.max(c[1], 1e-3) - 0.03) / 0.09);
}

/**
 * What the grade does to one colour of the drawing (sRGB in, sRGB out). `facing` is the cosine
 * between the surface and the light: 1 for the paper and for faces square to the light. This is the
 * composite shader's arithmetic (shaders/composite.ts), kept here so it can be tested and reasoned
 * about without a GPU; change both together.
 */
export function gradeColor(c: Rgb, g: Grade, facing = 1): Rgb {
  let l = lum(c);
  let out: Rgb = [l + (c[0] - l) * g.chroma, l + (c[1] - l) * g.chroma, l + (c[2] - l) * g.chroma];
  const k = Math.max(lum(out), 1e-3) ** (g.contrast - 1);
  const lit = smooth((facing + 0.15) / 0.5);
  const tint = mix(g.shade, g.tint, lit);
  out = [out[0] * k * tint[0], out[1] * k * tint[1], out[2] * k * tint[2]];
  if (g.leaf) {
    const own = mix(ONE, g.leaf, leafy(c));
    out = [out[0] * own[0], out[1] * own[1], out[2] * own[2]];
  }
  l = lum(out);
  return [l + (out[0] - l) * g.sat + g.lift[0], l + (out[1] - l) * g.sat + g.lift[1], l + (out[2] - l) * g.sat + g.lift[2]];
}
