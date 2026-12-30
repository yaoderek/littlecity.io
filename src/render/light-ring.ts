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

/** (./shaders/composite.ts, inside LIGHT_MIST) `ringOn`: a colour at a point (x, z) with the ring's light on it; `ringHeld`: how far its own lights are out. */
export const RING_GLSL = /* glsl */ `
uniform vec4 uRing;          // (Look 12) the ring of light: its middle (x, z), how far out, how bright
uniform float uRingHeld;     // ... and how far what it has not reached is dark
float ringHeld(vec2 xz){
  float r = length(xz - uRing.xy);
  return uRingHeld * smoothstep(${RING_OWN[0].toFixed(1)}, ${RING_OWN[1].toFixed(1)}, r) * smoothstep(-5.0, 1.0, r - uRing.z);
}
vec3 ringOn(vec2 xz, float wave, vec3 g){
  float wide = 2.4 + 0.013 * uRing.z, a = length(xz - uRing.xy) - uRing.z + (wave - 0.5) * wide * 0.7;
  float crest = exp(-(a * a) / (wide * wide)), heart = exp(-(a * a) / (wide * wide * 0.12));
  float trail = a < 0.0 ? exp(a / (12.0 + 0.07 * uRing.z)) : exp(-a / (4.0 + 0.04 * uRing.z));
  // (Laid on as gold, not added: over blue water light added goes to grey.)
  float l = dot(g, vec3(0.3, 0.59, 0.11));
  g = mix(g, vec3(1.0, 0.66, 0.27) * (0.42 + 0.85 * l), uRing.w * min(0.85, trail * 0.5 + crest * 0.45));
  return g + uRing.w * heart * vec3(0.5, 0.42, 0.26);
}
// What it has passed lies in the lamp's own warm light: the night's blue goes out of it.
vec3 ringWarm(vec2 xz, vec3 g){
  float on = uRing.w * (1.0 - smoothstep(-10.0 - 0.05 * uRing.z, 2.0, length(xz - uRing.xy) - uRing.z));
  float l = dot(g, vec3(0.3, 0.59, 0.11));
  // (Water to a clear teal, land to honey: each colour lifted, never greyed.)
  float sea = smoothstep(0.0, 0.1, g.g - g.r) * smoothstep(0.07, 0.15, g.b - g.g);
  vec3 warm = mix(g * vec3(1.6, 1.42, 1.02) + vec3(0.12, 0.06, 0.0), g * vec3(1.0, 1.72, 1.24) + vec3(0.03, 0.045, 0.02), sea);
  return mix(g, mix(warm, vec3(1.0, 0.76, 0.44) * (0.25 + 1.15 * l), smoothstep(0.2, 0.46, l) * 0.7 * (1.0 - sea)), 0.85 * on);
}
`;
