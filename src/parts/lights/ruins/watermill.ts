// The Water Mill (Home 35): a tall mill house of stone and timber under a red roof, and beside it, taller than its door by
// three, a great wheel turned by water off a stone aqueduct. In ruin: the wheel split and half down in its dry race, the
// aqueduct broken after its first arch, the roof bare rafters, water weed and ivy over all.
// Frame and hand: ./kit.ts. Five squares across. The wheel is a mesh of its own, its axle along X (src/life/lights/ruins).

import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { ball, TAU } from '@/parts/monuments/kit';
import { cached } from '../art';
import { block, chance, flowers, headed, ivy, look, moss, RUIN_LOOK as R, sapling, weeds, window } from './kit';

const RED = '#d9694f', RED_DARK = '#b5503c', TIMBER = '#8a5a3c', WOOD = '#b98352', WOOD_DARK = '#8f6038', WATER = '#8fd0ee', FOAM = '#eefaff';
const OLD_WOOD = '#8b7a66', OLD_WOOD_DARK = '#6d5f50';
/** The house's box, its floor and eaves and ridge; the wheel's middle, radius and width; the race's sides. */
const X0 = -2.1, X1 = 0.5, Z0 = -1.35, Z1 = 1.35, T = 0.26, MID = 1.85, EAVE = 2.95, RIDGE = 4.7;
export const WATERMILL = { at: [1.42, 2.02, 0] as const, r: 1.78, wide: 0.78 } as const;
const RACE0 = 0.86, RACE1 = 1.98;

function base(b: MeshBuilder, old: boolean): void {
  const stone = old ? R.oldShade : R.shade, top = old ? R.old : R.trim;
  look(b, stone, PATTERN.stone, 'foot', () => b.box([-2.36, -1.2, -1.7], [0.86, T - 0.06, 1.7], { skip: ['bottom', 'top'] }));
  look(b, top, PATTERN.paving, 'yard', () => b.box([-2.42, T - 0.07, -1.76], [RACE0, T, 1.76], { skip: ['bottom'] }));
  // The race the wheel stands in: two walls and the water between.
  look(b, stone, PATTERN.stone, 'race', () => {
    b.box([RACE0, -1.2, -2.2], [RACE0 + 0.14, T + 0.02, 2.3], { skip: ['bottom'] });
    b.box([RACE1 + 0.02, -1.2, -2.2], [RACE1 + 0.34, T + 0.02, 2.3], { skip: ['bottom'] });
    b.box([RACE0, -1.2, -2.4], [RACE1 + 0.34, T + 0.02, -2.15], { skip: ['bottom'] });
    b.box([RACE0, -1.2, 2.2], [RACE1 + 0.34, 0.06, 2.4], { skip: ['bottom'] });
  });
  look(b, old ? '#7f9a72' : WATER, PATTERN.none, 'race-water', () => b.box([RACE0 + 0.14, 0, -2.15], [RACE1 + 0.02, old ? 0.05 : 0.12, 2.2], { skip: ['bottom'] }));
  // The axle's far bearing.
  look(b, top, PATTERN.none, 'bearing', () => b.box([RACE1 + 0.02, T, -0.24], [RACE1 + 0.34, WATERMILL.at[1] - 0.12, 0.24], { skip: ['bottom'] }));
  look(b, stone, PATTERN.none, 'bearing-cap', () => b.box([RACE1, WATERMILL.at[1] - 0.12, -0.3], [RACE1 + 0.36, WATERMILL.at[1] + 0.1, 0.3]));
  // The steps to the door.
  look(b, top, PATTERN.none, 'steps', () => {
    b.box([-1.32, -0.4, 1.76], [-0.28, T - 0.09, 2.02], { skip: ['bottom', 'n'] });
    b.box([-1.4, -0.4, 2.02], [-0.2, T - 0.18, 2.28], { skip: ['bottom', 'n'] });
  });
}

/** One gable end's outline over the timber storey. */
const gable = (z: number): Vec3[] => [[X0 - 0.1, EAVE, z], [X1 + 0.1, EAVE, z], [(X0 + X1) / 2, RIDGE - 0.12, z]];

