// The page shaders (Look, Stage 1): the paper behind the drawing, and the
// composite that turns the surface pass into an inked, graded picture.
//
// Line weight answers to zoom (LOOK.inkWidth*, index.ts): thin and even at the overview, and up
// close the outline of a thing (a depth jump) grows to about a pixel and a half while the lines
// inside it (seams, creases) stay under a pixel.
//
// Ink. A line is drawn wherever, between a pixel and its four neighbours at
// the pen's half-width,
//   the depth jumps        (a silhouette: one thing in front of another),
//   the ink id changes     (a seam between two surfaces), or
//   the normal turns       (a crease).
// The depth test compares the second difference of depth, which is zero on
// any flat surface however steeply it is seen, so the ground never turns
// black at low camera angles and thresholds are in world units.
//
// The pen: line position wanders by up to about half a CSS pixel and the
// weight and ink density swell and thin slowly along the stroke. The noise
// lives on the things drawn (see penAt), so a line keeps its own wobble when
// the view pans, orbits or zooms instead of crawling through a noise field
// fixed to the screen, and it is static unless LOOK.boil is on.
//
// Then the dusk grade (grade.ts), lit windows with a warm halo, stars on
// the bare paper, and last the paper grain, added after everything so that
// it survives at any brightness.

import { COLOR, NOISE } from './surface';
import { CLAIM_GLSL } from '../claim';
import { RING_GLSL } from '../light-ring';
import { MIST_GLSL } from '../mist';
import { DAY_SKY, DAY_SKY_TONES } from './day-sky';
import { MIST_PAGE, MOTTLE } from './mist-page';
import { PAGE_GROUND_LOOK } from './page-ground';
import { SEA_FIELDS, SEA_LOOK } from './sea-look';

/** A triangle that covers the screen. */
export const screenVertex = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main(){
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * (Platform 33) The same, lying at the far plane (`far`: where that is on the way from near to far, 0 where depth runs
 * backwards): drawn after everything else, with the depth test on, it is shaded only where nothing was drawn.
 */
export const farVertex = (far: 0 | 1): string => screenVertex.replace('0.0, 1.0)', `${far}.0, 1.0)`);

/** The paper, drawn behind everything, with the soft shadow of the floating slab. */
export const paperFragment = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform vec3 uPaper;        // sRGB
uniform vec3 uInk;          // sRGB
uniform vec3 uEye;          // centre of the camera plane
uniform vec3 uRight;        // camera right * half width
uniform vec3 uUp;           // camera up * half height
uniform vec3 uForward;
uniform vec4 uSlab;         // centre x, centre z, half size x, half size z
uniform float uShadowY;
uniform float uShadow;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y;
  // Where this pixel's ray meets the sheet of paper the island floats above.
  float t = (uShadowY - p.y) / min(uForward.y, -0.01);
  vec3 hit = p + uForward * t;
  float d = sdRound(hit.xz - uSlab.xy - vec2(-0.5, -0.9), uSlab.zw, 3.4);
  float sh = uShadow * (1.0 - smoothstep(-1.4, 2.6, d));
  oColor = vec4(mix(uPaper, uInk, sh), 0.0);
  oId = vec4(0.5, 0.5, 0.0, 0.0);
}
`;

/**
 * Fly mode's paper: seen from inside the town most of the page is sky. Bare paper above the horizon
 * with a soft wash of the sea's colour low down (the dusk grade warms it like the rest of the page, so
 * it is the day's colour); below it, round the slab, a loose watercolour sea laid on the paper that
 * thins out to bare paper before the horizon, with a few pencilled swells, so the slab's edge reads
 * as the edge of a drawing rather than the end of the world. Clouds, the moon and the stars are drawn
 * over it (clouds are geometry; the moon and stars are the composite's).
 */
export const skyFragment = /* glsl */ `
precision highp float;
in vec2 vUv;
uniform vec3 uPaper;        // sRGB
uniform vec3 uInk;          // sRGB
uniform vec3 uSeaWash;      // sRGB
uniform vec3 uEye;
uniform vec3 uRight;        // right * tan(half fov across)
uniform vec3 uUp;           // up * tan(half fov up)
uniform vec3 uForward;
uniform vec4 uSlab;         // centre x, centre z, half size x, half size z
uniform float uSeaY;
uniform float uPxAngle;     // the height of a CSS pixel, as a tangent, at the screen's centre
uniform float uFlat;        // 0 the sky, to 1 the builder's paper (a narrow field of view: eyecam.ts)
uniform float uShadowY;     // the builder's paper: the sheet under the slab, and its shadow's strength
uniform float uShadow;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
${NOISE}
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 dir = normalize(uForward + uRight * ndc.x + uUp * ndc.y);
  float az = atan(dir.x, dir.z);
  vec3 col = uPaper;
  // A wash low in the sky, its upper edge wandering as a brush's does.
  float reach = 0.16 + 0.05 * (n2(vec2(az * 3.0, 1.0)) - 0.5) + 0.03 * (n2(vec2(az * 11.0, 4.0)) - 0.5);
  float sky = 1.0 - smoothstep(0.0, reach, max(dir.y, 0.0));
  col = mix(col, uSeaWash, sky * 0.32 * step(0.0, dir.y));
  if (dir.y < 0.0) {
    // The far sea: where this ray meets the water's level, outside the slab.
    float t = (uSeaY - uEye.y) / dir.y;
    vec2 hit = uEye.xz + dir.xz * max(t, 0.0);
    vec2 q = abs(hit - uSlab.xy) - uSlab.zw;
    float out_ = length(max(q, 0.0));
    float fadeAway = 1.0 - smoothstep(4.0, 70.0 + 30.0 * n2(vec2(az * 2.0, 7.0)), out_);
    float wash = (0.55 + 0.45 * fadeAway) * fadeAway * smoothstep(0.0, 0.004, -dir.y);
    wash *= 0.92 + 0.16 * n2(hit * 0.05);
    col = mix(col, uSeaWash, clamp(wash, 0.0, 1.0) * 0.9);
    // A few long swells in pencil, lying on the water, thinning out with the wash.
    float w = hit.y * 0.35 + 0.6 * n2(hit * 0.04);
    float fw = max(fwidth(w), 1e-4);
    float line = 1.0 - smoothstep(0.0, fw * 1.4, abs(fract(w) - 0.5) - 0.0);
    float broken = smoothstep(0.55, 0.7, n2(vec2(hit.x * 0.08, floor(w) * 3.1)));
    col = mix(col, mix(uSeaWash, uInk, 0.35), line * broken * fadeAway * 0.5 * step(fw, 0.4));
  }
  // The horizon, pencilled lightly where the sea wash has thinned away.
  float hz = abs(dir.y) / max(uPxAngle, 1e-5);
  col = mix(col, uInk, (1.0 - smoothstep(0.3, 1.1, hz)) * 0.18 * (0.6 + 0.4 * n2(vec2(az * 40.0, 2.0))));
  if (uFlat > 0.0) {
    // Seen down a narrow field of view from far off, the picture is the orbit camera's, and so is the
    // page behind it: paper, with the slab's shadow where this ray meets the sheet under it (paperFragment).
    float sh = 0.0;
    if (dir.y < -1e-4) {
      vec3 hit = uEye + dir * ((uShadowY - uEye.y) / dir.y);
      sh = uShadow * (1.0 - smoothstep(-1.4, 2.6, sdRound(hit.xz - uSlab.xy - vec2(-0.5, -0.9), uSlab.zw, 3.4)));
    }
    col = mix(col, mix(uPaper, uInk, sh), uFlat);
  }
  oColor = vec4(col, 0.0);
  oId = vec4(0.5, 0.5, 0.0, 0.0);
}
`;

export const compositeFragment = /* glsl */ `
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
in vec2 vUv;
#ifdef MIST_PASS
layout(location = 0) out vec4 oTone;
layout(location = 1) out vec4 oField;
#else
out vec4 oColor;
#endif

