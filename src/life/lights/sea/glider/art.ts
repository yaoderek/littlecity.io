// The glider as it is drawn (Fighting 41): of the Floating Isles' family (../../fighting/wonder-fights/floating-isles), finer:
// a cambered wing of canvas on eight ribs a side, red bands, her pennant's blue at the tips, a flyer with a long scarf.
// Its front along +Z, the wing's middle at the origin; about four across. Owner: Fighting.

import type { Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { ball } from '@/parts/monuments/kit';
import { PALETTE } from '@/style/palette';

const NONE = airborne(PATTERN.none);
const CREAM = '#f7ecd2', RED = '#d2553f', BLUE = '#4e86ab', GOLD = '#e9b95a', SKIN = '#e8b48f', COAT = '#5b6f9b', HAT = '#7a4b34', IRON = '#4b4550';
const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** A sheet seen from both sides. */
function sheet(b: MeshBuilder, p: readonly [Vec3, Vec3, Vec3, Vec3], flip: boolean): void {
  if (!flip) b.quad(p[0], p[1], p[2], p[3]);
  b.quad(p[3], p[2], p[1], p[0]);
  if (flip) b.quad(p[0], p[1], p[2], p[3]);
}

const RIBS = 8, SPAN = 2.2, ROWS = 3;
/** The wing's edges at `u`: 0 its middle, 1 its tip. */
const lead = (u: number): Vec3 => [SPAN * u, 0.14 + 0.5 * u - 0.24 * u * u, 0.66 - 0.18 * u - 0.72 * u * u * u];
const trail = (u: number): Vec3 => [SPAN * u * 0.985, 0.03 + 0.46 * u - 0.22 * u * u, -0.86 + 0.2 * u * u + 0.12 * Math.sin(u * 5)];
/** A point of the canvas: along the wing, and from its front edge (0) to its back (1), full of air. */
const canvas = (u: number, v: number, sag = 0): Vec3 => {
  const p = mix(lead(u), trail(u), v), full = Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.8) * (0.2 - 0.09 * u);
  return [p[0], p[1] + full + sag * 0.05 * Math.sin(v * Math.PI), p[2] + sag * 0.17 * v];
};
/** Its bands from the middle out. */
const BANDS = [CREAM, CREAM, RED, CREAM, CREAM, RED, CREAM, BLUE];

