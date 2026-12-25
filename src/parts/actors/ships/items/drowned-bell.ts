// The Drowned Bell (Fighting 33), from the Drowned Cathedral: fitted, she looks raised from the sea floor. Pale as driftwood, crusted
// with barnacles at the water and red coral at her ends, weed trailing from her rails and yards, her sails a ghost's; and over her
// waist a pointed arch of the cathedral's own stone stands from side to side, the great bell hung in it. Her lamps burn sea-green.
// The bell itself swings and is drawn apart (`bellAt`: where it hangs).

import type { Vec3 } from '@/core/mat4';
import { translation } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { mixColor } from '@/parts/ground/kit';
import type { ShipHull } from '../hull';
import { onMast, type ShipRig } from '../rig';
import type { ItemDrawing } from './define';
import { lump, pick, railAt, sideAt, strand, tube } from './kit';

const PALE = '#d5ded4', PALER = '#ecefe4', GREY = '#9fb3a9', DEEP = '#6d8d88', STONE = '#f1e9d6', STONE_DARK = '#cbbfa8', GILT = '#e2b04a';
const WEED = '#5a8a5e', WEED_DARK = '#3f6e55', WEED_LIGHT = '#8bb06a', SHELL = '#f4efe2', HOLE = '#6f7f7c', CORAL = '#e8796a', CORAL_LIGHT = '#f3a48f', GHOST = '#9ff5dc';

/** Where the arch stands along her (its middle's z), the height it stands from, and how tall it is, by kind; the bell hangs in it. */
const ARCH: Readonly<Record<string, { z: number; tall: number; bell: number }>> = {
  cog: { z: -0.5, tall: 2.0, bell: 0.56 },
  pathfinder: { z: -0.75, tall: 1.75, bell: 0.44 },
  frigate: { z: -0.72, tall: 2.15, bell: 0.62 },
  galleon: { z: -0.64, tall: 2.1, bell: 0.56 },
  ironclad: { z: -2.72, tall: 2.05, bell: 0.58 },
};
/** The bell's pivot in her frame and its size (the cathedral choir's bell: src/life/lights/fighting/wonder-fights/cathedral). */
export function bellAt(rig: ShipRig): { y: number; z: number; size: number } {
  const a = ARCH[rig.kind] ?? ARCH.cog!, y0 = rig.hull.rail(rig.hull.t(a.z));
  return { y: y0 + a.tall - a.bell * 0.62, z: a.z, size: a.bell };
}

