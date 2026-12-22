// The isles' gliders (Fighting 25), in the game's own manner: ribs of wood, canvas in stripes with a scalloped edge, the flyer lying
// under it. Its front along +Z, the wing's middle at the origin; about four across. And the parachute one comes down by. Owner: Fighting.

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { ball } from '@/parts/monuments/kit';
import { PALETTE } from '@/style/palette';
import { lying } from '../../../sea/life/sealife.meshes';
import { HUE } from '../../serpent/serpent.meshes';



const NONE = airborne(PATTERN.none);
const CREAM = '#f3e6cb', STRIPES = ['#c8553d', '#3f7f93'] as const;
const SKIN = '#e8b48f', COAT = '#5b6f9b', HAT = '#7a4b34';

/** A sheet seen from both sides. */
function sheet(b: MeshBuilder, p: readonly [Vec3, Vec3, Vec3, Vec3]): void {
  b.quad(p[0], p[1], p[2], p[3]);
  b.quad(p[3], p[2], p[1], p[0]);
}

export function gliderMesh(look: 0 | 1): MeshData {
  return cached(`isle-glider-${look}`, () => {
    const b = new MeshBuilder({ ink: 'isle-glider' });
    b.setPattern(NONE);
    // The wing: five panels a side, swept back and up a little at the tips, each panel's back edge drawn in between its ribs.
    const n = 5, span = 2.15;
    const lead = (u: number): Vec3 => [span * u, 0.12 + 0.34 * u * u, 0.62 - 0.72 * u * u];
    const trail = (u: number): Vec3 => [span * u * 0.98, 0.02 + 0.3 * u * u, -0.78 - 0.1 * u + 0.3 * u * u];
    for (const s of [1, -1]) {
      const m = (v: Vec3): Vec3 => [v[0] * s, v[1], v[2]];
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + 1) / n, um = (u0 + u1) / 2;
        const a = m(lead(u0)), c = m(lead(u1)), t0 = m(trail(u0)), t1 = m(trail(u1)), mid = m(trail(um));
        const inn: Vec3 = [mid[0], mid[1] + 0.03, mid[2] + 0.2];
        b.setInk('cloth').setColor(i % 2 === 0 ? STRIPES[look] : CREAM);
        const h: Vec3 = m(lead(um));
        if (s > 0) {
          sheet(b, [a, h, inn, t0]);
          sheet(b, [h, c, t1, inn]);
        } else {
          sheet(b, [t0, inn, h, a]);
          sheet(b, [inn, t1, c, h]);
        }
      }
      b.setInk('rib').setColor(PALETTE.wood);
      for (let i = 0; i < n; i++) tube(b, [m(lead(i / n)), m(lead((i + 1) / n))], 0.05, { seg: 5 });
      for (let i = 0; i <= n; i += 1) tube(b, [m(lead(i / n)), m(trail(i / n))], i === 0 ? 0.05 : 0.03, { seg: 5 });
      // Wires down to the bar he holds.
      tube(b, [m(lead(0.6)), [0.2 * s, -0.52, 0.32]], 0.016, { seg: 4 });
      tube(b, [m(trail(0.6)), [0.2 * s, -0.52, 0.32]], 0.016, { seg: 4 });
    }
    // Its keel, its tail.
    b.setInk('keel').setColor(PALETTE.wood);
    tube(b, [[0, 0.1, 0.95], [0, 0.06, -1.75]], 0.055, { seg: 6 });
    b.setInk('tail').setColor(STRIPES[look]);
    sheet(b, [[0, 0.08, -1.2], [0.55, 0.12, -1.85], [0, 0.06, -1.7], [0, 0.06, -1.69]]);
    sheet(b, [[0, 0.06, -1.69], [0, 0.06, -1.7], [-0.55, 0.12, -1.85], [0, 0.08, -1.2]]);
    b.setColor(CREAM);
    sheet(b, [[0, 0.08, -1.25], [0, 0.6, -1.85], [0, 0.55, -1.98], [0, 0.06, -1.74]]);
    // The flyer.
    b.setInk('bar').setColor(PALETTE.wood);
    tube(b, [[-0.34, -0.52, 0.32], [0.34, -0.52, 0.32]], 0.035, { seg: 5 });
    b.setInk('coat').setColor(COAT);
    tube(b, [[0, -0.3, 0.12], [0, -0.28, -0.5]], 0.15, { seg: 8 });
    for (const s of [1, -1]) {
      tube(b, [[0.11 * s, -0.3, 0.1], [0.24 * s, -0.5, 0.32]], 0.055, { seg: 5 });
      b.setColor(HAT);
      tube(b, [[0.07 * s, -0.28, -0.48], [0.1 * s, -0.24, -1.02]], 0.07, { seg: 6 });
      b.setColor(COAT);
    }
    b.setInk('head').setColor(SKIN);
    ball(b, 0, -0.24, 0.3, 0.14, 0.15, 10);
    b.setInk('cap').setColor(HAT);
    ball(b, 0, -0.17, 0.27, 0.155, 0.11, 10);
    return b.build();
  });
}

