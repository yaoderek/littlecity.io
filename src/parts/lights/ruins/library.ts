// The Drowned Library (Home 35): one great shell of books, open at the front: five curved shelves of them to the spring of
// a gold-ribbed half dome, a ladder, a reader's desk with a lamp and a globe, and still water round its steps. In ruin: the
// shell split, its shelves bare and spilled, the water over the floor and books afloat on it.
// Frame and hand: ./kit.ts. Five squares across.

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, ring, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { block, chance, column, facing, flowers, ivy, look, moss, on, RUIN_LOOK as R, sapling, sweep, weeds, window } from './kit';

const PLUM = '#7d4b77', PLUM_DARK = '#5d365c', WOOD = '#a06d45', WOOD_DARK = '#744a30', WATER = '#8fd0ee', OLD_WOOD = '#83705c', OLD_PLUM = '#9b8a9b';
const BOOKS = ['#c8553d', '#3f6fa8', '#e0a838', '#4f8f6b', '#8a4f7d', '#f0e2c4', '#d97a50', '#35557a'];
/** The floor; the shell's inside radius, its thickness, where the dome springs; its middle; the angles it stands between. */
const T = 0.42, IN = 1.78, OUT = 2.06, SPRING = 3.05, CZ = 0.32, A0 = Math.PI / 2, A1 = Math.PI * 1.5, ROWS = 5;

function base(b: MeshBuilder, old: boolean): void {
  const stone = old ? R.oldShade : R.shade, top = old ? R.old : R.trim;
  look(b, stone, PATTERN.stone, 'foot', () => b.lathe([[2.5, -1.2], [2.5, 0.08], [2.56, 0.1], [2.56, 0.2], [2.4, 0.2]], { segments: 44 }));
  look(b, old ? '#7fa79a' : WATER, PATTERN.none, 'moat', () => b.lathe([[2.42, old ? 0.17 : 0.13], [0, old ? 0.17 : 0.13]], { segments: 44 }));
  b.at(translation(0, 0, CZ - 0.1), () => {
    look(b, top, PATTERN.none, 'dais', () => b.lathe(old ? [[1.98, 0], [1.98, 0.15], [1.8, 0.15], [1.8, 0.2], [0, 0.2]] : [[2.04, 0], [2.04, 0.24], [1.88, 0.24], [1.88, T], [1.6, T]], { segments: 44 }));
    if (!old) look(b, '#e6c9a0', PATTERN.planks, 'floor', () => b.lathe([[1.6, T], [0, T]], { segments: 44 }));
  });
}

const shell = (b: MeshBuilder, r: number, y0: number, y1: number, seg = 30, inside = false): void => sweep(b, [[r, y0], [r, y1]], A0, A1, seg, inside);

/** One row of books standing on a shelf at y, from angle t0 to t1. */
function books(b: MeshBuilder, y: number, h: number, t0: number, t1: number, seed: number, keep = 1): void {
  let t = t0, i = 0;
  while (t < t1 - 0.02) {
    const w = 0.055 + 0.05 * chance(i, seed), a = w / IN, tall = h * (0.66 + 0.26 * chance(i, seed + 1)), c = Math.floor(chance(i, seed + 2) * BOOKS.length);
    if (chance(i, seed + 3) < keep) b.at(compose(rotationY(t + a / 2), translation(0, y, IN), rotationZ(keep < 1 && chance(i, seed + 5) < 0.3 ? 0.22 : 0)), () => {
      look(b, BOOKS[c]!, PATTERN.none, `book${c % 4}`, () => b.box([-w / 2 + 0.004, 0, -0.17], [w / 2 - 0.004, tall, 0], { skip: ['bottom', 's'] }));
      if (chance(i, seed + 4) < 0.5) look(b, R.gold, PATTERN.none, 'book-band', () => b.box([-w / 2 + 0.002, tall * 0.7, -0.174], [w / 2 - 0.002, tall * 0.78, -0.1], { skip: ['s', 'e', 'w', 'top', 'bottom'] }));
    });
    t += a;
    i++;
  }
}

