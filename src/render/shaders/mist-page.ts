// (Platform 33) The mist worked out once a block of the page, not once a pixel. Owner: Render. The Empire's only.
//
// The mist over the world is the dearest thing on the page (half of its time on the card): a dozen noises, the lit
// lights' waters, the bank's tones and the lamps, for each of 3.7 million pixels. And it is nearly all slow: from one
// pixel to the next its tone changes by less than a screen can show. So a small pass (MIST_PASS in ./composite.ts: the
// page's own sums, word for word) works it out at the middle of every block of MIST_BLOCK pixels, a second looks where
// four neighbours say the same or nearly, and there the page lays what lies between the four. Where they do not (the
// light's edge, a hill against the sky, the horizon, a mast between two blocks) the page works it out for itself, pixel by
// pixel, as it always did. A pixel also checks that it lies where the blocks round it were read: on the same face.

import { MIST_WHOLE } from '../mist';
import { NOISE } from './surface';

/** Pixels of the page a side, to a block. */
export const MIST_BLOCK = 4;
/**
 * How far four neighbours may differ and what lies between them still be laid: tone, cover, the light's edge (columns), the
 * explored, the ships' clearings. (The last and the edge are smooth slopes, and what they do to the picture is told by the
 * tone and the cover: held to a sixth of this, the ring round a ship and the light's whole border were worked out pixel by
 * pixel for a difference of two in 255 at most.)
 */
export const MIST_EASY = { tone: 0.035, cover: 0.05, edge: 0.6, seen: 0.12, lamps: 0.3 } as const;

/** What the page and the pass share. */
export const MIST_PAGE = /* glsl */ `
// Further inside the light than this (columns) there is no cloud at all; further outside it than that, nothing tells the edge.
#define MIST_LIT -2.0
#define MIST_OUT ${MIST_WHOLE.toFixed(1)}
#define MIST_SKY -1.0       // the sky's place (composite.ts placeOf)
#ifdef MIST_LOW
uniform sampler2D tMistTone;   // the cloud's tone; how much of it
uniform sampler2D tMistField;  // the light's edge, explored, the ships' clearings, the place read at (placeOf)
// (Look 11) Both are the mist's in their lower half and the sea's in their upper (./sea-look.ts); half a block kept from the line between.
vec2 halfOf(vec2 uv, float up){ float h = 1.0 / float(textureSize(tMistField, 0).y); return vec2(uv.x, clamp(uv.y * 0.5, 0.5 * h, 0.5 - 0.5 * h) + up); }
#define MIST_HALF(uv) halfOf(uv, 0.0)
#define SEA_HALF(uv) halfOf(uv, 0.5)
uniform sampler2D tMottle;     // r, g the paper's slow mottling (mottleFragment); b 1 where a cell's four corners say the same or nearly
#endif
`;

/** The second pass: which cells (a block and its neighbours right, above and both) the page may lay between its four corners. */
export const mistEasyFragment = /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D tMistTone;
uniform sampler2D tMistField;
out vec4 oColor;
void main(){
  ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(tMistField, 0) / ivec2(1, 2) - 1;
  vec4 a0 = vec4(1e4), a1 = vec4(-1e4), b0 = a0, b1 = a1;
  for (int i = 0; i < 4; i++) {
    ivec2 p = min(at + ivec2(i & 1, i >> 1), last);
    vec4 a = texelFetch(tMistTone, p, 0), b = texelFetch(tMistField, p, 0);
    a0 = min(a0, a); a1 = max(a1, a);
    b0 = min(b0, b); b1 = max(b1, b);
  }
  vec4 a = a1 - a0, b = b1 - b0;
  // (The light's edge is told exactly only near it: far inside and far out it is all one.)
  bool edge = b1.x < -2.1 || b0.x > ${(MIST_WHOLE + 0.1).toFixed(1)} || b.x < ${MIST_EASY.edge};
  bool lit = b1.x < -2.1;
  bool cloud = max(a.r, max(a.g, a.b)) < ${MIST_EASY.tone} && a.a < ${MIST_EASY.cover} && b.y < ${MIST_EASY.seen} && b.z < ${MIST_EASY.lamps};
  oColor = vec4(0.0, 0.0, edge && (lit || cloud) ? 1.0 : 0.0, 0.0);   // (Added to the mottling's picture: a page may read sixteen and no more.)
}
`;

/**
 * The paper's slow mottling at a point of the page (CSS pixels), -0.8 to 0.8: waves of thirty pixels and of ninety. The page
 * wants two: the paper's own, and the one that slides with the world under the mist.
 */
export const MOTTLE = /* glsl */ `
float mottleAt(vec2 p){ return (n2(p * 0.011) - 0.5) + 0.6 * (n2(p * 0.032 + 5.0) - 0.5); }
`;
/** ... both of them, a block of the page at a time: four of the grain's five noises for one look. */
export const mottleFragment = /* glsl */ `
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform vec2 uOut;
uniform float uPR;
uniform vec2 uOrigin;
out vec4 oColor;
${NOISE}
${MOTTLE}
void main(){
  vec2 fc = vUv * uOut / uPR;
  oColor = vec4(vec2(mottleAt(fc), mottleAt(fc - uOrigin)) / 1.6 + 0.5, 0.0, 1.0);
}
`;
