// The Glasshouse (Home 35): a palm house of white iron and pale glass, a long barrel each way and a high dome where they
// cross, palms and orange trees behind the panes and through its open door. In ruin: the bare white ribs of it, bent, with a
// jungle come up through the dome and out at the sides, and a few panes left.
// Frame and hand: ./kit.ts. Five squares across.

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { tube } from '@/parts/ground/kit';
import { ball, ring, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { block, chance, flowers, headed, ivy, look, moss, on, RUIN_LOOK as R, sweep, weeds } from './kit';

const IRON = '#fffdf6', PANE = '#bfe6e2', PANE_DEEP = '#a3d6d0', LEAF = '#5fa860', LEAF_LIGHT = '#8cc66a', ORANGE = '#f0963c', PINK = '#ee8fa4', OLD_IRON = '#b9bdb0', TILE = '#e7a583';
/** The terrace, the glass wall's foot and top, the drum's top; a barrel's half-width and reach; the dome's radius. */
const T = 0.3, SILL = 0.72, WALL = 1.72, DRUM = 3.05, W = 1.02, LONG = 2.12, DOME = 1.36;

function base(b: MeshBuilder, old: boolean): void {
  look(b, old ? R.oldShade : R.shade, PATTERN.stone, 'foot', () => b.box([-2.34, -1.2, -2.34], [2.34, T - 0.07, 2.34], { skip: ['bottom', 'top'] }));
  look(b, old ? R.old : R.trim, PATTERN.paving, 'yard', () => b.box([-2.42, T - 0.07, -2.42], [2.42, T, 2.42], { skip: ['bottom'] }));
  look(b, old ? R.old : R.trim, PATTERN.none, 'steps', () => b.box([-0.7, -0.4, 2.42], [0.7, T - 0.13, 2.68], { skip: ['bottom', 'n'] }));
}
/** The four ways, each as if it were the door's. */
const four = (b: MeshBuilder, fn: (i: number) => void): void => {
  for (let i = 0; i < 4; i++) b.at(rotationY((i * Math.PI) / 2), () => fn(i));
};
/** A barrel's rib at z: up one side, round and down the other. */
const rib = (z: number, r = W): Vec3[] => {
  const pts: Vec3[] = [[r, SILL, z]];
  for (let i = 0; i <= 12; i++) pts.push([r * Math.cos((i / 12) * Math.PI), WALL + r * Math.sin((i / 12) * Math.PI) * 0.92, z]);
  return [...pts, [-r, SILL, z]];
};

/** A palm: its bent trunk, a head of long leaves that hang. */
function palm(b: MeshBuilder, x: number, y: number, z: number, h: number, size: number, i: number, old = false): void {
  const lean = (chance(i, 1) - 0.5) * 0.35, top: Vec3 = [x + lean, y + h, z + lean * 0.6];
  look(b, '#a57f58', PATTERN.bark, 'palm-trunk', () => tube(b, [[x, y, z], [x + lean * 0.3, y + h * 0.5, z], top], [0.085, 0.065, 0.05], { seg: 7 }));
  for (let k = 0; k < 9; k++) {
    const t = ((k + 0.4 * chance(i, k + 3)) / 9) * TAU, s = size * (0.85 + 0.3 * chance(i, k + 5)), up = k % 2 ? 0.3 : 0.12;
    look(b, k % 2 ? (old ? '#58994f' : LEAF) : LEAF_LIGHT, PATTERN.none, k % 2 ? 'palm-leaf' : 'palm-leaf-light', () => b.with({ sway: 0.1 }, () => b.at(compose(translation(...top), rotationY(t)), () => {
      const mid: Vec3[] = [[0, 0, 0], [0, up * s * 1.6, s * 0.42], [0, up * s * 1.1, s * 0.78], [0, -0.34 * s, s * 1.12]], w = [0.03, 0.15 * s, 0.13 * s, 0.01];
      for (let q = 0; q < 3; q++) for (const e of [-1, 1]) {
        const A = mid[q]!, B = mid[q + 1]!, a: Vec3 = [e * w[q]!, A[1] - w[q]! * 0.5, A[2]], c: Vec3 = [e * w[q + 1]!, B[1] - w[q + 1]! * 0.5, B[2]];
        b.quad(A, B, c, a);
        b.quad(a, c, B, A);
      }
    })));
  }
}

/** An orange tree in its tub. */
function orange(b: MeshBuilder, x: number, z: number, y = T): void {
  b.at(translation(x, y, z), () => {
    look(b, TILE, PATTERN.none, 'tub', () => b.lathe([[0.15, 0], [0.21, 0.24], [0.21, 0.29], [0, 0.29]], { segments: 12 }));
    look(b, '#9a7350', PATTERN.none, 'stem', () => b.boxAt([0, 0.28, 0], [0.05, 0.24, 0.05], { skip: ['bottom', 'top'] }));
    look(b, LEAF, PATTERN.leaves, 'orange-tree', () => ball(b, 0, 0.7, 0, 0.27, 0.26, 12));
    look(b, ORANGE, PATTERN.none, 'oranges', () => {
      for (let i = 0; i < 9; i++) {
        const t = (i / 9) * TAU * 2.1, q = 0.52 + 0.36 * chance(i, 3), s = Math.sqrt(Math.max(0, 1 - ((q - 0.7) / 0.27) ** 2));
        ball(b, Math.sin(t) * 0.26 * s, q, Math.cos(t) * 0.26 * s, 0.045, 0.045, 6);
      }
    });
  });
}

export function glasshouseWhole(): MeshData {
  return cached('ruin-glasshouse', () => {
    const b = new MeshBuilder({ ink: 'glasshouse' });
    base(b, false);
    four(b, (i) => {
      // The barrel: a low wall of stone, the glass over it, its ribs and rails.
      for (const s of [-1, 1]) {
        look(b, TILE, PATTERN.bricks, 'low', () => b.box([s > 0 ? W - 0.02 : -W - 0.07, T, 0.9], [s > 0 ? W + 0.07 : -W + 0.02, SILL - 0.05, LONG], { skip: ['bottom'] }));
        look(b, IRON, PATTERN.none, 'sill', () => b.box([s > 0 ? W - 0.04 : -W - 0.11, SILL - 0.05, 0.9], [s > 0 ? W + 0.11 : -W + 0.04, SILL + 0.01, LONG + 0.04]));
        look(b, PANE, PATTERN.glass, 'glass', () => {
          if (s > 0) b.quad([W, SILL, LONG], [W, SILL, 0.8], [W, WALL, 0.8], [W, WALL, LONG]);
          else b.quad([-W, SILL, 0.8], [-W, SILL, LONG], [-W, WALL, LONG], [-W, WALL, 0.8]);
        });
      }
      const n = 12, N = (a: number): Vec3 => [Math.cos(a), Math.sin(a), 0], P = (a: number, z: number): Vec3 => [W * Math.cos(a), WALL + W * 0.92 * Math.sin(a), z];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI, c = ((k + 1) / n) * Math.PI;
        look(b, k % 6 === 2 ? '#d3f1ec' : PANE, PATTERN.glass, 'roof-glass', () => b.quad(P(a, LONG), P(a, 0.3), P(c, 0.3), P(c, LONG), { normals: [N(a), N(a), N(c), N(c)] }));
      }
      look(b, IRON, PATTERN.none, 'ribs', () => {
        for (const z of [1.24, 1.54, 1.84]) tube(b, rib(z, W + 0.012), 0.024, { seg: 4 });
        tube(b, rib(LONG, W + 0.02), 0.05, { seg: 6 });
        for (const a of [0, 0.25, 0.5, 0.75, 1]) {
          const [x, y] = P(a * Math.PI, 0);
          b.box([x - 0.022, y - 0.022, 0.9], [x + 0.022, y + 0.03, LONG]);
        }
      });
      // Its end: a fan of glass over three lights; the front one's door stands open on the green.
      const fan = headed(2 * W, W * 0.92 + WALL - SILL, 0, 14).map(([x, y]): Vec3 => [x, y + SILL, LONG]);
      look(b, PANE_DEEP, PATTERN.glass, 'end-glass', () => b.polygon(fan));
      look(b, TILE, PATTERN.bricks, 'low', () => {
        if (i === 0) {
          b.box([-W - 0.05, T, LONG - 0.08], [-0.42, SILL - 0.05, LONG + 0.02], { skip: ['bottom'] });
          b.box([0.42, T, LONG - 0.08], [W + 0.05, SILL - 0.05, LONG + 0.02], { skip: ['bottom'] });
        } else b.box([-W - 0.05, T, LONG - 0.08], [W + 0.05, SILL - 0.05, LONG + 0.02], { skip: ['bottom'] });
      });
      look(b, IRON, PATTERN.none, 'end-bars', () => {
        if (i) b.box([-W - 0.09, SILL - 0.05, LONG - 0.1], [W + 0.09, SILL + 0.01, LONG + 0.06]);
        b.box([-W, WALL - 0.03, LONG], [W, WALL + 0.04, LONG + 0.035]);
        for (const x of [-0.42, 0.42]) b.box([x - 0.03, i ? SILL : T, LONG], [x + 0.03, WALL, LONG + 0.035]);
        for (let k = 1; k < 6; k++) {
          const a = (k / 6) * Math.PI, len = W * (1 - 0.04 * Math.abs(Math.sin(a)));
          b.at(compose(translation(0, WALL, LONG), rotationZ(a)), () => b.box([0.3, -0.018, 0], [len, 0.018, 0.03]));
        }
        b.at(translation(0, WALL, LONG), () => {
          for (let k = 0; k < 8; k++) b.at(rotationZ(((k + 0.5) / 8) * Math.PI), () => b.box([0.27, -0.065, 0], [0.32, 0.065, 0.032]));
        });
      });
      if (i === 0) {
        look(b, '#4d7f58', PATTERN.none, 'within', () => b.polygon([[-0.39, T, LONG + 0.008], [0.39, T, LONG + 0.008], [0.39, WALL - 0.03, LONG + 0.008], [-0.39, WALL - 0.03, LONG + 0.008]]));
        for (const [k, [x, y, r]] of ([[-0.22, 0.62, 0.17], [0.2, 0.55, 0.2], [0.02, 1.02, 0.2], [-0.2, 1.36, 0.15], [0.24, 1.22, 0.14]] as const).entries()) look(b, k % 2 ? LEAF : LEAF_LIGHT, PATTERN.leaves, 'within-leaf', () => b.at(translation(x, y, LONG + 0.01), () => ball(b, 0, 0, 0, r, r, 8)));
        // Its two leaves, folded back.
        for (const s of [-1, 1]) b.at(compose(translation(s * 0.42, T, LONG + 0.03), rotationY(-s * 0.55)), () => {
          const x0 = s > 0 ? 0 : -0.4, x1 = x0 + 0.4;
          look(b, PANE, PATTERN.glass, 'door', () => b.box([x0, 0.1, 0], [x1, WALL - T - 0.04, 0.025]));
          look(b, IRON, PATTERN.none, 'door-bars', () => {
            b.box([x0, 0, -0.012], [x1, 0.34, 0.037]);
            for (const x of [x0, x1 - 0.04]) b.box([x, 0, -0.012], [x + 0.04, WALL - T - 0.03, 0.037]);
            b.box([x0, WALL - T - 0.08, -0.012], [x1, WALL - T - 0.03, 0.037]);
          });
        });
      }
      // A gilt flower over the end's crown.
      look(b, R.gold, PATTERN.none, 'finial', () => {
        ball(b, 0, WALL + W * 0.92 + 0.12, LONG, 0.075, 0.075, 8);
        b.boxAt([0, WALL + W * 0.92, LONG], [0.03, 0.34, 0.03]);
      });
    });
    // The crossing: an eight-sided drum of glass, the dome on it, a small lantern on that.
    const p8 = Math.PI / 8;
    look(b, PANE, PATTERN.glass, 'drum-glass', () => b.at(rotationY(p8), () => b.lathe([[DOME, WALL + 0.2], [DOME, DRUM]], { segments: 8 })));
    look(b, IRON, PATTERN.none, 'drum', () => {
      for (const y of [2.62, DRUM - 0.03]) b.at(rotationY(p8), () => ring(b, DOME, y, 0.09, 0.07, 8));
      for (let i = 0; i < 8; i++) b.at(compose(rotationY((i / 8) * TAU + p8), translation(0, 0, DOME)), () => b.box([-0.04, WALL, -0.04], [0.04, DRUM, 0.04]));
      for (let i = 0; i < 8; i++) b.at(compose(rotationY((i / 8) * TAU), translation(0, 0, DOME * Math.cos(p8))), () => b.box([-0.018, 2.6, -0.01], [0.018, DRUM, 0.028]));
    });
    const H = Math.PI / 2, dome = (r: number, p: number): [number, number] => [r * Math.cos(p) ** 0.92, DRUM + 0.05 + r * 1.02 * Math.sin(p)];
    const prof = Array.from({ length: 10 }, (_, i) => dome(DOME, (i / 9) * H * 0.9));
    look(b, PANE, PATTERN.glass, 'dome', () => b.lathe(prof, { segments: 32 }));
    look(b, IRON, PATTERN.none, 'dome-ribs', () => {
      for (let i = 0; i < 16; i++) tube(b, prof.map(([r, y]) => on((i / 16) * TAU, r + 0.01, y)), i % 2 ? 0.018 : 0.032, { seg: 4 });
      for (const p of [0.34, 0.68]) {
        const [r, y] = dome(DOME, p * H);
        ring(b, r + 0.012, y, 0.035, 0.035, 32);
      }
    });
    const [lr, ly] = prof.at(-1)!;
    look(b, PANE_DEEP, PATTERN.glass, 'lantern', () => b.lathe([[lr, ly], [lr, ly + 0.3]], { segments: 8 }));
    look(b, IRON, PATTERN.none, 'lantern-bars', () => {
      for (const y of [ly - 0.03, ly + 0.28]) ring(b, lr + 0.02, y, 0.06, 0.05, 16);
      b.lathe([[lr + 0.05, ly + 0.33], [lr * 0.6, ly + 0.46], [0, ly + 0.56]], { segments: 16 });
    });
    look(b, R.gold, PATTERN.none, 'spike', () => {
      b.lathe([[0.03, ly + 0.5], [0.014, ly + 0.95]], { segments: 6 });
      ball(b, 0, ly + 0.66, 0, 0.075, 0.075, 8);
    });
    // The corners between: palms and orange trees out in the sun, beds of flowers.
    for (const [i, [x, z]] of ([[1.75, 1.75], [-1.75, 1.75], [1.75, -1.75], [-1.75, -1.75]] as const).entries()) {
      b.at(translation(x, 0, z), () => {
        look(b, TILE, PATTERN.none, 'bed', () => b.lathe([[0.5, T], [0.5, T + 0.14], [0.42, T + 0.14]], { segments: 18 }));
        look(b, '#8a6a4c', PATTERN.none, 'earth', () => b.lathe([[0.43, T + 0.12], [0, T + 0.12]], { segments: 18 }));
        if (i % 3 === 0) palm(b, 0, T + 0.1, 0, 1.5, 0.72, i + 2);
        for (let k = 0; k < 9; k++) {
          const t = (k / 9) * TAU, q = 0.31;
          look(b, k % 3 ? LEAF : LEAF_LIGHT, PATTERN.leaves, 'bed-leaf', () => ball(b, Math.sin(t) * q, T + 0.17, Math.cos(t) * q, 0.12, 0.09, 7));
          look(b, [PINK, '#ffd45e', '#ffffff'][k % 3]!, PATTERN.none, 'bloom', () => ball(b, Math.sin(t + 0.2) * q * 1.05, T + 0.27, Math.cos(t + 0.2) * q * 1.05, 0.05, 0.04, 6));
        }
        if (i % 3) orange(b, 0, 0, T + 0.12);
      });
    }
    return b.build();
  });
}