function beams(b: MeshBuilder, z: number, s: number, colour: string): void {
  const f = z + s * 0.045, bar = (x0: number, y0: number, x1: number, y1: number, w = 0.055): void => {
    const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    b.at(compose(translation((x0 + x1) / 2, (y0 + y1) / 2, f), rotationZ(a)), () => b.box([-len / 2, -w, -0.04], [len / 2, w, 0.04]));
  };
  look(b, colour, PATTERN.none, 'beams', () => {
    const l = X0 - 0.1, r = X1 + 0.1, m = (l + r) / 2;
    bar(l, MID + 0.06, r, MID + 0.06, 0.075);
    bar(l, EAVE - 0.05, r, EAVE - 0.05);
    for (const x of [l + 0.05, m - 0.52, m + 0.52, r - 0.05]) bar(x, MID, x, EAVE);
    bar(l + 0.1, MID + 0.12, m - 0.6, EAVE - 0.12, 0.04);
    bar(r - 0.1, MID + 0.12, m + 0.6, EAVE - 0.12, 0.04);
    bar(m, EAVE, m, RIDGE - 0.2);
    bar(m - 0.72, EAVE + 0.62, m + 0.72, EAVE + 0.62, 0.045);
  });
}

function house(b: MeshBuilder): void {
  const m = (X0 + X1) / 2;
  look(b, R.stone, PATTERN.stone, 'wall', () => b.box([X0, T, Z0], [X1, MID, Z1], { skip: ['bottom', 'top'] }));
  look(b, R.trim, PATTERN.none, 'quoins', () => {
    for (const x of [X0, X1]) for (const z of [Z0, Z1]) for (let i = 0; i < 4; i++) {
      const w = i % 2 ? 0.17 : 0.26;
      b.boxAt([x, T + i * 0.4, z], [w, 0.34, i % 2 ? 0.26 : 0.17], { skip: ['bottom'] });
    }
  });
  // The timber storey, out over the stone one.
  look(b, '#fbeed3', PATTERN.plaster, 'upper', () => b.box([X0 - 0.1, MID, Z0 - 0.1], [X1 + 0.1, EAVE, Z1 + 0.1], { skip: ['top'] }));
  look(b, '#fbeed3', PATTERN.plaster, 'gable', () => {
    b.polygon(gable(Z1 + 0.1));
    b.polygon(gable(Z0 - 0.1).reverse());
  });
  beams(b, Z1 + 0.1, 1, TIMBER);
  beams(b, Z0 - 0.1, -1, TIMBER);
  look(b, TIMBER, PATTERN.none, 'beams', () => {
    for (const z of [Z0 - 0.05, -0.45, 0.45, Z1 + 0.05]) b.box([X0 - 0.17, MID, z - 0.05], [X0 - 0.09, EAVE, z + 0.05], { skip: ['e'] });
    b.box([X0 - 0.18, MID - 0.02, Z0 - 0.1], [X0 - 0.09, MID + 0.13, Z1 + 0.1], { skip: ['e'] });
  });
  // The roof: two thick slopes, their eaves out; ridge tiles; a small gable for the sack hoist over the door.
  const over = 0.34, drop = 0.3;
  look(b, RED, PATTERN.shingles, 'roof', () => {
    for (const s of [-1, 1]) {
      const e = s * ((X1 - X0) / 2 + 0.1 + drop), y = EAVE - drop * 1.2, z0 = Z0 - 0.1 - over, z1 = Z1 + 0.1 + over;
      const A: Vec3 = [m + e, y, z1], B: Vec3 = [m + e, y, z0], C: Vec3 = [m, RIDGE, z0], D: Vec3 = [m, RIDGE, z1];
      const dn = (p: Vec3): Vec3 => [p[0], p[1] - 0.13, p[2]];
      if (s > 0) b.quad(A, B, C, D);
      else b.quad(B, A, D, C);
      const side = (p: Vec3, q: Vec3): void => {
        b.polygon([dn(p), dn(q), q, p]);
      };
      if (s > 0) {
        side(A, B);
        side(D, A);
        side(B, C);
      } else {
        side(B, A);
        side(A, D);
        side(C, B);
      }
    }
  });
  look(b, RED_DARK, PATTERN.none, 'ridge', () => b.box([m - 0.09, RIDGE - 0.06, Z0 - 0.48], [m + 0.09, RIDGE + 0.07, Z1 + 0.48]));
  // The chimney, the weathervane fish on it.
  look(b, R.shade, PATTERN.stone, 'chimney', () => b.box([X0 + 0.32, EAVE + 0.2, -0.95], [X0 + 0.8, RIDGE + 0.25, -0.47], { skip: ['bottom'] }));
  look(b, R.trim, PATTERN.none, 'chimney-cap', () => b.box([X0 + 0.25, RIDGE + 0.25, -1.02], [X0 + 0.87, RIDGE + 0.37, -0.4]));
  // The door, its round head, and the windows.
  b.at(translation(m, T, Z1), () => {
    look(b, R.trim, PATTERN.none, 'door-frame', () => b.polygon(headed(0.86, 1.36, 0.03)));
    look(b, '#4f8a7a', PATTERN.planks, 'door', () => b.polygon(headed(0.66, 1.24, 0.045)));
    look(b, R.gold, PATTERN.none, 'knob', () => ball(b, 0.2, 0.55, 0.07, 0.035, 0.035, 6));
  });
  for (const x of [X0 + 0.42, X1 - 0.4]) b.at(translation(x, T + 0.58, Z1), () => window(b, `low${x}`, 0.3, 0.6));
  for (const x of [m - 0.95, m, m + 0.95]) b.at(translation(x, MID + 0.36, Z1 + 0.1), () => window(b, `up${x}`, x === m ? 0.4 : 0.3, 0.56, TIMBER));
  b.at(translation(m, EAVE + 0.72, Z1 + 0.1), () => window(b, 'loft', 0.28, 0.46, TIMBER));
  for (const z of [-0.85, 0, 0.85]) b.at(compose(translation(X0 - 0.1, MID + 0.36, z), rotationY(-Math.PI / 2)), () => window(b, `west${z}`, 0.32, 0.56, TIMBER));
  for (const z of [-0.7, 0.7]) b.at(compose(translation(X0, T + 0.58, z), rotationY(-Math.PI / 2)), () => window(b, `westlow${z}`, 0.32, 0.64));
  // What it makes: cut Blocks stacked by the door.
  look(b, '#e8d3a8', PATTERN.none, 'blocks', () => {
    b.boxAt([X0 + 0.28, T, Z1 + 0.24], [0.34, 0.3, 0.3], { skip: ['bottom'] });
    b.boxAt([X0 + 0.66, T, Z1 + 0.24], [0.32, 0.3, 0.3], { skip: ['bottom'] });
    b.boxAt([X0 + 0.46, T + 0.3, Z1 + 0.24], [0.33, 0.29, 0.3], { skip: ['bottom'] });
  });
}

