// The Bathhouse (Home 35): white walls under one great scalloped dome of sea-green tiles and four small ones, a colonnade
// before it, and in front a wide warm pool with steps down into it. In ruin: the great dome fallen in like an egg, the
// pool green and full of reeds and lilies, half the columns down.
// Frame and hand: ./kit.ts. Five squares across. Its steam is the show's (src/life/lights/ruins).

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { tube } from '@/parts/ground/kit';
import { ball, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { block, brokenRun, brokenWall, chance, column, flowers, headed, ivy, look, moss, on, RUIN_LOOK as R, sapling, weeds, window } from './kit';

const SEA = '#3fa7a5', SEA_LIGHT = '#66c3bb', SEA_DARK = '#2d8587', POOL = '#7fdcea', POOL_DEEP = '#54bfd8', CORAL = '#ee8a6c', OLD_SEA = '#86b0a6', OLD_SEA_IN = '#5d726c', GREEN = '#7ea06a';
/** The terrace, the walls' top, the drum's top; the house's box; the pool's box; the dome. */
const T = 0.36, WALL = 1.86, DRUM = 2.42, X = 2.0, Z0 = -2.2, Z1 = 0.1, PZ0 = 0.86, PZ1 = 2.2, PX = 1.86, DOME = 1.3, MID = -1.05;

function base(b: MeshBuilder, old: boolean): void {
  const stone = old ? R.oldShade : R.shade, top = old ? R.old : R.trim;
  look(b, stone, PATTERN.stone, 'foot', () => b.box([-2.36, -1.2, -2.4], [2.36, T - 0.08, 2.42], { skip: ['bottom', 'top'] }));
  // The yard, the pool left out of it.
  look(b, top, PATTERN.none, 'yard', () => {
    b.box([-2.44, T - 0.08, -2.46], [2.44, T, PZ0], { skip: ['bottom'] });
    b.box([-2.44, T - 0.08, PZ1], [2.44, T, 2.5], { skip: ['bottom'] });
    b.box([-2.44, T - 0.08, PZ0], [-PX, T, PZ1], { skip: ['bottom'] });
    b.box([PX, T - 0.08, PZ0], [2.44, T, PZ1], { skip: ['bottom'] });
  });
  look(b, old ? OLD_SEA : SEA_LIGHT, PATTERN.none, 'pool-side', () => {
    b.quad([-PX, 0, PZ0], [PX, 0, PZ0], [PX, T, PZ0], [-PX, T, PZ0]);
    b.quad([-PX, 0, PZ1], [-PX, 0, PZ0], [-PX, T, PZ0], [-PX, T, PZ1]);
    b.quad([PX, 0, PZ0], [PX, 0, PZ1], [PX, T, PZ1], [PX, T, PZ0]);
    b.quad([PX, 0, PZ1], [-PX, 0, PZ1], [-PX, T, PZ1], [PX, T, PZ1]);
  });
  const y = old ? T - 0.2 : T - 0.1;
  look(b, old ? GREEN : POOL, PATTERN.none, 'pool', () => b.quad([-PX, y, PZ1], [PX, y, PZ1], [PX, y, PZ0], [-PX, y, PZ0]));
  // Steps down into it, along the back, seen through the water.
  if (!old) look(b, POOL_DEEP, PATTERN.none, 'pool-deep', () => b.quad([-1.3, y + 0.004, PZ1 - 0.16], [1.3, y + 0.004, PZ1 - 0.16], [1.3, y + 0.004, PZ0 + 0.46], [-1.3, y + 0.004, PZ0 + 0.46]));
  look(b, top, PATTERN.none, 'pool-steps', () => {
    b.box([-0.8, 0, PZ0], [0.8, T - 0.02, PZ0 + 0.16], { skip: ['bottom', 'n'] });
    b.box([-0.8, 0, PZ0 + 0.16], [0.8, y + 0.03, PZ0 + 0.32], { skip: ['bottom', 'n'] });
  });
}

/** A scalloped dome: `n` lobes round, two greens by turns, its foot at y 0. */
function lobed(b: MeshBuilder, r: number, n: number, high = 1): void {
  const rows = 8, H = Math.PI / 2, seg = n * 4;
  const P = (t: number, p: number): Vec3 => {
    const bulge = 1 + 0.055 * Math.abs(Math.sin((t * n) / 2)) * Math.cos(p);
    return on(t, r * bulge * Math.cos(p) ** 0.86 * (1 + 0.1 * Math.sin(p * 2) * 0.6), r * high * Math.sin(p) + r * 0.1 * Math.sin(p) ** 6);
  };
  for (let j = 0; j < seg; j++) {
    const t0 = (j / seg) * TAU, t1 = ((j + 1) / seg) * TAU, lobe = Math.floor(j / 4) % 2;
    look(b, lobe ? SEA : SEA_LIGHT, PATTERN.none, `lobe${lobe}`, () => {
      for (let i = 0; i < rows; i++) {
        const p0 = (i / rows) * H, p1 = ((i + 1) / rows) * H, N = (t: number, p: number): Vec3 => on(t, Math.cos(p), Math.sin(p));
        b.quad(P(t0, p0), P(t1, p0), P(t1, p1), P(t0, p1), { normals: [N(t0, p0), N(t1, p0), N(t1, p1), N(t0, p1)] });
      }
    });
  }
  look(b, R.gold, PATTERN.none, 'finial', () => {
    const y = r * high + r * 0.1;
    b.lathe([[r * 0.16, y - 0.03], [r * 0.1, y + 0.05], [0.025, y + 0.09], [0.02, y + 0.2 + r * 0.14]], { segments: 10 });
    ball(b, 0, y + 0.13 + r * 0.06, 0, 0.04 + r * 0.035, 0.04 + r * 0.035, 8);
  });
}

/** A star-shaped pane, flat, facing +Z. */
function star(b: MeshBuilder, r: number, points = 8): void {
  b.polygon(Array.from({ length: points * 2 }, (_, i): Vec3 => {
    const a = (i / (points * 2)) * TAU, q = i % 2 ? r * 0.6 : r;
    return [q * Math.cos(a), q * Math.sin(a), 0];
  }));
}

export function bathhouseWhole(): MeshData {
  return cached('ruin-bathhouse', () => {
    const b = new MeshBuilder({ ink: 'bathhouse' });
    base(b, false);
    look(b, '#fffaf0', PATTERN.plaster, 'wall', () => b.box([-X, T, Z0], [X, WALL, Z1], { skip: ['bottom'] }));
    look(b, SEA, PATTERN.none, 'tiles', () => {
      b.box([-X - 0.025, T, Z0 - 0.025], [X + 0.025, T + 0.36, Z1 + 0.025], { skip: ['bottom', 'top'] });
      b.box([-X - 0.02, WALL - 0.3, Z0 - 0.02], [X + 0.02, WALL - 0.16, Z1 + 0.02], { skip: ['bottom', 'top'] });
    });
    look(b, SEA_LIGHT, PATTERN.none, 'tile-top', () => b.box([-X - 0.035, T + 0.36, Z0 - 0.035], [X + 0.035, T + 0.41, Z1 + 0.035]));
    look(b, R.trim, PATTERN.none, 'cornice', () => b.box([-X - 0.12, WALL - 0.02, Z0 - 0.12], [X + 0.12, WALL + 0.12, Z1 + 0.12]));
    // Windows round the sides, each a star over a light.
    const side = (at: Vec3, turn: number, k: string): void => void b.at(compose(translation(...at), rotationY(turn)), () => window(b, k, 0.32, 0.74));
    for (const z of [-1.7, -1.05, -0.4]) {
      side([X, T + 0.54, z], Math.PI / 2, `e${z}`);
      side([-X, T + 0.54, z], -Math.PI / 2, `w${z}`);
    }
    for (const x of [-1.4, -0.5, 0.5, 1.4]) side([x, T + 0.54, Z0], Math.PI, `n${x}`);
    // The great dome on its drum of stars, the four small ones.
    b.at(translation(0, 0, MID), () => {
      look(b, '#fffaf0', PATTERN.none, 'drum', () => b.lathe([[DOME + 0.02, WALL + 0.1], [DOME + 0.02, DRUM]], { segments: 40 }));
      look(b, R.trim, PATTERN.none, 'drum-rim', () => b.lathe([[DOME + 0.02, DRUM - 0.08], [DOME + 0.12, DRUM - 0.03], [DOME + 0.12, DRUM + 0.05], [DOME - 0.05, DRUM + 0.05]], { segments: 40 }));
      for (let i = 0; i < 12; i++) b.at(compose(rotationY((i / 12) * TAU), translation(0, (WALL + DRUM) / 2 + 0.02, DOME + 0.03)), () => {
        look(b, R.gold, PATTERN.none, 'star-rim', () => star(b, 0.19));
        look(b, R.pane, PATTERN.glass, 'star', () => b.at(translation(0, 0, 0.01), () => star(b, 0.145)));
      });
      b.at(translation(0, DRUM + 0.04, 0), () => lobed(b, DOME, 14, 1.02));
    });
    for (const [x, z] of [[-1.55, Z0 + 0.42], [1.55, Z0 + 0.42], [-1.55, Z1 - 0.42], [1.55, Z1 - 0.42]] as const) b.at(translation(x, WALL + 0.12, z), () => {
      look(b, '#fffaf0', PATTERN.none, 'small-drum', () => b.lathe([[0.36, 0], [0.36, 0.2], [0.41, 0.22], [0.41, 0.27], [0.3, 0.27]], { segments: 20 }));
      b.at(translation(0, 0.26, 0), () => lobed(b, 0.36, 8, 1.1));
    });
    // The colonnade: arches on columns, a coral awning's scallops under its edge.
    look(b, R.trim, PATTERN.none, 'colonnade-top', () => b.box([-X - 0.06, 1.46, Z1], [X + 0.06, 1.62, 0.76]));
    look(b, SEA, PATTERN.shingles, 'colonnade-roof', () => b.quad([-X - 0.1, 1.61, 0.82], [X + 0.1, 1.61, 0.82], [X + 0.1, 1.84, Z1], [-X - 0.1, 1.84, Z1]));
    look(b, R.trim, PATTERN.none, 'colonnade-end', () => {
      b.polygon([[X + 0.06, 1.6, 0.8], [X + 0.06, 1.6, Z1], [X + 0.06, 1.83, Z1]]);
      b.polygon([[-X - 0.06, 1.6, Z1], [-X - 0.06, 1.6, 0.8], [-X - 0.06, 1.83, Z1]]);
    });
    for (let i = 0; i < 6; i++) b.at(translation(-X + 0.1 + (i / 5) * (2 * X - 0.2), T, 0.64), () => column(b, 1.12, 0.075));
    look(b, CORAL, PATTERN.none, 'scallops', () => {
      for (let i = 0; i < 20; i++) b.at(translation(-X + 0.1 + ((i + 0.5) / 20) * (2 * X - 0.2) , 1.47, 0.775), () => {
        const w = (2 * X - 0.2) / 40;
        const f: Vec3[] = [[-w, 0, 0], [-w, -0.07, 0], [-w * 0.6, -0.14, 0], [0, -0.17, 0], [w * 0.6, -0.14, 0], [w, -0.07, 0], [w, 0, 0]];
        if (i % 2) return;
        b.polygon(f);
      });
    });
    look(b, '#fffaf0', PATTERN.none, 'scallops-white', () => {
      for (let i = 1; i < 20; i += 2) b.at(translation(-X + 0.1 + ((i + 0.5) / 20) * (2 * X - 0.2), 1.47, 0.775), () => {
        const w = (2 * X - 0.2) / 40;
        b.polygon([[-w, 0, 0], [-w, -0.07, 0], [-w * 0.6, -0.14, 0], [0, -0.17, 0], [w * 0.6, -0.14, 0], [w, -0.07, 0], [w, 0, 0]]);
      });
    });
    // The door behind, and two warm-lit windows.
    b.at(translation(0, T, Z1 + 0.026), () => {
      look(b, R.gold, PATTERN.none, 'door-frame', () => b.polygon(headed(0.84, 1.08, 0.004)));
      look(b, SEA_DARK, PATTERN.planks, 'door', () => b.polygon(headed(0.7, 1.0, 0.012)));
    });
    for (const x of [-1.2, 1.2]) b.at(translation(x, T + 0.42, Z1 + 0.026), () => window(b, `front${x}`, 0.34, 0.6));
    // The spout: a gold fish on the pool's front edge, its water falling in.
    for (const s of [-1, 1]) b.at(translation(s * (PX + 0.24), T, (PZ0 + PZ1) / 2), () => {
      look(b, R.trim, PATTERN.none, 'spout-foot', () => b.lathe([[0.17, 0], [0.17, 0.1], [0.1, 0.16], [0.09, 0.42], [0.18, 0.5], [0, 0.5]], { segments: 14 }));
      look(b, R.gold, PATTERN.none, 'fish', () => {
        ball(b, 0, 0.62, 0, 0.14, 0.13, 10);
        tube(b, [[s * 0.06, 0.66, 0], [s * 0.18, 0.84, 0], [s * 0.1, 1.02, 0]], [0.09, 0.055, 0.02], { seg: 7 });
        for (const e of [-1, 1]) b.polygon(e > 0 ? [[s * 0.1, 1.0, 0], [s * 0.26, 1.1, 0], [s * 0.1, 1.2, 0], [-s * 0.08, 1.12, 0]] : [[-s * 0.08, 1.12, 0], [s * 0.1, 1.2, 0], [s * 0.26, 1.1, 0], [s * 0.1, 1.0, 0]]);
      });
      look(b, '#e8fbff', PATTERN.none, 'spout', () => tube(b, [[-s * 0.12, 0.62, 0], [-s * 0.3, 0.6, 0], [-s * 0.42, 0.38, 0], [-s * 0.46, -0.1, 0]], [0.03, 0.04, 0.045, 0.06], { seg: 6 }));
      look(b, '#ffffff', PATTERN.none, 'foam', () => {
        for (let k = 0; k < 6; k++) ball(b, -s * 0.46 + 0.13 * Math.sin((k / 6) * TAU), -0.09, 0.13 * Math.cos((k / 6) * TAU), 0.06, 0.035, 6);
      });
    });
    // Two lamps by the steps, lit at dusk.
    for (const x of [-1.05, 1.05]) b.at(translation(x, T, 0.98 - 0.22), () => {
      look(b, R.gold, PATTERN.none, 'lamp', () => b.lathe([[0.07, 0], [0.025, 0.06], [0.025, 0.4], [0.08, 0.44]], { segments: 8 }));
      look(b, '#ffe6a8', PATTERN.glass, 'lamp-light', () => ball(b, 0, 0.53, 0, 0.1, 0.1, 10));
    });
    // Towels on a rail, stools, and white rings on the water.
    look(b, '#a57f58', PATTERN.none, 'rail', () => {
      for (const x of [1.2, 2.1]) b.box([x - 0.02, T, 2.33], [x + 0.02, T + 0.5, 2.37], { skip: ['bottom'] });
      b.box([1.16, T + 0.46, 2.335], [2.14, T + 0.5, 2.365]);
    });
    for (const [k, c] of [CORAL, '#fffaf0', '#ffd873'].entries()) look(b, c, PATTERN.none, `towel${k}`, () => b.box([1.26 + k * 0.29, T + 0.16, 2.315], [1.48 + k * 0.29, T + 0.52, 2.385]));
    look(b, '#dff8fb', PATTERN.none, 'ripples', () => {
      for (const [x, z, r] of [[-0.95, 1.55, 0.26], [0.35, 1.75, 0.32], [1.1, 1.3, 0.2]] as const) b.at(translation(x, T - 0.092, z), () => b.lathe([[r, 0], [r - 0.022, 0.001]], { segments: 22 }));
    });
    return b.build();
  });
}

export function bathhouseRuin(): MeshData {
  return cached('ruin-bathhouse-old', () => {
    const b = new MeshBuilder({ ink: 'bathhouse-old' }), j = (i: number): number => (chance(i, 4) - 0.5) * 0.3, h = WALL - T;
    base(b, true);
    brokenRun(b, [-X, T, Z0 + 0.1], [X, T, Z0 + 0.1], 16, (u) => h - 0.5 * Math.abs(u - 0.35) + j(u * 40));
    brokenRun(b, [-X + 0.1, T, Z1], [-X + 0.1, T, Z0], 9, (u) => 0.5 + (h - 0.4) * u + j(u * 60));
    brokenRun(b, [X - 0.1, T, Z1], [X - 0.1, T, Z0], 9, (u) => 0.9 + 0.5 * u + j(u * 70), [[0.3, 0.45]]);
    brokenRun(b, [-X, T, Z1 - 0.1], [X, T, Z1 - 0.1], 16, (u) => 0.45 + 0.95 * u + j(u * 50), [[0.42, 0.58]]);
    look(b, OLD_SEA, PATTERN.none, 'tiles', () => {
      for (let i = 0; i < 12; i++) if (chance(i, 12) < 0.7) b.box([-X + (i / 12) * 2 * X, T, Z1 + 0.012], [-X + ((i + 1) / 12) * 2 * X, T + (chance(i, 14) < 0.5 ? 0.36 : 0.2), Z1 + 0.035], { skip: ['bottom', 'n'] });
      for (let i = 0; i < 7; i++) if (chance(i, 13) < 0.7) b.box([X + 0.012, T, Z0 + (i / 7) * 2.3], [X + 0.035, T + 0.36, Z0 + ((i + 1) / 7) * 2.3], { skip: ['bottom', 'w'] });
    });
    // The great dome: a cracked shell, its back and one side standing on the drum, open to the sky.
    b.at(translation(0, 0, MID), () => {
      brokenWall(b, DOME + 0.02, 0.14, T, 32, (i) => {
        const off = Math.abs(((((i + 0.5) / 32) * TAU - Math.PI * 1.1 + Math.PI * 3) % TAU) - Math.PI);
        return off < 1.75 ? DRUM : off < 2.4 ? DRUM - 0.5 - chance(i, 5) * 0.6 : T + 0.3;
      }, 'drum');
      const H = Math.PI / 2, cols = 36, rows = 8, back = Math.PI * 1.1;
      for (let k = 0; k < cols; k++) for (let i = 0; i < rows; i++) {
        const t0 = back - 1.7 + (k / cols) * 3.4, t1 = back - 1.7 + ((k + 1) / cols) * 3.4, off = Math.abs((t0 + t1) / 2 - back);
        if (off > 1.68 - 0.95 * (i / rows) + (chance(k * 7 + i, 6) - 0.5) * 0.34 || i > 6) continue;
        const p0 = (i / rows) * H, p1 = ((i + 1) / rows) * H, P = (t: number, p: number, r: number): Vec3 => on(t, r * Math.cos(p) ** 0.86, DRUM + r * 1.02 * Math.sin(p)), N = (t: number, p: number): Vec3 => on(t, Math.cos(p), Math.sin(p));
        look(b, chance(k * 3 + i, 8) < 0.14 ? R.oldShade : Math.floor(k / 3) % 2 ? OLD_SEA : '#9fc2b6', PATTERN.none, 'dome', () => b.quad(P(t0, p0, DOME), P(t1, p0, DOME), P(t1, p1, DOME), P(t0, p1, DOME), { normals: [N(t0, p0), N(t1, p0), N(t1, p1), N(t0, p1)] }));
        look(b, OLD_SEA_IN, PATTERN.none, 'dome-in', () => b.quad(P(t1, p0, DOME - 0.08), P(t0, p0, DOME - 0.08), P(t0, p1, DOME - 0.08), P(t1, p1, DOME - 0.08)));
        // Its broken edge, thick.
        look(b, '#d9d6c6', PATTERN.none, 'dome-edge', () => b.quad(P(t0, p1, DOME), P(t1, p1, DOME), P(t1, p1, DOME - 0.08), P(t0, p1, DOME - 0.08)));
      }
    });
    // A small dome still on its corner; another lies in the yard, whole, like a cup.
    b.at(translation(-1.55, WALL - 0.05, Z0 + 0.42), () => {
      look(b, R.old, PATTERN.none, 'small-drum', () => b.lathe([[0.4, -0.5], [0.36, 0.2], [0.41, 0.24], [0.3, 0.27]], { segments: 18 }));
      look(b, OLD_SEA, PATTERN.none, 'small-dome', () => b.lathe([[0.38, 0.26], [0.39, 0.4], [0.3, 0.58], [0.16, 0.68], [0, 0.72]], { segments: 16 }));
    });
    b.at(compose(translation(2.02, T + 0.3, 0.52), rotationY(0.6), rotationZ(-1.15)), () => {
      look(b, OLD_SEA, PATTERN.none, 'small-dome', () => b.lathe([[0.38, 0], [0.39, 0.14], [0.3, 0.32], [0.16, 0.42], [0, 0.46]], { segments: 16 }));
      look(b, OLD_SEA_IN, PATTERN.none, 'small-dome-in', () => b.lathe([[0, 0.12], [0.37, 0]], { segments: 16 }));
    });
    // The colonnade: two columns with their beam, stumps, one across the pool.
    for (const [x, high] of [[-1.9, 1.12], [-1.14, 1.12], [-0.38, 0.5], [0.38, 0.28], [1.14, 0.85]] as const) b.at(translation(x, T, 0.64), () => {
      if (high > 1) column(b, high, 0.08, R.old, R.oldShade);
      else {
        look(b, R.oldShade, PATTERN.none, 'column-foot', () => b.boxAt([0, 0, 0], [0.24, 0.1, 0.24], { skip: ['bottom'] }));
        look(b, R.old, PATTERN.none, 'column', () => b.lathe([[0.1, 0.1], [0.08, high], [0, high + 0.05]], { segments: 12 }));
      }
    });
    look(b, R.old, PATTERN.none, 'beam', () => b.box([-2.06, T + 1.12, 0.48], [-0.78, T + 1.28, 0.8]));
    b.at(compose(translation(0.0, T + 0.02, 1.0), rotationY(0.75), rotationX(1.5)), () => look(b, R.old, PATTERN.none, 'shaft', () => b.lathe([[0.1, 0], [0.08, 1.35]], { segments: 12, capTop: true, capBottom: true })));
    // The pool: reeds, lilies, stones and a frog's worth of green.
    const y = T - 0.19;
    for (let i = 0; i < 15; i++) {
      const x = -1.6 + 3.2 * chance(i, 31), z = PZ0 + 0.25 + 1.0 * chance(i, 32), r = 0.1 + 0.08 * chance(i, 33);
      look(b, i % 2 ? '#5f9a58' : '#86b85e', PATTERN.none, 'lily', () => b.at(translation(x, y + 0.004 * (i % 4), z), () => b.polygon(Array.from({ length: 10 }, (_, k): Vec3 => [r * Math.cos(-0.4 - (k / 9) * 5.4), 0, r * Math.sin(-0.4 - (k / 9) * 5.4)]).reverse())));
      if (i % 4 === 0) look(b, i % 8 ? '#fff2f5' : '#f3a3b8', PATTERN.none, 'lily-bloom', () => ball(b, x, y + 0.05, z, 0.07, 0.05, 6));
    }
    for (let i = 0; i < 16; i++) {
      const s = i % 2 ? 1 : -1, x = s * (PX - 0.12 - 0.4 * chance(i, 41)), z = PZ1 - 0.12 - 0.5 * chance(i, 42), k = 0.55 + 0.45 * chance(i, 43);
      look(b, '#7f9f57', PATTERN.none, 'reed', () => b.with({ sway: (_x, yy) => Math.max(0, yy - T) * 0.3 }, () => tube(b, [[x, 0.1, z], [x + 0.03, 0.1 + k * 0.6, z], [x + 0.09 * s, 0.1 + k, z]], [0.016, 0.014, 0.008], { seg: 4 })));
      if (i % 3 === 0) look(b, '#8a5a3c', PATTERN.none, 'reed-head', () => b.at(translation(x + 0.06 * s, 0.1 + k * 0.86, z), () => b.lathe([[0.028, 0], [0.028, 0.15], [0, 0.17]], { segments: 6, capBottom: true })));
    }
    sapling(b, 0.35, T, -0.75, 2.3);
    ivy(b, 34, 0.18, (u, i) => ({ p: [-X + 0.05 + 0.2 * Math.sin(i * 2), T + 1.5 * u, Z0 + 0.6 + 0.5 * Math.sin(i * 1.3)], t: 0 }), 3);
    ivy(b, 30, 0.16, (u, i) => {
      const p = u * 1.1;
      return { p: on(Math.PI * 1.1 + 1.05 - 0.5 * u + 0.05 * Math.sin(i * 2.2), (DOME + 0.03) * Math.cos(p) ** 0.86, DRUM + DOME * Math.sin(p)).map((v, k) => v + (k === 2 ? MID : 0)) as unknown as Vec3, t: 0 };
    }, 6);
    ivy(b, 22, 0.16, (u, i) => ({ p: [-1.9 + 1.1 * u, T + 1.3 + 0.04 * Math.sin(i * 3), 0.74], t: 0 }), 8);
    ivy(b, 14, 0.14, (u, i) => ({ p: [-1.88 + 0.08 * Math.sin(i * 2.4), T + 1.2 * u, 0.72], t: 0 }), 9);
    for (const [i, [x, py, z, s]] of ([[1.55, T, -0.35, 0.34], [1.05, T, -0.6, 0.26], [-0.9, T, -0.5, 0.3], [-2.2, T, 0.3, 0.24], [0.9, 0.12, 1.75, 0.34], [-1.1, 0.14, 1.5, 0.26], [0.75, T, 0.42, 0.24], [2.2, T, 1.4, 0.26], [-2.2, T, 2.3, 0.26], [0.2, T, 2.34, 0.22]] as const).entries()) block(b, x, py, z, s, i, i % 3 ? R.old : OLD_SEA);
    for (const [i, [x, py, z, r]] of ([[-2.15, T, 1.2, 0.24], [2.15, T, 2.1, 0.28], [-1.4, T + 1.28, 0.64, 0.2], [1.6, T, 0.5, 0.24], [-0.5, T, 2.35, 0.2]] as const).entries()) moss(b, x, py, z, r, i);
    for (const [i, [x, py, z]] of ([[-2.3, T, -0.6], [2.3, T, -0.2], [-1.4, T, 2.38], [1.5, T, 2.38], [2.5, 0, 0.7], [-2.5, 0, 1.8]] as const).entries()) weeds(b, x, py, z, 0.3 + 0.18 * chance(i, 2), i);
    flowers(b, [[0.9, T, 2.36], [-2.2, T, 0.75], [2.2, T, 0.95], [-0.95, T, -0.15], [1.7, T, 0.15]]);
    return b.build();
  });
}
