// (Look 12) The Great Lighthouse lit: one ring of light goes out from its lamp over the whole chart, and what it has not reached
// yet is dark. Owner: Look, for the Empire only. Told once a frame by the ending (src/life/lights/films/ending); nothing told,
// nothing changed. Free build never tells it, and its shader has none of it.
//
//   the page     (shaders/composite.ts) the ring's crest and the light trailing in behind it, on water, land, walls and cloud alike;
//                past it every window and lamp is out
//   the mist     rolls back with it: the front of the light's own spreading stands where the ring does (./mist.ts `holdFront`)
//   the lights   each lighthouse's lamp and beam wait for it and flare as it passes (`litBy`: ../life/lights/lighthouses/towers.show.ts)

import { holdFront } from './mist';

export interface LightRing {
  /** Its middle and how far out it is (columns). */
  x: number;
  z: number;
  radius: number;
  /** How bright it is, 0 to 1. */
  glow: number;
  /** How far what it has not reached is dark, 0 to 1. */
  held: number;
}

/** What stands so near its middle is never held dark: the tower the light comes from (columns: from, till). */
export const RING_OWN = [13, 18] as const;
/** A lamp flares as it is passed, and settles over so many columns of the ring's way on. */
const FLARE = { much: 1.7, over: 34 } as const;

let told: LightRing | null = null;
export function setLightRing(r: LightRing | null): void {
  told = r;
  holdFront(r ? { x: r.x, z: r.z, radius: r.radius } : null);
}
export const lightRing = (): LightRing | null => told;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How much of its light a lamp at (x, z) gives now: 1 as ever; past the ring down to 0; just passed, over 1. */
export function litBy(x: number, z: number): number {
  if (!told) return 1;
  const r = Math.hypot(x - told.x, z - told.z), behind = told.radius - r;
  if (r < RING_OWN[1]) return 1;
  if (behind <= 0) return 1 - told.held;
  const on = smooth(0, 5, behind);
  return 1 - told.held * (1 - on) + told.held * told.glow * FLARE.much * on * Math.exp(-behind / FLARE.over);
}

/** (./shaders/composite.ts, inside LIGHT_MIST) `ringAt`: how much of the ring's light falls at a point (x, z); `ringHeld`: how far its own lights are out. */
export const RING_GLSL = /* glsl */ `
uniform vec4 uRing;          // (Look 12) the ring of light: its middle (x, z), how far out, how bright
uniform float uRingHeld;     // ... and how far what it has not reached is dark
float ringHeld(vec2 xz){
  float r = length(xz - uRing.xy);
  return uRingHeld * smoothstep(${RING_OWN[0].toFixed(1)}, ${RING_OWN[1].toFixed(1)}, r) * smoothstep(-5.0, 1.0, r - uRing.z);
}
vec3 ringAt(vec2 xz, float wave){
  float a = length(xz - uRing.xy) - uRing.z, wide = 1.6 + 0.011 * uRing.z;
  a += (wave - 0.5) * wide * 1.6;
  float crest = exp(-(a * a) / (wide * wide));
  float trail = a < 0.0 ? exp(a / (9.0 + 0.09 * uRing.z)) : 0.0;
  float first = a > 0.0 ? exp(-a / (3.0 + 0.03 * uRing.z)) : 1.0;
  return uRing.w * (vec3(1.0, 0.86, 0.56) * crest * 0.95 + vec3(1.0, 0.62, 0.26) * (trail * 0.42 + first * step(0.0, a) * 0.22));
}
`;