uniform sampler2D tColor;
uniform sampler2D tId;
uniform sampler2D tDepth;
uniform sampler3D tNoise;
#ifdef INK_TEX
uniform sampler2D tInk;
#endif
uniform vec2 uOut;         // this pass's target size, device pixels
uniform float uPR;         // device pixels per CSS pixel in this target
uniform vec2 uOrigin;      // the world origin on screen, CSS pixels from the bottom left
uniform float uTime;
uniform vec3 uEye;         // the camera: centre of its plane, right and up times the half size,
uniform vec3 uRight;       // the way it looks, and the near plane's distance (world units)
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uNear;
uniform float uCss;        // CSS pixels per world unit
uniform float uThick;      // line width of a silhouette, CSS pixels
uniform float uInner;      // width of seams and creases, as a share of it
uniform float uDepthRange; // far - near, world units
uniform float uDepthT;     // depth jump threshold, world units
uniform vec3 uWeights;     // ink strength of a silhouette, a seam, a crease
uniform float uWobble;
uniform float uBoil;
uniform float uPaperAmt;
uniform vec3 uInk;
uniform vec3 uTint;
uniform vec3 uLift;
uniform float uSat;
uniform vec3 uShadeTint;   // the tint of faces turned away from the light
uniform vec3 uLightView;   // the light's direction in view space
uniform float uChroma;
uniform float uContrast;
uniform vec3 uLampWarm;
uniform vec3 uStar;
uniform float uGlow;
uniform float uStars;
uniform float uHalo;
uniform float uFestive;
uniform float uFog;        // Seasons: mist, 0 to 1 (lying low, by the water)
uniform vec3 uFogCol;      // its colour, graded (the paper's)
uniform float uFogY;       // the waterline
#ifdef LIGHT_MIST
// The Lights (one world): the mist over what no light reaches (render/mist.ts): r clear, g seen, soft.
${MIST_GLSL}
${RING_GLSL}
${MIST_PAGE}
${CLAIM_GLSL}
uniform vec3 uMistCol;     // the mist's grey (sRGB, before the grade)
uniform vec3 uLampCol;     // the lamplight at the edge of the light (sRGB)
uniform float uMistSnow;   // settled snow, 0 to 1: the mist a step cooler and darker, so white land stands off it
uniform vec4 uWarmAt[3];   // Home 05b, a flame's light (warmlight.ts): where it burns (world) and its reach, columns
uniform vec4 uWarmCol[3];  // ... its colour by the flame, and its strength (0: none)
uniform vec3 uLeaf;        // Home 05d, the Empire's dusk and dawn: green things' own share of the light (1: none)
uniform vec3 uStormSea;    // Home 14, the opening's storm (sea-storm.ts): the sea's ink id as the id buffer holds it, and 1 while the storm lifts the sea
#endif    // Seasons: festival lights up; halos take each light's own colour
float gInkAway = 0.0;      // (Empire, seen from an eye) how far toward the paper distance lightens the ink
#ifdef PERSP
// Fly mode. uEye is the eye, uRight and uUp are the screen's right and up times the tangent of the
// half field of view, so a pixel's ray is uForward + uRight * ndc.x + uUp * ndc.y. linZ() turns a
// depth sample into the distance along the view: from a reversed floating-point buffer (REVZ, 1 at
// the near plane, 0 at the far one) or from the straight distance the surface wrote itself.
uniform float uFocal;      // CSS pixels per world unit at a distance of one
uniform vec4 uInkW;        // line widths: far, near outline, inner; and the far detail share
uniform vec2 uInkPx;       // the zooms (CSS pixels per unit) called far and near
uniform float uFlat;       // 0 stars on the sky, to 1 stars on the page (a narrow field of view: eyecam.ts)
uniform vec3 uMoon;        // the moon's direction
uniform vec4 uHaze;        // Empire's open sea: the haze at the horizon (rgb, as the sky's colour) and how much (0 or 1)
uniform vec2 uHazeAt;      // ... from this distance along the ray to this one, everything is gone into it
float gInner = 1.0;
vec3 gWeights = vec3(1.0);
#define INNER gInner
#define WEIGHTS gWeights
float linZ(float d){
#ifdef REVZ
  return uNear * (uNear + uDepthRange) / (d * uDepthRange + uNear);
#else
  return uNear + d * uDepthRange;
#endif
}
#else
#define INNER uInner
#define WEIGHTS uWeights
#endif
// Of two depth samples, the nearer.
#if defined(PERSP) && defined(REVZ)
#define NEARER max
#else
#define NEARER min
#endif

${NOISE}
${MOTTLE}
${COLOR}
#ifdef LIGHT_MIST
${DAY_SKY_TONES}
#endif
#if defined(PERSP) && defined(LIGHT_MIST)
${DAY_SKY}
#endif
#if defined(PAGE_GROUND) && !defined(INK_ONLY) && !defined(GHOST)
#define PAGE_LOOK
${PAGE_GROUND_LOOK}
#ifdef SEA_PASS
uniform float uBlockPx;
${SEA_FIELDS}
#elif defined(MIST_LOW)
${SEA_LOOK}
#endif
#undef PX
#undef CSS
#endif

// Value noise in 3D, four channels at once: a 32-cube of random values (index.ts) read with the
// hardware's filtering at smoothed coordinates, so it is as smooth as computed value noise for one
// texture read instead of eight hashes.
vec4 n3(vec3 p){
  vec3 i = floor(p), f = p - i;
  return texture(tNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 32.0);
}

// The pen at this pixel: x, y the line's wobble (-0.5 to 0.5, CSS pixels), z its weight and w its
// ink density (0 to 1, slow). The noise is read at the world point under the pixel, so it travels
// with the drawing. Across an outline the two sides lie far apart, so it is read at the nearest
// surface within two pixels: both sides of a line, and the line itself, share one point. Its scale
// follows the zoom in powers of two, blended (as the hatching's spacing is), so the wobble stays
// about five pixels long at every zoom and nothing jumps while zooming.
vec4 penAt(vec2 uv, float t){
  vec2 r = 2.0 * uPR / uOut;
  float d = texture(tDepth, uv).x;
#ifndef INK_TEX
  // (Where the lines came from the half-resolution ink pass only the density is read here, and a
  // density that differs either side of an outline does not show.)
  d = NEARER(d, NEARER(texture(tDepth, uv + vec2(r.x, 0.0)).x, texture(tDepth, uv - vec2(r.x, 0.0)).x));
  d = NEARER(d, NEARER(texture(tDepth, uv + vec2(0.0, r.y)).x, texture(tDepth, uv - vec2(0.0, r.y)).x));
#endif
  vec2 ndc = uv * 2.0 - 1.0;
#ifdef PERSP
  float z = linZ(d);
  vec3 p = uEye + (uForward + uRight * ndc.x + uUp * ndc.y) * z + t;
  float lod = log2(max(uFocal / z, 1e-3));
#else
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y + uForward * (uNear + d * uDepthRange) + t;
  float lod = log2(max(uCss, 1e-3));
#endif
  float o = floor(lod), fr = lod - o, s = exp2(o);
  // Each pair of octaves spans a factor of two on the page around the pen's own scale: about five
  // pixels for the wobble (0.21 a pixel) and a few dozen for weight and density (0.04).
  // The finer octave of one zoom is the coarser of the next, offset and all, so there is no seam.
  vec2 slow = mix(n3(p * s * 0.04 + 41.0).zw, n3(p * s * 0.08 + 41.0).zw, fr);
#ifdef INK_TEX
  return vec4(0.0, 0.0, slow);          // the lines were found in the ink pass; only the density is left
#else
  vec2 wob = mix(n3(p * s * 0.21).xy, n3(p * s * 0.42).xy, fr);
  return vec4(wob - 0.5, slow);
#endif
}

vec3 decN(vec4 s){ vec2 xy = s.xy * 2.0 - 1.0; return vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy)))); }

// px is the pen's half-width for silhouettes; seams and creases, the lines inside a shape, are
// drawn with a finer one (uInner of it), so a close-up keeps a delicate interior and a firm outline.
// Seams and creases: the ink id changes or the normal turns between a point and its four neighbours.
float surfaceEdgeAt(vec2 uv, vec2 px){
  vec4 s0 = texture(tId, uv);
  vec3 n0 = decN(s0);
  vec2 ox = vec2(px.x * INNER, 0.0), oy = vec2(0.0, px.y * INNER);
  vec4 sa = texture(tId, uv + ox), sb = texture(tId, uv - ox), sc = texture(tId, uv + oy), sd = texture(tId, uv - oy);
  float eId = step(0.5 / 255.0, abs(sa.z - s0.z) + abs(sa.w - s0.w));
  eId = max(eId, step(0.5 / 255.0, abs(sb.z - s0.z) + abs(sb.w - s0.w)));
  eId = max(eId, step(0.5 / 255.0, abs(sc.z - s0.z) + abs(sc.w - s0.w)));
  eId = max(eId, step(0.5 / 255.0, abs(sd.z - s0.z) + abs(sd.w - s0.w)));
  float turn = min(min(dot(n0, decN(sa)), dot(n0, decN(sb))), min(dot(n0, decN(sc)), dot(n0, decN(sd))));
  float eN = 1.0 - smoothstep(0.8, 0.9, turn);
  return max(eId * WEIGHTS.y, eN * WEIGHTS.z);
}

// Silhouettes: the depth jumps. Depth is read at whole texels, the same distance either side of the
// centre, so that the second difference is exactly zero across a flat surface at any slant and any
// zoom, and large across a jump. At the frame's edge the centre is pulled in until both sides exist: a
// missing side would read as a jump on any sloping surface (the sea running off the top of the
// picture) and draw a row of scribble.
float depthEdgeAt(vec2 uv, vec2 px){
  ivec2 size = textureSize(tDepth, 0);
  ivec2 o = min(max(ivec2(1), ivec2(px * vec2(size) + 0.5)), (size - 1) / 2);
  ivec2 c = clamp(ivec2(floor(uv * vec2(size))), o, size - 1 - o);
  float dm = texelFetch(tDepth, c, 0).x;
  float da = texelFetch(tDepth, c + ivec2(o.x, 0), 0).x, db = texelFetch(tDepth, c - ivec2(o.x, 0), 0).x;
  float dc = texelFetch(tDepth, c + ivec2(0, o.y), 0).x, dd = texelFetch(tDepth, c - ivec2(0, o.y), 0).x;
#ifdef PERSP
  // In perspective a flat surface's depth is not linear across the screen, its reciprocal is: the
  // second difference of 1 / depth is zero on any flat face, and times depth squared it is the jump
  // in world units again, so the threshold means what it means to the orbit camera.
  float zm = linZ(dm);
  float im = 1.0 / zm;
  float ia = 1.0 / linZ(da), ib = 1.0 / linZ(db);
  float ic = 1.0 / linZ(dc), id = 1.0 / linZ(dd);
  float jump = max(abs(ia + ib - 2.0 * im), abs(ic + id - 2.0 * im)) * zm * zm;
#else
  float jump = max(abs(da + db - 2.0 * dm), abs(dc + dd - 2.0 * dm)) * uDepthRange;
#endif
  vec4 s0 = texture(tId, uv);
  float drawn = step(0.5 / 255.0, s0.z + s0.w);   // bare paper has ink id 0 and no depth of its own
  return smoothstep(uDepthT, uDepthT * 2.0, jump) * drawn * WEIGHTS.x;
}

