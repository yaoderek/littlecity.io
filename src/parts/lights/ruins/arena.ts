// The Arena (Home 35): a round of two storeys of arches with banners on its rim, rows of seats inside going down to a floor
// of sand, a striped awning over half of them, and a great gate in front. In ruin: the old broken ring everybody knows, high
// behind and worn down to the ground before, grass on the sand, a tree in the royal box.
// Frame and hand: ./kit.ts. Five squares across.

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { tube } from '@/parts/ground/kit';
import { ball, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { block, chance, column, facing, flowers, ivy, look, moss, on, opening, RUIN_LOOK as R, sapling, sweep, weeds } from './kit';

const HONEY = '#f7dfb2', HONEY_DARK = '#dcb988', CREAM = '#fff8e8', RED = '#d9533f', SAND = '#f0d79c', SHADOW = '#8a6248', OLD = '#d3c4a3', OLD_DARK = '#b3a283', OLD_TOP = '#e6dcc2';
/** The ground's level; the storeys' tops; the ring outside, the sand inside; the arches round; the seats' rows; half the gate's opening. */
const T = 0.2, ONE = 1.5, TWO = 2.72, TOP = 3.02, OUT = 2.34, IN = 1.02, BAYS = 18, ROWS = 5, GATE = 0.34;

const bays = (fn: (t: number, i: number) => void): void => {
  for (let i = 0; i < BAYS; i++) {
    const t = ((i + 0.5) / BAYS) * TAU;
    if (Math.min(t, TAU - t) > GATE) fn(t, i);
  }
};

export function arenaWhole(): MeshData {
  return cached('ruin-arena', () => {
    const b = new MeshBuilder({ ink: 'arena' }), g = GATE - 0.02, seg = 48;
    look(b, HONEY_DARK, PATTERN.stone, 'foot', () => b.lathe([[2.5, -1.2], [2.5, T - 0.06]], { segments: seg }));
    look(b, CREAM, PATTERN.none, 'foot-top', () => b.lathe([[2.5, T - 0.06], [2.55, T - 0.05], [2.55, T], [0, T]], { segments: seg }));
    look(b, SAND, PATTERN.none, 'sand', () => b.lathe([[IN + 0.02, T + 0.01], [0, T + 0.012]], { segments: 36 }));
    look(b, '#e2c07c', PATTERN.none, 'sand-ring', () => b.lathe([[0.62, T + 0.016], [0.56, T + 0.016]], { segments: 30 }));
    // Outside: two storeys, an attic, a cornice over each.
    look(b, HONEY, PATTERN.stone, 'wall', () => sweep(b, [[OUT, T], [OUT, TOP]], g, TAU - g, seg));
    look(b, CREAM, PATTERN.none, 'cornice', () => {
      for (const [y, d] of [[ONE, 0.09], [TWO, 0.08], [TOP, 0.13]] as const) sweep(b, [[OUT, y - 0.09], [OUT + d, y - 0.04], [OUT + d, y + 0.03], [OUT - (y === TOP ? 0.22 : 0), y + 0.03]], g, TAU - g, seg);
      sweep(b, [[OUT + 0.07, T], [OUT + 0.07, T + 0.12], [OUT, T + 0.14]], g, TAU - g, seg);
    });
    bays((t, i) => {
      facing(b, t, OUT - 0.018, T + 0.12, () => opening(b, 0.44, 0.98, CREAM, SHADOW, `low${i % 3}`, true));
      facing(b, t, OUT - 0.018, ONE + 0.1, () => {
        opening(b, 0.4, 0.86, CREAM, SHADOW, `up${i % 3}`, i % 2 === 1);
        // A white figure in every other arch.
        if (i % 2) look(b, '#fffdf6', PATTERN.none, 'figure', () => {
          b.boxAt([0, 0, 0.05], [0.2, 0.09, 0.1]);
          b.at(translation(0, 0.09, 0.05), () => b.lathe([[0.075, 0], [0.05, 0.2], [0.078, 0.34], [0.03, 0.42]], { segments: 8 }));
          ball(b, 0, 0.56, 0.05, 0.05, 0.055, 7);
        });
        else look(b, RED, PATTERN.none, 'hanging', () => b.polygon([[-0.15, 0.74, 0.03], [-0.15, 0.32, 0.03], [0, 0.22, 0.03], [0.15, 0.32, 0.03], [0.15, 0.74, 0.03]]));
      });
      const s = t + TAU / BAYS / 2;
      if (Math.min(s, TAU - s) > GATE + 0.02) facing(b, s, OUT - 0.01, T, () => look(b, CREAM, PATTERN.none, `half${i % 3}`, () => {
        for (const [y0, y1] of [[0.12, ONE - T - 0.08], [ONE - T + 0.03, TWO - T - 0.08]] as const) {
          b.box([-0.05, y0, 0], [0.05, y1, 0.07], { skip: ['n', 'bottom', 'top'] });
          b.box([-0.075, y1 - 0.09, 0], [0.075, y1, 0.09], { skip: ['n'] });
        }
      }));
    });
    // Inside: the seats down to the sand, stairs between them, a red wall round the floor.
    const w = (OUT - 0.22 - IN) / ROWS, h = (TOP - 0.28 - T - 0.42) / ROWS;
    for (let k = 0; k < ROWS; k++) {
      const r0 = IN + k * w, y = T + 0.42 + k * h;
      look(b, k ? HONEY_DARK : RED, PATTERN.none, k ? 'riser' : 'ring-wall', () => sweep(b, [[r0, k ? y - h : T], [r0, y]], g + 0.12, TAU - g - 0.12, seg, true));
      look(b, k % 2 ? CREAM : HONEY, PATTERN.none, `seat${k % 2}`, () => sweep(b, [[r0 + w, y], [r0, y]], g, TAU - g, seg));
    }
    look(b, HONEY_DARK, PATTERN.none, 'riser', () => sweep(b, [[OUT - 0.22, T + 0.42 + (ROWS - 1) * h], [OUT - 0.22, TOP + 0.03]], g, TAU - g, seg, true));
    look(b, R.gold, PATTERN.none, 'ring-gilt', () => sweep(b, [[IN - 0.012, T + 0.35], [IN - 0.012, T + 0.42]], g + 0.12, TAU - g - 0.12, seg, true));
    for (let i = 0; i < 6; i++) b.at(rotationY(0.9 + (i / 5) * (TAU - 1.8)), () => look(b, CREAM, PATTERN.none, 'aisle', () => {
      for (let k = 0; k < ROWS * 2 - 2; k++) b.box([-0.07, T + 0.42, IN + 0.02 + (k * w) / 2], [0.07, T + 0.43 + (Math.ceil(k / 2) * h + Math.floor(k / 2) * h) / 2, IN + 0.02 + ((k + 1) * w) / 2 + 0.01], { skip: ['bottom', 's'] });
    }));
    // People's cushions and parasols, dots of colour in the rows.
    for (let i = 0; i < 46; i++) {
      const t = g + 0.25 + (TAU - 2 * g - 0.5) * chance(i, 31), k = 1 + Math.floor(chance(i, 32) * (ROWS - 1)), [x, , z] = on(t, IN + (k + 0.45) * w, 0);
      look(b, [RED, '#4a86bd', '#f2c23a', '#ffffff', '#6cae72'][i % 5]!, PATTERN.none, `seat-dot${i % 5}`, () => b.at(compose(translation(x, T + 0.42 + k * h, z), rotationY(t)), () => b.boxAt([0, 0, 0], [0.11, 0.05, 0.1], { skip: ['bottom'] })));
    }
    // The ends of the ring by the gate, and the gate.
    for (const s of [-1, 1]) {
      const t = s * g;
      look(b, HONEY, PATTERN.stone, 'end', () => {
        const pts: Vec3[] = [on(t, OUT, T), on(t, OUT, TOP + 0.03), on(t, OUT - 0.22, TOP + 0.03)];
        for (let k = ROWS - 1; k >= 0; k--) pts.push(on(t, IN + (k + 1) * w, T + 0.42 + k * h), on(t, IN + k * w, T + 0.42 + k * h));
        pts.push(on(t, IN, T));
        for (let k = 0; k < ROWS; k++) {
          const q: Vec3[] = [on(t, IN + k * w, T), on(t, IN + (k + 1) * w, T), on(t, IN + (k + 1) * w, T + 0.42 + k * h), on(t, IN + k * w, T + 0.42 + k * h)];
          b.polygon(s > 0 ? q.reverse() : q);
        }
      });
    }
    b.at(translation(0, T, OUT - 0.28), () => {
      const top = 3.0;
      look(b, HONEY, PATTERN.stone, 'gate', () => {
        for (const s of [-1, 1]) b.box([s > 0 ? 0.42 : -0.92, 0, -0.34], [s > 0 ? 0.92 : -0.42, top, 0.36], { skip: ['bottom'] });
        b.box([-0.42, 1.62, -0.34], [0.42, top, 0.36]);
      });
      look(b, CREAM, PATTERN.none, 'gate-arch', () => {
        for (const z of [0.36]) for (let i = 0; i < 9; i++) b.at(compose(translation(0, 1.2, z), rotationZ(((i + 0.5) / 9 - 0.5) * Math.PI)), () => b.box([-0.08, 0.4, -0.02], [0.08, i === 4 ? 0.62 : 0.54, 0.04]));
        for (const s of [-1, 1]) b.at(translation(s * 0.67, 0, 0.42), () => column(b, 1.92, 0.085, CREAM, HONEY_DARK));
        b.box([-1.0, 1.92, -0.4], [1.0, 2.06, 0.58]);
        b.box([-1.0, top - 0.02, -0.42], [1.0, top + 0.1, 0.5]);
      });
      look(b, CREAM, PATTERN.none, 'gate-gable', () => {
        b.polygon([[-1.0, top + 0.1, 0.44], [1.0, top + 0.1, 0.44], [0, top + 0.56, 0.44]]);
        b.polygon([[1.0, top + 0.1, -0.36], [-1.0, top + 0.1, -0.36], [0, top + 0.56, -0.36]]);
      });
      look(b, RED, PATTERN.shingles, 'gate-roof', () => {
        for (const s of [-1, 1]) {
          const q: Vec3[] = [[s * 1.08, top + 0.09, 0.52], [s * 1.08, top + 0.09, -0.44], [0, top + 0.62, -0.44], [0, top + 0.62, 0.52]];
          b.polygon(s > 0 ? q : q.reverse());
          const e: Vec3[] = [[s * 1.08, top + 0.03, 0.52], [s * 1.08, top + 0.09, 0.52], [0, top + 0.62, 0.52], [0, top + 0.55, 0.52]];
          b.polygon(s > 0 ? e : e.reverse());
        }
      });
      // A gold wreath in the gable; over the arch, a frieze of red; two golden lions' heads.
      look(b, R.gold, PATTERN.none, 'wreath', () => {
        for (let i = 0; i < 11; i++) if (i !== 5) ball(b, 0.13 * Math.sin((i / 11) * TAU + Math.PI + 0.28), top + 0.26 + 0.13 * Math.cos((i / 11) * TAU + Math.PI + 0.28), 0.46, 0.036, 0.036, 6);
        for (const s of [-1, 1]) ball(b, s * 0.67, 2.5, 0.38, 0.14, 0.14, 10);
        ball(b, 0, top + 0.76, 0.04, 0.09, 0.09, 8);
      });
      look(b, RED, PATTERN.none, 'gate-banner', () => {
        b.polygon([[-0.3, 2.94, 0.375], [-0.3, 2.2, 0.375], [0, 2.06, 0.375], [0.3, 2.2, 0.375], [0.3, 2.94, 0.375]]);
      });
      look(b, R.gold, PATTERN.none, 'gate-sun', () => ball(b, 0, 2.6, 0.38, 0.12, 0.12, 10));
      look(b, CREAM, PATTERN.none, 'steps', () => b.box([-0.62, -0.5, 0.4], [0.62, -0.08, 0.66], { skip: ['bottom', 'n'] }));
      // The way in, straight through to the sand.
      look(b, SAND, PATTERN.none, 'way', () => b.quad([-0.42, 0.008, 0.36], [0.42, 0.008, 0.36], [0.42, 0.008, -1.1], [-0.42, 0.008, -1.1]));
      look(b, HONEY, PATTERN.none, 'gate-in', () => {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI, c = ((i + 1) / 10) * Math.PI, P = (t: number, z: number): Vec3 => [0.42 * Math.cos(t), 1.2 + 0.42 * Math.sin(t), z];
          for (const z of [0.362, -0.342]) {
            const p = P(a, z), q = P(c, z);
            if (z > 0) b.quad(q, p, [p[0], 1.63, z], [q[0], 1.63, z]);
            else b.quad(p, q, [q[0], 1.63, z], [p[0], 1.63, z]);
          }
        }
      });
    });
    // The awning over the back half: red and white sails from masts on the rim to a rope over the sand.
    for (let i = 0; i < 14; i++) {
      const t0 = Math.PI * 0.62 + (i / 14) * Math.PI * 0.76, t1 = Math.PI * 0.62 + ((i + 1) / 14) * Math.PI * 0.76, m = (t0 + t1) / 2;
      const P = (t: number, u: number): Vec3 => on(t, OUT + 0.02 - u * 0.86, TOP + 0.62 - u * 0.24 - 0.12 * Math.sin(u * Math.PI));
      look(b, i % 2 ? '#fffaf0' : RED, PATTERN.none, `sail${i % 2}`, () => {
        for (let k = 0; k < 4; k++) {
          const a = k / 4, c = (k + 1) / 4;
          b.quad(P(t0, a), P(t1, a), P(t1, c), P(t0, c));
          b.quad(P(t0, c), P(t1, c), P(t1, a), P(t0, a));
        }
        const A = P(t0, 1), C = P(t1, 1), D = P(m, 1.09);
        b.polygon([A, C, [D[0], D[1] - 0.14, D[2]]]);
        b.polygon([[D[0], D[1] - 0.14, D[2]], C, A]);
      });
      if (i % 2 === 0) look(b, SHADOW, PATTERN.none, 'mast', () => tube(b, [on(t0, OUT + 0.04, TOP - 0.3), on(t0, OUT + 0.04, TOP + 0.78)], 0.026, { seg: 5 }));
    }
    // Banners on the rest of the rim.
    for (const [i, t] of [0.62, 1.05, 1.48, TAU - 0.62, TAU - 1.05, TAU - 1.48].entries()) facing(b, t, OUT - 0.02, TOP, () => {
      look(b, SHADOW, PATTERN.none, 'mast', () => b.boxAt([0, 0, 0], [0.04, 1.0, 0.04], { skip: ['bottom'] }));
      look(b, R.gold, PATTERN.none, 'mast-ball', () => ball(b, 0, 1.04, 0, 0.05, 0.05, 7));
      look(b, i % 2 ? '#4a86bd' : RED, PATTERN.none, `flag${i % 2}`, () => {
        const f: Vec3[] = [[0.02, 0.96, 0], [0.02, 0.62, 0], [0.24, 0.66, 0.05], [0.46, 0.58, 0], [0.38, 0.76, 0], [0.46, 0.92, 0], [0.24, 1.0, 0.05]];
        b.polygon(f);
        b.polygon([...f].reverse());
      });
    });
    return b.build();
  });
}