/** The aqueduct from behind, its arches, the trough and the water it lets fall on the wheel. */
function aqueduct(b: MeshBuilder, old: boolean): void {
  const x0 = RACE0 + 0.16, x1 = RACE1, top = 4.02, stone = old ? R.old : R.stone;
  const pier = (z0: number, z1: number, y: number): void => look(b, stone, PATTERN.stone, 'aqueduct', () => b.box([x0, -0.4, z0], [x1, y, z1], { skip: ['bottom'] }));
  pier(-2.52, -2.08, old ? 3.1 : top - 0.32);
  look(b, old ? R.oldShade : R.trim, PATTERN.none, 'pier-band', () => b.box([x0 - 0.05, 2.5, -2.57], [x1 + 0.05, 2.62, -2.03]));
  if (old) return;
  look(b, R.trim, PATTERN.none, 'trough', () => {
    b.box([x0 - 0.05, top - 0.32, -2.57], [x1 + 0.05, top - 0.16, -0.32]);
    b.box([x0 - 0.05, top - 0.16, -2.57], [x0 + 0.09, top + 0.06, -0.32], { skip: ['bottom'] });
    b.box([x1 - 0.09, top - 0.16, -2.57], [x1 + 0.05, top + 0.06, -0.32], { skip: ['bottom'] });
    b.box([x0 + 0.09, top - 0.16, -2.57], [x1 - 0.09, top + 0.06, -2.45], { skip: ['bottom'] });
  });
  look(b, WATER, PATTERN.none, 'trough-water', () => b.box([x0 + 0.09, top - 0.16, -2.45], [x1 - 0.09, top - 0.04, -0.32], { skip: ['bottom'] }));
  // The brace that holds the trough's end, off the house's wall.
  look(b, TIMBER, PATTERN.none, 'brace', () => {
    b.box([X1 + 0.08, top - 0.46, -0.62], [x1 + 0.06, top - 0.32, -0.46]);
    b.at(compose(translation((X1 + x0) / 2 + 0.1, top - 0.72, -0.54), rotationZ(0.75)), () => b.box([-0.42, -0.05, -0.05], [0.42, 0.05, 0.05]));
  });
  // The fall: over the lip and down the wheel's front.
  const [, cy] = WATERMILL.at, w0 = x0 + 0.12, w1 = x1 - 0.12, r = WATERMILL.r + 0.08;
  const pts: [number, number][] = [[top - 0.04, -0.32], [top - 0.08, -0.05], [cy + r * 0.98, 0.32]];
  for (let i = 1; i <= 7; i++) {
    const a = 0.2 + (i / 7) * 0.72;
    pts.push([cy + r * Math.cos(a), r * Math.sin(a)]);
  }
  // (It fills the wheel's boards and goes round with them; the rest falls clear in a thin sheet.)
  pts.push([pts.at(-1)![0] - 0.5, pts.at(-1)![1] + 0.2]);
  look(b, WATER, PATTERN.none, 'fall', () => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [y0, z0] = pts[i]!, [y1, z1] = pts[i + 1]!;
      b.quad([w0, y1, z1], [w1, y1, z1], [w1, y0, z0], [w0, y0, z0]);
      b.quad([w1, y1, z1], [w0, y1, z1], [w0, y0, z0], [w1, y0, z0]);
    }
  });
  look(b, FOAM, PATTERN.none, 'foam', () => {
    const [ye, ze] = pts.at(-1)!;
    for (let i = 0; i < 6; i++) ball(b, w0 + ((w1 - w0) * (i + 0.5)) / 6, ye + 0.05 * chance(i, 7), ze + 0.05 * (chance(i, 3) - 0.5), 0.09 + 0.04 * chance(i, 5), 0.09, 6);
    for (let i = 0; i < 9; i++) ball(b, w0 - 0.05 + ((w1 - w0 + 0.1) * (i + 0.5)) / 9, 0.13, 0.9 + 1.15 * chance(i, 3), 0.12 + 0.07 * chance(i, 5), 0.08, 6);
    for (const u of [0.22, 0.55, 0.8]) for (let i = 1; i + 1 < pts.length; i += 2) {
      const [y0, z0] = pts[i]!, [y1, z1] = pts[i + 1]!, x = w0 + (w1 - w0) * u;
      b.quad([x, y1 + 0.012, z1 + 0.02], [x + 0.05, y1 + 0.012, z1 + 0.02], [x + 0.05, y0 + 0.012, z0 + 0.02], [x, y0 + 0.012, z0 + 0.02]);
    }
  });
}

