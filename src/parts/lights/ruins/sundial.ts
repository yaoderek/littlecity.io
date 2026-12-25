// The Giant's Sundial (Home 35): a stair of rose stone that climbs to nothing but a small domed lantern, its shadow the
// hand of a clock: a great curved scale sweeps up on each side of it, blue hours on white, over a paved face of the day. In
// ruin: the stair broken off in the air, one scale fallen in pieces, sand and grass over the hours.
// Frame and hand: ./kit.ts. Five squares across.

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { block, chance, column, flowers, ivy, look, moss, opening, RUIN_LOOK as R, sapling, weeds } from './kit';

const ROSE = '#eba98a', ROSE_DARK = '#d08a6d', CREAM = '#fff6e4', BLUE = '#3f6fb0', OLD_ROSE = '#c9a08c', OLD_ROSE_DARK = '#a98370', OLD_CREAM = '#d9d2bf';
/** The face's level; the stair: its foot and head (z), its top, half its width; the scales: middle's height, radii, half their depth. */
const T = 0.3, ZF = 2.0, ZB = -1.72, TOP = 4.5, HW = 0.36, STEPS = 22, CY = 2.42, RI = 1.86, RO = 2.1, DEEP = 0.42, CZ = -0.35;
const high = (z: number): number => T + ((ZF - z) / (ZF - ZB)) * (TOP - T);

function face(b: MeshBuilder, old: boolean): void {
  look(b, old ? R.oldShade : ROSE_DARK, PATTERN.stone, 'foot', () => b.lathe([[2.5, -1.2], [2.5, T - 0.08]], { segments: 48 }));
  look(b, old ? OLD_CREAM : CREAM, PATTERN.none, 'face', () => b.lathe([[2.5, T - 0.08], [2.57, T - 0.07], [2.57, T], [1.7, T]], { segments: 48 }));
  look(b, old ? '#c9bd9d' : '#f7dcb8', PATTERN.paving, 'face-in', () => b.lathe([[1.7, T], [0, T]], { segments: 48 }));
  look(b, old ? '#8fa0b4' : BLUE, PATTERN.none, 'face-ring', () => {
    b.lathe([[1.76, T + 0.004], [1.7, T + 0.004]], { segments: 48 });
    for (let i = 0; i < 24; i++) if (!old || chance(i, 5) > 0.35) b.at(compose(rotationY((i / 24) * TAU), translation(0, T + 0.005, 2.14)), () => {
      const w = i % 6 === 0 ? 0.075 : i % 2 ? 0.02 : 0.04, l = i % 2 ? 0.12 : 0.24;
      b.polygon([[-w, 0, l], [w, 0, l], [w * 0.6, 0, -l], [-w * 0.6, 0, -l]]);
    });
  });
}