/** The flyer under a parachute: his feet at the origin, three high. */
export function chuteMesh(): MeshData {
  return cached('isle-chute', () => {
    const b = new MeshBuilder({ ink: 'isle-chute' });
    b.setPattern(NONE);
    const n = 10, R = 1.05, y0 = 2.1;
    const p = (i: number, r: number, y: number): Vec3 => [Math.cos((i / n) * Math.PI * 2) * r, y, Math.sin((i / n) * Math.PI * 2) * r];
    for (let i = 0; i < n; i++) {
      b.setInk('cloth').setColor(i % 2 ? CREAM : STRIPES[0]);
      const rows: [number, number][] = [[R, y0], [R * 0.9, y0 + 0.42], [R * 0.55, y0 + 0.75], [0.02, y0 + 0.88]];
      for (let k = 0; k + 1 < rows.length; k++) sheet(b, [p(i + 1, rows[k]![0], rows[k]![1]), p(i, rows[k]![0], rows[k]![1]), p(i, rows[k + 1]![0], rows[k + 1]![1]), p(i + 1, rows[k + 1]![0], rows[k + 1]![1])]);
      if (i % 2) continue;
      b.setInk('line').setColor(PALETTE.wood);
      tube(b, [p(i, R, y0), [0, 0.62, 0]], 0.014, { seg: 4 });
    }
    b.setInk('coat').setColor(COAT);
    tube(b, [[0, 0.24, 0], [0, 0.6, 0]], 0.13, { seg: 8 });
    b.setColor(HAT);
    for (const s of [1, -1]) tube(b, [[0.07 * s, 0.26, 0], [0.09 * s, 0, 0.03]], 0.06, { seg: 6 });
    b.setInk('head').setColor(SKIN);
    ball(b, 0, 0.74, 0, 0.13, 0.14, 10);
    b.setInk('cap').setColor(HAT);
    ball(b, 0, 0.81, -0.01, 0.14, 0.09, 10);
    return b.build();
  });
}

/** A glider's shadow on the water, its front along +Z. */
export function gliderShade(): MeshData {
  return cached('isle-glider-shade', () => {
    const b = new MeshBuilder({ ink: 'serpent-shadow' });
    b.setColor(HUE.shade).setPattern(MIST).setInk('shadow');
    lying(b, [[0, 0.65], [1.1, 0.42], [2.1, -0.1], [2.05, -0.5], [1.1, -0.62], [0.12, -0.75], [0.1, -1.2], [0.5, -1.8], [-0.5, -1.8], [-0.1, -1.2], [-0.12, -0.75], [-1.1, -0.62], [-2.05, -0.5], [-2.1, -0.1], [-1.1, 0.42]]);
    return b.build();
  });
}

/** Foam round an isle that lies in the sea: a ragged white band, 1 across from its middle to its inner edge. */
export function surfMesh(): MeshData {
  return cached('isle-surf', () => {
    const b = new MeshBuilder({ ink: 'serpent-chevron' });
    b.setPattern(NONE).setColor(PALETTE.foam).setInk('surf');
    const n = 44, up: Vec3 = [0, 1, 0];
    const at = (i: number, r: number): Vec3 => [Math.sin((i / n) * Math.PI * 2) * r, 0, Math.cos((i / n) * Math.PI * 2) * r];
    const out = (i: number): number => 1.1 + 0.05 * Math.sin((i % n) * 2.4) + 0.045 * Math.sin((i % n) * 5.1);
    for (let i = 0; i < n; i++) b.quad(at(i, 0.9), at(i, out(i)), at(i + 1, out(i + 1)), at(i + 1, 0.9), { normals: [up, up, up, up] });
    return b.build();
  });
}