// Four rotated sub-samples, a pixel's width apart: cheap anti-aliasing for the ink. With fewer (there
// used to be two where the picture is not super-sampled: phones, and screens of 1.5x and up) a seam or
// crease a pixel or less wide popped on and off as it crossed pixel centres while the camera moved.
// Where the picture is not super-sampled, silhouettes (the wider outline) keep two: the other two
// would read the same depth texels. Where it is (FINE_DEPTH), each tap has depth texels of its own.
#ifdef FINE_ASK
uniform float uFineInk;   // 1: the town is drawn finer than the page
#endif
float edge(vec2 uv, float thick){
  vec2 px = thick * uPR * 0.5 / uOut;
  vec2 q = 0.5 / uOut;
  vec2 t1 = vec2(q.x, 0.5 * q.y), t2 = vec2(-0.5 * q.x, q.y), t3 = vec2(-q.x, -0.5 * q.y), t4 = vec2(0.5 * q.x, -q.y);
#ifdef FINE_ASK
  // (Platform 44) Either, as the page is told: the one program for both, where another takes seconds to build (../packed.ts).
  vec4 surf = vec4(surfaceEdgeAt(uv + t1, px), surfaceEdgeAt(uv + t2, px), surfaceEdgeAt(uv + t3, px), surfaceEdgeAt(uv + t4, px));
  float d1 = depthEdgeAt(uv + t1, px), d3 = depthEdgeAt(uv + t3, px);
  if (uFineInk < 0.5) return max(dot(surf, vec4(0.25)), 0.5 * (d1 + d3));
  return 0.25 * (max(surf.x, d1) + max(surf.y, depthEdgeAt(uv + t2, px)) + max(surf.z, d3) + max(surf.w, depthEdgeAt(uv + t4, px)));
#elif defined(FINE_DEPTH)
  return 0.25 * (max(surfaceEdgeAt(uv + t1, px), depthEdgeAt(uv + t1, px)) + max(surfaceEdgeAt(uv + t2, px), depthEdgeAt(uv + t2, px))
               + max(surfaceEdgeAt(uv + t3, px), depthEdgeAt(uv + t3, px)) + max(surfaceEdgeAt(uv + t4, px), depthEdgeAt(uv + t4, px)));
#else
  float surf = 0.25 * (surfaceEdgeAt(uv + t1, px) + surfaceEdgeAt(uv + t2, px) + surfaceEdgeAt(uv + t3, px) + surfaceEdgeAt(uv + t4, px));
  float depth = 0.5 * (depthEdgeAt(uv + t1, px) + depthEdgeAt(uv + t3, px));
  return max(surf, depth);
#endif
}

#ifdef LIGHT_MIST
#ifdef PERSP
// (Slice 03c) The cloud's billows over a point of the sea seen from an eye, 0.5 their mean; cpp is how many
// columns one pixel spans there. Toward the horizon they settle to the mean slowly, over many rows, the small
// billows before the big ones, so the far cloud has no edge.
float mistMottEye(vec2 xz, float cpp, float fine){
  float farA = 1.0 - smoothstep(0.5, 6.0, cpp), farB = 1.0 - smoothstep(1.0, 14.0, cpp);
  return 0.5 + (0.55 * (n2(xz * 0.045) - 0.5) + 0.35 * fine) * farA + 0.45 * (n2(xz * 0.013 + 7.0) - 0.5) * farB;
}
// ... and the columns one pixel spans where a ray from the eye meets the sea, t along it (rayY: its rise).
float mistCppEye(float t, float rayY){
  return t / max(uFocal * uPR, 1e-3) / max(-rayY, 1e-3);
}
#endif
// The point of the world under a pixel (where nothing was drawn, where its ray meets the sea; the sky: far off), the
// ray to it and the ray's rise.
vec3 pagePoint(vec2 uv, float bg, out vec3 ray, out float up){
  vec2 ndc = uv * 2.0 - 1.0;
  float d = texture(tDepth, uv).x;
#ifdef PERSP
  ray = uForward + uRight * ndc.x + uUp * ndc.y;
  up = ray.y / length(ray);
  if (bg > 0.5) return ray.y < -1e-4 ? uEye + ray * ((uFogY - uEye.y) / ray.y) : vec3(-1e5);
  return uEye + ray * linZ(d);
#else
  vec3 o = uEye + uRight * ndc.x + uUp * ndc.y;
  ray = uForward;
  up = -1.0;
  return bg > 0.5 ? o + uForward * ((uFogY - o.y) / min(uForward.y, -1e-4)) : o + uForward * (uNear + d * uDepthRange);
#endif
}
#ifdef LIGHT_MIST
// What is wholly its own light is drawn over the cloud. (Look 09) From above only a coin or a card on its way to the count
// (glow 1): a lamp or a lit window (0.99, ./surface.ts) lies under it as its house does, and stood there as loose yellow
// specks by night. At an eye a far lamp still shows.
#ifdef PERSP
#define OWN_LIGHT 0.985
#else
#define OWN_LIGHT 0.996
#endif
#endif
#if defined(PERSP) && defined(LIGHT_MIST)
// How far off a thing looks, for the sky's haze: a narrow lens stands far back to see the same town as large, and laid the haze of
// a thousand columns over all that no light reaches, gone at once in the builder's view it ends on.
float skyAway(vec3 wp){ return length(wp - uEye) * min(1.0, length(uUp) / 0.36); }
#endif
// Where along its ray a point lies, told so that it is level over any flat face of the page, however it slants: from
// above, its height; at an eye, one over its distance.
float placeOf(vec3 wp, vec3 ray){
#ifdef PERSP
  return wp.x < -1e4 ? MIST_SKY : dot(ray, ray) / max(dot(wp - uEye, ray), 1e-3);
#else
  return wp.y;
#endif
}
// A block's place, laid between its neighbours', is this pixel's: the same face of the same thing, within a tenth of a column
// (and a little more far off).
bool samePlace(float block, vec3 wp, vec3 ray){
  float here = placeOf(wp, ray);
#ifdef PERSP
  if (wp.x < -1e4 || block < 0.0) return abs(block - here) < 0.01;
  return abs(block / here - 1.0) < 0.1 * here + 0.003;
#else
  return abs(block - here) < 0.05;
#endif
}
// How much a point is the sea's (0 to 1). (Home 14: a swell of the opening's storm stands above the sea's level and is
// the sea still: known by its ink.)
#ifdef PERSP
#define SEA_COARSE 0.002 * max(0.0, length(wpM - uEye) - 150.0)
#else
#define SEA_COARSE 0.0
#endif
float seaHere(vec3 wp, vec4 sid){
  if (uStormSea.z > 0.5 && abs(sid.z - uStormSea.x) + abs(sid.w - uStormSea.y) < 0.002) return 1.0;
  return (1.0 - smoothstep(uFogY + 0.1, uFogY + 0.35, wp.y)) * step(-1e4, wp.x);
}
// (Look 12) From high up the world's square end would show as a ruled line across the sea: there the cloud comes in over it in a
// wide soft bank that wanders. (From a helm it is far too low to be seen, and is as it was.) After mistAt(xz).
void worldEnd(vec2 xz, inout vec4 m){
#ifdef PERSP
  if (uEye.y < 24.0 || xz.x < -1e4) return;
  vec2 inner = min(xz, uMistSize.x - xz);
  float high = smoothstep(24.0, 58.0, uEye.y), end = min(inner.x, inner.y);
  if (end > 30.0) return;
  float open = mix(1.0, smoothstep(0.0, 9.0, end - 14.0 * n2(xz * 0.035) - 5.0 * n2(xz * 0.13)), high);
  gMistEdge = mix(8.0, max(gMistEdge, -3.0), open);
  m = vec4(mistLit(gMistEdge), m.g * open, m.ba);
#endif
}
// (Platform 33) The slow part of the mist over a point: its tone, how much of it lies there, what is explored there and
// how far a ship's clearing opens it. After mistAt(wp.xz), whose edge and field it reads. \`spans\`: how far a pixel of the
// page reaches over the world there (fwidth of wp.xz).
struct Cloud { vec3 tone; float cover; float seen; float lamps; float tall; };
Cloud cloudAt(vec3 wp, float bg, vec3 rayM, float upM, vec4 m, float water, float night, vec2 spans){
#ifdef PERSP
    // (Sea 03e: from the water the far cloud is sunlit where the look passes over lit water.)
    gSeaCalm = seaAcross(uEye.xz, rayM.xz);
    // (Slice 03d) From an eye in lit water the explored dark water past it is light warm cloud. By where the eye is,
    // not where it looks: from out in the dark the veil round her must not open and close as the view turns.
    gSeaFair = seaOn() * (1.0 - smoothstep(-1.0, 3.0, seaEdge(uEye.xz)));
    // (Look 09) The sky's foot, and water farther off than a thousand columns, take the cloud's tone from the farthest water under
    // them. The sky has no place on the sea and read as the deep dark, while a great light's water reached to the horizon under
    // it: a ruled line across the page, by night.
    if (bg > 0.5 && (wp.x < -1e4 || dot(wp.xz - uEye.xz, wp.xz - uEye.xz) > 1e6)) {
      gSeaEdge = seaEdge(uEye.xz + rayM.xz * (1000.0 / max(length(rayM.xz), 1e-4)));
      gSeaPool = 0.0;
      water = 0.0;
    }
#endif
    float lit = m.r, seen = m.g;
    vec2 inner = min(wp.xz, uMistSize.x - wp.xz);
    seen *= smoothstep(0.5, 2.5, min(inner.x, inner.y));
    // Warm cloud (Derek, 2026-12-09: cosy, never grey; Sky's clouds), its colours following the day
    // (render/cloud.ts), billows laid on the world (still when the camera is still); the bank at the light's
    // edge lit from above.
#ifdef PERSP
    float cpp = wp.x < -1e4 ? 1e4 : length(spans);   // (the sky: no world point, no mottle)
    // (Slice 03c) On the water the columns a pixel spans are worked out from the ray, not from fwidth: far out the
    // depth's steps made fwidth jump from row to row, and the mottle stopped along a hard line across the sea.
    float atSea = (1.0 - smoothstep(uFogY + 0.1, uFogY + 0.35, wp.y)) * step(-1e4, wp.x);
    cpp = mix(cpp, mistCppEye(length(wp - uEye), upM), atSea);
#else
    float cpp = 1.0 / max(uCss, 1e-3);
#endif
    vec2 at = wp.xz;
#ifndef PERSP
    // (Look 09) From above the cloud is read where the look through it meets the sea, not at what stands under it: read at each
    // roof's and treetop's own place, its light and shade broke along their outlines, and they stood in it as torn scraps.
    at += rayM.xz * ((uFogY - wp.y) / min(rayM.y, -1e-4));
#endif
    float fine = (n2(at * 0.19 + 3.0) - 0.5) * (1.0 - smoothstep(0.04, 0.12, cpp * 0.19));
    // (Toward an eye's horizon the world's points race away: there the mottle settles to its mean.)
#ifdef PERSP
    vec3 mc = mistTone(mistMottEye(wp.xz, cpp, fine));
#else
    float mott = n2(at * 0.045) * 0.55 + n2(at * 0.013 + 7.0) * 0.45;
    float far_ = 1.0 - smoothstep(0.15, 0.45, cpp * 0.045);
    vec3 mc = mistTone(0.5 + (mott - 0.5 + 0.35 * fine) * far_);
#endif
    float lampSeen = mistLampSeen(wp.xz);
    float tall = 0.0;
#ifdef PERSP
    // Sea 03e, the banks. Land nobody has seen, standing in whole cloud, was the cloud's colour read at its own
    // place: near lit water that is pale, the bank behind it deep, so each hill stood as a flat pale cut-out
    // with the terrain's square steps for its outline. It takes the tone of the bank behind it instead (where
    // its ray would have met the sea), by its height over the water: a hill goes into the bank.
    {
      tall = (1.0 - bg) * (1.0 - seen) * (1.0 - lit) * (1.0 - lampSeen) * smoothstep(uFogY + 0.1, uFogY + 0.7, wp.y);
      if (tall > 0.0) {
        float tB = rayM.y < -1e-4 ? (uFogY - uEye.y) / rayM.y : -1.0;
        vec2 behind = tB > 0.0 ? (uEye + rayM * tB).xz : vec2(-1e5);
        // (Slice 03c: with the billows the water behind it has there, so the hill does not stand as a flat block.)
        float mB = tB > 0.0 ? mistMottEye(behind, mistCppEye(tB * length(rayM), upM), 0.0) : 0.5;
        mc = mix(mc, mistToneBehind(behind, mB), tall);
      }
    }
#endif
#ifdef PERSP
    mc = daySkyMist(mc, smoothstep(60.0, 420.0, bg > 0.5 ? 1e4 : skyAway(wp)), night, normalize(rayM), wp.xz, cpp);
#else
    // (From over the town: the same heaps of cloud in the sky's light, never the page's peach.)
    mc = daySkyMist(mc, 0.0, night, vec3(0.0, -1.0, 1.0), at, cpp);
#endif
    return Cloud(mc, mistCover(wp.xz, seen, night, water, lampSeen), seen, lampSeen, tall);
}
#endif

