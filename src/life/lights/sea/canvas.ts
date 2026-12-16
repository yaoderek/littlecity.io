// How a sail of hers fills, luffs and flutters (Look 01). Owner: Look. Used by ./boat.system.ts (her first boat)
// and ../ships/fleet.system.ts (every ship of hers, through ../ships/billow.ts).
//
//   fills    with the wind on her quarter or abeam the cloth bellies out to its full curve; the more wind and the
//            more way, the fuller. It swells into it over about half a second, never at once.
//   flutters full, the cloth breathes a little (two slow uneven beats, a few hundredths of its depth), and its
//            foot trembles in the wind (the mesh's own sway): alive, never still, never busy
//   luffs    headed into the wind (closer than about sixty degrees), or losing her way, the cloth goes slack and
//            flaps: its belly pumps in and out and its foot kicks fore and aft, about once a second, smoothly,
//            as long as it lasts; it eases off as she bears away or gathers way again
//   furled   nothing: the caller furls it (its set) as it does now
//
// One state a sail (`Canvas`), stepped each frame by `trimCanvas` and read by `canvasShape`; `canvasLocal` makes
// the cloth's matrix on its yard: T(at) · Ry(brace) · [X g; Y k, foot swing; Z belly]. Pure, no allocation.

import { clamp01 } from '@/life/motion/ease';

export interface Canvas {
  /** How full the cloth is, 0 slack … 1 drawing hard (eased). */
  full: number;
  /** How much it luffs, 0 … 1 (eased). */
  luff: number;
  /** Her way as last seen, 0 … 1, for her losing it. */
  way: number;
  /** How fast she is losing way (eased, a second's worth). */
  slow: number;
  /** Its own phase, so no two sails beat together. */
  seed: number;
}

export function newCanvas(seed = 0): Canvas {
  return { full: 0, luff: 0, way: 0, slow: 0, seed: (seed * 2.399) % (Math.PI * 2) };
}

const smooth = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/**
 * One step of `dt` seconds. `along`: the wind along her heading, +1 from dead astern … −1 dead ahead; `strength`
 * the wind's (about 0 … 1.2); `way` her way, 0 … 1 of her best.
 */
export function trimCanvas(c: Canvas, dt: number, along: number, strength: number, way: number): void {
  if (!(dt > 0)) return;
  // The wind in the cloth: none closer than about sixty degrees to it, all of it from abaft the beam.
  const draw = smooth((along + 0.5) / 0.85);
  // (Under way she makes her own breeze: the cloth is mostly filled by her way, a little more in a strong wind.)
  const wind = 0.8 + 0.2 * Math.min(1, Math.max(0, strength) / 0.6);
  const full = draw * wind * (0.45 + 0.55 * Math.min(1, way / 0.45));
  // Losing way: how much of her way a second she is losing (eased so a stop is a moment, not a frame).
  const losing = Math.max(0, (c.way - way) / dt);
  c.way = way;
  c.slow += (Math.min(1, losing * 2.2) - c.slow) * Math.min(1, dt * 2);
  const luff = Math.max(clamp01(1 - draw * 1.35), c.slow, way < 0.2 ? (0.2 - way) * 2.5 : 0);
  c.full += (full - c.full) * Math.min(1, dt * 1.8);
  c.luff += (luff - c.luff) * Math.min(1, dt * 2.4);
}

/** The cloth as it is drawn now (`seconds` the clock): its belly (the Z scale) and its foot's swing (Z per unit down). */
export function canvasShape(c: Canvas, seconds: number, out: { belly: number; swing: number }): { belly: number; swing: number } {
  const t = seconds, p = c.seed;
  const breath = 1 + 0.035 * Math.sin(t * 2.1 + p) + 0.02 * Math.sin(t * 4.7 + p * 2);
  const base = (0.1 + 0.9 * c.full) * breath * (1 - 0.75 * c.luff);
  // Flapping: the belly pumps (a little over once a second, an uneven second beat), the foot kicks.
  const pump = 0.5 + 0.5 * Math.sin(t * 7.6 + p);
  const flap = c.luff * 0.3 * pump * (0.75 + 0.25 * Math.sin(t * 12.3 + p * 3));
  out.belly = Math.max(0.05, base + flap);
  out.swing = c.luff * (0.16 * Math.sin(t * 7.6 + p - 1.1) + 0.05 * Math.sin(t * 11.1 + p));
  return out;
}

/**
 * The cloth's matrix on its yard, local to the hull: at (x, y, z) on the mast, braced `brace` (radians), `g` its
 * width's scale, `k` its drop's (how far it is set), and its shape. Written into `out`.
 */
export function canvasLocal(out: number[], x: number, y: number, z: number, brace: number, g: number, k: number, shape: { belly: number; swing: number }): number[] {
  const c = Math.cos(brace), s = Math.sin(brace);
  const sw = shape.swing * k, b = shape.belly;
  out[0] = c * g; out[1] = 0; out[2] = -s * g; out[3] = 0;
  out[4] = s * sw; out[5] = k; out[6] = c * sw; out[7] = 0;
  out[8] = s * b; out[9] = 0; out[10] = c * b; out[11] = 0;
  out[12] = x; out[13] = y; out[14] = z; out[15] = 1;
  return out;
}