/** An open book lying at the origin, leaves up. */
function openBook(b: MeshBuilder, s: number, cover: string): void {
  look(b, cover, PATTERN.none, 'cover', () => b.box([-s, 0, -s * 0.7], [s, 0.03, s * 0.7]));
  look(b, '#fffdf2', PATTERN.none, 'leaves', () => {
    for (const e of [-1, 1]) {
      const P = (u: number, z: number): Vec3 => [e * u * s * 0.94, 0.035 + 0.1 * s * Math.sin(Math.min(1, u * 1.3) * Math.PI) + 0.02, z * s * 0.64];
      for (let k = 0; k < 5; k++) {
        const u0 = k / 5, u1 = (k + 1) / 5;
        if (e > 0) b.quad(P(u0, 1), P(u1, 1), P(u1, -1), P(u0, -1));
        else b.quad(P(u1, 1), P(u0, 1), P(u0, -1), P(u1, -1));
      }
    }
  });
}

export function libraryWhole(): MeshData {
  return cached('ruin-library', () => {
    const b = new MeshBuilder({ ink: 'library' });
    base(b, false);
    b.at(translation(0, 0, CZ), () => {
      // The shell outside: stone, pilasters, a plum band and round-headed windows high up.
      look(b, R.shade, PATTERN.stone, 'shell-foot', () => sweep(b, [[OUT + 0.08, T - 0.2], [OUT + 0.08, T + 0.4], [OUT, T + 0.46]], A0, A1, 30));
      look(b, R.stone, PATTERN.plaster, 'shell', () => shell(b, OUT, T + 0.44, SPRING));
      look(b, PLUM, PATTERN.none, 'band', () => sweep(b, [[OUT, SPRING - 0.42], [OUT + 0.02, SPRING - 0.41], [OUT + 0.02, SPRING - 0.24], [OUT, SPRING - 0.23]], A0, A1, 30));
      look(b, R.trim, PATTERN.none, 'cornice', () => sweep(b, [[OUT, SPRING - 0.12], [OUT + 0.13, SPRING - 0.03], [OUT + 0.13, SPRING + 0.07], [OUT - 0.12, SPRING + 0.07]], A0, A1, 30));
      for (let i = 0; i <= 8; i++) {
        const t = A0 + 0.05 + (i / 8) * (A1 - A0 - 0.1);
        facing(b, t, OUT - 0.02, T, () => look(b, R.trim, PATTERN.none, `pilaster${i % 3}`, () => {
          b.box([-0.08, 0, 0], [0.08, SPRING - T - 0.1, 0.1], { skip: ['bottom', 'top', 'n'] });
          b.box([-0.12, 0, 0], [0.12, 0.5, 0.17], { skip: ['bottom', 'n'] });
        }));
        if (i < 8) facing(b, t + (A1 - A0 - 0.1) / 16, OUT - 0.012, T + 0.95, () => window(b, `w${i}`, 0.3, 0.92));
      }
      // The half dome: plum lead outside in gold ribs, gold coffers inside.
      const H = Math.PI / 2, arc = (r: number): [number, number][] => Array.from({ length: 10 }, (_, i) => [r * Math.cos((i / 9) * H), SPRING + 0.05 + r * 0.98 * Math.sin((i / 9) * H)]);
      look(b, PLUM, PATTERN.shingles, 'dome', () => sweep(b, arc(OUT - 0.02), A0, A1, 30));
      look(b, '#f3d694', PATTERN.none, 'dome-in', () => sweep(b, arc(IN), A0, A1, 30, true));
      const strip = (t: number, r: number, w: number, d: number): void => {
        const q = arc(r + d);
        for (let i = 0; i < 9; i++) {
          const P = (k: readonly [number, number], s: number): Vec3 => [k[0] * Math.sin(t) + s * w * Math.cos(t), k[1], k[0] * Math.cos(t) - s * w * Math.sin(t)];
          if (d > 0) b.quad(P(q[i]!, -1), P(q[i]!, 1), P(q[i + 1]!, 1), P(q[i + 1]!, -1));
          else b.quad(P(q[i]!, 1), P(q[i]!, -1), P(q[i + 1]!, -1), P(q[i + 1]!, 1));
        }
      };
      look(b, R.gold, PATTERN.none, 'dome-rib', () => {
        for (let i = 1; i < 8; i++) strip(A0 + (i / 8) * (A1 - A0), OUT - 0.02, 0.035, 0.025);
      });
      look(b, '#c98f3a', PATTERN.none, 'coffer', () => {
        for (let i = 1; i < 8; i++) strip(A0 + (i / 8) * (A1 - A0), IN, 0.03, -0.02);
        for (const p of [0.36, 0.7]) sweep(b, [[(IN - 0.02) * Math.cos(p * H), SPRING + 0.03 + IN * 0.98 * Math.sin(p * H)], [(IN - 0.02) * Math.cos(p * H + 0.03), SPRING + 0.03 + IN * 0.98 * Math.sin(p * H + 0.03)]], A0, A1, 30, true);
      });
      // The great arch at its mouth, a keystone with a gold sun on it.
      const rim = (r0: number, r1: number, z0: number, z1: number, n = 26): void => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI, c = ((i + 1) / n) * Math.PI, P = (t: number, r: number, z: number): Vec3 => [r * Math.cos(t), SPRING + 0.05 + r * 0.98 * Math.sin(t), z];
          b.quad(P(a, r0, z1), P(a, r1, z1), P(c, r1, z1), P(c, r0, z1));
          b.quad(P(a, r1, z1), P(a, r1, z0), P(c, r1, z0), P(c, r1, z1));
          b.quad(P(a, r0, z0), P(a, r0, z1), P(c, r0, z1), P(c, r0, z0));
          b.quad(P(a, r1, z0), P(a, r0, z0), P(c, r0, z0), P(c, r1, z0));
        }
      };
      look(b, R.trim, PATTERN.none, 'arch', () => rim(IN - 0.04, OUT + 0.1, -0.08, 0.12));
      look(b, R.gold, PATTERN.none, 'arch-gilt', () => rim(IN + 0.1, IN + 0.17, 0.1, 0.145));
      for (const s of [-1, 1]) {
        look(b, R.stone, PATTERN.none, 'jamb', () => b.box([s > 0 ? IN - 0.04 : -OUT - 0.1, T, -0.1], [s > 0 ? OUT + 0.1 : -IN + 0.04, SPRING, 0.06], { skip: ['bottom'] }));
        b.at(translation(s * (IN + 0.11), T, 0.14), () => column(b, SPRING - T + 0.02, 0.12));
      }
      b.at(translation(0, SPRING + 0.05 + OUT * 0.98, 0.1), () => {
        look(b, R.trim, PATTERN.none, 'keystone', () => b.box([-0.2, -0.34, -0.1], [0.2, 0.26, 0.09]));
        look(b, R.gold, PATTERN.none, 'sun', () => {
          ball(b, 0, 0.0, 0.1, 0.11, 0.11, 12);
          for (let i = 0; i < 12; i++) b.at(rotationZ((i / 12) * TAU), () => b.box([-0.014, 0.13, 0.09], [0.014, i % 2 ? 0.19 : 0.24, 0.11]));
        });
      });
      // Inside: the shelves, their books, uprights between.
      look(b, WOOD_DARK, PATTERN.none, 'case', () => shell(b, IN + 0.015, T, SPRING + 0.05, 30, true));
      const step = (SPRING - T - 0.06) / ROWS;
      for (let k = 0; k < ROWS; k++) books(b, T + 0.08 + k * step, step - 0.05, A0 + 0.09, A1 - 0.09, k * 7 + 3);
      look(b, WOOD, PATTERN.none, 'shelf', () => {
        for (let k = 0; k <= ROWS; k++) {
          const y = T + 0.03 + k * step;
          sweep(b, [[IN - 0.23, y], [IN - 0.23, y + 0.045]], A0, A1, 30, true);
          sweep(b, [[IN, y + 0.045], [IN - 0.23, y + 0.045]], A0, A1, 30);
          sweep(b, [[IN - 0.23, y], [IN, y]], A0, A1, 30);
        }
        for (let i = 0; i <= 6; i++) b.at(compose(rotationY(A0 + 0.04 + (i / 6) * (A1 - A0 - 0.08)), translation(0, T, IN - 0.24)), () => b.box([-0.032, 0, 0], [0.032, SPRING - T + 0.04, 0.2], { skip: ['bottom', 's'] }));
      });
      // Lamps on the shelves' uprights, lit at dusk.
      for (const i of [1, 2, 3, 4, 5]) b.at(compose(rotationY(A0 + 0.04 + (i / 6) * (A1 - A0 - 0.08)), translation(0, T + 1.5, IN - 0.32)), () => {
        look(b, R.brass, PATTERN.none, 'sconce', () => b.box([-0.03, -0.12, -0.02], [0.03, -0.06, 0.1]));
        look(b, '#ffe6a8', PATTERN.glass, 'sconce-light', () => ball(b, 0, 0.02, 0, 0.085, 0.1, 8));
      });
      // The ladder, leaning; the reader's desk, its book and lamp; the globe.
      look(b, '#d9a566', PATTERN.none, 'ladder', () => b.at(compose(rotationY(Math.PI * 1.22), translation(0, T, IN - 0.72), rotationX(0.17)), () => {
        for (const x of [-0.15, 0.15]) b.box([x - 0.022, 0, -0.022], [x + 0.022, 2.35, 0.022]);
        for (let k = 1; k < 10; k++) b.box([-0.15, k * 0.235, -0.016], [0.15, k * 0.235 + 0.03, 0.016]);
      }));
      look(b, WOOD, PATTERN.none, 'desk', () => {
        b.box([-0.5, T + 0.44, -0.62], [0.5, T + 0.51, -0.1]);
        for (const x of [-0.42, 0.42]) b.box([x - 0.05, T, -0.54], [x + 0.05, T + 0.44, -0.18], { skip: ['bottom', 'top'] });
        b.boxAt([0, T, -0.92], [0.3, 0.28, 0.26], { skip: ['bottom'] });
      });
      b.at(translation(-0.06, T + 0.51, -0.36), () => openBook(b, 0.24, '#c8553d'));
      look(b, R.brass, PATTERN.none, 'lamp', () => b.at(translation(0.37, T + 0.51, -0.4), () => b.lathe([[0.07, 0], [0.02, 0.04], [0.018, 0.24]], { segments: 8 })));
      look(b, '#ffe08a', PATTERN.glow, 'lamp-light', () => b.at(translation(0.37, T + 0.51, -0.4), () => b.lathe([[0.12, 0.2], [0.06, 0.34], [0, 0.35]], { segments: 10, capBottom: true })));
      b.at(translation(1.02, T, -0.25), () => {
        look(b, WOOD_DARK, PATTERN.none, 'globe-foot', () => b.lathe([[0.17, 0], [0.05, 0.08], [0.04, 0.32]], { segments: 10 }));
        look(b, '#6fb0d8', PATTERN.none, 'globe', () => ball(b, 0, 0.56, 0, 0.25, 0.25, 14));
        look(b, '#8cc27a', PATTERN.none, 'globe-land', () => {
          for (const [t, y, r] of [[0.2, 0.62, 0.11], [1.3, 0.5, 0.12], [-0.9, 0.52, 0.1], [2.6, 0.62, 0.12], [-2.2, 0.55, 0.1]] as const) ball(b, Math.sin(t) * 0.175, y, Math.cos(t) * 0.175, r, r * 0.8, 8);
        });
        look(b, R.gold, PATTERN.none, 'globe-ring', () => b.at(compose(translation(0, 0.56, 0), rotationZ(0.4)), () => ring(b, 0.29, -0.012, 0.03, 0.03, 20)));
      });
    });
    // Steps over the water to the floor, a lamp on either side.
    look(b, R.trim, PATTERN.none, 'bridge', () => {
      b.box([-0.52, -0.2, 2.16], [0.52, 0.3, 2.62], { skip: ['bottom'] });
      b.box([-0.62, -0.4, 2.5], [0.62, 0.16, 2.78], { skip: ['bottom'] });
    });
    for (const s of [-1, 1]) b.at(translation(s * 0.78, 0.2, 2.42), () => {
      look(b, PLUM_DARK, PATTERN.none, 'lamp-post', () => b.lathe([[0.08, 0], [0.03, 0.08], [0.025, 0.72]], { segments: 8 }));
      look(b, '#ffe08a', PATTERN.glow, 'lamp-light', () => ball(b, 0, 0.8, 0, 0.1, 0.1, 10));
      look(b, R.gold, PATTERN.none, 'lamp-cap', () => b.lathe([[0.09, 0.86], [0.03, 0.94], [0, 0.98]], { segments: 8 }));
    });
    // Lilies on the still water.
    for (let i = 0; i < 7; i++) {
      const [x, , z] = on(0.62 + (i % 2 ? 1 : -1) * (0.05 + 0.1 * i) + (i % 2 ? 0 : -1.24), 2.24, 0);
      look(b, i % 2 ? '#5fa05c' : '#86bd62', PATTERN.none, 'lily', () => b.at(translation(x, 0.14, z), () => b.lathe([[0.1, 0], [0, 0.004]], { segments: 9 })));
      if (i % 3 === 0) look(b, '#fbd0dc', PATTERN.none, 'lily-bloom', () => ball(b, x, 0.17, z, 0.05, 0.04, 6));
    }
    return b.build();
  });
}