/** The wheel about its axle (along X), from angle `from` to `to` of a turn: two rims, spokes, paddles. */
function wheel(b: MeshBuilder, old: boolean, from = 0, to = 1): void {
  const { r, wide } = WATERMILL, n = 16, hw = wide / 2, wood = old ? OLD_WOOD : WOOD, dark = old ? OLD_WOOD_DARK : WOOD_DARK;
  const P = (a: number, q: number, x: number): Vec3 => [x, q * Math.cos(a), q * Math.sin(a)];
  const i0 = Math.round(from * n), i1 = Math.round(to * n);
  for (const s of [-1, 1]) {
    look(b, wood, PATTERN.none, 'rim', () => {
      for (let i = i0; i < i1; i++) {
        const a = (i / n) * TAU, c = ((i + 1) / n) * TAU, x0 = s * hw - 0.045, x1 = s * hw + 0.045;
        for (const [q0, q1] of [[r - 0.3, r - 0.04]] as const) {
          b.quad(P(a, q1, x0), P(a, q1, x1), P(c, q1, x1), P(c, q1, x0));
          b.quad(P(c, q0, x0), P(c, q0, x1), P(a, q0, x1), P(a, q0, x0));
          b.quad(P(a, q0, x1), P(c, q0, x1), P(c, q1, x1), P(a, q1, x1));
          b.quad(P(c, q0, x0), P(a, q0, x0), P(a, q1, x0), P(c, q1, x0));
        }
      }
    });
    look(b, dark, PATTERN.none, 'spoke', () => {
      for (let i = i0; i < i1; i += 2) b.at(rotationX((i / n) * TAU), () => b.box([s * hw - 0.04, 0.1, -0.05], [s * hw + 0.04, r - 0.2, 0.05]));
    });
  }
  look(b, dark, PATTERN.planks, 'paddle', () => {
    for (let i = i0; i < i1; i++) if (!old || chance(i, 8) > 0.25) b.at(rotationX(((i + 0.5) / n) * TAU), () => b.box([-hw + 0.045, r - 0.36, -0.03], [hw - 0.045, r + 0.06, 0.03]));
  });
  look(b, old ? R.iron : R.brassDark, PATTERN.none, 'hub', () => b.at(rotationZ(-Math.PI / 2), () => b.lathe([[0.2, -hw - 0.08], [0.2, hw + 0.08]], { segments: 12, capTop: true, capBottom: true })));
}
export function watermillWheel(): MeshData {
  return cached('ruin-watermill-wheel', () => {
    const b = new MeshBuilder({ ink: 'mill-wheel' });
    wheel(b, false);
    look(b, WOOD_DARK, PATTERN.none, 'axle', () => b.at(rotationZ(-Math.PI / 2), () => b.lathe([[0.09, -0.95], [0.09, 0.85]], { segments: 10, capTop: true, capBottom: true })));
    return b.build();
  });
}

