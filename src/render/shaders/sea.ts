// Empire's open sea in the surface shader (src/render/sea; design section 9.5). Everything here is
// compiled only into the SEA twins of the page's materials, which are made the first time a view's
// sea is opened: Free build never compiles a line of it, and its own shaders are not changed by a
// token once the preprocessor has run (every hook in surface.ts is inside `#ifdef SEA`).
//
// What the twins do differently:
//
//   one drawing per region   every region's meshes are kept in its own space (its corner at 0) and
//                            drawn at `uOffset`, so patterns, hatching and the grounding picture stay
//                            put on it when the focus moves and render space shifts under it
//   the slab                 its sides wash away as the sea opens (uReveal), and are gone after
//   the water                one sheet from region to region: its marks repeat every five regions
//                            of the sea (so they are continuous across every region and do not jump
//                            when the focus moves), a shade deeper along the channels with the
//                            traders' lanes pencilled down them, mist over what is not inked, ink
//                            strokes on the swell near the eye, and the chart washed over it all when
//                            the view draws far back

import { CHART_COLS, CHART_MARGIN } from '../sea/chart-space';

/** Declarations and helpers for the vertex stage. */
export const SEA_VERTEX = /* glsl */ `
#ifdef SEA
uniform vec4 uOffset;     // xyz: this drawing's region corner in render space (0: the focus); w: it shows once the sea has run this far (−1: the open sea itself)
uniform vec4 uWindMap;    // the wind texture this drawing reads: its corner (x, z) and 1 / its size
uniform vec4 uSlabInk;    // the slab's three ink ids, and its corner radius
uniform vec4 uReveal;     // x: how much of the slab's sides is left (1 to 0), y: how far the sea has run out past the slab's edge, z: the sea's level
out float vFront;         // columns behind the front of the water running out (the open sea while it is revealed)
float seaHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float seaNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(seaHash(i), seaHash(i + vec2(1.0, 0.0)), f.x), mix(seaHash(i + vec2(0.0, 1.0)), seaHash(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
`;

/**
 * In the vertex stage's main, after the slot's matrix: the slab washing away, the open sea running out
 * from it, and a region that waits for the sea to reach it. `p` is the point in its own region.
 */
export const SEA_VERTEX_MAIN = /* glsl */ `
#ifdef SEA
  vFront = 1e4;
  {
    float id0 = ink.x;
    bool slab = abs(id0 - uSlabInk.x) < 0.5 || abs(id0 - uSlabInk.y) < 0.5 || abs(id0 - uSlabInk.z) < 0.5;
    if (slab) {
      // (Only the focus has a lip to wash away: another region's slab is never drawn.)
      if (uReveal.x <= 0.0 || uOffset.w >= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      // The sides shrink up to the waterline as the sea comes in over them.
      p.y = mix(uReveal.z, p.y, uReveal.x);
    }
    // The water as the sea first opens: the open sea, and a region's own water, are drawn only as far as
    // the front of the water running out; past it every point is drawn back onto the front, a wandering
    // line like the edge of a wash.
    float patv = color.a * 255.0;
    if (patv > 127.5) patv -= 128.0;
    bool wet = (abs(patv - 11.0) < 0.5 || abs(patv - 40.0) < 0.5) && n.y > 0.9;
    if (uReveal.y < 1e5 && (uOffset.w < -0.5 || (uOffset.w >= 0.0 && wet))) {
      vec2 q = p.xz + (uOffset.w >= 0.0 ? uOffset.xz : vec2(0.0));
      float r = uSlabInk.w;
      vec2 c = clamp(q, vec2(r), vec2(48.0 - r));
      vec2 away = q - c;
      vec2 fromMid = q - vec2(24.0);
      // The slab's rounded square at first, rounding out into a wide pool as the water runs on.
      float round = smoothstep(0.0, 60.0, uReveal.y);
      float d = mix(length(away) - r, length(fromMid) - 24.0, round);
      vec2 grad = normalize(mix(normalize(away + 1e-6), normalize(fromMid + 1e-6), round));
      float ang = atan(fromMid.y, fromMid.x + 1e-4);
      float front = uReveal.y + (seaNoise(vec2(ang * 2.6, 3.0)) - 0.5) * min(16.0, uReveal.y * 0.4) + (seaNoise(vec2(ang * 9.0, 7.0)) - 0.5) * min(3.0, uReveal.y * 0.12);
      vFront = max(front - d, 0.0);
      if (d > front) p.xz -= grad * (d - max(front, 0.0));
    } else if (uOffset.w > uReveal.y) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
  }
#endif
`;