export function arenaRuin(): MeshData {
  return cached('ruin-arena-old', () => {
    const b = new MeshBuilder({ ink: 'arena-old' }), n = 54;
    look(b, OLD_DARK, PATTERN.stone, 'foot', () => b.lathe([[2.5, -1.2], [2.5, T - 0.06]], { segments: 48 }));
    look(b, '#b9b07c', PATTERN.grass, 'foot-top', () => b.lathe([[2.5, T - 0.06], [2.55, T - 0.05], [2.55, T], [0, T]], { segments: 48 }));
    look(b, '#a3bd70', PATTERN.grass, 'sand', () => b.lathe([[IN + 0.02, T + 0.01], [0, T + 0.012]], { segments: 36 }));
    look(b, '#d9c691', PATTERN.none, 'bare', () => b.at(translation(0.15, 0, 0.2), () => b.lathe([[0.5, T + 0.018], [0, T + 0.02]], { segments: 14 })));
    const back = Math.PI * 1.08;
    /** How high the ring stands round it: the outer wall, and the seats within. */
    const wall = (i: number): number => {
      const t = ((((i % n) + n) % n) + 0.5) / n * TAU, c = 0.5 + 0.5 * Math.cos(t - back), h = c > 0.62 ? TOP : c > 0.42 ? TWO - 0.1 : c > 0.24 ? ONE + 0.12 : c > 0.1 ? 0.8 : T;
      return h === TOP || h === T ? h : Math.max(T, h + Math.round((chance(i, 3) - 0.5) * 3) * 0.16);
    };
    const quad = (o: number, k: number, y0: number, y1: number, t0: number, t1: number): void => {
      // A block of the ring: outer and inner faces, its top, and the ends that show.
      look(b, OLD, PATTERN.stone, 'wall', () => sweep(b, [[o, y0], [o, y1]], t0, t1, 1));
      look(b, OLD_DARK, PATTERN.stone, 'wall-in', () => sweep(b, [[k, y0], [k, y1]], t0, t1, 1, true));
      look(b, OLD_TOP, PATTERN.none, 'wall-top', () => b.quad(on(t0, o, y1), on(t1, o, y1), on(t1, k, y1), on(t0, k, y1)));
    };
    const ends = (o: number, k: number, y0: number, h: (i: number) => number): void => {
      for (let i = 0; i < n; i++) for (const s of [1, -1]) {
        const y = h(i), lo = Math.max(y0, h(i + s)), t = ((i + (s > 0 ? 1 : 0)) / n) * TAU;
        if (lo >= y) continue;
        look(b, OLD_DARK, PATTERN.none, 'wall-end', () => (s > 0 ? b.quad(on(t, o, lo), on(t, k, lo), on(t, k, y), on(t, o, y)) : b.quad(on(t, k, lo), on(t, o, lo), on(t, o, y), on(t, k, y))));
      }
    };
    for (let i = 0; i < n; i++) if (wall(i) > T) quad(OUT, OUT - 0.24, T, wall(i), (i / n) * TAU, ((i + 1) / n) * TAU);
    ends(OUT, OUT - 0.24, T, wall);
    // Its arches: daylight through those of the upper storey where the seats behind are gone.
    for (let i = 0; i < BAYS; i++) {
      const t = ((i + 0.5) / BAYS) * TAU, y = Math.min(...[0, 1, 2].map((k) => wall(i * 3 + k)));
      if (y > ONE - 0.05) facing(b, t, OUT - 0.018, T + 0.12, () => opening(b, 0.44, 0.98, OLD_TOP, R.hollow, `low${i % 3}`));
      if (y > TWO - 0.25) facing(b, t, OUT - 0.018, ONE + 0.1, () => opening(b, 0.4, 0.86, OLD_TOP, '#8fa3a8', `up${i % 3}`));
      if (y > TWO - 0.25) facing(b, t + Math.PI, -(OUT - 0.258), ONE + 0.1, () => opening(b, 0.4, 0.86, OLD_TOP, '#8fa3a8', `upin${i % 3}`));
      const s = t + TAU / BAYS / 2, y2 = Math.min(wall(i * 3 + 2), wall(i * 3 + 3));
      if (y2 > ONE - 0.1) facing(b, s, OUT - 0.01, T, () => look(b, OLD_TOP, PATTERN.none, `half${i % 3}`, () => {
        b.box([-0.05, 0, 0], [0.05, ONE - T - 0.08, 0.07], { skip: ['n', 'bottom'] });
        if (y2 > TWO - 0.1) b.box([-0.05, ONE - T + 0.03, 0], [0.05, TWO - T - 0.08, 0.07], { skip: ['n', 'bottom'] });
      }));
    }
    look(b, OLD_TOP, PATTERN.none, 'cornice', () => {
      for (const [y, need] of [[ONE, ONE + 0.05], [TWO, TWO], [TOP, TOP - 0.02]] as const) for (let i = 0; i < n; i++) if (wall(i) > need && chance(i, Math.round(y * 9)) > 0.12) sweep(b, [[OUT, y - 0.09], [OUT + 0.09, y - 0.04], [OUT + 0.09, y + 0.03], [OUT, y + 0.03]], (i / n) * TAU, ((i + 1) / n) * TAU, 1);
    });
    // The seats: whole rows under the high wall, a few stones of them in front.
    const w = (OUT - 0.24 - IN) / ROWS, h = (TWO - 0.35 - T - 0.36) / ROWS;
    for (let i = 0; i < n; i++) {
      const c = 0.5 + 0.5 * Math.cos(((i + 0.5) / n) * TAU - back), t0 = (i / n) * TAU, t1 = ((i + 1) / n) * TAU;
      for (let k = 0; k < ROWS; k++) {
        if (c < 0.1 + 0.12 * k || (k < 2 ? chance(i + k * 60, 5) < 0.1 + (0.5 - c) * 0.6 : chance(i + k * 60, 5) < 0.07)) continue;
        const y = T + 0.36 + k * h, r = IN + k * w;
        look(b, OLD_DARK, PATTERN.none, 'riser', () => {
          sweep(b, [[r, T], [r, y]], t0, t1, 1, true);
          b.quad(on(t1, r + w, T), on(t1, r, T), on(t1, r, y), on(t1, r + w, y));
          b.quad(on(t0, r, T), on(t0, r + w, T), on(t0, r + w, y), on(t0, r, y));
        });
        look(b, chance(i * 3 + k, 8) < 0.22 ? '#a9bb76' : k % 2 ? OLD_TOP : OLD, PATTERN.none, `seat${k % 2}`, () => sweep(b, [[r + w, y], [r, y]], t0, t1, 1));
      }
    }
    // The gate: one pier with its column, the other a heap, the gable's peak lying before it.
    b.at(translation(0, T, OUT - 0.28), () => {
      look(b, OLD, PATTERN.stone, 'gate', () => {
        b.box([-0.92, 0, -0.34], [-0.42, 2.2, 0.36], { skip: ['bottom'] });
        b.box([-0.92, 2.2, -0.34], [-0.62, 2.5, 0.1], { skip: ['bottom'] });
        b.box([0.42, 0, -0.34], [0.92, 0.7, 0.36], { skip: ['bottom'] });
        b.box([0.6, 0.7, -0.34], [0.92, 1.05, 0.1], { skip: ['bottom'] });
      });
      b.at(translation(-0.67, 0, 0.42), () => column(b, 1.92, 0.085, OLD_TOP, OLD_DARK));
      look(b, OLD_TOP, PATTERN.none, 'gate-arch', () => {
        b.box([-1.0, 1.92, -0.4], [-0.36, 2.06, 0.58]);
        for (let i = 5; i < 9; i++) b.at(compose(translation(0, 1.2, 0.0), rotationZ(((i + 0.5) / 9 - 0.5) * Math.PI)), () => b.box([-0.085, 0.4, -0.3], [0.085, 0.6, 0.38]));
      });
      look(b, OLD_TOP, PATTERN.none, 'stump', () => b.at(translation(0.67, 0, 0.42), () => b.lathe([[0.12, 0], [0.12, 0.1], [0.09, 0.12], [0.085, 0.42], [0, 0.48]], { segments: 12 })));
    });
    b.at(compose(translation(0.55, T + 0.1, 2.3), rotationY(-0.4), rotationX(-1.0)), () => {
      look(b, OLD_TOP, PATTERN.none, 'gable', () => {
        b.polygon([[-0.55, 0, 0.08], [0.45, 0, 0.08], [0.0, 0.46, 0.08]]);
        b.polygon([[0.45, 0, -0.08], [-0.55, 0, -0.08], [0.0, 0.46, -0.08]]);
        b.quad([0.45, 0, 0.08], [0.45, 0, -0.08], [0, 0.46, -0.08], [0, 0.46, 0.08]);
        b.quad([-0.55, 0, -0.08], [-0.55, 0, 0.08], [0, 0.46, 0.08], [0, 0.46, -0.08]);
      });
      look(b, '#b39a58', PATTERN.none, 'wreath', () => {
        for (let i = 0; i < 11; i++) if (i % 4 !== 1) ball(b, 0.11 * Math.sin((i / 11) * TAU), 0.17 + 0.11 * Math.cos((i / 11) * TAU), 0.09, 0.034, 0.034, 6);
      });
    });
    // A white figure on its side in the sand, a rag of red still on its mast.
    b.at(compose(translation(-0.35, T + 0.09, 0.55), rotationY(0.9), rotationX(1.5)), () => look(b, '#ece6d6', PATTERN.none, 'figure', () => {
      b.lathe([[0.13, 0], [0.09, 0.34], [0.135, 0.58], [0.05, 0.7]], { segments: 10, capBottom: true });
      ball(b, 0, 0.8, 0, 0.09, 0.1, 8);
    }));
    facing(b, back - 0.5, OUT - 0.12, TOP, () => {
      look(b, OLD_DARK, PATTERN.none, 'mast', () => b.boxAt([0, 0, 0], [0.045, 0.95, 0.045], { skip: ['bottom'] }));
      look(b, '#b9705f', PATTERN.none, 'rag', () => {
        const f: Vec3[] = [[0.02, 0.92, 0], [0.02, 0.6, 0], [0.16, 0.56, 0.04], [0.2, 0.7, 0.03], [0.34, 0.66, 0], [0.3, 0.84, 0.02], [0.18, 0.88, 0.04]];
        b.polygon(f);
        b.polygon([...f].reverse());
      });
    });
    for (const [i, [x, y, z, s]] of ([[1.6, T, 1.35, 0.34], [2.05, T, 0.7, 0.28], [1.2, T, 1.75, 0.26], [0.85, T, 1.35, 0.3], [2.2, T, 1.15, 0.24], [-1.5, T, 1.5, 0.3], [-1.85, T, 1.05, 0.24], [0.45, T, 0.7, 0.24], [0.7, T, -0.35, 0.2], [1.55, 0.05, 2.1, 0.24], [-1.1, 0.05, 2.4, 0.24], [0.05, T, 1.75, 0.2], [2.5, 0, 0.1, 0.24]] as const).entries()) block(b, x, y, z, s, i, i % 3 ? OLD : OLD_TOP);
    sapling(b, 0.0, T, -0.45, 2.2);
    ivy(b, 36, 0.18, (u, i) => ({ p: on(back + 0.95 + 0.14 * Math.sin(i * 1.9), OUT + 0.03, T + 2.4 * u), t: 0 }), 3);
    ivy(b, 32, 0.17, (u, i) => ({ p: on(back - 1.15 + 0.12 * Math.sin(i * 2.3), OUT - 0.12 + (i % 2 ? 0.15 : -0.15), T + 0.2 + 1.9 * (1 - u)), t: 0 }), 6);
    ivy(b, 20, 0.15, (u, i) => ({ p: [-0.67 + 0.22 * Math.sin(i * 2.1), T + 1.9 * u, OUT + 0.1], t: 0 }), 9);
    ivy(b, 28, 0.17, (u, i) => ({ p: on(back - 0.25 + 0.7 * u, OUT - 0.12 + 0.13 * Math.sin(i * 2), TOP + 0.02), t: 0 }), 11);
    for (const [i, [x, y, z, r]] of ([[0.55, T, 1.1, 0.26], [-0.7, T, 0.1, 0.24], [1.9, T, 1.65, 0.2], [-1.7, T, 1.35, 0.24], [0.4, T, -0.7, 0.22], [2.2, T, 0.35, 0.22]] as const).entries()) moss(b, x, y, z, r, i);
    for (const [i, [x, y, z]] of ([[1.0, T, 0.95], [-0.8, T, 0.75], [2.4, T, 0.85], [1.35, T, 2.05], [-1.35, T, 1.95], [0.2, T, 2.4], [0.75, T, 0.1], [-2.3, T, 0.9]] as const).entries()) weeds(b, x, y, z, 0.3 + 0.18 * chance(i, 2), i);
    flowers(b, [[0.3, T, 0.95], [-0.55, T, -0.35], [0.8, T, 0.45], [1.7, T, 1.0], [-1.2, T, 1.75], [2.2, T, 1.5], [-0.15, T, 1.3]]);
    return b.build();
  });
}