export function libraryRuin(): MeshData {
  return cached('ruin-library-old', () => {
    const b = new MeshBuilder({ ink: 'library-old' });
    base(b, true);
    const F = 0.2, seg = 34, H = Math.PI / 2, step = (SPRING - F - 0.06) / ROWS;
    /** How high the shell stands at a stretch of it: whole at the back left, stepping down to its right mouth. */
    const top = (i: number): number => {
      const u = (i + 0.5) / seg;
      return Math.min(SPRING, F + 0.5 + 3.4 * Math.max(0, 1.12 - Math.abs(u - 0.66) * 1.75) - 0.35 + (chance(i, 3) - 0.5) * 0.4);
    };
    b.at(translation(0, 0, CZ), () => {
      for (let i = 0; i < seg; i++) {
        const t0 = A0 + (i / seg) * Math.PI, t1 = A0 + ((i + 1) / seg) * Math.PI, y = Math.round(top(i) / 0.2) * 0.2;
        look(b, R.old, PATTERN.stone, 'shell', () => sweep(b, [[OUT, 0], [OUT, y]], t0, t1, 1));
        look(b, '#6b5646', PATTERN.none, 'case', () => sweep(b, [[IN, F], [IN, y]], t0, t1, 1, true));
        look(b, '#e6e1d2', PATTERN.none, 'shell-top', () => b.quad(on(t0, OUT, y), on(t1, OUT, y), on(t1, IN, y), on(t0, IN, y)));
        for (const [n, t, s] of [[i + 1, t1, 1], [i - 1, t0, -1]] as const) {
          const lo = n < 0 || n >= seg ? 0 : Math.round(top(n) / 0.2) * 0.2;
          if (lo >= y) continue;
          look(b, R.oldShade, PATTERN.none, 'shell-end', () => (s > 0 ? b.quad(on(t, OUT, lo), on(t, IN, lo), on(t, IN, y), on(t, OUT, y)) : b.quad(on(t, IN, lo), on(t, OUT, lo), on(t, OUT, y), on(t, IN, y))));
        }
        // What is left of the shelves, and here and there a run of books.
        for (let k = 0; k < ROWS; k++) {
          const sy = F + 0.03 + k * step;
          if (sy > y - 0.15 || chance(i * 5 + k, 7) < 0.18) continue;
          look(b, OLD_WOOD, PATTERN.none, 'shelf', () => {
            sweep(b, [[IN - 0.22, sy], [IN - 0.22, sy + 0.045]], t0, t1, 1, true);
            sweep(b, [[IN, sy + 0.045], [IN - 0.22, sy + 0.045]], t0, t1, 1);
            sweep(b, [[IN - 0.22, sy], [IN, sy]], t0, t1, 1);
          });
          if (k > 0 && chance(i + k * 11, 9) < 0.45 && y - sy > 0.5) books(b, sy + 0.045, step - 0.06, t0, t1, i + k, 0.75);
        }
      }
      // A horn of the half dome, over the part that stands.
      const cols = 22;
      for (let j = 0; j < cols; j++) for (let i = 0; i < 7; i++) {
        const t0 = Math.PI * 0.92 + (j / cols) * 1.62, t1 = Math.PI * 0.92 + ((j + 1) / cols) * 1.62, u = Math.abs((j + 0.5) / cols - 0.52);
        if (u > 0.52 - 0.055 * i + (chance(j * 7 + i, 5) - 0.5) * 0.12) continue;
        const p0 = (i / 9) * H, p1 = ((i + 1) / 9) * H, P = (t: number, p: number, r: number): Vec3 => on(t, r * Math.cos(p), SPRING - 0.02 + r * 0.98 * Math.sin(p)), N = (t: number, p: number): Vec3 => on(t, Math.cos(p), Math.sin(p));
        look(b, chance(j + i * 9, 6) < 0.15 ? R.oldShade : OLD_PLUM, PATTERN.none, 'dome', () => b.quad(P(t0, p0, OUT), P(t1, p0, OUT), P(t1, p1, OUT), P(t0, p1, OUT), { normals: [N(t0, p0), N(t1, p0), N(t1, p1), N(t0, p1)] }));
        look(b, '#c2ab7c', PATTERN.none, 'dome-in', () => b.quad(P(t1, p0, IN + 0.1), P(t0, p0, IN + 0.1), P(t0, p1, IN + 0.1), P(t1, p1, IN + 0.1)));
        look(b, '#dcd6c4', PATTERN.none, 'dome-edge', () => b.quad(P(t0, p1, OUT), P(t1, p1, OUT), P(t1, p1, IN + 0.1), P(t0, p1, IN + 0.1)));
      }
      b.at(translation(-IN - 0.11, F, 0.14), () => column(b, SPRING - F - 0.3, 0.12, R.old, R.oldShade));
      b.at(translation(IN + 0.11, F, 0.14), () => look(b, R.old, PATTERN.none, 'stump', () => {
        b.boxAt([0, 0, 0], [0.36, 0.1, 0.36], { skip: ['bottom'] });
        b.lathe([[0.15, 0.1], [0.12, 0.62], [0, 0.7]], { segments: 12 });
      }));
    });
    // The fallen column across the front, the arch's stones, the sun off its keystone.
    b.at(compose(translation(0.35, 0.3, 1.55), rotationY(1.25), rotationX(1.47)), () => look(b, R.old, PATTERN.none, 'shaft', () => b.lathe([[0.14, 0], [0.12, 1.75]], { segments: 12, capTop: true, capBottom: true })));
    b.at(compose(translation(-0.9, 0.3, 2.0), rotationY(-0.4), rotationX(-0.8)), () => {
      look(b, R.old, PATTERN.none, 'keystone', () => b.box([-0.22, -0.26, -0.12], [0.22, 0.26, 0.09]));
      look(b, '#b39a58', PATTERN.none, 'sun', () => {
        ball(b, 0, 0, 0.1, 0.11, 0.11, 10);
        for (let i = 0; i < 12; i++) if (i % 5) b.at(rotationZ((i / 12) * TAU), () => b.box([-0.014, 0.13, 0.09], [0.014, i % 2 ? 0.19 : 0.23, 0.11]));
      });
    });
    // Books: heaps under the shelves, open ones afloat.
    for (let i = 0; i < 30; i++) {
      const t = Math.PI * (0.62 + 0.78 * chance(i, 51)), r = 1.05 + 0.42 * chance(i, 52), [x, , z] = on(t, r, 0), c = BOOKS[Math.floor(chance(i, 53) * BOOKS.length)]!;
      b.at(compose(translation(x, 0.22 + 0.2 * chance(i, 54) * (r > 1.25 ? 1.4 : 0.5), z + CZ), rotationY(chance(i, 55) * TAU), rotationX((chance(i, 56) - 0.5) * 0.7), rotationZ((chance(i, 57) - 0.5) * 0.6)), () => {
        look(b, c, PATTERN.none, `book${i % 4}`, () => b.box([-0.13, 0, -0.095], [0.13, 0.065, 0.095]));
        look(b, '#f3ead2', PATTERN.none, 'leaves', () => b.box([-0.118, 0.012, -0.1], [0.134, 0.053, 0.1], { skip: ['top', 'bottom', 'w'] }));
      });
    }
    for (const [i, [x, z, s]] of ([[0.55, 0.65, 0.24], [-0.6, 1.1, 0.2], [1.3, 1.45, 0.18], [-1.75, 1.45, 0.16], [0.15, 2.2, 0.17], [-0.1, 0.25, 0.18]] as const).entries()) b.at(compose(translation(x, 0.2, z), rotationY(i * 1.3), rotationZ(0.05 * (i % 2 ? 1 : -1))), () => openBook(b, s, BOOKS[i]!));
    b.at(compose(translation(-1.05, 0.34, 0.45), rotationZ(0.5)), () => {
      look(b, '#93b3bd', PATTERN.none, 'globe', () => ball(b, 0, 0, 0, 0.27, 0.27, 12));
      look(b, '#a08d58', PATTERN.none, 'globe-ring', () => ring(b, 0.3, -0.012, 0.03, 0.03, 20));
    });
    look(b, OLD_WOOD, PATTERN.none, 'ladder', () => b.at(compose(rotationY(Math.PI * 0.86), translation(0, 0.2, 0.55), rotationX(0.62)), () => {
      for (const x of [-0.15, 0.15]) b.box([x - 0.022, 0, -0.022], [x + 0.022, x < 0 ? 1.9 : 1.3, 0.022]);
      for (const k of [1, 2, 4, 5]) b.box([-0.15, k * 0.235, -0.016], [0.15, k * 0.235 + 0.03, 0.016]);
    }));
    for (const [i, [x, y, z, s]] of ([[1.75, 0.15, 0.9, 0.34], [1.45, 0.15, 0.3, 0.26], [2.2, 0.12, 1.3, 0.24], [1.0, 0.15, 1.95, 0.26], [-1.4, 0.15, 1.75, 0.28], [2.45, 0, -0.6, 0.26], [-2.35, 0.1, 0.9, 0.24], [0.55, 0.05, 2.5, 0.28]] as const).entries()) block(b, x, y, z, s, i, i % 3 ? R.old : R.oldShade);
    for (let i = 0; i < 12; i++) {
      const t = -1.2 + 2.4 * chance(i, 61), [x, , z] = on(t, 1.95 + 0.35 * chance(i, 62), 0);
      look(b, i % 2 ? '#5f9a58' : '#86b85e', PATTERN.none, 'lily', () => b.at(translation(x, 0.176 + 0.003 * (i % 3), z), () => b.lathe([[0.09 + 0.05 * chance(i, 63), 0], [0, 0.004]], { segments: 9 })));
      if (i % 4 === 0) look(b, '#f7dbe2', PATTERN.none, 'lily-bloom', () => ball(b, x, 0.22, z, 0.06, 0.045, 6));
    }
    sapling(b, 0.75, 0.18, -0.35, 2.5);
    ivy(b, 34, 0.18, (u, i) => ({ p: [Math.sin(Math.PI * 1.12) * (OUT + 0.02) + 0.3 * Math.sin(i * 2), 0.3 + 2.7 * u, CZ + Math.cos(Math.PI * 1.12) * (OUT + 0.02)], t: 0 }), 3);
    ivy(b, 32, 0.17, (u, i) => {
      const [x, , z] = on(Math.PI * 1.42 + 0.12 * Math.sin(i * 1.7), IN + 0.12 * (i % 2 ? 1 : -1), 0);
      return { p: [x, 0.4 + 2.5 * (1 - u), z + CZ], t: 0 };
    }, 6);
    ivy(b, 24, 0.16, (u, i) => ({ p: [-IN - 0.11 + 0.13 * Math.sin(i * 2.4), F + 2.4 * u, CZ + 0.27], t: 0 }), 9);
    ivy(b, 22, 0.15, (u, i) => {
      const p = 0.9 * u, [x, , z] = on(Math.PI * 0.96 + 0.05 * Math.sin(i * 2), OUT * Math.cos(p), 0);
      return { p: [x, SPRING + OUT * Math.sin(p), z + CZ], t: 0 };
    }, 12);
    for (const [i, [x, y, z, r]] of ([[1.6, 0.16, -0.5, 0.26], [-0.3, 0.2, 1.7, 0.22], [1.9, 0.16, 0.2, 0.22], [0.95, 0.4, 1.4, 0.13]] as const).entries()) moss(b, x, y, z, r, i);
    for (const [i, [x, y, z]] of ([[2.42, 0.05, 0.5], [-2.42, 0.05, 1.1], [1.7, 0.1, 1.95], [-1.9, 0.1, 1.85], [0.2, 0, 2.62], [2.2, 0.05, -1.4]] as const).entries()) weeds(b, x, y, z, 0.34 + 0.2 * chance(i, 2), i);
    flowers(b, [[2.4, 0.15, 0.9], [-1.0, 0.1, 2.35], [1.2, 0.1, 2.25], [-2.4, 0.15, 0.5]]);
    return b.build();
  });
}
