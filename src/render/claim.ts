// (Home 36) The edge of the lit land, as it is shown to her while she builds. Owner: Home.
//
// Derek, 2026-12-24: "emphasize to the player that the areas outside of your territory … make it clear that you can't build
// in these areas because you don't have a house". Three things over the ground (./shaders/composite.ts, CLAIM_GLSL):
//
//   dusk     land no light reaches lies asleep in a blue shade, always, from the builder's view (never from the helm)
//   edge     its border glows gold: while a piece is held in the dark or by the edge, or the guide asks for a house there
//   reach    a house in hand: the ground its light would reach, lifted out of the dusk, with its own rim
//
// and, as a house's light rolls out over new ground, a bright ripple runs through the grass ahead of it. Nothing outside
// the Empire ever sets this, and Free build's page has none of it (LIGHT_MIST).

export interface ClaimLook {
  /** How much the border glows, 0 to 1. */
  edge: number;
  /** The light a house in hand would give: its middle (world units), its reach (columns). */
  reach: { x: number; z: number; r: number } | null;
}
let want: ClaimLook = { edge: 0, reach: null };
export function setClaimLook(l: ClaimLook): void {
  want = l;
}

/** What is drawn: eased toward what is wanted, so nothing blinks. */
let edge = 0, share = 0, at = { x: 0, z: 0, r: 0 };
/** Seconds the glow takes to come and to go. */
const EASE = 0.22;
export function stepClaim(dt: number): { edge: number; x: number; z: number; r: number; share: number } {
  const k = 1 - Math.exp(-dt / EASE);
  edge += (want.edge - edge) * k;
  if (want.reach) at = { ...want.reach };
  share += ((want.reach ? 1 : 0) - share) * k;
  return { edge: edge < 0.004 ? 0 : edge, ...at, share: share < 0.004 ? 0 : share };
}

/** A light just grown over new ground (./mist-fields.ts tells of it): from where, how far, for how long; `n` counts them. */
export interface Grown {
  n: number;
  x: number;
  z: number;
  reach: number;
  seconds: number;
}
let grown: Grown = { n: 0, x: 0, z: 0, reach: 0, seconds: 0 };
export const grownLight = (): Grown => grown;
export function tellGrown(x: number, z: number, reach: number, seconds: number): void {
  grown = { n: grown.n + 1, x, z, reach, seconds };
}

/** After mistAt (gMistEdge, uMistReveal). `ground`: 1 on land; `seen`, `lit` the field's; `flat`: 1 for what is not self-lit. */
export const CLAIM_GLSL = /* glsl */ `
uniform vec4 uClaimAt;     // a house in hand: its light's middle (x, z), its reach, how much of it is drawn
uniform float uClaimEdge;  // the border's glow
vec3 claimLook(vec3 g, vec2 xz, float ground, float seen, float lit, float night){
  float dark = (1.0 - lit) * smoothstep(0.25, 0.8, seen) * ground;
  float d = length(xz - uClaimAt.xy) - uClaimAt.z;
  float inReach = uClaimAt.w * (1.0 - smoothstep(-0.45, 0.1, d)) * ground;
  // Asleep: a blue evening shade that leaves grass green and rock its own colour (Look 09: it was plum, which on green is
  // plain grey), with a thin mist lying about in the hollows of it; lighter at night (the night is dark already).
  float sleep = dark * mix(0.92, 0.45, night) * (1.0 - 0.8 * inReach);
  g *= mix(vec3(1.0), vec3(0.54, 0.65, 0.78), sleep);
  if (sleep > 0.01) g = mix(g, mix(vec3(0.66, 0.78, 0.86), vec3(0.2, 0.2, 0.42), night), sleep * 0.26 * smoothstep(0.42, 0.8, mistN(xz * vec2(0.13, 0.17) + 7.0)));
  vec3 gold = vec3(1.0, 0.80, 0.40);
  // What the house in hand would light: warm, with a rim where its light would end (only past the light there is).
  g = mix(g, gold, inReach * (1.0 - lit) * 0.16);
  float rim = uClaimAt.w * (1.0 - smoothstep(0.05, 0.2, abs(d + 0.1))) * (1.0 - lit) * ground;
  g = mix(g, vec3(1.0, 0.88, 0.55), rim * 0.85);
  // The border: a gold line with a soft glow on her side of it, breathing slowly.
  float breath = 0.86 + 0.14 * sin(uMistTime * 2.4);
  float line = exp(-gMistEdge * gMistEdge * 26.0), glow = exp(-max(-gMistEdge, gMistEdge * 2.2) * 1.5);
  g = mix(g, gold, uClaimEdge * breath * (0.32 * glow + 0.62 * line) * mix(0.35, 1.0, ground));
  // Light rolling out over new ground: two bright ripples through the grass at its front, broken as blades are.
  if (uMistReveal.w > 0.0) {
    float r = length(xz - uMistReveal.xy), front = uMistReveal.z - 1.4;
    float blades = 0.55 + 0.45 * mistN(xz * 5.5);
    float a = exp(-pow((r - front) * 1.5, 2.0)), b = exp(-pow((r - front + 1.7) * 2.2, 2.0));
    g = mix(g, vec3(1.0, 0.93, 0.62), (0.62 * a + 0.34 * b) * blades * mix(0.25, 1.0, ground) * (1.0 - smoothstep(0.55, 1.0, r / max(uMistSize.x, 1.0) * 8.0)));
  }
  return g;
}
`;