/** Declarations and the water for the fragment stage (after NOISE, COLOR, grounding and fade are defined). */
export const SEA_FRAGMENT = /* glsl */ `
#ifdef SEA
uniform vec4 uOffset;
uniform vec4 uSea4;       // xy: the render-space corner of region 0; zw: the focus region's corner on the sea, modulo 240
uniform float uChart;     // 0 the sea, to 1 the chart over it
uniform sampler2D tChart; // the chart (sRGB): the whole sea and a margin round it (sea/chart.ts CHART_MARGIN)
uniform sampler2D tNames; // the chart's names: r, g the near names' ink and halo; b, a the far names'
uniform float uFar;       // 0 the near names, to 1 the far ones (the view drawn right back)
uniform sampler2D tInked; // the known sea, with a ragged edge (sea/chart.ts inkedMask): 1 inked, 0 mist
uniform vec3 uMist;       // the mist's colour (linear): the paper's
in float vFront;
uniform vec4 uReveal;
uniform vec4 uSlabInk;
uniform float uIdSalt;    // added to the ink ids of this drawing's land and buildings (not its water), so the pen draws between neighbouring regions
bool seaPaper = false;    // this fragment is the chart's paper: no ink id of its own
bool seaWet = false;      // this fragment is the sea's surface: its ink id is the sea's everywhere

// Turned lattices for the water's blooms and mist, so nothing of them lines up with the columns.
const mat2 SEA_ROT_A = mat2(0.8, -0.6, 0.6, 0.8);
const mat2 SEA_ROT_B = mat2(0.28, 0.96, -0.96, 0.28);
const mat2 SEA_ROT_C = mat2(-0.71, 0.70, -0.70, -0.71);
float seaChartOn(){ return uChart; }
/** Watercolour blooms at three sizes on the sea's own positions: 0 to 1, soft. */
float bloomAt(vec2 sea){
  vec2 t = vec2(uTime * 0.02, uTime * 0.011);
  return n2(SEA_ROT_A * sea * 0.022 + t) * 0.5 + n2(SEA_ROT_B * sea * 0.061 + 5.3 - t) * 0.32 + n2(SEA_ROT_C * sea * 0.17 + 2.1) * 0.18;
}

// Value noise that repeats every P cells of its lattice: the water's marks repeat every 240 columns of
// the sea, a whole number of regions, so they run on unbroken from region to region whichever region
// is the focus.
float h1p(vec2 i, float P){ return h1(mod(i, P)); }
float n2p(vec2 p, float P){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1p(i, P), h1p(i + vec2(1.0, 0.0), P), f.x), mix(h1p(i + vec2(0.0, 1.0), P), h1p(i + vec2(1.0, 1.0), P), f.x), f.y); }
// waveMarks (surface.ts) on the periodic lattice: C must divide 240.
float waveMarksP(vec2 p, vec2 r, float C, float j, float seed, float lenA, float lenB, float taper,
                 float wFreq, float wAmp, float wSpeed, float lifeSpeed, float keep, float w, float fw){
  vec2 id = mod(floor(p / C), 240.0 / C);
  vec2 cellAt = floor(p / C);
  float rr = h1(id + seed);
  if (rr < keep) return 0.0;
  vec2 d = p - (cellAt + 0.5) * C - (vec2(h1(id + seed + 1.7), h1(id + seed + 5.3)) - 0.5) * 2.0 * j;
  vec2 lp = vec2(dot(d, r), dot(d, vec2(-r.y, r.x)));
  float len = lenA + rr * lenB;
  float wav = sin(lp.x * wFreq + rr * 6.0 + uTime * wSpeed) * wAmp;
  float life = 0.5 + 0.5 * sin(uTime * lifeSpeed + rr * 40.0);
  return (1.0 - smoothstep(w - fw, w + fw, abs(lp.y - wav))) * smoothstep(len, len - taper, abs(lp.x)) * smoothstep(0.25, 0.7, life);
}

/** The water of the open sea at this fragment (pattern 11 or 40, a top): surface.ts's water, on the sea's own lattice. */
vec3 seaWater(vec3 n, int pat, inout float pen){
  seaWet = true;
  vec2 wxz = vW.xz + uOffset.xz + uSea4.zw;            // the sea position, modulo 240
  vec2 sea = vW.xz + uOffset.xz - uSea4.xy;            // the sea position
  float riv = 0.0;
  vec2 flow = vec2(1.0, 0.0);
  if (pat == 40) {
    vec3 raw = pow(max(vCol, vec3(0.0)), vec3(1.0 / 2.2));
    riv = clamp(raw.r, 0.0, 1.0);
    vec2 fd = raw.gb * 2.0 - 1.0;
    flow = length(fd) > 0.08 ? normalize(fd) : vec2(1.0, 0.0);
  }
  float inRiver = smoothstep(0.55, 0.95, riv);
  float fan = riv * (1.0 - inRiver);
  vec3 c = uSea;
  // Watercolour blooms: three sizes of soft patch, each on its own turned lattice, laid on the sea's own
  // positions (so they neither line up with columns or regions nor move when the focus does).
  float bloom = bloomAt(sea);
  c = mix(c, uSeaDeep, smoothstep(0.38, 0.86, bloom) * 0.42);
  c = mix(c, uShallow, smoothstep(0.62, 0.95, n2(SEA_ROT_B * sea * 0.06 + 11.0 - uTime * vec2(0.004, 0.0))) * 0.16);
  // The channels: the outer three columns of every region, deep water, a shade deeper, the edge wandering.
  vec2 rq = mod(wxz, 48.0);
  vec2 rd = min(rq, 48.0 - rq);
  float dch = min(rd.x, rd.y);
  // The channels: deeper toward the middle of each, over a breadth of some ten columns that wanders, so
  // a player senses deep water between the islands rather than sees a band.
  float chan = 1.0 - smoothstep(0.0, 11.0, dch + (n2(SEA_ROT_A * sea * 0.03) - 0.5) * 9.0);
  // (Fainter drawn back: from far off a deeper band round every region would draw the lattice.)
  c = mix(c, uSeaDeep, chan * chan * 0.2 * (1.0 - inRiver));
  c = mix(c, uSeaDeep * vec3(0.66, 0.9, 0.76), inRiver * 0.85);
  float sd = vEdge + (n2p(wxz * 2.3 + uTime * 0.05, 552.0) - 0.5) * 0.09;
  float sd2 = vEdge + (n2p(wxz * 0.8 + 4.0, 192.0) - 0.5) * 0.6 + (n2p(wxz * 3.1, 744.0) - 0.5) * 0.1;
  float fw2 = max(fwidth(sd2), 1e-4);
  float chartC = 1.0 - inRiver;
  c = mix(c, uShallow, (1.0 - smoothstep(1.3 - fw2, 1.3 + fw2, sd2)) * 0.3 * chartC);
  c = mix(c, uSeaDeep, (1.0 - smoothstep(0.5, 1.5, abs(sd2 - 1.3) / fw2)) * 0.55 * step(vEdge, 3.0) * chartC);
  c = mix(c, uShallow, (1.0 - smoothstep(0.0, mix(0.62, 0.2, inRiver), sd)) * 0.7);
  c = mix(c, uShallow, fan * 0.45 * (0.8 + 0.2 * n2p(wxz * 1.4, 336.0)));
  c *= uSeaKeep;
  vec2 r2 = normalize(uCamRight.xz);
  float fwq = fwidth(dot(wxz, vec2(-r2.y, r2.x))) * 1.2;
  float open = smoothstep(0.25, 0.5, sd) * (1.0 - inRiver);
  float near = fade(0.2) * open;
  if (near > 0.0) c = mix(c, uFoam, waveMarksP(wxz - uTime * 0.07, r2, 0.5, 0.1, 0.0, 0.11, 0.08, 0.05, 26.0, 0.014, 1.5, 0.7, 0.45, 0.011, fwq) * 0.85 * near);
  float far = (1.0 - fade(0.2)) * open;
  if (far > 0.0) c = mix(c, uFoam, waveMarksP(wxz - uTime * 0.155, r2, 2.0, 0.12, 31.0, 0.4, 0.4, 0.2, 5.5, 0.05, 0.9, 0.45, 0.34, max(0.03, 0.75 / PX), fwq) * 0.7 * far);
#ifdef PERSP
  // From the helm: the swell drawn in ink close by, short curved strokes that come and go, thinning
  // with distance (beyond about forty columns the foam marks carry it alone).
  {
    float dist = length(vW + uOffset.xyz - uZOrigin);
    float close = 1.0 - smoothstep(10.0, 42.0, dist);
    if (close > 0.0 && open > 0.0) {
      float ink = waveMarksP(wxz - uTime * vec2(0.11, 0.05), r2, 1.0, 0.25, 17.0, 0.22, 0.3, 0.12, 8.0, 0.035, 1.1, 0.5, 0.5, max(0.012, 0.9 / PX), fwq);
      pen = max(pen, ink * 0.55 * close * open);
    }
  }
#endif
  if (riv > 0.0) {
    float fwf = fwidth(dot(wxz, vec2(-flow.y, flow.x))) * 1.2;
    float wet = smoothstep(0.12, 0.3, sd) * riv;
    float fm = waveMarksP(wxz - flow * uTime * 0.22, flow, 0.5, 0.09, 53.0, 0.12, 0.12, 0.06, 14.0, 0.012, 1.1, 0.8, 0.4, 0.011, fwf) * fade(0.2)
             + waveMarksP(wxz - flow * uTime * 0.3, flow, 1.2, 0.14, 71.0, 0.32, 0.3, 0.14, 4.0, 0.03, 0.8, 0.5, 0.45, max(0.026, 0.8 / PX), fwf) * (1.0 - fade(0.2));
    c = mix(c, uFoam, clamp(fm, 0.0, 1.0) * 0.8 * wet);
    c = mix(c, uShallow, smoothstep(0.35, 0.75, sd) * inRiver * 0.16 * (0.6 + 0.4 * n2p(wxz * 0.9 - flow * uTime * 0.1, 216.0)));
  }
  float rw = max(0.024, 0.9 / PX);
  float ring1 = band(sd - 0.1 - 0.035 * sin(uTime * 1.1), rw);
  float ring2 = band(sd - 0.34 - 0.06 * sin(uTime * 1.1 + 1.4), 0.014) * step(0.42, n2p(wxz * 2.5 + uTime * 0.2, 600.0)) * fade(0.12) * (1.0 - inRiver);
  c = mix(c, uFoam, clamp(ring1 * 0.95 + ring2 * 0.7, 0.0, 1.0));
  // The traders' lanes: a dashed pencil line down the middle of each channel, seen from the builder's view.
#ifndef PERSP
  {
    float lane = 1.0 - smoothstep(0.0, max(0.05, 0.9 / PX), dch);
    float dash = step(0.6, fract((rd.x < rd.y ? wxz.y : wxz.x) / 3.0));
    pen = max(pen, lane * dash * 0.16 * fade(0.6) * (1.0 - inRiver));
  }
#endif
  if (uSeasonOn > 0.5) c = seasonWater(c, sd, riv, pat == 11 && vW.y > uSeaY + 0.05, pen);
  // (Nothing stands in a channel; there each region's grounding picture runs out at its own edge, and
  // the two would draw a band where they meet.)
  c *= mix(vec3(1.0), vec3(0.8, 0.84, 0.93), grounding(n) * uGround * smoothstep(0.15, 0.4, sd) * smoothstep(1.5, 2.6, dch));
  // Regions not inked lie under a bank of sea mist standing on the water: thin at its near edge (the
  // water still reads under it), thickening as it goes, in slow drifting banks, its edge clouded in pencil.
  {
    float unknown = 1.0 - texture(tInked, (sea + ${CHART_MARGIN}.0) / ${CHART_COLS}.0).r;
    float drift = n2(SEA_ROT_A * sea * 0.03 + vec2(uTime * 0.012, 0.0)) * 0.6 + n2(SEA_ROT_B * sea * 0.09 - vec2(0.0, uTime * 0.02)) * 0.4;
    float dens = smoothstep(0.08, 1.0, unknown + (drift - 0.5) * 0.35);
    c = mix(c, uMist * vec3(0.96, 0.975, 1.0), clamp(dens * (0.62 + 0.3 * drift), 0.0, 0.88));
    // The cloud's edge: a pencilled line of bumps where the mist begins.
    float bumps = 0.05 * abs(sin(dot(sea, vec2(0.21, 0.13)) + 2.0 * n2(sea * 0.05))) + 0.04 * abs(sin(dot(sea, vec2(-0.11, 0.27))));
    float e = unknown + (drift - 0.5) * 0.18 - bumps;
    float fwE = max(fwidth(e), 1e-4);
#ifndef PERSP
    pen = max(pen, (1.0 - smoothstep(0.6, 1.6, abs(e - 0.2) / fwE)) * 0.4 * (0.55 + 0.45 * n2(sea * 0.4)) * (1.0 - seaChartOn()));
#endif
  }
  // The water running out over the paper as the sea first opens: a dark wet line at its front, a
  // ruffle of foam just behind it.
  if (uReveal.y < 1e5 && uOffset.w != -0.25) {
    // Worked out here, not interpolated: the sea's big far triangles would smear it.
    vec2 q = vW.xz + (uOffset.w >= 0.0 ? uOffset.xz : vec2(0.0));
    float r = uSlabInk.w;
    vec2 away = q - clamp(q, vec2(r), vec2(48.0 - r));
    vec2 fromMid = q - vec2(24.0);
    float round = smoothstep(0.0, 60.0, uReveal.y);
    float d = mix(length(away) - r, length(fromMid) - 24.0, round);
    float ang = atan(fromMid.y, fromMid.x + 1e-4);
    float front = uReveal.y + (n2(vec2(ang * 2.6, 3.0)) - 0.5) * min(16.0, uReveal.y * 0.4) + (n2(vec2(ang * 9.0, 7.0)) - 0.5) * min(3.0, uReveal.y * 0.12);
    float f = front - d + (n2(sea * 0.7) - 0.5) * 0.25;
    if (f < 0.0) {
      // Not reached yet: still the paper.
      seaPaper = true;
      pen = 0.0;
      return uMist;
    }
    c = mix(c, uSeaDeep * vec3(0.78, 0.86, 0.95), 1.0 - smoothstep(0.15, 0.7, f));
    c = mix(c, uFoam, (1.0 - smoothstep(0.0, 0.6, abs(f - 1.2))) * 0.75 * (0.6 + 0.4 * n2(sea * 2.1 + uTime)));
    pen = max(pen, (1.0 - smoothstep(0.0, 0.3, f)) * 0.65);
  }
  // The chart: drawn back far enough, the sea is the sheet of paper it was, inked as a sea chart.
  if (uChart > 0.0) {
    vec2 cuv = (sea + ${CHART_MARGIN}.0) / ${CHART_COLS}.0;
    vec4 ch = texture(tChart, cuv);
    vec3 paperC = mix(uMist, toLinear(ch.rgb), ch.a);
    vec4 nm = texture(tNames, cuv);
    float ink = mix(nm.r, nm.b, uFar), halo = mix(nm.g, nm.a, uFar);
    paperC = mix(paperC, uMist, halo * 0.75);
    paperC = mix(paperC, uInk, ink);
    c = mix(c, paperC, uChart);
    pen *= 1.0 - uChart;
    seaPaper = uChart > 0.5;
  }
  return c;
}
#endif
`;