#ifdef MIST_PASS
// (Platform 33) The cloud worked out once a block of MIST_BLOCK pixels of the page (./mist-page.ts says why): its tone and how
// much of it lies there; the light's edge, what is explored, the ships' clearings and where along its ray it was read.
#ifdef SEA_PASS
// (Look 11) The sea's fields, once a block (./sea-look.ts).
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
#ifdef PERSP
  seaFields(uForward + uRight * ndc.x + uUp * ndc.y, oTone, oField);
#else
  seaFields(uForward, oTone, oField);
#endif
}
#else
uniform float uBlockPx;
void main(){
  vec4 sid = texture(tId, vUv);
  float bg = 1.0 - step(0.5 / 255.0, sid.z + sid.w);
  vec3 rayM;
  float upM;
  vec3 wp = pagePoint(vUv, bg, rayM, upM);
  vec2 spans = fwidth(wp.xz) / uBlockPx;
  vec4 m = mistAt(wp.xz);
  worldEnd(wp.xz, m);
  Cloud c = Cloud(vec3(0.0), 0.0, 1.0, 0.0, 0.0);
  if (gMistEdge >= MIST_LIT || bg > 0.5) c = cloudAt(wp, bg, rayM, upM, m, seaHere(wp, sid), clamp(uGlow, 0.0, 1.0), spans);
  oTone = vec4(c.tone, c.cover);
  oField = vec4(gMistEdge, c.seen, c.lamps, placeOf(wp, rayM));
}
#endif
#else
void main(){
  vec2 fc = gl_FragCoord.xy / uPR;     // CSS pixels, so grain and wobble do not depend on the pixel ratio
  vec2 fw = fc - uOrigin;              // ... and these follow the world when the view pans
  float t = uBoil * floor(uTime * 2.0) * 17.31;
  float steady = min(uWobble, 1.0);

#if defined(LIGHT_MIST) && !defined(INK_ONLY) && !defined(GHOST)
#define CLOUDED
  // The point of the world under this pixel, for the mist; and the cloud there where its block has it (./mist-page.ts).
  vec4 sidM = texture(tId, vUv);
  float bgM = 1.0 - step(0.5 / 255.0, sidM.z + sidM.w);
  vec3 rayM;
  float upM;
  vec3 wpM = pagePoint(vUv, bgM, rayM, upM);
  bool easy = false;
  vec4 toneM = vec4(0.0), fieldM = vec4(0.0);
  float wonderM = -1.0;   // (how much of a wonder shows here through the cloud, once it is asked)
#ifdef MIST_LOW
  {
    ivec2 cells = textureSize(tMottle, 0);
    if (texelFetch(tMottle, clamp(ivec2(floor(vUv * vec2(cells) - 0.5)), ivec2(0), cells - 1), 0).b > 0.5) {
      fieldM = texture(tMistField, MIST_HALF(vUv));
      easy = samePlace(fieldM.w, wpM, rayM);
    }
  }
#endif
#endif
  // (Platform 33) Whole cloud over this pixel: no line of what is under it is looked for, none of its ground shaded.
  bool whole = false;
#ifdef PAGE_LOOK
#ifdef CLOUDED
  whole = easy ? fieldM.x >= MIST_OUT && fieldM.y <= 0.02 && fieldM.z <= 0.001 : mistWhole(wpM.xz);
#ifdef PERSP
  whole = whole && bgM < 0.5;
  if (whole) wonderM = mistWonder(wpM, uEye.xz, uFogY);
  whole = whole && wonderM <= 0.0;
#else
  whole = whole || bgM > 0.5;
#endif
#endif
  vec4 town = pageGround(vUv, whole);
#ifndef OWN_LIGHT
#define OWN_LIGHT 0.985   // (no mist over the world: the survey)
#endif
  whole = whole && town.a < OWN_LIGHT;   // (what is wholly its own light is drawn over the cloud, its lines with it)
#endif

  vec4 pen = vec4(0.5);
  float e = 0.0;
  if (!whole) {
#ifdef PAGE_LOOK
  // (Platform 36) At the lowest graphics level the pen is steady and the paper smooth (../levels.ts: marks).
  if (FINE > 0.0) pen = mix(pen, penAt(vUv, t), FINE);
#else
  pen = penAt(vUv, t);
#endif
  float thick = uThick;
#ifdef PERSP
  // Line weight by distance, as the orbit camera's is by zoom (index.ts): the scale of the page is
  // read at the nearest surface round this pixel, so both sides of an outline agree.
  {
    vec2 r = 2.0 * uPR / uOut;
    float d = texture(tDepth, vUv).x;
    d = NEARER(d, NEARER(texture(tDepth, vUv + vec2(r.x, 0.0)).x, texture(tDepth, vUv - vec2(r.x, 0.0)).x));
    d = NEARER(d, NEARER(texture(tDepth, vUv + vec2(0.0, r.y)).x, texture(tDepth, vUv - vec2(0.0, r.y)).x));
    float css = uFocal / linZ(d);
    float nearPx = max(uInkPx.x + 1.0, uInkPx.y);
    float closeness = clamp((css - uInkPx.x) / (nearPx - uInkPx.x), 0.0, 1.0);
    float beyond = clamp(css / max(1.0, uInkPx.x), 0.3, 1.0);
    float detail = (uInkW.w + (1.0 - uInkW.w) * closeness) * beyond;
    float outline = (uInkW.x + (uInkW.y - uInkW.x) * closeness) * max(0.7, beyond);
    // Closer than the builder can ever zoom (a door at arm's length), the outline keeps growing a
    // little, as a pen drawing's does round the thing in front: a thin line round a huge shape reads as
    // a rendering, not a drawing.
    outline *= 1.0 + 0.5 * smoothstep(150.0, 600.0, css);
    float ease = clamp((closeness - 0.25) / 0.6, 0.0, 1.0);
    float inner = outline + (min(outline, uInkW.z) - outline) * ease * ease * (3.0 - 2.0 * ease);
    thick = outline;
    gInner = inner / max(1e-3, outline);
    gWeights = vec3(uWeights.x, uWeights.y * detail, uWeights.z * detail);
#if defined(LIGHT_MIST) || defined(INK_AWAY)
    // (INK_AWAY: the Empire's world with no mist over it, the survey.)
    // (2026-12-15, Derek: "line thickness is still a bit too harsh… its constant… faraway things dont look very
    // good".) Aerial perspective for the pen, as a painter keeps it: what is far gives up its detail first (the
    // lines inside a shape go by 160 columns), then its outline thins below the near pen's floor and lightens
    // toward the paper, so a far island is a soft shape and only what is near her stands in firm ink.
    // (Home 15: by how far it looks, not how far it is. Through a narrow lens, a glide's eye on its way out to the
    // builder's picture, the eye stands hundreds of columns back from what it shows as near as ever: the ink there
    // went, and came back at a blow when the builder's camera took over. A lens of 40 degrees or wider is as it was.)
    float away = linZ(d) * min(1.0, 0.5 * uOut.y / (uPR * uFocal) / 0.364);
    gWeights.yz *= 1.0 - smoothstep(25.0, 160.0, away);
    thick *= mix(1.0, 0.55, smoothstep(30.0, 200.0, away));
    gInkAway = smoothstep(30.0, 280.0, away);
#endif
  }
#endif
#ifndef INK_TEX
  float weight = mix(1.0, 0.72 + 0.56 * pen.z, steady);
  e = edge(vUv + pen.xy * uWobble * uPR / uOut, thick * weight);
#else
  e = texture(tInk, vUv).r;
#endif
#ifndef INK_ONLY
  e *= 1.0 - 0.7 * gInkAway;   // (the ink pass leaves it to the page that reads it)
#endif
  }

#if defined(INK_ONLY)
  oColor = vec4(e, e, e, 1.0);
#elif defined(GHOST)
  // The ghost preview over the finished page: its wash, graded like the page, outlined in pencil
  // (graphite: lighter than the pen, and the pressure comes and goes along the stroke).
  vec4 c0 = texture(tColor, vUv);
  vec3 wash = c0.rgb * uTint;
  wash = mix(vec3(dot(wash, vec3(0.299, 0.587, 0.114))), wash, uSat) + uLift;
  float pencil = clamp(e * 1.15, 0.0, 1.0) * (0.55 + 0.45 * n2(fw * 0.13 + 5.0 + t));
  vec3 lead = mix(uInk, uTint * 0.7, 0.28);
  oColor = vec4(mix(wash * c0.a, lead, pencil), 1.0 - (1.0 - c0.a) * (1.0 - pencil));
#if defined(LIGHT_MIST) && !defined(PERSP)
  // The Lights: over the unknown there is nothing to hang a ghost on (seen or lit ground keeps it).
  {
    vec2 ndcG = vUv * 2.0 - 1.0;
    vec3 wpG = uEye + uRight * ndcG.x + uUp * ndcG.y + uForward * (uNear + texture(tDepth, vUv).x * uDepthRange);
    vec4 mg = mistAt(wpG.xz);
    oColor *= smoothstep(0.05, 0.6, max(mg.r, mg.g));
  }
#endif
#else
#ifdef PAGE_LOOK
  // (Platform 33) The town with its open grass and water shaded here, once a pixel (page-ground.ts).
  vec4 c0 = town;
#else
  vec4 c0 = texture(tColor, vUv);
#endif
  vec4 sid = texture(tId, vUv);
  float bg = 1.0 - step(0.5 / 255.0, sid.z + sid.w);     // bare paper
  vec3 col = c0.rgb;
  float glow = c0.a;

#ifdef LIGHT_MIST
  // (Look 12) What the ring of light has not reached is dark: no window, no lamp (../light-ring.ts).
  float ringDark = uRingHeld > 0.0 && bg < 0.5 ? ringHeld(wpM.xz) : 0.0;
  col *= 1.0 - 0.72 * ringDark * smoothstep(0.1, 0.5, glow);
  glow *= 1.0 - ringDark;
#endif
  // The dusk grade: the whole page is tinted, paper included. Lit glass keeps its own colour.
  // (grade.ts has the same arithmetic as gradeColor(); change both together.)
  //   chroma    materials are pushed apart in hue first, so a strong tint cannot merge them;
  //   contrast  pale things keep their brightness and mid-tones drop;
  //   tint      warm (or moonlit) on faces turned to the light, cool on faces turned away.
  const vec3 LUM = vec3(0.299, 0.587, 0.114);
  vec3 g = mix(vec3(dot(col, LUM)), col, uChroma);
  g *= pow(max(dot(g, LUM), 1e-3), uContrast - 1.0);
  float facing = mix(dot(decN(sid), uLightView), 1.0, bg);
#ifdef LIGHT_MIST
  // Home 05d: at the half of the Empire's dusk and dawn grass stays green under the apricot light
  // (grade.ts, leafy() and gradeColor(): the same arithmetic; change both together).
  g *= mix(vec3(1.0), uLeaf, smoothstep(0.03, 0.12, (col.g - max(col.r, col.b)) / max(col.g, 1e-3)));
#endif
  g *= mix(uShadeTint, uTint, smoothstep(-0.15, 0.35, facing));
  g = mix(vec3(dot(g, LUM)), g, uSat) + uLift;
#ifdef LIGHT_MIST
  vec3 unlit = g;
  // Home 05b: a flame lights what is round it (warmlight.ts has the same arithmetic as warmAt(); change
  // both together). At the world point under the pixel, by how near the flame is and how the surface faces
  // it, the thing's own colours come back out of the night, warmed: amber by the flame, rose where the
  // light gives out into the plum. The falloff ends level, so there is no edge, and it breathes a little.
  if (uWarmCol[0].a + uWarmCol[1].a + uWarmCol[2].a > 0.0) {
    vec2 ndcW = vUv * 2.0 - 1.0;
    float dW = texture(tDepth, vUv).x;
#ifdef PERSP
    vec3 rayW = uForward + uRight * ndcW.x + uUp * ndcW.y;
    vec3 pW = uEye + rayW * linZ(dW);
    if (bg > 0.5) pW = rayW.y < -1e-4 ? uEye + rayW * ((uFogY - uEye.y) / rayW.y) : vec3(-1e5);
#else
    vec3 oW = uEye + uRight * ndcW.x + uUp * ndcW.y;
    vec3 pW = oW + uForward * (uNear + dW * uDepthRange);
    if (bg > 0.5) pW = oW + uForward * ((uFogY - oW.y) / min(uForward.y, -1e-4));
#endif
    vec3 nV = decN(sid);
    vec3 nW = bg > 0.5 ? vec3(0.0, 1.0, 0.0) : normalize(normalize(uRight) * nV.x + normalize(uUp) * nV.y - normalize(uForward) * nV.z);
    for (int i = 0; i < 3; i++) {
      float a = uWarmCol[i].a;
      if (a <= 0.0) continue;
      float breath = 1.0 + 0.03 * sin(uTime * 7.3 + float(i) * 2.1) + 0.022 * sin(uTime * 12.9 + 1.7 + float(i)) + 0.014 * sin(uTime * 23.1 + float(i) * 0.7);
      vec3 toL = uWarmAt[i].xyz - pW;
      float dL = length(toL);
      float fall = 1.0 - smoothstep(0.0, uWarmAt[i].w * breath, dL);
      float k = a * breath * pow(fall, 1.2) * (0.16 + 0.84 * smoothstep(-0.35, 0.5, dot(nW, toL / max(dL, 1e-3))));
      // (Its own colour in the flame's light, greens and blues drawn toward gold as a fire draws them; a
      // touch brighter than by day close in, as things by a fire are.)
      vec3 warm = mix(vec3(1.08, 0.56, 0.58), uWarmCol[i].rgb, smoothstep(0.05, 0.6, fall));
      vec3 lit = mix(col, vec3(dot(col, LUM)), 0.6) * warm * (1.0 + 0.1 * fall);
      // (Look 09: a flame never darkens. In the dusk's gold the rose at its reach was duller than the grass it fell on, and
      // drew a grey-green ring round every fire.)
      lit *= max(1.0, dot(g, LUM) / max(dot(lit, LUM), 1e-3));
      // (Never a level patch by the flame: the share only nears one.)
      g = mix(g, lit, 1.0 - exp(-1.5 * k));
    }
  }
#endif
#ifdef LIGHT_MIST
  // Sea 03e, by night. What the sea lights for itself (a whitecap, a glint, spray: white and self-lit, so the
  // night's grade passes it by) is not a white lamp on a dark sea: down at the water it keeps only a fifth of
  // its own white and takes the night's grade for the rest, as a white sail does, moonlit. Only while a sea is
  // told (uSeaHeavy.y: never in Free build, nor an Empire before its sea is up), only by night (uGlow), only
  // what is white (a fire and a lit window keep their own colour) and lies at the water.
  float seaMark = 0.0;
  if (uGlow > 0.01 && glow > OWN_LIGHT && uSeaHeavy.y > 0.5 && min(col.r, min(col.g, col.b)) > 0.85) {
    vec2 ndcS = vUv * 2.0 - 1.0;
    float dS = texture(tDepth, vUv).x;
#ifdef PERSP
    float yS = (uEye + (uForward + uRight * ndcS.x + uUp * ndcS.y) * linZ(dS)).y;
#else
    float yS = (uEye + uRight * ndcS.x + uUp * ndcS.y + uForward * (uNear + dS * uDepthRange)).y;
#endif
    seaMark = clamp(uGlow, 0.0, 1.0) * (1.0 - smoothstep(uFogY + 0.8, uFogY + 1.3, yS));
  }
  g = mix(g, col, glow * (1.0 - 0.8 * seaMark));
#else
  g = mix(g, col, glow);
#endif
  // (Look 11) The sea with its swells, its depth and the light on it, by night in its own blue (./sea-look.ts): what carries the
  // sea's ink at the sea's level, and nothing that lies on it.
  float seaK = 0.0;
#if defined(PAGE_LOOK) && defined(CLOUDED) && defined(MIST_LOW)
  // (Look 12: from far off its height is read a little coarsely, and the water lay in stripes.)
  if (!whole && bg < 0.5 && glow < 0.1 && abs(sid.z - uStormSea.x) + abs(sid.w - uStormSea.y) < 0.002 && (uStormSea.z > 0.5 || wpM.y < uFogY + 0.1 + SEA_COARSE)) {
    seaK = 1.0;
    g = seaLook(col, g, g - unlit, wpM.xz, texture(tMistTone, SEA_HALF(vUv)), texture(tMistField, SEA_HALF(vUv)));
  } else if (uSeaLook.y > 0.0 && uWhirl.z > 0.0 && !whole && glow >= 0.1 && abs(sid.z - uStormSea.x) + abs(sid.w - uStormSea.y) < 0.002 && length(wpM.xz - uWhirl.xy) < uWhirl.z * 2.0) {
    // (A whirlpool's own water, by night in the sea's blue as well: it stood in it purple.)
    g = mix(g, mix(col * vec3(0.38, 0.54, 0.82) + vec3(0.015, 0.045, 0.10), col, glow), uSeaLook.y);
  }
#endif
  if (uGlow > 0.01 && uHalo > 0.0) {
    // A warm halo round anything lit: two rings of taps on the glow channel.
    float h = 0.0;
    vec3 hc = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7854;
      vec2 d = vec2(cos(a), sin(a)) * uPR / uOut;
      vec4 t1 = texture(tColor, vUv + d * 4.5), t2 = texture(tColor, vUv + d * 10.0);
      h += t1.a + 0.6 * t2.a;
      hc += t1.rgb * t1.a + 0.6 * t2.rgb * t2.a;
    }
    // Seasons: while the festival's lights are up, a halo takes the colour of what glows.
    vec3 warm = uFestive > 0.0 ? mix(uLampWarm, hc / max(h, 1e-3), uFestive * 0.7) : uLampWarm;
    h = clamp(h / 8.0, 0.0, 1.0);
#ifdef LIGHT_MIST
    h *= 1.0 - ringDark;
#endif
    g += warm * h * uHalo * uGlow * (1.0 - glow) * 0.55;
  }