/** One of the two scales, from its foot by the stair (0) up to its tip (1): stone behind, the white scale and its hours within. */
function scale(b: MeshBuilder, s: number, u0: number, u1: number, old: boolean): void {
  const n = Math.max(2, Math.round(18 * (u1 - u0))), A = (u: number): number => 0.2 + u * 1.32;
  const P = (u: number, r: number, z: number): Vec3 => [s * r * Math.sin(A(u)), CY - r * Math.cos(A(u)), CZ + z];
  const q = (a: Vec3, c: Vec3, d: Vec3, e: Vec3): void => void (s > 0 ? b.quad(a, c, d, e) : b.quad(e, d, c, a));
  for (let i = 0; i < n; i++) {
    const a = u0 + ((u1 - u0) * i) / n, c = u0 + ((u1 - u0) * (i + 1)) / n;
    look(b, old ? '#e2dccb' : '#fffdf6', PATTERN.none, 'scale', () => q(P(a, RI, DEEP), P(c, RI, DEEP), P(c, RI, -DEEP), P(a, RI, -DEEP)));
    look(b, old ? OLD_ROSE : ROSE, PATTERN.none, 'scale-side', () => {
      q(P(a, RO, DEEP), P(c, RO, DEEP), P(c, RI, DEEP), P(a, RI, DEEP));
      q(P(a, RI, -DEEP), P(c, RI, -DEEP), P(c, RO, -DEEP), P(a, RO, -DEEP));
      q(P(a, RO, -DEEP), P(c, RO, -DEEP), P(c, RO, DEEP), P(a, RO, DEEP));
    });
  }
  look(b, old ? OLD_ROSE_DARK : ROSE_DARK, PATTERN.none, 'scale-end', () => {
    q(P(u1, RI, DEEP), P(u1, RO, DEEP), P(u1, RO, -DEEP), P(u1, RI, -DEEP));
    if (u0 > 0) q(P(u0, RO, DEEP), P(u0, RI, DEEP), P(u0, RI, -DEEP), P(u0, RO, -DEEP));
  });
  for (let k = 1; k < 24; k++) {
    const u = k / 24, big = k % 4 === 0;
    if (u < u0 + 0.02 || u > u1 - 0.02 || (old && chance(k, 6) < 0.25)) continue;
    look(b, old ? '#7f90a5' : BLUE, PATTERN.none, 'hours', () => {
      const w = big ? 0.013 : 0.006, l = big ? DEEP * 0.86 : DEEP * 0.45, r = RI - 0.006;
      q(P(u - w, r, l), P(u + w, r, l), P(u + w, r, -l), P(u - w, r, -l));
    });
    if (big && !old) look(b, R.gold, PATTERN.none, 'studs', () => {
      const [x, y, z] = P(u, (RI + RO) / 2, DEEP + 0.01);
      ball(b, x, y, z, 0.05, 0.05, 8);
    });
  }
}

/** The stair's body from its foot to the `to`-th step, its two side walls with arches cut in them. */
function stair(b: MeshBuilder, to: number, old: boolean): void {
  const dz = (ZF - ZB) / STEPS, rose = old ? OLD_ROSE : ROSE, cream = old ? OLD_CREAM : CREAM;
  for (let i = 0; i < to; i++) {
    const z1 = ZF - i * dz, z0 = z1 - dz, y = high(z0), low = old && i > to - 5 ? high(ZF - (to - 5) * dz) - 0.35 * chance(i, 4) - (5 - (to - i)) * -0.1 : 0;
    look(b, rose, PATTERN.brick, 'stair-side', () => b.box([-HW, low, z0], [HW, y - 0.03, z1], { skip: low ? ['top'] : ['bottom', 'top'] }));
    look(b, cream, PATTERN.none, `tread${i % 2}`, () => b.box([-HW + 0.08, y - 0.04, z0], [HW - 0.08, y, z1 + 0.02], { skip: ['bottom'] }));
    // The two white edges that throw the shadow, a course over the treads.
    if (!old || chance(i, 9) > 0.18) look(b, old ? '#e2dccb' : '#fffdf6', PATTERN.none, 'edge', () => {
      for (const e of [-1, 1]) {
        const x0 = e > 0 ? HW - 0.08 : -HW - 0.03, x1 = x0 + 0.11, yb = high(z1);
        const P = (x: number, yy: number, z: number): Vec3 => [x, yy, z];
        b.quad(P(x0, yb + 0.13, z1), P(x1, yb + 0.13, z1), P(x1, y + 0.13, z0), P(x0, y + 0.13, z0));
        b.quad(P(x1, yb - 0.06, z1), P(x1, y - 0.06, z0), P(x1, y + 0.13, z0), P(x1, yb + 0.13, z1));
        b.quad(P(x0, y - 0.06, z0), P(x0, yb - 0.06, z1), P(x0, yb + 0.13, z1), P(x0, y + 0.13, z0));
      }
    });
  }
  // Arches in its sides, taller as it climbs.
  for (const e of [-1, 1]) for (const [z, w, h, y] of [[0.62, 0.4, 0.86, T], [-0.95, 0.5, 1.5, T], [-0.95, 0.34, 0.72, T + 1.95], [-1.42, 0.26, 0.6, T + 2.75]] as const)
    if (!old || high(z - 0.3) < high(ZF - to * dz) + 0.1) b.at(compose(translation(e * HW, y, z), rotationY((e * Math.PI) / 2)), () => opening(b, w, h, cream, old ? R.hollow : '#8d5a4d', 'arch', !old));
}

