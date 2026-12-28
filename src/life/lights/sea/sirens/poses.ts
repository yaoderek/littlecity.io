// How a Siren holds herself in each thing she does (Sea 55). Pure: only sines of the time; ./sirens.draw.ts draws it.
//
//   singing    calm, lovely, a little sad: eyes half closed, the mouth moving with the song, the head tilting, wings half folded and
//              breathing, one hand held out to her ship, hair and skirt slow in the wind
//   rearing    she draws breath: up and back, wings opening wide, her own light coming up about her. The sign that she acts next
//   shrieking  all at once: teeth, burning eyes, hair flying, arms and wings flung back. No going over from one face to the other
//   lost       her rock broken or her breath knocked out of her: she falls, folding

import type { Pose } from './sirens.draw';

/** How much larger than her meshes she is drawn: seen from high over the helm she must still be read. */
export const SIZE = 1.3;
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const clamp = (k: number): number => Math.max(0, Math.min(1, k));
const soft = (k: number): number => clamp(k) ** 2 * (3 - 2 * clamp(k));

/** `i`: which of them (each has a time of her own); `loud`: how strongly she sings now (0 to 1). */
export function singing(t: number, i: number, yaw: number, loud = 1): Pose {
  const o = i * 2.1, slow = Math.sin(t * 0.55 + o), wind = Math.sin(t * 0.8 + o * 1.3), gust = Math.sin(t * 0.31 + o);
  // (A phrase: long vowels opening and closing, never one shape for long, shut between phrases.)
  const phrase = soft(Math.sin(t * 0.72 + o) * 1.4 + 0.75), mouth = phrase * (0.5 + 0.28 * Math.sin(t * 2.3 + o) + 0.18 * Math.sin(t * 3.7 + o * 2));
  return {
    face: 'calm', mouth: loud * clamp(mouth), yaw, spread: 0.3 + 0.05 * Math.sin(t * 0.9 + o), beat: 0.035 * Math.sin(t * 0.9 + o - 0.6),
    back: 0.05 + 0.07 * phrase, turn: 0.13 * Math.sin(t * 0.37 + o), tilt: (i % 2 ? -1 : 1) * 0.09 + 0.1 * slow,
    arms: [0.86 + 0.08 * slow, 0.04], fling: 0, sway: slow, breath: 0.5 + 0.5 * Math.sin(t * 0.9 + o),
    hair: [0.12 + 0.07 * wind, -0.05 + 0.05 * gust], skirt: [0.07 + 0.045 * wind, -0.02 + 0.04 * gust], aura: 0, glow: 0.8, size: SIZE,
  };
}
/** `k`: 0 as she begins to draw breath to 1, all of it in. */
export function rearing(t: number, i: number, yaw: number, k: number): Pose {
  const p = singing(t, i, yaw, 1 - k), q = soft(k * 1.35);
  return {
    ...p, mouth: 0.5 * q, spread: mix(p.spread, 1.08, q), beat: mix(p.beat, 0.3 + 0.03 * Math.sin(t * 23), q), back: mix(p.back, 0.42, q), turn: p.turn * (1 - q), tilt: p.tilt * (1 - q),
    arms: [mix(p.arms[0], 0.25, q), mix(p.arms[1], 0.25, q)], fling: 0.35 * q, breath: 1 + 1.6 * q, sway: p.sway * (1 - q), aura: q, lift: [0, 0.35 * q, 0], size: SIZE * (1 + 0.08 * q),
  };
}
/** `s`: seconds since it broke out. */
export function shrieking(t: number, i: number, yaw: number, s: number): Pose {
  const hit = Math.exp(-s * 6), shake = Math.sin(t * 31 + i);
  return {
    face: 'shriek', mouth: 1, yaw: yaw + 0.02 * shake, spread: 1.1 + 0.1 * hit, beat: -0.18 + 0.05 * shake + 0.4 * hit, back: -0.2 - 0.18 * hit, turn: 0.03 * shake, tilt: 0.02 * Math.sin(t * 27),
    arms: [0.3, 0.3], fling: 0.8, sway: 0, breath: 0.4, hair: [0.05 * shake, -0.12], skirt: [0.03 * shake, 0.22], aura: Math.max(0.35, 1 - s * 0.6), glow: 1, size: SIZE * (1.08 + 0.08 * hit),
  };
}
/** `s`: seconds since she was knocked from her rock; she is under the water by 2.4. */
export function lost(t: number, i: number, yaw: number, s: number): Pose {
  const p = singing(t, i, yaw, 0), k = clamp(s / 0.5);
  return { ...p, face: s < 0.45 ? 'shriek' : 'calm', mouth: 0, spread: mix(1, 0.05, soft((s - 0.3) / 0.8)), beat: 0.5 * k, back: 0.5 * k, tilt: 0.4 * k, arms: [0.5, 0.5], fling: 0.6, sway: 6 * soft(s / 1.6), breath: 0, hair: [0, 0.3 * k], skirt: [0, 0.3 * k], glow: 0.8 * clamp(1.6 - s), lift: [Math.sin(yaw) * s * 1.5, 1.2 * s - 5.2 * s * s, Math.cos(yaw) * s * 1.5], size: SIZE };
}