#ifdef PERSP
  // Fly mode: the stars and the moon belong to the sky, not to the screen. A pixel's direction is
  // laid flat (seen from straight below, so the sky's every direction has one place) and the same
  // stars are drawn there at the same size in pixels as on the orbit camera's page. Down a narrow
  // field of view (uFlat, a dolly zoom out to the builder's view) they give way to the page's own.
  vec2 ndcS = vUv * 2.0 - 1.0;
  vec3 dirS = normalize(uForward + uRight * ndcS.x + uUp * ndcS.y);
  float skyUp = smoothstep(0.0, 0.08, dirS.y);
  vec3 gSky = g;
  if (uStars > 0.0 && skyUp > 0.0 && uFlat < 1.0) {
    vec2 fs = dirS.xz / (1.0 + dirS.y) * 640.0;
    vec2 sc = fs / 27.0; vec2 ci = floor(sc); vec2 f = fract(sc) - 0.5;
    float r = h1(ci);
    vec2 d = (f - (vec2(h1(ci + 1.7), h1(ci + 5.3)) - 0.5) * 0.7) * 27.0;
    float size = 0.7 + 1.5 * h1(ci + 9.1);
    float twinkle = 0.7 + 0.3 * sin(uTime * (0.8 + r * 2.0) + r * 40.0);
    float star = 1.0 - smoothstep(size * 0.55, size, length(d));
    star = max(star, (1.0 - smoothstep(0.0, 0.5, min(abs(d.x), abs(d.y)))) * (1.0 - smoothstep(size, size * 2.6, length(d))) * step(1.6, size));
    gSky = mix(gSky, uStar, star * step(0.82, r) * twinkle * uStars * bg * skyUp);
    // The moon: the orbit camera's drawing, laid on the sky in the moon's direction.
    vec3 mr = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)));
    vec3 mu = cross(mr, uMoon);
    float facing = dot(dirS, uMoon);
    vec2 q = vec2(dot(dirS, mr), dot(dirS, mu)) / max(facing, 0.05) * 560.0 * step(0.0, facing);
    q += vec2(1e4) * (1.0 - step(0.0, facing));
    float md = length(q);
    float moon = 1.0 - smoothstep(26.0, 27.5, md);
    float bite = 1.0 - smoothstep(24.0, 25.5, length(q - vec2(11.0, 6.0)));
    float lit = moon * (1.0 - bite * 0.85);
    float mrim = (1.0 - smoothstep(0.0, 1.2, abs(md - 26.5))) * 0.5;
    gSky = mix(gSky, uStar * 1.04, lit * uStars * bg * (0.8 + 0.2 * n2(q * 0.12)));
    gSky = mix(gSky, uInk, mrim * uStars * bg * 0.5);
  }