export function sundialWhole(): MeshData {
  return cached('ruin-sundial', () => {
    const b = new MeshBuilder({ ink: 'sundial' });
    face(b, false);
    stair(b, STEPS, false);
    for (const s of [-1, 1]) {
      scale(b, s, 0, 1, false);
      // A stepped pier under each scale, and a small stair up to its tip.
      look(b, ROSE, PATTERN.brick, 'pier', () => {
        b.box([s > 0 ? 1.42 : -1.9, T, CZ - DEEP + 0.08], [s > 0 ? 1.9 : -1.42, 1.2, CZ + DEEP - 0.08], { skip: ['bottom', 'top'] });
      });
      b.at(translation(s * 1.66, T, CZ + DEEP - 0.08), () => opening(b, 0.26, 0.6, CREAM, '#8d5a4d', 'arch', true));
      look(b, CREAM, PATTERN.none, 'tip', () => b.box([s > 0 ? RI - 0.05 : -RO - 0.08, CY - 0.02, CZ - DEEP - 0.05], [s > 0 ? RO + 0.08 : -RI + 0.05, CY + 0.1, CZ + DEEP + 0.05]));
      look(b, R.gold, PATTERN.none, 'finial', () => {
        b.at(translation(s * (RI + RO) * 0.5, CY + 0.1, CZ), () => b.lathe([[0.09, 0], [0.04, 0.08], [0.03, 0.16]], { segments: 8 }));
        ball(b, s * (RI + RO) * 0.5, CY + 0.3, CZ, 0.12, 0.12, 12);
      });
    }
    // The lantern at the stair's head: four columns, a white dome in blue ribs, a gold sun over it.
    b.at(translation(0, TOP, ZB - 0.22), () => {
      look(b, ROSE, PATTERN.brick, 'tower', () => b.box([-0.52, -TOP, -0.42], [0.52, -0.08, 0.36], { skip: ['bottom', 'top'] }));
      for (const y of [-1.0, -2.5]) b.at(compose(translation(0, y, -0.42), rotationY(Math.PI)), () => opening(b, 0.34, 0.7, CREAM, '#8d5a4d', 'arch', true));
      look(b, CREAM, PATTERN.none, 'lantern-floor', () => b.box([-0.62, -0.1, -0.52], [0.62, 0.02, 0.46]));
      for (const x of [-0.42, 0.42]) for (const z of [-0.36, 0.3]) b.at(translation(x, 0.02, z), () => column(b, 0.8, 0.055));
      look(b, '#ffe6a8', PATTERN.glass, 'lantern-light', () => ball(b, 0, 0.36, -0.03, 0.2, 0.24, 12));
      look(b, R.gold, PATTERN.none, 'lantern-foot', () => b.at(translation(0, 0.02, -0.03), () => b.lathe([[0.2, 0], [0.1, 0.06], [0.08, 0.14]], { segments: 10 })));
      look(b, CREAM, PATTERN.none, 'lantern-top', () => b.box([-0.62, 0.8, -0.54], [0.62, 0.9, 0.48]));
      look(b, '#fffdf6', PATTERN.none, 'dome', () => b.at(translation(0, 0.9, -0.03), () => b.lathe([[0.46, 0], [0.5, 0.12], [0.44, 0.32], [0.26, 0.48], [0.08, 0.56], [0.04, 0.66]], { segments: 20 })));
      look(b, BLUE, PATTERN.none, 'dome-band', () => b.at(translation(0, 0.9, -0.03), () => b.lathe([[0.485, 0.0], [0.51, 0.02], [0.518, 0.1], [0.49, 0.12]], { segments: 20 })));
      b.at(translation(0, 1.76, -0.03), () => look(b, R.gold, PATTERN.none, 'sun', () => {
        ball(b, 0, 0, 0, 0.14, 0.14, 12);
        for (let i = 0; i < 12; i++) b.at(rotationZ((i / 12) * TAU), () => b.box([-0.02, 0.16, -0.015], [0.02, i % 2 ? 0.24 : 0.32, 0.015]));
      }));
    });
    return b.build();
  });
}