function arch(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull, a = ARCH[rig.kind] ?? ARCH.cog!, t = h.t(a.z), y0 = h.rail(t), hx = h.outer(t, y0) - 0.03, top = y0 + a.tall, spring = y0 + a.tall * 0.42;
  const curve = (s: number, x0: number, from: number, to: number): Vec3[] => Array.from({ length: 8 }, (_, i) => {
    const k = i / 7;
    return [s * x0 * Math.cos(k * Math.PI * 0.5) ** 0.72, from + (to - from) * Math.sin(k * Math.PI * 0.5) ** 1.05, a.z];
  });
  b.with({ color: STONE, pattern: PATTERN.none, ink: 'arch' }, () => {
    for (const s of [1, -1]) {
      // A pier from her deck up past the rail, its foot and its capital.
      b.boxAt([s * hx, h.deck(t), a.z], [0.2, spring - h.deck(t), 0.3], { skip: ['bottom'] });
      b.boxAt([s * hx, y0 - 0.05, a.z], [0.3, 0.17, 0.42]);
      b.boxAt([s * hx, spring - 0.06, a.z], [0.29, 0.12, 0.4]);
      tube(b, curve(s, hx, spring, top), [0.115, 0.115, 0.11, 0.105, 0.1, 0.1, 0.1, 0.1], { seg: 8 });
      // A flying buttress fore and aft of each pier, down to her rail.
      for (const d of [1, -1]) {
        const tt = Math.max(0.03, h.t(a.z + d * 0.62));
        const foot = railAt(h, tt, s, 0, -0.05);
        tube(b, [[s * hx, spring - 0.02, a.z + d * 0.1], [s * (hx + foot[0] * s) / 2, foot[1] + (spring - foot[1]) * 0.78, a.z + d * 0.4], [foot[0], foot[1] - 0.02, foot[2]]], [0.05, 0.055, 0.075], { seg: 6 });
      }
    }
  });
  // Its inner moulding, darker, and its points: a pinnacle on each capital, the cross at its peak.
  b.with({ color: STONE_DARK, pattern: PATTERN.none, ink: 'arch-in' }, () => { for (const s of [1, -1]) for (const d of [1, -1]) tube(b, curve(s, hx - 0.09, spring, top - 0.1).map((p): Vec3 => [p[0], p[1], p[2] + d * 0.1]), 0.034, { seg: 5 }); });
  b.with({ color: GREY, pattern: PATTERN.none, ink: 'pinnacles' }, () => {
    for (const s of [1, -1]) b.at(translation(s * (hx + 0.02), spring + 0.05, a.z), () => b.lathe([[0.1, 0], [0.085, 0.14], [0.115, 0.17], [0.02, 0.62], [0, 0.63]], { segments: 6 }));
    b.at(translation(0, top - 0.02, a.z), () => b.lathe([[0.13, 0], [0.15, 0.1], [0.08, 0.18], [0.03, 0.42], [0, 0.43]], { segments: 8, capBottom: true }));
  });
  b.with({ color: GILT, pattern: PATTERN.none, ink: 'cross' }, () => {
    b.boxAt([0, top + 0.34, a.z], [0.065, 0.46, 0.065]);
    b.boxAt([0, top + 0.6, a.z], [0.32, 0.065, 0.065]);
  });
  // The beam the bell hangs from.
  const bell = bellAt(rig), w = hx * (1 - ((bell.y - spring) / (top - spring)) ** 2.2) ** 0.5;
  b.with({ color: DEEP, pattern: PATTERN.none, ink: 'bell-beam' }, () => b.boxAt([0, bell.y - 0.02, a.z], [w * 2 + 0.06, 0.13, 0.17]));
}

/** One barnacle on a surface: a little pale cone cut off at its top, a dark mouth in it; `n` the way it stands. */
function barnacle(b: MeshBuilder, p: Vec3, n: Vec3, r: number, i: number): void {
  const q = (d: number, k = 1): Vec3 => [p[0] + n[0] * d * k, p[1] + n[1] * d * k, p[2] + n[2] * d * k];
  b.with({ color: i % 3 ? SHELL : '#dfe6d6', pattern: PATTERN.none, ink: `barnacle${i % 3}` }, () => tube(b, [q(-0.01), q(r * 0.95)], [r, r * 0.52], { seg: 6, capEnd: true }));
  b.with({ color: HOLE, pattern: PATTERN.none, ink: `barnacle${i % 3}` }, () => tube(b, [q(r * 0.9), q(r * 1)], [r * 0.3, r * 0.28], { seg: 5, capEnd: true }));
}

/** A sprig of coral standing at a point. */
function coral(b: MeshBuilder, p: Vec3, r: number, i: number, out: Vec3): void {
  b.with({ color: i % 2 ? CORAL : CORAL_LIGHT, pattern: PATTERN.none, ink: `coral${i % 2}` }, () => {
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + i, dx = Math.cos(a) * 0.55 + out[0] * 0.5, dz = Math.sin(a) * 0.55 + out[2] * 0.5, long = r * (0.8 + 0.5 * pick(k, i + 3));
      const m: Vec3 = [p[0] + dx * long * 0.5, p[1] + long * 0.55, p[2] + dz * long * 0.5];
      tube(b, [p, m, [p[0] + dx * long * 0.75, p[1] + long * 1.15, p[2] + dz * long * 0.75]], [r * 0.17, r * 0.15, r * 0.12], { seg: 5, capEnd: true });
      if (k % 2) tube(b, [m, [m[0] + dz * long * 0.4, m[1] + long * 0.45, m[2] - dx * long * 0.4]], [r * 0.12, r * 0.1], { seg: 5, capEnd: true });
    }
  });
}