export function watermillWhole(): MeshData {
  return cached('ruin-watermill', () => {
    const b = new MeshBuilder({ ink: 'watermill' });
    base(b, false);
    house(b);
    aqueduct(b, false);
    return b.build();
  });
}

export function watermillRuin(): MeshData {
  return cached('ruin-watermill-old', () => {
    const b = new MeshBuilder({ ink: 'watermill-old' }), m = (X0 + X1) / 2;
    base(b, true);
    // The stone storey, broken down in steps to its front corner; a doorway standing alone.
    const wall = (from: Vec3, to: Vec3, n: number, h: (u: number) => number, gap?: [number, number]): void => {
      const len = Math.hypot(to[0] - from[0], to[2] - from[2]), yaw = Math.atan2(to[0] - from[0], to[2] - from[2]) - Math.PI / 2;
      b.at(compose(translation(...from), rotationY(yaw)), () => {
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n, y = Math.round(h(u) / 0.2) * 0.2;
          if (y <= 0 || (gap && u > gap[0] && u < gap[1])) continue;
          look(b, R.old, PATTERN.stone, 'wall', () => b.box([(i / n) * len, 0, -0.11], [((i + 1) / n) * len, y, 0.11], { skip: ['bottom', 'top'] }));
          look(b, '#e6e1d2', PATTERN.none, 'wall-top', () => b.box([(i / n) * len, y - 0.02, -0.112], [((i + 1) / n) * len, y, 0.112], { skip: ['bottom'] }));
        }
      });
    };
    const j = (i: number): number => (chance(i, 4) - 0.5) * 0.3;
    wall([X0, T, Z0 + 0.11], [X1, T, Z0 + 0.11], 13, (u) => 2.5 - 0.5 * u + j(u * 90));
    wall([X0 + 0.11, T, Z1], [X0 + 0.11, T, Z0], 13, (u) => 0.55 + 1.9 * u * u + j(u * 70));
    wall([X1 - 0.11, T, Z1], [X1 - 0.11, T, Z0], 13, (u) => 1.35 + 0.8 * u + j(u * 50));
    wall([X0, T, Z1 - 0.11], [X1, T, Z1 - 0.11], 13, (u) => (u < 0.36 ? 0.35 : 1.5) + 0.35 * u + j(u * 30), [0.36, 0.64]);
    b.at(translation(m, T, Z1 - 0.11), () => look(b, R.old, PATTERN.none, 'door-frame', () => {
      for (const s of [-1, 1]) b.box([s * 0.43 - 0.08, 0, -0.14], [s * 0.43 + 0.08, 1.05, 0.14], { skip: ['bottom'] });
      for (let i = 0; i < 7; i++) {
        const a = ((i + 0.5) / 7) * Math.PI;
        b.at(compose(translation(0.43 * Math.cos(a), 1.05 + 0.43 * Math.sin(a), 0), rotationZ(a)), () => b.box([-0.085, -0.1, -0.14], [0.085, 0.1, 0.14]));
      }
    }));
    // Bare rafters on the back wall, one fallen across.
    look(b, OLD_WOOD_DARK, PATTERN.none, 'rafters', () => {
      const bar = (p: Vec3, len: number, yaw: number, pitch: number, w = 0.065): void => void b.at(compose(translation(...p), rotationY(yaw), rotationX(pitch)), () => b.box([-w, -w, 0], [w, w, len]));
      for (const x of [X0 + 0.25, X0 + 0.95, X0 + 1.65, X1 - 0.2]) bar([x, T + 2.25, Z0 + 0.1], 1.2 + 0.5 * chance(Math.round(x * 9), 3), 0, -0.55);
      bar([X0 + 0.1, T + 1.25, 0.7], 2.75, 1.25, 0.32);
      bar([X0 + 0.05, T + 2.35, Z0 + 0.25], 2.5, Math.PI / 2, 0.05, 0.08);
    });
    // Tiles that held on, along the back.
    look(b, '#b98a78', PATTERN.shingles, 'tiles', () => void b.at(compose(translation(X0 + 0.15, T + 2.36, Z0 + 0.12), rotationX(-0.55)), () => {
      b.box([0, 0.07, -0.2], [1.05, 0.13, 0.75]);
      b.box([1.05, 0.07, -0.2], [1.6, 0.13, 0.32]);
    }));
    // The wheel: most of it down in the race, leaning on the house; a piece of its rim in the yard.
    const [cx, cy] = WATERMILL.at;
    b.at(compose(translation(cx + 0.05, cy - 0.42, 0.1), rotationZ(0.13), rotationX(0.5)), () => wheel(b, true, 0, 0.69));
    b.at(compose(translation(-0.15, T + 0.1, 1.55), rotationY(0.4), rotationZ(Math.PI / 2 - 0.1), translation(0, -1.6, 0)), () => wheel(b, true, 0.94, 1.12));
    aqueduct(b, true);
    // The next arch's stones where they fell, and the rest.
    for (const [i, [x, y, z, s]] of ([[1.45, 0.08, -1.55, 0.42], [1.15, 0.08, -1.0, 0.3], [2.32, 0.05, -1.2, 0.34], [2.42, 0.05, 0.9, 0.24], [-1.5, T, 0.5, 0.3], [-1.1, T, 0.85, 0.22], [-0.5, T, -0.3, 0.34], [-1.9, T, 1.62, 0.28], [-0.1, 0.1, 2.1, 0.3], [-1.75, 0.02, 2.05, 0.24], [0.3, T, 0.4, 0.2]] as const).entries()) block(b, x, y, z, s, i, i % 3 ? R.old : R.oldShade);
    sapling(b, -1.35, T, -0.35, 2.1);
    ivy(b, 28, 0.17, (u, i) => ({ p: [X0 + 0.02, T + 2.0 * u, -1.1 + 0.7 * u + 0.45 * Math.sin(i * 2.1) * (1 - u * 0.6)], t: 0 }), 2);
    ivy(b, 24, 0.17, (u, i) => ({ p: [RACE0 + 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(i * 1.9)), 0.2 + 2.9 * u, -2.05], t: 0 }), 5);
    ivy(b, 16, 0.15, (u, i) => ({ p: [X1 - 0.35 + 0.3 * Math.sin(i * 2.7) * (1 - u), T + 1.7 * u, Z1 + 0.02], t: 0 }), 8);
    ivy(b, 14, 0.14, (u, i) => ({ p: [X0 + 0.3 + 2.0 * u, T + 2.45 + 0.05 * Math.sin(i * 3), Z0 + 0.24], t: 0 }), 11);
    for (const [i, [x, y, z, r]] of ([[-0.6, T, 0.2, 0.36], [-1.75, T, -0.6, 0.28], [0.15, T, 1.58, 0.22], [1.3, 0.05, 1.7, 0.3], [1.65, 0.05, 1.1, 0.22], [-2.2, T, 1.5, 0.2]] as const).entries()) moss(b, x, y, z, r, i);
    for (const [i, [x, y, z]] of ([[1.2, 0.05, 2.0], [1.7, 0.05, 1.75], [1.05, 0.05, 1.3], [1.85, 0.05, -1.8], [-2.45, 0, 0.6], [-1.0, T, 1.6], [0.25, T, -0.9], [2.45, 0, 1.9]] as const).entries()) weeds(b, x, y, z, 0.3 + 0.2 * chance(i, 2), i);
    flowers(b, [[-0.2, T, 0.75], [-1.7, T, 0.95], [0.6, T, 1.6], [-2.45, 0, -0.4], [-0.75, 0.1, 2.3], [2.4, 0.1, 0.2]]);
    return b.build();
  });
}