#define PAGE_STARS (uFlat > 0.0)
#else
#define PAGE_STARS true
#endif
  if (uStars > 0.0 && PAGE_STARS) {
    vec2 sc = fc / 27.0; vec2 ci = floor(sc); vec2 f = fract(sc) - 0.5;
    float r = h1(ci);
    vec2 d = (f - (vec2(h1(ci + 1.7), h1(ci + 5.3)) - 0.5) * 0.7) * 27.0;
    float size = 0.7 + 1.5 * h1(ci + 9.1);
    float twinkle = 0.7 + 0.3 * sin(uTime * (0.8 + r * 2.0) + r * 40.0);
    float star = 1.0 - smoothstep(size * 0.55, size, length(d));
    // the bigger ones are drawn as a little four-point sparkle
    star = max(star, (1.0 - smoothstep(0.0, 0.5, min(abs(d.x), abs(d.y)))) * (1.0 - smoothstep(size, size * 2.6, length(d))) * step(1.6, size));
    g = mix(g, uStar, star * step(0.82, r) * twinkle * uStars * bg);
    // L10: the moon, a pale disc with a pencilled rim, high on the page's right, on bare paper only.
    vec2 mc = vec2(uOut.x / uPR - 120.0, uOut.y / uPR - 110.0);
#ifdef LIGHT_MIST
    mc = vec2(uOut.x / uPR - 160.0, uOut.y / uPR - 175.0);   // (Empire: clear of the people strip under the top bar)
#endif
    float md = length(fc - mc);
    float moon = 1.0 - smoothstep(26.0, 27.5, md);
    float bite = 1.0 - smoothstep(24.0, 25.5, length(fc - mc - vec2(11.0, 6.0)));
    float lit = moon * (1.0 - bite * 0.85);
    float mrim = (1.0 - smoothstep(0.0, 1.2, abs(md - 26.5))) * 0.5;
    g = mix(g, uStar * 1.04, lit * uStars * bg * (0.8 + 0.2 * n2(fc * 0.12)));
    g = mix(g, uInk, mrim * uStars * bg * 0.5);
    // L10: rarely, a shooting star: in one window of ~23 s in four, a short bright streak across the
    // paper that draws itself and is gone in under a second.
    float win = floor(uTime / 23.0);
    float tw = uTime - win * 23.0;
    if (h1(vec2(win, 7.7)) > 0.75 && tw < 0.9) {
      vec2 s0 = vec2(h1(vec2(win, 1.3)), 0.55 + 0.4 * h1(vec2(win, 2.9))) * uOut / uPR;
      vec2 sd = normalize(vec2(-1.0, -0.45 - 0.3 * h1(vec2(win, 4.1))));
      float len = 140.0 * tw / 0.9;
      vec2 rel = fc - s0;
      float along = dot(rel, sd), off = abs(dot(rel, vec2(-sd.y, sd.x)));
      float trail = step(0.0, along) * step(along, len) * (along / max(len, 1.0));
      float fadeOut = 1.0 - smoothstep(0.6, 0.9, tw);
      g = mix(g, uStar, (1.0 - smoothstep(0.4, 1.4, off)) * trail * fadeOut * uStars * bg);
    }
  }