/** A ghost's lamp hung at a point: a round sea-green flame in a dark cage. */
export function ghostLamp(b: MeshBuilder, x: number, y: number, z: number, r: number, i: number): void {
  b.with({ color: DEEP, pattern: PATTERN.none, ink: `ghost-iron${i % 2}` }, () => b.at(translation(x, y, z), () => {
    b.lathe([[r * 1.12, r * 0.62], [r * 0.3, r * 1.5], [0, r * 1.55]], { segments: 7 });
    b.lathe([[0, -r * 1.2], [r * 0.72, -r * 1.05], [r * 0.6, -r * 0.7]], { segments: 7 });
  }));
  b.with({ color: GHOST, pattern: PATTERN.glow, ink: `ghost-glow${i % 2}` }, () => lump(b, x, y, z, r, r * 1.08, r, { seg: 9, rings: 6 }));
}

const weedOf = (i: number): string => [WEED, WEED_DARK, WEED_LIGHT, WEED][i % 4]!;

function hull(b: MeshBuilder, rig: ShipRig): void {
  const h = rig.hull;
  arch(b, rig);
  // Barnacles: a crust along the water, thinning up her sides, thickest at her stem and her stern.
  const N = Math.round(rig.spec.length * 13);
  for (const s of [1, -1]) for (let i = 0; i < N; i++) {
    const t = 0.02 + 0.95 * pick(i, s + 2), end = Math.abs(t - 0.5) * 2, up = pick(i, s + 5) ** 2 * (0.24 + 0.4 * end * end);
    barnacle(b, sideAt(h, t, 0.05 + up * h.rail(t), s, 0), [s * 0.96, 0.28, 0], 0.04 + 0.035 * pick(i, s + 8) * (1 - up), i);
  }
  // Weed over her rails, in tufts; a few strands down to the water.
  const W = Math.round(rig.spec.length * 3);
  for (const s of [1, -1]) for (let i = 0; i < W; i++) {
    const t = 0.03 + (0.92 * (i + 0.5 * pick(i, s + 3))) / W;
    if (pick(i, s + 6) < 0.25) continue;
    const y = h.rail(t);
    for (let k = 0; k < 3; k++) {
      const p = railAt(h, t + (k - 1) * 0.012, s, 0.03, 0.035), long = y * (0.4 + 0.55 * pick(i * 3 + k, s + 11));
      b.with({ color: weedOf(i + k), pattern: PATTERN.none, ink: `weed${(i + k) % 3}` }, () => strand(b, p, long, 0.045, [s, 0, 0], [s * 0.04, 0, 0.1 * (pick(i, k) - 0.5)], i + k));
    }
    b.with({ color: weedOf(i), pattern: PATTERN.none, ink: `weed${i % 3}` }, () => lump(b, ...railAt(h, t, s, 0.02, -0.01), 0.075, 0.045, 0.11, { seg: 7, rings: 4 }));
  }
  // Coral on her stem, her stern quarters and at the arch's feet.
  const spots: [Vec3, number, Vec3][] = [];
  for (const s of [1, -1]) {
    spots.push([railAt(h, 0.95, s, -0.02, -0.02), 0.3, [s, 0, 0.6]], [railAt(h, 0.88, s, -0.02, 0), 0.2, [s, 0, 0]], [railAt(h, 0.02, s, -0.02, -0.03), 0.3, [s, 0, -0.6]], [railAt(h, 0.1, s, -0.02, 0), 0.19, [s, 0, 0]]);
    const t = h.t((ARCH[rig.kind] ?? ARCH.cog!).z + 0.24);
    spots.push([[s * (h.inner(t, h.deck(t)) - 0.12), h.deck(t), h.z(t, h.deck(t))], 0.2, [-s, 0, 0]]);
  }
  spots.forEach(([p, r, o], i) => coral(b, p, r, i, o));
  // Weed wound on her masts under their heads; a ghost's lamp at each masthead, and down her rails on crooked posts.
  rig.masts.forEach((m, i) => {
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + i, y = m.head - 0.35 - 0.12 * (k % 3), p = onMast(m, y);
      b.with({ color: weedOf(k + i), pattern: PATTERN.none, ink: `mast-weed${k % 3}` }, () => strand(b, [Math.cos(a) * m.r0 * 0.9, p[1], p[2] + Math.sin(a) * m.r0 * 0.9], 0.5 + 0.3 * pick(k, i), 0.045, [Math.cos(a), 0, Math.sin(a)], [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], k));
    }
    const p = onMast(m, m.head + 0.12);
    ghostLamp(b, p[0], p[1], p[2], 0.11, i);
  });
  [0.12, 0.62, 0.8].forEach((t, i) => {
    for (const s of [1, -1]) {
      const p = railAt(h, t, s, 0, -0.03), q: Vec3 = [p[0] + s * 0.2, p[1] + 0.5, p[2]];
      b.with({ color: DEEP, pattern: PATTERN.none, ink: `lamp-post${i}` }, () => tube(b, [p, [p[0], p[1] + 0.42, p[2]], [p[0] + s * 0.1, p[1] + 0.56, p[2]], q], [0.034, 0.028, 0.024, 0.02], { seg: 5 }));
      ghostLamp(b, q[0], q[1] - 0.17, q[2], 0.085, i);
    }
  });
}

