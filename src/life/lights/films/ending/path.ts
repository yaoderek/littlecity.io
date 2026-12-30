// Where the ending's eye goes (Look 12): one line without a cut, from her own view up the tower, out behind the ring of light
// over the chart, down to the beach the game began on, and round to look back at the light from there. Pure.

import { headingOf } from '@/empire/voyage/sailing';
import { INNER, MID, spotOf, TOWER } from '@/life/lights/wonders/great-lighthouse.plan';
import type { EyePose } from '@/render/api';
import { END, through } from './beats';

const RAD = Math.PI / 180;
export interface Ground {
  x: number;
  z: number;
}

/** `her`: her ship as she lights it; `beach`: what the last of it turns round (the wreck on her own strand). */
export function eyePath(her: Ground, beach: Ground): (t: number, aspect: number) => EyePose {
  const from = spotOf(her.x, her.z), home = spotOf(beach.x, beach.z), D = home.r, h = home.bearing;
  // Round the tower to the side away from home, the way that is shorter.
  const turn = ((((h + 180 - from.bearing) % 360) + 540) % 360) - 180 || 180;
  const at = (bearing: number, r: number, y: number): [number, number, number] => [MID.x + Math.cos(bearing * RAD) * r, y, MID.z + Math.sin(bearing * RAD) * r];
  /** A point told from the beach: `out` toward the tower, `aside`, `y` up. */
  const by = (out: number, aside: number, y: number): [number, number, number] => {
    const c = Math.cos(h * RAD), s = Math.sin(h * RAD);
    return [beach.x - c * out - s * aside, y, beach.z - s * out + c * aside];
  };
  const L = TOWER.lamp, b = (k: number): number => from.bearing + turn * k;
  // (She lies in the lagoon, or in the drowned field with the inner wall before her: then the view climbs over that wall.)
  const over = from.r > INNER.in - 2, r0 = over ? from.r + 9 : Math.min(from.r + 5, INNER.in - 3);
  type Key = [t: number, eye: [number, number, number], at: [number, number, number], fov: number];
  const keys: Key[] = [
    [0, at(b(0), r0, 9), at(b(0), 4, L * 0.5), 62],
    [3.8, over ? at(b(0.14), Math.max(INNER.out + 4, from.r - 2), L * 0.86) : at(b(0.26), 33, L * 0.42), at(b(0.2), 0, L * 0.8), 60],
    [7.4, at(b(0.5), over ? 36 : 27, L * 1.16), at(b(0.6), 0, L), 54],
    [10.4, at(b(0.86), 21, L + 3), at(b(0.6), 0, L), 52],
    [13.2, at(b(1), 30, L + 12), at(h, 8, L - 5), 58],
    [16.2, at(h + 180, 34, L + 34), at(h, 62, 8), 62],
    [20, at(h, 40, L + 58), at(h, 190, 0), 60],
    [27, at(h, D * 0.5, L + 46), at(h, D * 0.5 + 165, 0), 60],
    [33.4, by(118, 10, L + 12), by(-14, 0, 2), 56],
    [38.4, by(40, 15, 21), by(-10, -1, 3), 52],
    [43, by(9, 15.5, 7.4), by(0.5, -1, 1.8), 52],
    [47.2, by(-11, 13, 8.2), by(14, 1, 5), 46],
    [END.length, by(-17, 10, 9.6), by(60, 7.6, 11), 28],
  ];
  const lines = keys.map(([t, e, a, fov]) => ({ t, v: [...e, ...a, fov] }));
  return (t, aspect) => {
    const [x, y, z, ax, ay, az, lens] = through(lines, t) as [number, number, number, number, number, number, number];
    const dx = ax - x, dy = ay - y, dz = az - z;
    let fov = lens;
    if (aspect < 1.25) fov = (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.min(1.6, 1.25 / Math.max(0.3, aspect))) * 360) / Math.PI;
    return { eye: [x, y, z], yaw: headingOf(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) / RAD, fov };
  };
}