export function sundialRuin(): MeshData {
  return cached('ruin-sundial-old', () => {
    const b = new MeshBuilder({ ink: 'sundial-old' });
    face(b, true);
    stair(b, 14, true);
    // The tower that held its head: a broken stump of it still behind, daylight between them.
    look(b, OLD_ROSE, PATTERN.brick, 'tower', () => {
      b.box([-0.52, -0.4, ZB - 0.64], [0.52, 2.2, ZB + 0.14], { skip: ['bottom'] });
      b.box([-0.52, 2.2, ZB - 0.64], [0.1, 2.75, ZB + 0.14], { skip: ['bottom'] });
      b.box([-0.52, 2.75, ZB - 0.64], [-0.2, 3.3, ZB - 0.1], { skip: ['bottom'] });
      b.box([-HW, 1.4, ZB + 0.14], [HW, 1.72, ZB + 0.5], { skip: ['n'] });
    });
    // The left scale stands, cracked at its tip; the right one is down in three pieces.
    scale(b, -1, 0, 0.86, true);
    scale(b, 1, 0, 0.34, true);
    look(b, OLD_ROSE, PATTERN.brick, 'pier', () => {
      b.box([-1.9, T, CZ - DEEP + 0.08], [-1.42, 1.2, CZ + DEEP - 0.08], { skip: ['bottom', 'top'] });
      b.box([1.42, T, CZ - DEEP + 0.08], [1.9, 0.75, CZ + DEEP - 0.08], { skip: ['bottom'] });
    });
    b.at(compose(translation(0.35, 0.1, 2.05), rotationY(0.5), rotationZ(0.75), translation(-1.2, -0.75, 0)), () => scale(b, 1, 0.42, 0.66, true));
    b.at(compose(translation(2.0, 0.42, -0.95), rotationY(-0.9), rotationZ(-0.5), translation(-1.95, -1.6, 0.35)), () => scale(b, 1, 0.72, 0.94, true));
    // The lantern's dome, fallen by the foot, its sun still on it.
    b.at(compose(translation(-1.2, T + 0.28, 1.35), rotationY(0.5), rotationZ(0.75)), () => {
      look(b, '#e8e2d2', PATTERN.none, 'dome', () => b.lathe([[0.46, 0], [0.5, 0.12], [0.44, 0.32], [0.26, 0.48], [0.08, 0.56], [0.04, 0.66]], { segments: 18 }));
      look(b, R.hollow, PATTERN.none, 'dome-in', () => b.lathe([[0, 0.1], [0.46, 0]], { segments: 18 }));
      look(b, '#8fa0b4', PATTERN.none, 'dome-band', () => b.lathe([[0.485, 0.0], [0.51, 0.02], [0.518, 0.1], [0.49, 0.12]], { segments: 18 }));
      b.at(translation(0, 0.82, 0), () => look(b, '#b39a58', PATTERN.none, 'sun', () => {
        ball(b, 0, 0, 0, 0.14, 0.14, 10);
        for (let i = 0; i < 12; i++) if (i % 5 !== 1) b.at(rotationZ((i / 12) * TAU), () => b.box([-0.02, 0.16, -0.015], [0.02, i % 2 ? 0.24 : 0.3, 0.015]));
      }));
    });
    b.at(compose(translation(1.6, T + 0.06, 1.25), rotationY(0.5), rotationX(1.52)), () => look(b, OLD_CREAM, PATTERN.none, 'shaft', () => b.lathe([[0.075, 0], [0.06, 0.8]], { segments: 10, capTop: true, capBottom: true })));
    // Drifted sand and grass over the hours.
    for (const [i, [x, z, r]] of ([[1.55, 0.75, 0.62], [-1.75, 0.55, 0.5], [0.95, -1.75, 0.62], [-1.2, -1.75, 0.55], [2.0, 0.3, 0.4]] as const).entries()) look(b, i % 2 ? '#e3d3a5' : '#a9bf78', i % 2 ? PATTERN.none : PATTERN.grass, i % 2 ? 'sand' : 'turf', () => ball(b, x, T - 0.04, z, r, 0.16, 12));
    for (const [i, [x, y, z, s]] of ([[0.85, T, 0.55, 0.34], [0.7, T, -0.75, 0.42], [1.1, T, -1.2, 0.3], [0.65, T, -1.35, 0.26], [-0.75, T, 1.95, 0.24], [2.25, T, 1.0, 0.24], [-0.9, T, -1.3, 0.34], [1.35, 0.05, 2.35, 0.26], [-2.3, T, -0.9, 0.24], [-1.85, 0.05, 1.95, 0.22], [1.5, 0.76, -0.2, 0.2]] as const).entries()) block(b, x, y, z, s, i, i % 3 ? OLD_ROSE : OLD_CREAM);
    sapling(b, 1.35, T, -0.95, 2.0);
    const side = (z: number): number => high(z) - 0.1;
    ivy(b, 34, 0.17, (u, i) => ({ p: [HW + 0.04, T + (side(-0.05) - T) * u, 0.12 - 0.28 * u + 0.25 * Math.sin(i * 2.1) * (1 - u * 0.6)], t: 0 }), 3);
    ivy(b, 26, 0.15, (u, i) => ({ p: [HW - 0.02 + 0.06 * Math.sin(i), high(1.2 - 1.5 * u) + 0.1, 1.2 - 1.5 * u], t: 0 }), 6);
    ivy(b, 24, 0.16, (u, i) => ({ p: [-0.52 + 0.25 * Math.sin(i * 1.9) + 0.25, 0.2 + 2.3 * u, ZB + 0.18], t: 0 }), 8);
    ivy(b, 22, 0.15, (u, i) => {
      const a = 0.35 + 1.0 * u;
      return { p: [-RO * Math.sin(a), CY - RO * Math.cos(a), CZ + DEEP + 0.03 + 0.05 * Math.sin(i)], t: 0 };
    }, 10);
    for (const [i, [x, y, z, r]] of ([[-1.1, T, 0.75, 0.26], [1.0, T, 1.6, 0.2], [2.1, T, -0.3, 0.24], [0.0, T, 2.2, 0.2], [-0.2, 2.77, ZB - 0.35, 0.18]] as const).entries()) moss(b, x, y, z, r, i);
    for (const [i, [x, y, z]] of ([[2.35, T, 0.4], [-2.35, T, 0.4], [0.7, T, 2.35], [-0.6, T, 2.3], [2.45, 0, -1.0], [-2.3, 0, 1.4], [1.7, T, 0.85], [-1.6, T, 0.75]] as const).entries()) weeds(b, x, y, z, 0.32 + 0.2 * chance(i, 2), i);
    flowers(b, [[1.3, T + 0.08, 0.85], [-1.85, T, 0.85], [0.85, T, -1.95], [2.2, T, 0.75], [-0.7, T, 1.5], [0.6, T, 1.35]]);
    return b.build();
  });
}