export const drownedBell: ItemDrawing = {
  livery: (her) => ({ ...her, bottom: DEEP, boot: DEEP, hull: PALE, upper: PALER, wale: GREY, rail: GREY, deck: '#c3cec2', bulkhead: '#b4c4bb', port: '#48625f', trim: GREY, spar: '#aab7aa', rope: '#5f8170', cloth: '#dcf3ea', emblem: '#b3dccf', seam: '#86b7ab', mark: 2, lid: GREY, band: '#b9cdc3', strake: null }),
  // (Bled of its colour by the sea: every other paint aboard goes to driftwood by its lightness; lamps burn green.)
  tint(c, glow) {
    if (glow) return mixColor(GHOST, GHOST, 0);
    const l = Math.sqrt(Math.min(1, (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 232));
    return mixColor(c, mixColor('#3f5b5a', '#eef1e6', l), 0.86);
  },
  hull,
  sweep: 'up',
  noLateen: true,
  yard(b, sail, along, from, to) {
    const n = Math.max(5, Math.round((to - from) / 0.17));
    for (let i = 0; i <= n; i++) {
      if (pick(i, sail.at[1]) < 0.18) continue;
      const u = from + ((to - from) * i) / n, long = 0.22 + 0.42 * pick(i, sail.order + 2) * (i === 0 || i === n ? 1.5 : 1), s = i % 2 ? 1 : -1;
      const p: Vec3 = along === 'x' ? [u, 0.03, s * 0.05] : [s * 0.05, 0.03, u];
      b.with({ color: weedOf(i), pattern: PATTERN.none, ink: `yard-weed${i % 3}`, sway: (_x, y) => Math.max(0, -y) * 0.5 }, () => strand(b, p, long, 0.045, along === 'x' ? [0, 0, s] : [s, 0, 0], [0, 0, 0], i));
    }
    for (const u of [from + 0.03, to - 0.03]) ghostLamp(b, along === 'x' ? u : 0, -0.24, along === 'x' ? 0 : u, 0.075, 0);
  },
};
export type { ShipHull };