export function herGliderMesh(): MeshData {
  return cached('her-glider', () => {
    const b = new MeshBuilder({ ink: 'her-glider' });
    b.setPattern(NONE);
    for (const s of [1, -1]) {
      const m = (v: Vec3): Vec3 => [v[0] * s, v[1], v[2]];
      for (let i = 0; i < RIBS; i++) {
        const u0 = i / RIBS, u1 = (i + 1) / RIBS, um = (u0 + u1) / 2;
        // (Lit from within, a paper lantern: by night it is seen.)
        b.setInk('cloth').setColor(BANDS[i]!).setPattern(airborne(PATTERN.glow));
        // (Between two ribs its back edge is drawn in: a scallop.)
        for (let r = 0; r < ROWS; r++) {
          const v0 = r / ROWS, v1 = (r + 1) / ROWS;
          sheet(b, [m(canvas(u0, v0)), m(canvas(um, v0, 1)), m(canvas(um, v1, 1)), m(canvas(u0, v1))], s < 0);
          sheet(b, [m(canvas(um, v0, 1)), m(canvas(u1, v0)), m(canvas(u1, v1)), m(canvas(um, v1, 1))], s < 0);
        }
      }
      b.setPattern(NONE).setInk('rib').setColor(PALETTE.wood);
      tube(b, Array.from({ length: RIBS + 1 }, (_, i) => m(lead(i / RIBS))), 0.045, { seg: 6 });
      for (let i = 1; i <= RIBS; i++) tube(b, [0, 0.33, 0.66, 1].map((v) => { const p = canvas(i / RIBS, v); return m([p[0], p[1] - 0.012, p[2]]); }), i % 2 ? 0.014 : 0.022, { seg: 4 });
      // A gilt knob at the tip, wires down to the bar.
      b.setInk('knob').setColor(GOLD);
      const tip = m(lead(1));
      ball(b, tip[0], tip[1], tip[2], 0.055, 0.055, 8);
      b.setInk('wire').setColor(PALETTE.wood);
      for (const [u, v] of [[0.5, 0.05], [0.5, 0.8], [0.88, 0.1]] as const) tube(b, [m(canvas(u, v)), [0.26 * s, -0.56, 0.3]], 0.01, { seg: 4 });
      tube(b, [m([0.03, 0.12, 0.3]), [0.26 * s, -0.56, 0.3]], 0.026, { seg: 5 });
    }
    // Its keel, and a swallow's tail with a fin.
    b.setInk('keel').setColor(PALETTE.wood);
    tube(b, [[0, 0.13, 1.02], [0, 0.1, 0], [0, 0.07, -1.95]], 0.05, { seg: 6 });
    b.setInk('knob').setColor(GOLD);
    ball(b, 0, 0.13, 1.05, 0.075, 0.075, 8);
    for (const s of [1, -1]) {
      b.setInk('tail').setColor(RED);
      sheet(b, [[0, 0.09, -1.32], [0.24 * s, 0.12, -1.7], [0.52 * s, 0.17, -2.14], [0.22 * s, 0.11, -1.99]], s < 0);
      sheet(b, [[0, 0.09, -1.32], [0.22 * s, 0.11, -1.99], [0, 0.08, -1.92], [0, 0.08, -1.9]], s < 0);
    }
    b.setColor(CREAM);
    sheet(b, [[0, 0.09, -1.4], [0, 0.5, -1.9], [0, 0.52, -2.12], [0, 0.08, -1.92]], false);
    // The flyer, lying in the straps, both hands on the bar.
    b.setInk('bar').setColor(PALETTE.wood);
    tube(b, [[-0.4, -0.56, 0.3], [0.4, -0.56, 0.3]], 0.03, { seg: 6 });
    b.setInk('coat').setColor(COAT);
    tube(b, [[0, -0.31, 0.16], [0, -0.27, -0.12], [0, -0.28, -0.5]], 0.15, { seg: 9 });
    for (const s of [1, -1]) {
      b.setInk('coat').setColor(COAT);
      tube(b, [[0.12 * s, -0.31, 0.12], [0.24 * s, -0.43, 0.14], [0.25 * s, -0.55, 0.29]], 0.05, { seg: 6 });
      b.setInk('head').setColor(SKIN);
      ball(b, 0.25 * s, -0.56, 0.3, 0.05, 0.05, 7);
      b.setInk('boot').setColor(HAT);
      tube(b, [[0.07 * s, -0.28, -0.46], [0.09 * s, -0.25, -0.86]], 0.068, { seg: 6 });
      tube(b, [[0.09 * s, -0.25, -0.86], [0.1 * s, -0.3, -1.06]], 0.062, { seg: 6 });
      b.setInk('strap');
      tube(b, [[0.1 * s, -0.2, -0.3], [0.02 * s, 0.09, -0.3]], 0.014, { seg: 4 });
    }
    b.setInk('head').setColor(SKIN);
    ball(b, 0, -0.23, 0.32, 0.135, 0.14, 11);
    b.setInk('cap').setColor(HAT);
    ball(b, 0, -0.175, 0.285, 0.15, 0.115, 11);
    b.setInk('scarf').setColor(RED);
    ball(b, 0, -0.29, 0.21, 0.13, 0.065, 9);
    return b.build();
  });
}

/** One link of the flyer's scarf, 1 long from the origin back along -Z. */
export function scarfMesh(): MeshData {
  return cached('her-glider-scarf', () => {
    const b = new MeshBuilder({ ink: 'her-glider' });
    b.setPattern(NONE).setInk('scarf').setColor(RED);
    sheet(b, [[-0.5, 0, 0], [0.5, 0, 0], [0.5, 0, -1], [-0.5, 0, -1]], true);
    return b.build();
  });
}

