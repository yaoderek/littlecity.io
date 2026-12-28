// The whirlpools on the maps (Look 12b; Derek, 2026-12-28: "also show the whirlpool on the map"). Owner: Look. Empire only.
//
// Painted by the map itself (./worldmap-pass.ts), as part of its sea and under every mark, name and ship: so the helm's small
// chart, its world map and home's map all show the one drawing. A little spiral of foam and teal round a dark eye, at its true
// place and its true size (never smaller than LEAST), with no line round it. The cloud and the haze are open over one she has
// found. It turns as slowly as the map is painted anyway: nothing is drawn again for it.
//
// Told by the whirlpools' own show (src/life/lights/sea/hostile/whirlpool/on-map.ts); nothing told, nothing drawn.

import { Vector4 } from 'three';
import { WHIRL } from './whirl';

/** How many the map takes, the least reach one is drawn at (CSS pixels), and how fast it turns (radians a second). */
export const MAP_WHIRLS = { most: 4, least: 9, turn: 0.09 } as const;

/** x, z the middle, the reach (columns), and 1 where there is one: the map's uniform itself. */
export const mapWhirls: readonly Vector4[] = Array.from({ length: MAP_WHIRLS.most }, () => new Vector4());

export function tellMapWhirls(list: readonly { x: number; z: number; r: number }[]): void {
  mapWhirls.forEach((v, i) => {
    const p = list[i];
    if (p) v.set(p.x, p.z, p.r, 1);
    else v.set(0, 0, 0, 0);
  });
}

/** Its reach as drawn where a column is `k` CSS pixels. */
export const mapWhirlReach = (r: number, k: number): number => Math.max(r, MAP_WHIRLS.least / Math.max(k, 1e-6));

/** In the map's paper colours (before its grade, so the night takes it as it takes the sea). `px`: columns a CSS pixel; `open`: how far the mist is off it. */
export const MAP_WHIRL = /* glsl */ `
uniform vec4 uWhirls[${MAP_WHIRLS.most}];
vec3 mapWhirl(vec3 sea, vec2 p, float px, inout float open){
  for (int i = 0; i < ${MAP_WHIRLS.most}; i++) {
    vec4 w = uWhirls[i];
    if (w.w < 0.5) continue;
    float r = max(w.z, ${MAP_WHIRLS.least.toFixed(1)} * px);
    vec2 v = p - w.xy;
    float d = length(v), e = d / r;
    if (e > 1.6) continue;
    // One path of the water, as the sea's own drawing winds it (./shaders/whirl.ts).
    float psi = atan(v.y, v.x) - ${WHIRL.wind.toFixed(1)} * log(max(e, 0.04)) + uMistTime * ${MAP_WHIRLS.turn.toFixed(3)};
    float aa = 0.6 * px / r, q = psi * 5.0 / 6.2831853, id = mod(floor(q), 5.0), h = h1(vec2(id, 7.0 + float(i)));
    float at = fract(q) - 0.5, g = min(1.2 * px / max(d, px) * 5.0 / 6.2831853 * 2.5, 0.5);
    open = max(open, 1.0 - smoothstep(1.2, 1.5, e + 0.06 * sin(psi * 3.0)));
    // The teal: strands between the foam's, run together nearer in.
    float strand = 0.62 * smoothstep(1.2 - 0.18 * h, 0.62, e);
    sea = mix(sea, vec3(0.36, 0.72, 0.72), smoothstep(-g, g, strand - abs(abs(at) - 0.5)) * step(0.01, strand));
    float deep = e + 0.05 * sin(psi * 5.0 + 1.0);
    sea = mix(sea, vec3(0.2, 0.5, 0.63), 1.0 - smoothstep(0.56 - aa, 0.56 + aa, deep));
    // The foam: five arms, each its own length, thinning to nothing outside and into the eye.
    float arm = (0.12 + 0.1 * h) * smoothstep(1.42 - 0.3 * h, 0.8, e) * smoothstep(0.14, 0.42, e);
    float foam = smoothstep(-g, g, arm - abs(at)) * min(1.0, arm / max(g, 1e-3) * 2.0);
    // (Its pen line, where there is room for one.)
    float line = (1.0 - smoothstep(0.0, 0.9 * g + 0.02, abs(at - arm - 0.02))) * smoothstep(0.03, 0.1, arm) * smoothstep(16.0, 26.0, r / px);
    sea = mix(sea, vec3(0.13, 0.33, 0.47), 0.6 * line * (1.0 - foam));
    sea = mix(sea, vec3(0.97, 0.99, 0.97), foam);
    sea = mix(sea, vec3(0.09, 0.24, 0.38), 1.0 - smoothstep(0.24 - aa, 0.24 + aa, deep));
  }
  return sea;
}
`;