#ifdef PERSP
  g = mix(gSky, g, uFlat);
#endif

  // Seasons: mist. It lies low, thickest at the water and thinning up the hills, in slow banks that
  // drift; it is read at the world point under the pixel, so it stays put when the view turns.
  float mist = 0.0;
  if (uFog > 0.0) {
    float dd = texture(tDepth, vUv).x;
    vec2 ndc = vUv * 2.0 - 1.0;
#ifdef PERSP
    // (Fly mode: along the pixel's ray. Bare sky has no point under it; the far plane stands in.)
    vec3 wp = uEye + (uForward + uRight * ndc.x + uUp * ndc.y) * linZ(dd);
#else
    vec3 wp = uEye + uRight * ndc.x + uUp * ndc.y + uForward * (uNear + dd * uDepthRange);
#endif
    float banks = n2(wp.xz * 0.13 + uTime * vec2(0.025, 0.01)) * 0.65 + n2(wp.xz * 0.41 - uTime * 0.02) * 0.35;
    float low = 1.0 - smoothstep(uFogY + 0.05, uFogY + 2.8, wp.y + (banks - 0.5) * 1.6);
    mist = uFog * mix(low * (0.45 + 0.55 * banks), 0.35, bg) * (1.0 - glow * 0.7);
    g = mix(g, uFogCol, clamp(mist, 0.0, 0.85));
  }
#ifdef PERSP
  // Empire's open sea, seen from an eye: the sea runs into a haze at the horizon and the sky comes down
  // into the same haze, so they meet softly with no ruled line and no gap of bare paper. Far things fade
  // into it with their ink, and below the horizon the bare page is far sea in the haze.
  if (uHaze.w > 0.0) {
    vec2 ndcH = vUv * 2.0 - 1.0;
    vec3 rayH = uForward + uRight * ndcH.x + uUp * ndcH.y;
    float dirY = rayH.y / length(rayH);
    float along = bg > 0.5 ? 1e9 : linZ(texture(tDepth, vUv).x) * length(rayH);
    float away = smoothstep(uHazeAt.x, uHazeAt.y, along);
    float band = 1.0 - smoothstep(0.003, 0.045, abs(dirY));   // a few degrees either side of the horizon, at any height
    float below = bg * (1.0 - smoothstep(-0.004, 0.012, dirY));
    float k = max(away, max(below, band * max(bg, smoothstep(24.0, 90.0, along)))) * uHaze.w * (1.0 - uFlat);
    vec3 hz = mix(vec3(dot(uHaze.rgb, LUM)), uHaze.rgb, uChroma);
    hz *= pow(max(dot(hz, LUM), 1e-3), uContrast - 1.0);
    hz *= uTint;
    hz = mix(vec3(dot(hz, LUM)), hz, uSat) + uLift;
    g = mix(g, hz, k);
    e *= 1.0 - k;
  }