/** A bomb, nose to +Z, about half a column long. */
export function bombMesh(): MeshData {
  return cached('her-glider-bomb', () => {
    const b = new MeshBuilder({ ink: 'her-glider' });
    b.setPattern(NONE).setInk('bomb').setColor(IRON);
    ball(b, 0, 0, 0.02, 0.15, 0.15, 12);
    b.setInk('band').setColor(RED);
    tube(b, [[0, 0, -0.1], [0, 0, -0.17]], 0.115, { seg: 10 });
    b.setInk('fin').setColor(GOLD);
    tube(b, [[0, 0, -0.17], [0, 0, -0.3]], 0.03, { seg: 5 });
    sheet(b, [[-0.13, 0, -0.18], [0.13, 0, -0.18], [0.13, 0, -0.34], [-0.13, 0, -0.34]], false);
    sheet(b, [[0, -0.13, -0.18], [0, 0.13, -0.18], [0, 0.13, -0.34], [0, -0.13, -0.34]], false);
    return b.build();
  });
}

const flat = (mesh: MeshData): MeshData => {
  for (let i = 0; i < mesh.normal.length; i += 3) mesh.normal.set([0, 1, 0], i);
  return mesh;
};

/** A thread of rising air, 1 high: a thin line that waves as it climbs and curls over at its top. Flat, its face to +Z: turned to the eye. */
export function streakMesh(look: 0 | 1 | 2): MeshData {
  return cached(`warm-air-${look}`, () => {
    const b = new MeshBuilder({ ink: 'warm-air' });
    b.setPattern(MIST).setInk('air').setColor('#fff6de');
    const way = look === 1 ? -1 : 1, pts: Vec3[] = [];
    for (let i = 0; i <= 9; i++) pts.push([way * 0.05 * Math.sin((i / 9) * (3.6 + look)), (i / 9) * 0.8, 0]);
    // (The curl.)
    const [x0, y0] = pts.at(-1)!;
    for (let i = 1; i <= 7; i++) {
      const a = (i / 7) * Math.PI * 1.35, r = 0.085 * (1 - i * 0.07);
      pts.push([x0 + way * (r - Math.cos(a) * r), y0 + Math.sin(a) * r * 1.3, 0]);
    }
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const w = (k: number): number => 0.022 * Math.sin(Math.PI * Math.min(1, 0.08 + (k / n) * 0.98)) ** 0.6;
      const [p, q] = [pts[i]!, pts[i + 1]!], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      const at = (v: Vec3, s: number): Vec3 => [v[0] + nx * s, v[1] + ny * s, 0];
      sheet(b, [at(p, -w(i)), at(p, w(i)), at(q, w(i + 1)), at(q, -w(i + 1))], false);
    }
    return b.build();
  });
}

/** Where a bomb would come down: a dashed ring 1 in radius and a dot, lying flat, red on a pale edge. */
export function markMesh(): MeshData {
  return cached('glider-mark', () => {
    const b = new MeshBuilder({ ink: 'glider-mark' });
    b.setPattern(airborne(PATTERN.glow)).setInk('mark');
    const n = 48, at = (i: number, r: number, y: number): Vec3 => [Math.sin((i / n) * Math.PI * 2) * r, y, Math.cos((i / n) * Math.PI * 2) * r];
    const band = (r0: number, r1: number, y: number, on: (i: number) => boolean): void => {
      for (let i = 0; i < n; i++) if (on(i)) b.quad(at(i, r0, y), at(i, r1, y), at(i + 1, r1, y), at(i + 1, r0, y));
    };
    const dash = (i: number): boolean => i % 6 < 4;
    b.setColor('#fff4dc');
    band(0.8, 1.06, 0, dash);
    band(0.0, 0.2, 0, () => true);
    b.setColor('#e0492f');
    band(0.86, 1, 0.02, dash);
    band(0.0, 0.14, 0.02, () => true);
    return flat(b.build());
  });
}
