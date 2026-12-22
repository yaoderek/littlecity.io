// (Platform 33) Value noise read from a picture worked out once (../lattice.ts says why). Pure text: no Three.js.
// Only the Empire's shaders are given BAKED_NOISE; the Free build's hash a cell's corners a pixel, as they always have.

/** Cells a side: the surface's and the page's noise (h1), and the mist's own (mistH). Powers of two. */
export const HASH_CELLS = 2048, MIST_CELLS = 1024;

/** Value noise from a baked picture, as GLSL: `name` reads `tex`, a picture of `cells` a side. */
export const bakedNoise = (name: string, tex: string, cells: number): string => /* glsl */ `
uniform highp sampler2D ${tex};
float ${name}(vec2 p){
  vec2 i = floor(p), f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  vec4 c = texelFetch(${tex}, ivec2(i) & ${cells - 1}, 0);
  vec2 m = mix(c.xz, c.yw, f.x);
  return mix(m.x, m.y, f.y);
}
`;

/** The shader, reading its noise from the pictures. */
export const withBakedNoise = (fragment: string): string => `#define BAKED_NOISE 1\n${fragment}`;