#endif
#ifdef LIGHT_MIST
  // The Lights: everything no light reaches lies under one still, soft grey, over land and sea alike and
  // past the world's edge. Read at the world point under the pixel (where nothing was drawn, where the
  // pixel's ray meets the sea), so it stays put on the world as the view moves. What has been seen shows
  // through it in pencil: its tones as graphite on the grey, its outlines faint. Where the light ends the
  // mist is lit warm, like the edge of lamplight.
  float fogged = 0.0, mistGrain = 0.0;
  {
    vec3 wp = wpM;
    // (Past the world's edge, mist as deep as it gets: mistAt gives nothing there, and within a few
    // columns of the edge no light clears it, along a bank that wanders: the edge is never seen.)
    vec2 spans = fwidth(wp.xz);
    vec4 m = vec4(0.0);
    if (easy) gMistEdge = fieldM.x;
    else {
      m = mistAt(wp.xz);
      worldEnd(wp.xz, m);
    }
    float water = seaHere(wp, sid);
    float night = clamp(uGlow, 0.0, 1.0);
    // (Platform 33) Well inside the light there is no cloud, no bank and no rim: only the moon on the water.
    float claimSeen = 1.0, claimLit = 1.0;
    if (gMistEdge < MIST_LIT && bg < 0.5) g += night * water * (1.0 - seaK) * (g * 0.35 + vec3(0.02, 0.04, 0.09));
    else {
    Cloud c;
#ifdef MIST_LOW
    if (easy) {
      toneM = texture(tMistTone, MIST_HALF(vUv));
      m.r = mistLit(gMistEdge);
      c = Cloud(toneM.rgb, toneM.a, fieldM.y, fieldM.z, 0.0);
#ifdef PERSP
      c.tall = (1.0 - bg) * (1.0 - c.seen) * (1.0 - m.r) * (1.0 - c.lamps) * smoothstep(uFogY + 0.1, uFogY + 0.7, wp.y);
#endif
    }
    else
#endif
    c = cloudAt(wp, bg, rayM, upM, m, water, night, spans);
    vec3 mc = c.tone;
    float lit = m.r, seen = c.seen, lampSeen = c.lamps, tall = c.tall;
    vec3 mc0 = uMistCol * uTint + uLift;
    float dusk = smoothstep(0.015, 0.06, mc0.r - mc0.b) * (1.0 - night);
#ifdef PERSP
    // (Slice 01c) The wonders stand over the mist: a wonder's pieces within its sight of the eye show through the
    // cloud, softened by distance but plain as a shape, never gone into the bank.
    float wonder = bg > 0.5 ? 0.0 : wonderM < 0.0 ? mistWonder(wp, uEye.xz, uFogY) : wonderM;
    tall *= 1.0 - wonder;
#else
    float wonder = 0.0;
#endif
    // Explored ground (Derek, 2026-12-09: "boats should blaze a path outwards"): the mist lifted to a thin
    // veil, so the sea, the coasts and what stands there show in their own colours, a little paler and
    // cooler; the unexplored under the whole mist; the boat's lamp the clearest spot round her.
    // (Under the whole cloud what lies there is only hinted: its tones as soft variations of the cloud's own
    // colour, pale shapes through cloud; no lines.)
    float rel = smoothstep(0.15, 0.9, dot(g, LUM) / max(dot(mc, LUM), 1e-3));
    // (Sea 03e: ... but for such a hill from the water, which is the bank and nothing else: its hint was the
    // same stepped outline, a shade off the cloud.)
    rel = mix(rel, 1.0, tall);
#ifndef PERSP
    // (Look 09) From above, no more than a breath of it under cloud nothing has opened: roofs and trees stood in it as pale torn scraps.
    rel = mix(rel, 0.6, 0.85 * (1.0 - seen) * (1.0 - lampSeen));
#endif
    vec3 under = mc * mix(0.95, 1.035, rel);
    float low = 1.0 - smoothstep(0.02, 0.3, upM);
    // (Lights, art-1 fix 3: a token flying to the interface, written fully self-lit by the surface shader, is
    // drawn over the mist, never in it.)
    // Open water (the point is at the sea's level): explored, it is all but clear (her track a road of open sea).
    fogged = (1.0 - lit) * c.cover * low * (1.0 - step(OWN_LIGHT, glow));
    fogged *= 1.0 - wonder;
    // (Look 11: over the deeper sea even that thin veil stood as a grey band across the water she has sailed.)
    fogged *= 1.0 - 0.85 * seaK * seen;
    // (Look 09: nor is what gives its own light under the thin veil of water once sailed: that greyed a coin's upper half, down to
    // a level line at the sea's own height. In whole cloud it lies as before.)
    fogged *= 1.0 - seen * smoothstep(0.05, 0.3, glow);
#ifdef PERSP
    // (Look 11: nor over what flies close before the eye, a missile or a plane: it took the veil of whatever sea it was over.)
    fogged *= 1.0 - (1.0 - smoothstep(6.0, 10.0, length(wp - uEye))) * smoothstep(uFogY + 1.5, uFogY + 2.5, wp.y);
#endif
    // (Nor so thick by night on land once seen: its brown over moonlit grass split an island in two along the light's edge.)
    fogged *= 1.0 - 0.6 * night * seen * (1.0 - water);
    // (2026-12-15, Derek: the far wonder fading into its silhouette "reminds me of dune", the near one's lines and
    // colours "break immersion".) A wonder's piece standing in whole cloud (nothing has seen it, no light or lamp on
    // it) is drawn as its silhouette: one warm shade of the bank, deeper the nearer it stands, with only a breath of
    // its own light and shade for form, and no ink. Its own colours and lines come through only as she sails in close
    // (from SIL_CLOSE to SIL_CLOSE + 30 columns), and wholly once its water is seen or lit.
    float silK = 0.0;
    vec3 silC = mc;
#ifdef PERSP
    {
      float dW = length(wp.xz - uEye.xz);
      // (World 24: the last ring wholly so, its far side as its near one, or its inner ring stood in colours over a grey wall.)
      float ring = greatDeep(wp, uEye.xz);
      silK = clamp(wonder * (ring >= 0.0 ? 12.0 : 2.0), 0.0, 1.0) * (1.0 - lit) * (1.0 - seen) * (1.0 - lampSeen) * smoothstep(SIL_CLOSE, SIL_CLOSE + 30.0, dW);
      float form = clamp(dot(g, LUM) / max(dot(mc, LUM), 1e-3), 0.5, 1.3);
      if (uSkyOn > 0.5) silC = mix(mix(skyMid(), puffShade(), 0.5) * mix(0.72, 0.95, smoothstep(40.0, 420.0, dW)) * mix(1.0, form, 0.12), mc, night);
      else silC = mc * mix(0.74, 0.9, smoothstep(40.0, 260.0, dW)) * mix(1.0, form, 0.06);
      // (World 24) The last ring is read in depth: its near wall deep, its far one pale, more of its form in each.
      if (ring >= 0.0) silC *= mix(mix(0.74, 1.1, ring) * mix(1.0, form, 0.42), 1.0, night * 0.6);
      // (Look 09) Its foot goes into the haze on the water: a far city on pillars too thin to be drawn hung there with a ruled underside.
      silC = mix(silC, uSkyOn > 0.5 ? mix(skyLow(), mc, night) : mc, 0.85 * smoothstep(90.0, 190.0, dW) * (1.0 - smoothstep(6.0, 30.0, wp.y - uFogY)));
    }
#endif
    // (By night open water is moonlit: lighter and bluer than the night's cloud.)
    g += night * water * (1.0 - seaK) * (1.0 - fogged) * (g * 0.35 + vec3(0.02, 0.04, 0.09));
    // The light's rim: the mist just past its edge is lit warm, strongest at the edge and gone within a
    // few columns. By day a faint warm wash; by night the lamp yellow of a house window, thinned, the one
    // warm thing in a dark world.
    // (Read outside the border from its distance, so the clear land inside is never tinted.)
    // (Only at night, as firelight on the bank's near edge: by day the mist is grey through and through.)
    float rim = (1.0 - smoothstep(0.2, 2.6, gMistEdge)) * smoothstep(-0.3, 0.3, gMistEdge) * low;
    vec3 lampNight = uLampCol * vec3(0.8, 0.74, 0.62);
    under = mix(under, lampNight, rim * rim * 0.32 * night);
    // Explored land under the veil: its own colours, muted.
    // Explored land under the veil: its own colours, muted, so it never reads as the player's own (art-3 fix 15).
    g = mix(g, vec3(dot(g, LUM)), 0.28 * (1.0 - water) * smoothstep(0.0, 0.25, fogged) * (1.0 - lit));
    // In snow (art-3 fix 7) a soft blue shadow lies at the bank's foot on the player's side, so white land and
    // pale cloud do not run together.
    float foot = smoothstep(-1.5, -0.3, gMistEdge) * (1.0 - smoothstep(-0.3, 0.5, gMistEdge)) * low;
    g *= mix(vec3(1.0), vec3(0.88, 0.91, 0.99), foot * uMistSnow * (1.0 - night));
    g = mix(g, under, fogged);
    g = mix(g, silC, silK);
#ifdef PERSP
    // By day from the water there is a sky over the mist, as dusk and night have (art-2 fix 2): at 60% at the
    // top, grading down into the cloud at the horizon.
    // (Sea 03e: a warm cream, the cloud's own sunlit top. The day's pale blue laid over an amber bank was lilac.)
    {
      float day = (1.0 - night) * (1.0 - dusk);
      vec3 skyDay = mix(vec3(1.0, 0.95, 0.86), vec3(0.8, 0.92, 1.1), uMistStorm.w) * uTint + uLift;
      g = mix(g, mix(mc, skyDay, 0.6), bg * smoothstep(0.0, 0.03, upM) * smoothstep(-0.02, 0.3, upM) * day * (1.0 - step(OWN_LIGHT, glow)));
    }
#endif
#ifdef PERSP
    if (uSkyOn > 0.5) {
      float day = (1.0 - night) * (1.0 - uMistStorm.w);
      if (bg > 0.5 && upM > -0.02) g = mix(g, daySky(normalize(rayM), 1.0 / max(uFocal * uPR, 1.0), vUv, 1.0 / uOut), day * smoothstep(-0.02, 0.0, upM) * (1.0 - step(OWN_LIGHT, glow)));
      // The far land and sea go into the sky's own foot.
      else if (bg < 0.5) g = mix(g, skyLow(), day * 0.55 * smoothstep(90.0, 520.0, skyAway(wp)) * (1.0 - step(OWN_LIGHT, glow)));
    }
#endif
    // Outlines: faint pencil over seen ground, none in the unknown (fading a little ahead of the colour,
    // so nothing stands in ink on ground already gone to pencil).
    e *= mix(1.0, 0.75 * seen, pow(fogged, 0.6));
    e *= 1.0 - silK;
    mistGrain = fogged;
    claimSeen = seen;
    claimLit = lit;
    }
#ifndef PERSP
    // (Home 36) Her land and the dark beyond it (../claim.ts). (A coin flying to the count is over it all.)
    if (bg < 0.5 && glow < OWN_LIGHT) g = claimLook(g, wp.xz, 1.0 - water, claimSeen, claimLit, night);
#else
    // (... and from an eye whose lens narrows into that view, by as much: it comes to it without a step.)
    if (uFlat > 0.0 && bg < 0.5 && glow < OWN_LIGHT) g = mix(g, claimLook(g, wp.xz, 1.0 - water, claimSeen, claimLit, night), uFlat);
#endif
  }
#endif
#ifdef LIGHT_MIST
  // (Look 12) The ring of light itself, on whatever lies under it: the water, a wall, a hill, the cloud.
  if (uRing.w > 0.0 && (bg < 0.5 || upM < 0.0)) {
    g = ringOn(wpM.xz, n2(wpM.xz * 0.045 + uTime * 0.2), ringWarm(wpM.xz, g));
  }
#endif
  float dens = mix(1.0, 0.8 + 0.2 * pen.w, steady);
  dens *= 1.0 - 0.55 * clamp(mist, 0.0, 1.0);
  // Seasons: a small light glowing is not swallowed by its own outline.
  if (uFestive > 0.0) dens *= 1.0 - glow * uFestive * 0.6;
  g = mix(g, uInk, clamp(e * 1.15, 0.0, 1.0) * dens);

  // Paper grain, after everything: per-pixel tooth, short fibres, soft mottling, the odd fleck.
#ifdef PAGE_LOOK
  float speck = 0.0, fibre = 0.0, fleck = 0.0;
  if (FINE > 0.0) {
    speck = (h1(floor(fc)) - 0.5) * FINE;
    fibre = (n2(vec2(fc.x * 0.08 + fc.y * 0.03, fc.y * 0.9 - fc.x * 0.25)) - 0.5) * FINE;
    fleck = step(0.9965, h1(floor(fc * 0.5) + 3.1)) * FINE;
  }
#else
  float speck = h1(floor(fc)) - 0.5;
  float fibre = n2(vec2(fc.x * 0.08 + fc.y * 0.03, fc.y * 0.9 - fc.x * 0.25)) - 0.5;
  float fleck = step(0.9965, h1(floor(fc * 0.5) + 3.1));
#endif
  // (In the mist the paper's mottling is the world's: it slides with the ground as the view pans.)
#ifdef MIST_LOW
  vec2 mottles = (texture(tMottle, vUv).rg - 0.5) * 1.6;
  float mott = mix(mottles.x, mottles.y, mistGrain);
#else
  float mott = mottleAt(fc);
#ifdef LIGHT_MIST
  mott = mix(mott, mottleAt(fw), mistGrain);
#endif
#endif
  float grain = speck * 0.05 + fibre * 0.04 + mott * 0.05 - fleck * 0.06;
  float page = 0.4 + 0.6 * dot(uTint, vec3(0.3333));     // darker paper shows less tooth
#ifdef LIGHT_MIST
  // (The mist takes the paper's tooth whatever is under it: no edge where the world's sea ends.)
  bg = max(bg, fogged);
#endif
  g += uPaperAmt * grain * mix(0.36, 1.0, bg) * page * (1.0 - glow);
  oColor = vec4(g, 1.0);
#endif
}
#endif
`;