export function glasshouseRuin(): MeshData {
  return cached('ruin-glasshouse-old', () => {
    const b = new MeshBuilder({ ink: 'glasshouse-old' });
    base(b, true);
    // The barrels' bare ribs: whole behind, bent and short in front.
    four(b, (i) => {
      const alive = [0.55, 0.8, 1, 0.9][i]!;
      look(b, '#c08d76', PATTERN.bricks, 'low', () => {
        for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
          const h = (SILL - T) * (0.35 + 0.65 * chance(i * 9 + k + s, 5));
          b.box([s > 0 ? W : -W - 0.1, T, 0.95 + k * 0.29], [s > 0 ? W + 0.1 : -W, T + h, 1.24 + k * 0.29], { skip: ['bottom'] });
        }
      });
      look(b, OLD_IRON, PATTERN.none, 'ribs', () => {
        for (const [k, z] of [1.0, 1.35, 1.7, LONG].entries()) {
          const pts = rib(z), n = chance(i * 5 + k, 8) < alive ? pts.length : 5 + Math.floor(chance(i * 3 + k, 2) * 4);
          const bent = pts.slice(0, n).map(([x, y, q], m): Vec3 => [x + 0.05 * Math.sin(m * 1.3 + k), y - (n < pts.length ? 0.02 * m * m * 0.4 : 0), q + 0.05 * Math.sin(m + i)]);
          tube(b, bent, z === LONG ? 0.045 : 0.03, { seg: 5 });
          if (n < pts.length) tube(b, [[-W, SILL - 0.1, z], [-W, WALL * 0.8, z + 0.03], [-W + 0.12, WALL + 0.1, z + 0.08]], 0.03, { seg: 5 });
        }
        for (const s of [-1, 1]) if (chance(i + s, 9) < 0.8) b.box([s * W - 0.022, WALL - 0.02, 0.95], [s * W + 0.022, WALL + 0.03, 1.0 + 1.1 * alive]);
      });
      // The panes that are left, green with the years.
      for (let k = 0; k < 7; k++) if (chance(i * 7 + k, 7) < 0.5) {
        const a = 0.12 + 0.13 * k, z = 1.0 + 0.35 * Math.floor(chance(k + i, 4) * 3), P = (u: number, q: number): Vec3 => [W * Math.cos(u * Math.PI), WALL + W * 0.92 * Math.sin(u * Math.PI), q];
        look(b, k % 2 ? '#a9cbb8' : '#bcd8cb', PATTERN.none, 'left-pane', () => {
          b.quad(P(a, z + 0.33), P(a, z + 0.02), P(a + 0.11, z + 0.02), P(a + 0.11, z + 0.33));
          b.quad(P(a + 0.11, z + 0.33), P(a + 0.11, z + 0.02), P(a, z + 0.02), P(a, z + 0.33));
        });
      }
    });
    // The dome's cage, open at the front where a rib or two came down.
    const H = Math.PI / 2, p8 = Math.PI / 8;
    look(b, OLD_IRON, PATTERN.none, 'cage', () => {
      for (let i = 0; i < 8; i++) b.at(compose(rotationY((i / 8) * TAU + p8), translation(0, 0, DOME)), () => b.box([-0.045, T, -0.045], [0.045, DRUM - (i === 0 ? 0.6 : 0), 0.045], { skip: ['bottom'] }));
      sweep(b, [[DOME + 0.04, DRUM - 0.05], [DOME + 0.04, DRUM + 0.03], [DOME - 0.04, DRUM + 0.03]], 0.9, TAU + 0.1, 24);
      sweep(b, [[DOME - 0.04, DRUM - 0.05], [DOME - 0.04, DRUM + 0.03]], 0.9, TAU + 0.1, 24, true);
      for (let i = 0; i < 12; i++) {
        const u = [0.42, 0.75, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.5][i]!, bend = u < 1 ? 0.12 : 0;
        tube(b, Array.from({ length: 9 }, (_, k): Vec3 => {
          const p = (k / 8) * H * 0.92 * u, [x, y, z] = on((i / 12) * TAU + 0.26 + bend * (k / 8) ** 2 * 3, DOME * Math.cos(p) * (1 + bend * (k / 8) ** 2 * 2), DRUM + DOME * 1.02 * Math.sin(p));
          return [x, y, z];
        }), 0.032, { seg: 5 });
      }
      ring(b, 0.2, DRUM + DOME * 1.0, 0.07, 0.06, 12);
      sweep(b, [[DOME * 0.86, DRUM + 0.7], [DOME * 0.84, DRUM + 0.76]], 1.3, TAU - 0.2, 20);
    });
    // The jungle: one great palm out through the dome, others leaning out of the barrels, leaf over everything.
    palm(b, -0.1, T, -0.1, 4.75, 1.45, 4, true);
    palm(b, 0.55, T, 0.35, 3.3, 1.05, 7, true);
    palm(b, -1.6, T, 1.55, 1.7, 0.85, 11, true);
    palm(b, 1.7, T, -0.6, 2.0, 0.8, 15, true);
    for (let i = 0; i < 34; i++) {
      const t = chance(i, 21) * TAU, q = 0.3 + 1.75 * Math.sqrt(chance(i, 22)), r = 0.2 + 0.2 * chance(i, 23), y = T + 0.1 + (q < 1.2 ? 0.9 : 0.25) * chance(i, 24);
      if (Math.abs(Math.sin(t)) * q < 0.45 && Math.cos(t) * q > 1.3) continue;
      look(b, [LEAF, LEAF_LIGHT, '#4a8f55'][i % 3]!, PATTERN.leaves, `jungle${i % 3}`, () => ball(b, Math.sin(t) * q, y, Math.cos(t) * q, r, r * 0.8, 8));
      if (i % 4 === 0) look(b, i % 8 ? PINK : ORANGE, PATTERN.none, 'bloom', () => ball(b, Math.sin(t) * q + 0.05, y + r * 0.8, Math.cos(t) * q + 0.08, 0.07, 0.055, 6));
    }
    ivy(b, 30, 0.16, (u, i) => ({ p: on(p8 + TAU * 0.75 + 0.07 * Math.sin(i * 2), DOME + 0.05, T + 2.7 * u), t: 0 }), 4);
    ivy(b, 26, 0.15, (u) => {
      const p = u * 1.2;
      return { p: on(0.26 + TAU * 0.5, (DOME + 0.02) * Math.cos(p), DRUM + DOME * Math.sin(p)), t: 0 };
    }, 7);
    ivy(b, 26, 0.15, (u, i) => {
      const p = rib(1.7)[Math.min(14, Math.floor(u * 9))]!;
      return { p: [p[2] + 0.05 * Math.sin(i), p[1], -p[0]], t: 0 };
    }, 9);
    // Fallen panes and iron in front, a broken tub, stones.
    for (const [i, [x, z, a]] of ([[0.75, 2.2, 0.4], [-0.65, 2.25, 1.2], [1.35, 1.95, 2.2], [0.1, 1.75, 0.1]] as const).entries()) b.at(compose(translation(x, T + 0.04, z), rotationY(a), rotationX(-0.12 - 0.1 * (i % 2))), () => {
      look(b, '#c4ddd2', PATTERN.none, 'fallen-pane', () => b.polygon([[-0.22, 0.02, 0.2], [0.2, 0.02, 0.24], [0.24, 0.02, -0.12], [0.02, 0.02, -0.26], [-0.2, 0.02, -0.14]]));
    });
    look(b, OLD_IRON, PATTERN.none, 'fallen-rib', () => tube(b, [[1.0, T + 0.06, 2.3], [1.45, T + 0.34, 2.12], [1.95, T + 0.28, 1.7], [2.2, T + 0.04, 1.15]], 0.036, { seg: 5 }));
    b.at(compose(translation(-1.15, T + 0.2, 2.15), rotationZ(1.3)), () => look(b, '#c08d76', PATTERN.none, 'tub', () => b.lathe([[0.15, -0.12], [0.22, 0.14], [0.18, 0.14], [0.1, -0.05]], { segments: 12, capBottom: true })));
    for (const [i, [x, y, z, s]] of ([[2.1, T, 2.1, 0.26], [-2.15, T, 0.4, 0.24], [0.5, 0.08, 2.62, 0.24], [2.2, T, -2.0, 0.28], [-2.3, T, -1.7, 0.24], [-0.4, T, 2.1, 0.16]] as const).entries()) block(b, x, y, z, s, i, i % 2 ? '#c08d76' : R.old);
    for (const [i, [x, y, z, r]] of ([[0.3, T, 2.25, 0.26], [-2.0, T, 2.1, 0.3], [2.15, T, 0.7, 0.26], [-2.1, T, -0.7, 0.24]] as const).entries()) moss(b, x, y, z, r, i);
    for (const [i, [x, y, z]] of ([[-2.4, T, 1.4], [2.3, T, 1.5], [-0.9, T, 2.35], [1.7, T, 2.35], [-1.0, 0, 2.62], [2.5, 0, -0.5]] as const).entries()) weeds(b, x, y, z, 0.32 + 0.18 * chance(i, 2), i);
    flowers(b, [[0.5, T, 2.3], [-1.6, T, 2.3], [2.3, T, 0.2], [-2.3, T, -0.2], [1.2, 0, 2.6]]);
    return b.build();
  });
}
