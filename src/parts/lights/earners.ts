// The five that earn (Home 38), laid whole: the Fish market, the Counting house, the Glassworks, the Great exchange, the Mint.
// Meshes only; who stands about them, their smoke and their coming down are src/life/lights/home/earners/earners.show.ts's.
// Owner: Home.
//
//   fishmarket     on piles over the water: an open hall of white posts under a blue roof, a golden fish in each gable, long
//                  slabs of ice down both sides with the catch laid out on them, striped awnings over the buyers
//   countinghouse  a tall merchant's house of red brick between two stepped gables, green shutters, a hoist beam over its
//                  door with a crate on it, a golden ship for a weathercock
//   glassworks     a great brick cone with fire in its arches, and beside it a hall roofed in panes of every colour, its
//                  bottles set out along the front
//   exchange       a white hall behind a row of columns, a clock in its pediment, a green dome and her flag over all
//   mint           a stone strongroom with a round turret at each corner under a golden cone, its great round door, bars at
//                  every window and gold stacked before it
//
// Frames: the fish market's as every building on the water (@/core/whole.ts `siteOf`: the middle of its shore side at the
// origin, +Z out to sea, y in the world). The others: the middle of their ground at the origin, the front +Z.

import { CELL_H, keyX, keyY, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, scaling, translation, type Vec3 } from '@/core/mat4';
import { siteOf, siteYaw, wholeCells, type EarnerKind } from '@/core/whole';
import { PATTERN, type ColorInput, type MeshBuilder } from '@/gen/mesh';
import { flat, stick } from '@/parts/actors/boats/hull';
import { ball, TAU } from '@/parts/monuments/kit';
import { clockFace } from '@/parts/monuments/openings';
import { PALETTE, RAMPS } from '@/style/palette';
import { BRICK } from './brick-yard';
import { bollard, flag, lantern } from './great-works';
import { drawCharthouse, drawRocketworks } from './makers';
import { arch, crate, wholeFrame } from './whole-works';

const PALE = PALETTE.stone, SHADE = PALETTE.stoneShade, CREAM = '#f3ead7', GOLD = '#e8b84a', DARK = '#5a5350', WHITE = PALETTE.white, IRON = PALETTE.metal;

/** Where one whose first square is `first` stands, and the yaw that turns its drawing the way it runs. */
export function earnerFrame(kind: EarnerKind, first: CellKey, rot: Dir4): { x: number; y: number; z: number; yaw: number } {
  if (kind === 'fishmarket') {
    const s = siteOf(kind, first, rot);
    return { x: s.x, y: 0, z: s.z, yaw: siteYaw(s) };
  }
  const { yaw } = wholeFrame(first, rot), cells = wholeCells(kind, first, rot) ?? [first], end = cells[cells.length - 1]!;
  return { x: (keyX(first) + keyX(end) + 1) / 2, y: keyY(first) * CELL_H, z: (keyZ(first) + keyZ(end) + 1) / 2, yaw };
}

/** Where smoke leaves, in the building's frame: the mouth, how many puffs, how big. */
export const EARNER_SMOKE: Readonly<Partial<Record<EarnerKind, readonly [at: Vec3, puffs: number, size: number]>>> = {
  glassworks: [[-0.72, 2.75, -0.05], 4, 1.15],
  mint: [[0.52, 3.05, -0.5], 3, 0.8],
  rocketworks: [[-1.04, 1.7, -0.6], 3, 0.6],
};

/** A tall window with an arched head on the wall z = 0: stone round it, glass in it, glazing bars. */
function pane(b: MeshBuilder, id: string, w: number, h: number, glass: ColorInput = PALETTE.glass, lit = false): void {
  b.with({ color: CREAM, pattern: PATTERN.none, ink: `${id}-frame` }, () => flat(b, arch(w + 0.08, h + 0.05, 0.006), [0, 0, 1]));
  b.with({ color: glass, pattern: lit ? PATTERN.glow : PATTERN.glass, ink: `${id}-glass` }, () => flat(b, arch(w, h, 0.012), [0, 0, 1]));
  b.with({ color: CREAM, pattern: PATTERN.none, ink: `${id}-bars` }, () => {
    flat(b, [[-0.009, 0, 0.018], [0.009, 0, 0.018], [0.009, h - 0.01, 0.018], [-0.009, h - 0.01, 0.018]], [0, 0, 1]);
    flat(b, [[-w / 2, h * 0.5, 0.018], [w / 2, h * 0.5, 0.018], [w / 2, h * 0.5 + 0.018, 0.018], [-w / 2, h * 0.5 + 0.018, 0.018]], [0, 0, 1]);
  });
}
/** Two shutters, open, on either side of a square window. */
export function shuttered(b: MeshBuilder, id: string, w: number, h: number, leaf: ColorInput): void {
  const q = (x0: number, x1: number, y0: number, y1: number, z: number): void => flat(b, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, 1]);
  b.with({ color: CREAM, pattern: PATTERN.none, ink: `${id}-frame` }, () => b.box([-w / 2 - 0.035, -0.035, 0], [w / 2 + 0.035, h + 0.035, 0.02], { skip: ['n'] }));
  b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: `${id}-glass` }, () => q(-w / 2, w / 2, 0, h, 0.024));
  b.with({ color: CREAM, pattern: PATTERN.none, ink: `${id}-bars` }, () => {
    q(-0.008, 0.008, 0, h, 0.029);
    q(-w / 2, w / 2, h * 0.52, h * 0.52 + 0.016, 0.029);
  });
  b.with({ color: leaf, pattern: PATTERN.planks, ink: `${id}-leaves` }, () => { for (const s of [1, -1]) b.box([s > 0 ? w / 2 + 0.035 : -w / 2 - 0.035 - w * 0.52, -0.02, 0], [s > 0 ? w / 2 + 0.035 + w * 0.52 : -w / 2 - 0.035, h + 0.02, 0.03], { skip: ['n'] }); });
}
/** A roof of two slopes, its ridge along Z: half-width `x`, from the eaves `y0` to the ridge `y1`, `z0` to `z1`; white boards at its ends. */
export function gabled(b: MeshBuilder, x: number, y0: number, y1: number, z0: number, z1: number, color: ColorInput, ink: string, edge: ColorInput = WHITE): void {
  const t = 0.05;
  b.with({ color, pattern: PATTERN.shingles, ink }, () => {
    for (const s of [1, -1]) {
      flat(b, [[0, y1 + t, z0], [0, y1 + t, z1], [s * x, y0 + t, z1], [s * x, y0 + t, z0]], [s, 1, 0]);
      flat(b, [[0, y1, z0], [0, y1, z1], [s * x, y0, z1], [s * x, y0, z0]], [-s, -1, 0]);
    }
  });
  b.with({ color: edge, pattern: PATTERN.none, ink: `${ink}-edge` }, () => {
    for (const z of [z0, z1]) for (const s of [1, -1]) stick(b, [0, y1 + 0.01, z], [s * (x + 0.01), y0 + 0.01, z], 0.05, 0.085);
    for (const s of [1, -1]) stick(b, [s * x, y0 + 0.015, z0], [s * x, y0 + 0.015, z1], 0.045, 0.07);
    stick(b, [0, y1 + t + 0.015, z0], [0, y1 + t + 0.015, z1], 0.07, 0.05);
  });
}
/** A barrel standing. */
export function barrel(b: MeshBuilder, x: number, y: number, z: number, r = 0.12): void {
  b.at(translation(x, y, z), () => {
    b.with({ color: RAMPS.wood[1]!, pattern: PATTERN.planksAcross, ink: `barrel${x}${z}` }, () => b.lathe([[r * 0.84, 0], [r, r * 1.1], [r * 0.84, r * 2.2], [0, r * 2.2]], { segments: 10 }));
    b.with({ color: IRON, pattern: PATTERN.none, ink: `hoops${x}${z}` }, () => { for (const y0 of [0.4, 1.6]) b.lathe([[r * 0.95, r * y0], [r * 1.0, r * (y0 + 0.02)], [r * 1.0, r * (y0 + 0.2)], [r * 0.95, r * (y0 + 0.22)]], { segments: 10 }); });
  });
}

// ── the fish market ──────────────────────────────────────────────────────

/** A fish lying on its side, its nose along +X, `l` long. */
function fishLying(b: MeshBuilder, x: number, y: number, z: number, yaw: number, l: number, color: ColorInput, ink: string): void {
  b.at(compose(translation(x, y, z), rotationY(yaw)), () => b.with({ color, pattern: PATTERN.none, ink }, () => {
    b.at(scaling(1, 0.45, 0.42), () => ball(b, 0, 0, 0, l * 0.4));
    b.box([-l * 0.56, -l * 0.03, -l * 0.17], [-l * 0.36, l * 0.05, l * 0.17]);
  }));
}
/** The sign of the trade: a fat golden fish, flat on the plane z = 0, its nose along +X, `l` long. */
function fishSign(b: MeshBuilder, l: number): void {
  const body: Vec3[] = [], n = 14;
  for (let i = 0; i < n; i++) body.push([Math.cos((i / n) * TAU) * l * 0.36 + l * 0.08, Math.sin((i / n) * TAU) * l * 0.2, 0.012]);
  b.with({ color: GOLD, pattern: PATTERN.none, ink: 'fish-sign' }, () => {
    flat(b, body, [0, 0, 1]);
    for (const s of [1, -1]) flat(b, [[-l * 0.2, 0, 0.012], [-l * 0.5, s * l * 0.2, 0.012], [-l * 0.4, 0, 0.012]], [0, 0, 1]);
    flat(b, [[-l * 0.05, l * 0.17, 0.012], [l * 0.02, l * 0.3, 0.012], [l * 0.17, l * 0.16, 0.012]], [0, 0, 1]);
  });
  b.with({ color: DARK, pattern: PATTERN.none, ink: 'fish-eye' }, () => flat(b, [[l * 0.27, l * 0.03, 0.02], [l * 0.32, l * 0.03, 0.02], [l * 0.32, l * 0.08, 0.02], [l * 0.27, l * 0.08, 0.02]], [0, 0, 1]));
}

const CATCH: readonly ColorInput[] = ['#9fb6cf', PALETTE.pink, '#c9d3dc', RAMPS.roof[2]!, '#7f9fc4'];

function drawFishMarket(b: MeshBuilder): void {
  const D = CELL_H, X = 1.02, z0 = 0.5, z1 = 2.5, H = D + 1.12, R = D + 1.92;
  // The deck on its piles, a white rail post at each corner.
  b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.bark, ink: 'piles' }, () => { for (const x of [-1.3, 0, 1.3]) for (const z of [0.3, 1.5, 2.75]) b.at(translation(x, 0, z), () => b.lathe([[0.1, -0.5], [0.09, D - 0.05]], { segments: 8 })); });
  b.with({ color: RAMPS.wood[2]!, pattern: PATTERN.planks, ink: 'deck' }, () => b.box([-1.47, D - 0.1, -0.04], [1.47, D, 2.96]));
  // Its posts, on stone feet, and the plates they carry.
  for (const z of [z0, (z0 + z1) / 2, z1]) for (const x of [-X, X]) {
    b.with({ color: SHADE, pattern: PATTERN.none, ink: 'feet' }, () => b.boxAt([x, D, z], [0.2, 0.1, 0.2], { skip: ['bottom'] }));
    b.with({ color: WHITE, pattern: PATTERN.none, ink: 'posts' }, () => b.boxAt([x, D + 0.1, z], [0.11, H - D - 0.1, 0.11], { skip: ['bottom'] }));
  }
  b.with({ color: WHITE, pattern: PATTERN.none, ink: 'plates' }, () => {
    for (const x of [-X, X]) b.box([x - 0.06, H - 0.13, z0 - 0.1], [x + 0.06, H - 0.02, z1 + 0.1]);
    for (const z of [z0, z1]) b.box([-X, H - 0.13, z - 0.06], [X, H - 0.02, z + 0.06]);
  });
  // The gables: boarded, the golden fish on each.
  for (const s of [1, -1]) b.at(compose(translation(0, 0, s > 0 ? z1 + 0.04 : z0 - 0.04), rotationY(s > 0 ? 0 : Math.PI)), () => {
    b.with({ color: CREAM, pattern: PATTERN.planksAcross, ink: `gable${s}` }, () => {
      flat(b, [[-X - 0.02, H + 0.05, 0], [X + 0.02, H + 0.05, 0], [0, R - 0.02, 0]], [0, 0, 1]);
      flat(b, [[-X - 0.02, H + 0.05, -0.05], [X + 0.02, H + 0.05, -0.05], [0, R - 0.02, -0.05]], [0, 0, -1]);
    });
    b.at(translation(-0.01, H + 0.33, 0.004), () => fishSign(b, 0.8));
  });
  gabled(b, X + 0.22, H - 0.12, R, z0 - 0.24, z1 + 0.24, RAMPS.roof[1]!, 'roof');
  // The louvre along its ridge, its light on at dusk.
  b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'louvre' }, () => b.box([-0.2, R - 0.14, 0.85], [0.2, R + 0.2, 2.15], { skip: ['bottom'] }));
  b.with({ color: WHITE, pattern: PATTERN.none, ink: 'louvre-bars' }, () => { for (let i = 0; i <= 5; i++) for (const s of [1, -1]) b.box([s * 0.2 - 0.02, R - 0.14, 0.83 + i * 0.26], [s * 0.2 + 0.02, R + 0.2, 0.87 + i * 0.26]); });
  gabled(b, 0.32, R + 0.17, R + 0.42, 0.74, 2.26, RAMPS.roof[1]!, 'louvre-roof');
  // The slabs down both sides: a tiled front, ice, the catch in rows.
  for (const s of [1, -1]) {
    b.with({ color: WHITE, pattern: PATTERN.brick, ink: `slab${s}` }, () => b.box([s * 0.72 - 0.21, D, z0 + 0.2], [s * 0.72 + 0.21, D + 0.36, z1 - 0.2], { skip: ['bottom'] }));
    b.with({ color: '#dff0f8', pattern: PATTERN.none, ink: `ice${s}` }, () => b.box([s * 0.72 - 0.24, D + 0.36, z0 + 0.17], [s * 0.72 + 0.24, D + 0.42, z1 - 0.17]));
    for (let i = 0; i < 8; i++) for (const k of [0, 1]) fishLying(b, s * (0.62 + k * 0.2), D + 0.455, z0 + 0.32 + i * 0.193, (s > 0 ? 0.25 : Math.PI - 0.25) + (i % 3) * 0.12, 0.23, CATCH[(i * 2 + k + (s > 0 ? 0 : 2)) % CATCH.length]!, `f${s}${i}${k}`);
    // The awning over the buyers, red and white by turns.
    const n = 9, len = (z1 - z0 + 0.1) / n, xa = s * (X + 0.05), xb = s * (X + 0.43), ya = H - 0.1, yb = H - 0.34;
    for (let i = 0; i < n; i++) b.with({ color: i % 2 ? WHITE : PALETTE.red, pattern: PATTERN.none, ink: `awning${s}` }, () => {
      const a = z0 - 0.05 + i * len, e = a + len;
      for (const up of [1, -1]) flat(b, [[xa, ya, a], [xa, ya, e], [xb, yb, e], [xb, yb, a]], [s * 0.4, up, 0]);
      for (const out of [1, -1]) flat(b, [[xb, yb, a], [xb, yb, e], [xb, yb - 0.1, e], [xb, yb - 0.1, a]], [s * out, 0, 0]);
    });
  }
  // Tubs of the small catch and baskets by the front, a barrel or two, lamps and moorings.
  for (const [x, z, c] of [[-0.42, 2.74, '#9fb6cf'], [-0.12, 2.78, PALETTE.pink], [0.2, 2.74, RAMPS.roof[2]!]] as const) b.at(translation(x, D, z), () => {
    b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.planksAcross, ink: `tub${x}` }, () => b.lathe([[0.1, 0], [0.13, 0.14], [0.11, 0.14], [0.1, 0.1]], { segments: 10 }));
    for (let i = 0; i < 5; i++) fishLying(b, Math.cos(i * 2.4) * 0.05, 0.115 + i * 0.012, Math.sin(i * 2.4) * 0.05, i * 1.9, 0.14, c, `tub${x}-${i}`);
  });
  barrel(b, -1.28, D, 2.72);
  barrel(b, -1.3, D, 0.2, 0.1);
  crate(b, 1.27, D, 0.2, 0.22);
  for (const s of [1, -1]) lantern(b, s * 0.86, D, 2.82);
  bollard(b, 1.34, D, 2.8);
}

// ── the counting house ───────────────────────────────────────────────────

function drawCountingHouse(b: MeshBuilder): void {
  const X = 0.74, z0 = -0.72, z1 = 0.6, H = 1.72, foot = 0.16, brick = '#c9705a', leaf = '#5f9c7f';
  b.with({ color: RAMPS.stone[7]!, pattern: PATTERN.cobbles, ink: 'yard' }, () => b.box([-0.98, 0, -0.98], [0.98, 0.025, 0.98], { skip: ['bottom'] }));
  b.with({ color: SHADE, pattern: PATTERN.stone, ink: 'foot' }, () => b.box([-X - 0.04, 0, z0 - 0.04], [X + 0.04, foot, z1 + 0.04], { skip: ['bottom'] }));
  b.with({ color: brick, pattern: PATTERN.brick, ink: 'house' }, () => b.box([-X, foot, z0], [X, H, z1], { skip: ['bottom', 'top'] }));
  // Pale quoins up its corners, and a course at each floor.
  b.with({ color: CREAM, pattern: PATTERN.none, ink: 'quoins' }, () => {
    for (const x of [-X, X]) for (const z of [z0, z1]) for (let i = 0; i < 8; i++) { const k = i % 2 ? 0.07 : 0.1; b.boxAt([x, foot + 0.02 + i * 0.194, z], [k * 2, 0.12, k * 2]); }
    for (const y of [0.92, H - 0.05]) b.box([-X - 0.03, y, z0 - 0.03], [X + 0.03, y + 0.06, z1 + 0.03]);
  });
  // The steep roof between two stepped gables.
  gabled(b, X + 0.07, H, H + 0.98, z0 + 0.05, z1 - 0.05, RAMPS.roof[4]!, 'roof', RAMPS.roof[4]!);
  for (const [z, s] of [[z1 - 0.05, 1], [z0 + 0.05, -1]] as const) for (let i = 0; i < 5; i++) {
    const w = (X + 0.06) * (1 - i * 0.2), y = H + i * 0.225;
    b.with({ color: brick, pattern: PATTERN.brick, ink: `gable${s}` }, () => b.box([-w, y, z - 0.07], [w, y + 0.225, z + 0.07], { skip: ['bottom'] }));
    b.with({ color: CREAM, pattern: PATTERN.none, ink: `gable-cap${s}` }, () => { for (const e of [1, -1]) if (i < 4) b.box([e > 0 ? w - 0.2 : -w - 0.03, y + 0.225, z - 0.1], [e > 0 ? w + 0.03 : -w + 0.2, y + 0.265, z + 0.1]); else if (e > 0) b.box([-w - 0.03, y + 0.225, z - 0.1], [w + 0.03, y + 0.275, z + 0.1]); });
  }
  // The golden ship that turns with the wind, over the front.
  b.at(translation(0, H + 1.17, z1 - 0.05), () => {
    b.with({ color: IRON, pattern: PATTERN.none, ink: 'vane-pole' }, () => b.box([-0.014, 0, -0.014], [0.014, 0.4, 0.014]));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'vane' }, () => { for (const s of [1, -1]) {
      const z = s * 0.012;
      flat(b, [[-0.17, 0.3, z], [0.2, 0.3, z], [0.12, 0.2, z], [-0.11, 0.2, z]], [0, 0, s]);
      flat(b, [[-0.02, 0.32, z], [0.15, 0.36, z], [-0.02, 0.58, z]], [0, 0, s]);
      flat(b, [[-0.05, 0.32, z], [-0.15, 0.36, z], [-0.05, 0.52, z]], [0, 0, s]);
    } });
  });
  // The front: the door under its arch, tall shuttered windows, the round one with the golden scales, the hoist over all.
  b.at(translation(0, foot, z1), () => {
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'door-arch' }, () => b.at(translation(0, 0, 0.004), () => flat(b, arch(0.46, 0.68, 0.006), [0, 0, 1])));
    b.with({ color: leaf, pattern: PATTERN.planksAcross, ink: 'door' }, () => flat(b, arch(0.32, 0.58, 0.02), [0, 0, 1]));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'knob' }, () => ball(b, 0.08, 0.26, 0.04, 0.022));
    for (const x of [-0.48, 0.48]) b.at(translation(x, 0.16, 0), () => shuttered(b, `low${x}`, 0.17, 0.4, leaf));
    for (const x of [-0.48, 0, 0.48]) b.at(translation(x, 0.95, 0), () => shuttered(b, `high${x}`, 0.17, 0.4, leaf));
  });
  b.with({ color: SHADE, pattern: PATTERN.none, ink: 'steps' }, () => { b.box([-0.3, 0, z1], [0.3, foot, z1 + 0.14], { skip: ['bottom'] }); b.box([-0.36, 0, z1 + 0.14], [0.36, foot / 2, z1 + 0.26], { skip: ['bottom'] }); });
  b.at(translation(0, H + 0.34, z1 + 0.022), () => {
    const round = (r: number, z: number): Vec3[] => Array.from({ length: 16 }, (_, i): Vec3 => [Math.cos((i / 16) * TAU) * r, Math.sin((i / 16) * TAU) * r, z]);
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'medal-rim' }, () => flat(b, round(0.24, 0.004), [0, 0, 1]));
    b.with({ color: '#4f7f9c', pattern: PATTERN.none, ink: 'medal' }, () => flat(b, round(0.2, 0.01), [0, 0, 1]));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'medal-scales' }, () => {
      b.box([-0.012, -0.13, 0.01], [0.012, 0.12, 0.022]);
      b.box([-0.13, 0.07, 0.01], [0.13, 0.092, 0.022]);
      for (const s of [1, -1]) flat(b, [[s * 0.12 - 0.055, -0.03, 0.022], [s * 0.12 + 0.055, -0.03, 0.022], [s * 0.12, 0.075, 0.022]], [0, 0, 1]);
      b.box([-0.06, -0.14, 0.01], [0.06, -0.115, 0.022]);
    });
  });
  b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: 'hoist' }, () => b.box([-0.035, H + 0.76, z1 - 0.1], [0.035, H + 0.83, z1 + 0.4]));
  b.with({ color: '#d9c7a0', pattern: PATTERN.none, ink: 'rope' }, () => stick(b, [0, H + 0.78, z1 + 0.33], [0, H - 0.12, z1 + 0.33], 0.014));
  crate(b, 0, H - 0.34, z1 + 0.33, 0.22);
  // The sides' and the back's windows.
  for (const [yaw, at] of [[Math.PI / 2, X], [-Math.PI / 2, X], [Math.PI, -z0]] as const) for (const y of [foot + 0.16, foot + 0.95]) for (const u of yaw === Math.PI ? [-0.38, 0.38] : [-0.32, 0.32])
    b.at(compose(translation(0, 0, yaw === Math.PI ? 0 : (z0 + z1) / 2), rotationY(yaw), translation(u, y, at)), () => shuttered(b, `s${yaw}${y}${u}`, 0.17, 0.4, leaf));
  b.with({ color: brick, pattern: PATTERN.brick, ink: 'chimney' }, () => b.box([0.3, H + 0.3, -0.42], [0.5, H + 1.16, -0.22]));
  b.with({ color: CREAM, pattern: PATTERN.none, ink: 'chimney-cap' }, () => b.box([0.27, H + 1.16, -0.45], [0.53, H + 1.22, -0.19]));
  barrel(b, -0.78, 0.025, 0.8);
  crate(b, 0.78, 0.025, 0.8, 0.24);
  crate(b, 0.76, 0.265, 0.81, 0.17);
  lantern(b, -0.5, 0.025, 0.86);
}

// ── the glassworks ───────────────────────────────────────────────────────

const PANES: readonly ColorInput[] = ['#7fc4d6', '#f0b45f', '#e58aa0', '#8fd0a4', '#a596dc', '#f4d873'];

function drawGlassworks(b: MeshBuilder): void {
  b.with({ color: RAMPS.stone[7]!, pattern: PATTERN.cobbles, ink: 'yard' }, () => b.box([-1.48, 0, -0.98], [1.48, 0.025, 0.98], { skip: ['bottom'] }));
  // The cone, banded in iron and stone, fire in the arches round its foot.
  b.at(translation(-0.72, 0, -0.05), () => {
    b.with({ color: SHADE, pattern: PATTERN.stone, ink: 'cone-foot' }, () => b.lathe([[0.78, 0], [0.78, 0.12], [0.72, 0.14]], { segments: 24 }));
    b.with({ color: BRICK.brick, pattern: PATTERN.brick, ink: 'cone' }, () => b.lathe([[0.72, 0.12], [0.7, 0.5], [0.6, 1.0], [0.45, 1.55], [0.32, 2.1], [0.25, 2.6]], { segments: 24 }));
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'cone-bands' }, () => { for (const [r, y] of [[0.665, 0.72], [0.47, 1.48], [0.3, 2.22]] as const) b.lathe([[r, y], [r + 0.03, y + 0.01], [r + 0.02, y + 0.075], [r - 0.03, y + 0.085]], { segments: 24 }); });
    b.with({ color: '#5a4b4b', pattern: PATTERN.none, ink: 'cone-lip' }, () => b.lathe([[0.25, 2.56], [0.3, 2.6], [0.3, 2.7], [0.2, 2.7], [0.18, 2.6], [0, 2.6]], { segments: 18 }));
    for (let i = 0; i < 6; i++) b.at(compose(rotationY((i / 6) * TAU), translation(0, 0.1, 0.725)), () => {
      b.with({ color: CREAM, pattern: PATTERN.none, ink: `mouth-arch${i}` }, () => b.box([-0.2, 0, -0.14], [0.2, 0.5, 0], { skip: ['bottom', 'n'] }));
      b.with({ color: DARK, pattern: PATTERN.none, ink: `mouth${i}` }, () => flat(b, arch(0.29, 0.43, 0.006), [0, 0, 1]));
      b.with({ color: BRICK.fire, pattern: PATTERN.glow, ink: `fire${i}` }, () => flat(b, [[-0.115, 0.02, 0.012], [0.115, 0.02, 0.012], [0.1, 0.17, 0.012], [0.04, 0.31, 0.012], [0, 0.22, 0.012], [-0.07, 0.27, 0.012], [-0.11, 0.15, 0.012]], [0, 0, 1]));
    });
  });
  // The hall: brick to the sills, a roof of coloured glass on white bars.
  const x0 = 0.12, x1 = 1.36, z0 = -0.82, z1 = 0.42, H = 1.0, R = 1.62, xm = (x0 + x1) / 2, hw = (x1 - x0) / 2;
  b.with({ color: '#d6866a', pattern: PATTERN.brick, ink: 'hall' }, () => b.box([x0, 0.02, z0], [x1, H, z1], { skip: ['bottom', 'top'] }));
  b.with({ color: CREAM, pattern: PATTERN.none, ink: 'hall-course' }, () => { b.box([x0 - 0.03, 0.02, z0 - 0.03], [x1 + 0.03, 0.12, z1 + 0.03], { skip: ['bottom'] }); b.box([x0 - 0.05, H - 0.02, z0 - 0.05], [x1 + 0.05, H + 0.05, z1 + 0.05]); });
  for (const [z, s] of [[z1, 1], [z0, -1]] as const) b.with({ color: '#d6866a', pattern: PATTERN.brick, ink: `hall-gable${s}` }, () => flat(b, [[x0, H + 0.04, z], [x1, H + 0.04, z], [xm, R, z]], [0, 0, s]));
  const rows = 3, cols = 4;
  for (const s of [1, -1]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) b.with({ color: PANES[(r * 2 + c + (s > 0 ? 0 : 3)) % PANES.length]!, pattern: PATTERN.glass, ink: `p${s}${r}${c}` }, () => {
    const g = (k: number, z: number): Vec3 => [xm + s * (hw + 0.08) * (k / rows), R + 0.05 + (H + 0.01 - R) * (k / rows), z], za = z0 - 0.05 + ((z1 - z0 + 0.1) * c) / cols, zb = za + (z1 - z0 + 0.1) / cols;
    flat(b, [g(r, za), g(r, zb), g(r + 1, zb), g(r + 1, za)], [s, 1, 0]);
  });
  b.with({ color: WHITE, pattern: PATTERN.none, ink: 'roof-bars' }, () => {
    stick(b, [xm, R + 0.07, z0 - 0.07], [xm, R + 0.07, z1 + 0.07], 0.06);
    for (const s of [1, -1]) {
      for (let c = 0; c <= cols; c++) { const z = z0 - 0.05 + ((z1 - z0 + 0.1) * c) / cols; stick(b, [xm, R + 0.065, z], [xm + s * (hw + 0.09), H + 0.065, z], 0.035); }
      for (let r = 1; r <= rows; r++) { const x = xm + s * (hw + 0.08) * (r / rows), y = R + 0.065 + (H - R) * (r / rows); stick(b, [x, y, z0 - 0.06], [x, y, z1 + 0.06], 0.03); }
    }
  });
  // Its great window over the door, each light its own colour; tall windows down the side and at the back.
  b.at(translation(xm, 0.1, z1), () => {
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'front-arch' }, () => flat(b, arch(0.98, 1.16, 0.006, 12), [0, 0, 1]));
    const n = 5, w = 0.88 / n;
    for (let i = 0; i < n; i++) for (const k of [0, 1]) b.with({ color: PANES[(i + k * 2) % PANES.length]!, pattern: PATTERN.glass, ink: `front${i}${k}` }, () => {
      const xa = -0.44 + i * w + 0.012, xb = xa + w - 0.024, top = (x: number): number => 0.67 + Math.sqrt(Math.max(0, 0.44 ** 2 - x * x));
      flat(b, k ? [[xa, 0.58, 0.012], [xb, 0.58, 0.012], [xb, top(xb), 0.012], [(xa + xb) / 2, top((xa + xb) / 2), 0.012], [xa, top(xa), 0.012]] : [[xa, 0.03, 0.012], [xb, 0.03, 0.012], [xb, 0.55, 0.012], [xa, 0.55, 0.012]], [0, 0, 1]);
    });
    b.with({ color: '#5f8f86', pattern: PATTERN.planksAcross, ink: 'door' }, () => b.box([-0.15, 0, 0.012], [0.15, 0.5, 0.04], { skip: ['bottom'] }));
  });
  for (const z of [-0.58, -0.2, 0.18]) b.at(compose(translation(x1, 0.24, z), rotationY(Math.PI / 2)), () => pane(b, `side${z}`, 0.22, 0.6, PANES[Math.round(z * 10 + 60) % PANES.length]!));
  for (const x of [0.42, 1.06]) b.at(compose(translation(x, 0.24, z0), rotationY(Math.PI)), () => pane(b, `back${x}`, 0.26, 0.6, PANES[Math.round(x * 10) % PANES.length]!));
  // The bench before it: bottles and globes of every colour.
  b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.planks, ink: 'bench' }, () => { b.box([-0.05, 0.22, 0.7], [1.42, 0.26, 0.92]); for (const x of [0, 0.68, 1.37]) b.box([x - 0.025, 0.02, 0.72], [x + 0.025, 0.22, 0.9], { skip: ['bottom'] }); });
  for (let i = 0; i < 9; i++) b.at(translation(0.05 + i * 0.16, 0.26, 0.81 + (i % 2) * 0.03), () => b.with({ color: PANES[(i * 5) % PANES.length]!, pattern: PATTERN.glass, ink: `bottle${i}` }, () => {
    if (i % 3 === 2) ball(b, 0, 0.075, 0, 0.075);
    else b.lathe([[0.05, 0], [0.055, i % 3 ? 0.1 : 0.15], [0.02, i % 3 ? 0.15 : 0.2], [0.02, i % 3 ? 0.21 : 0.27], [0, i % 3 ? 0.21 : 0.27]], { segments: 9 });
  }));
  b.with({ color: BRICK.coal, pattern: PATTERN.rock, ink: 'sand-heap' }, () => b.at(translation(-1.28, 0.02, 0.8), () => b.lathe([[0.17, 0], [0.12, 0.09], [0.05, 0.15], [0, 0.16]], { segments: 8 })));
  lantern(b, -0.18, 0.025, 0.86);
}

// ── the great exchange ───────────────────────────────────────────────────

function drawExchange(b: MeshBuilder): void {
  const S0 = 0.3, X = 1.62, z0 = -1.24, z1 = 0.62, H = 1.62, front = 1.12, copper = RAMPS.roof[3]!;
  b.with({ color: PALETTE.plaza, pattern: PATTERN.paving, ink: 'square' }, () => b.box([-1.98, 0, -1.48], [1.98, 0.025, 1.48], { skip: ['bottom'] }));
  // It stands on three steps, the length of its front.
  b.with({ color: SHADE, pattern: PATTERN.none, ink: 'base' }, () => { for (let i = 0; i < 3; i++) b.box([-X - 0.2 + i * 0.05, i ? i * 0.1 : 0.02, z0 - 0.06], [X + 0.2 - i * 0.05, (i + 1) * 0.1, front + 0.32 - i * 0.1], { skip: ['bottom'] }); });
  b.with({ color: PALE, pattern: PATTERN.stone, ink: 'hall' }, () => b.box([-X, S0, z0], [X, H, z1], { skip: ['bottom', 'top'] }));
  b.with({ color: WHITE, pattern: PATTERN.none, ink: 'entablature' }, () => { b.box([-X - 0.06, H - 0.06, z0 - 0.06], [X + 0.06, H + 0.12, front + 0.06]); b.box([-X - 0.1, H + 0.12, z0 - 0.1], [X + 0.1, H + 0.18, front + 0.1]); });
  // Six columns, banners between the outer ones.
  for (let i = 0; i < 6; i++) b.at(translation(-X + 0.12 + (i * (2 * X - 0.24)) / 5, S0, front - 0.08), () => {
    b.with({ color: SHADE, pattern: PATTERN.none, ink: `col-foot${i}` }, () => b.boxAt([0, 0, 0], [0.29, 0.07, 0.29], { skip: ['bottom'] }));
    b.with({ color: WHITE, pattern: PATTERN.none, ink: `col${i}` }, () => b.lathe([[0.125, 0.07], [0.115, 0.5], [0.095, H - S0 - 0.17]], { segments: 14 }));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: `col-head${i}` }, () => b.lathe([[0.095, H - S0 - 0.19], [0.15, H - S0 - 0.1], [0.15, H - S0 - 0.05]], { segments: 14 }));
  });
  for (const s of [1, -1]) for (const x of [0.6, 1.2]) b.at(translation(s * x, 0, z1 + 0.012), () => {
    b.with({ color: s * x > 0 === (x > 1) ? PALETTE.redDark : '#4f7f9c', pattern: PATTERN.cloth, ink: `banner${s}${x}` }, () => flat(b, [[-0.13, 0.62, 0], [0, 0.52, 0], [0.13, 0.62, 0], [0.13, 1.5, 0], [-0.13, 1.5, 0]], [0, 0, 1]));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: `banner-mark${s}${x}` }, () => flat(b, [[0, 0.88, 0.008], [0.07, 1.0, 0.008], [0, 1.12, 0.008], [-0.07, 1.0, 0.008]], [0, 0, 1]));
  });
  // The great door behind them.
  b.at(translation(0, S0, z1), () => {
    b.with({ color: CREAM, pattern: PATTERN.none, ink: 'door-arch' }, () => flat(b, arch(0.66, 1.06, 0.006, 12), [0, 0, 1]));
    b.with({ color: '#6b8f7c', pattern: PATTERN.planksAcross, ink: 'door' }, () => flat(b, arch(0.52, 0.96, 0.014, 12), [0, 0, 1]));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'door-studs' }, () => { for (const x of [-0.13, 0.13]) for (const y of [0.2, 0.42, 0.64]) ball(b, x, y, 0.02, 0.025); b.box([-0.008, 0, 0.014], [0.008, 0.95, 0.022]); });
  });
  // The pediment, a clock in it; the low roof behind.
  const P = H + 0.18, top = P + 0.56;
  b.with({ color: PALE, pattern: PATTERN.none, ink: 'pediment' }, () => flat(b, [[-X - 0.02, P, front], [X + 0.02, P, front], [0, top, front]], [0, 0, 1]));
  b.with({ color: copper, pattern: PATTERN.metal, ink: 'roof' }, () => { for (const s of [1, -1]) flat(b, [[0, top + 0.05, z0 - 0.06], [0, top + 0.05, front + 0.07], [s * (X + 0.12), P + 0.03, front + 0.07], [s * (X + 0.12), P + 0.03, z0 - 0.06]], [s * 0.4, 1, 0]); });
  b.with({ color: PALE, pattern: PATTERN.none, ink: 'back-gable' }, () => flat(b, [[-X - 0.02, P, z0], [X + 0.02, P, z0], [0, top, z0]], [0, 0, -1]));
  b.with({ color: WHITE, pattern: PATTERN.none, ink: 'pediment-edge' }, () => { for (const s of [1, -1]) for (const z of [front + 0.04, z0 - 0.04]) stick(b, [0, top + 0.03, z], [s * (X + 0.12), P + 0.02, z], 0.09, 0.08); });
  b.at(translation(0, P + 0.24, front + 0.004), () => void clockFace(b, 'clock', 0.19, 10.2));
  b.with({ color: GOLD, pattern: PATTERN.none, ink: 'pediment-mark' }, () => { for (const s of [1, -1]) for (const [x, h] of [[0.42, 0.2], [0.62, 0.15], [0.82, 0.1]] as const) flat(b, [[s * x - 0.05, P + 0.05, front + 0.008], [s * x + 0.05, P + 0.05, front + 0.008], [s * x + 0.05, P + 0.05 + h, front + 0.008], [s * x - 0.05, P + 0.05 + h, front + 0.008]], [0, 0, 1]); });
  for (const x of [-X, 0, X]) b.at(translation(x, x ? P + 0.05 : top + 0.07, front), () => b.with({ color: GOLD, pattern: PATTERN.none, ink: `finial${x}` }, () => b.lathe([[0.05, 0], [0.03, 0.04], [0.075, 0.12], [0.05, 0.19], [0, 0.23]], { segments: 10 })));
  // The dome: a drum of lit windows, ribs of gold, the lantern and her flag.
  b.at(translation(0, 0, -0.42), () => {
    const y = top - 0.28, r = 0.74;
    b.with({ color: PALE, pattern: PATTERN.none, ink: 'drum' }, () => b.lathe([[r, y], [r, y + 0.5]], { segments: 28 }));
    b.with({ color: WHITE, pattern: PATTERN.none, ink: 'drum-top' }, () => b.lathe([[r, y + 0.46], [r + 0.07, y + 0.5], [r + 0.07, y + 0.57], [r - 0.02, y + 0.59]], { segments: 28 }));
    for (let i = 0; i < 12; i++) b.at(compose(rotationY((i / 12) * TAU), translation(0, y + 0.2, r - 0.008)), () => pane(b, `drum${i}`, 0.14, 0.22, PALETTE.yellow, true));
    const at = (k: number): [number, number] => [r * Math.cos(k * Math.PI * 0.5), y + 0.58 + r * 1.02 * Math.sin(k * Math.PI * 0.5)];
    b.with({ color: copper, pattern: PATTERN.metal, ink: 'dome' }, () => b.lathe(Array.from({ length: 9 }, (_, i) => at((i / 8) * 0.88)), { segments: 28 }));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'ribs' }, () => { for (let i = 0; i < 8; i++) b.at(rotationY((i / 8) * TAU), () => { for (let k = 0; k < 6; k++) { const [ra, ya] = at((k / 6) * 0.88), [rb, yb] = at(((k + 1) / 6) * 0.88); stick(b, [0, ya, ra + 0.008], [0, yb, rb + 0.008], 0.035, 0.03); } }); });
    const L = y + 0.58 + r * 1.0;
    b.with({ color: WHITE, pattern: PATTERN.none, ink: 'lantern-ring' }, () => b.lathe([[0.2, L - 0.06], [0.22, L], [0.16, L + 0.02]], { segments: 14 }));
    b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'lantern-light' }, () => b.lathe([[0.12, L], [0.12, L + 0.26]], { segments: 12 }));
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'lantern-cap' }, () => b.lathe([[0.19, L + 0.25], [0.15, L + 0.33], [0.06, L + 0.43], [0, L + 0.46]], { segments: 14 }));
    flag(b, 0, L + 0.44, 0, 0.7, PALETTE.red, 0.85);
  });
  // Tall windows down its sides and back.
  for (const s of [1, -1]) for (const z of [-0.94, -0.52, -0.1, 0.32]) b.at(compose(translation(s * X, 0.5, z), rotationY((s * Math.PI) / 2)), () => pane(b, `side${s}${z}`, 0.22, 0.82));
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) b.at(compose(translation(x, 0.5, z0), rotationY(Math.PI)), () => pane(b, `back${x}`, 0.24, 0.82));
  for (const s of [1, -1]) lantern(b, s * 1.88, 0.025, 1.36);
}

// ── the mint ─────────────────────────────────────────────────────────────

function ingots(b: MeshBuilder, x: number, y: number, z: number, wide: number, rows: number, id: string): void {
  b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.planks, ink: `${id}-pallet` }, () => b.boxAt([x, y, z], [wide * 0.11 + 0.05, 0.04, 0.3], { skip: ['bottom'] }));
  for (let r = 0; r < rows; r++) for (let i = 0; i < wide - r; i++) b.with({ color: (i + r) % 2 ? GOLD : '#f2cb62', pattern: PATTERN.none, ink: `${id}${r}${i}` }, () => {
    const cx = x + (i - (wide - r - 1) / 2) * 0.11, y0 = y + 0.04 + r * 0.07, a = 0.05, c = 0.036, d = 0.12, e = 0.1, h = 0.068;
    flat(b, [[cx - c, y0 + h, z - e], [cx + c, y0 + h, z - e], [cx + c, y0 + h, z + e], [cx - c, y0 + h, z + e]], [0, 1, 0]);
    for (const s of [1, -1]) {
      flat(b, [[cx + s * a, y0, z - d], [cx + s * a, y0, z + d], [cx + s * c, y0 + h, z + e], [cx + s * c, y0 + h, z - e]], [s, 0.2, 0]);
      flat(b, [[cx - a, y0, z + s * d], [cx + a, y0, z + s * d], [cx + c, y0 + h, z + s * e], [cx - c, y0 + h, z + s * e]], [0, 0.2, s]);
    }
  });
}

function drawMint(b: MeshBuilder): void {
  const X = 1.02, z0 = -1.08, z1 = 0.86, H = 1.5, T = 0.33;
  b.with({ color: RAMPS.stone[7]!, pattern: PATTERN.cobbles, ink: 'yard' }, () => b.box([-1.48, 0, -1.48], [1.48, 0.025, 1.48], { skip: ['bottom'] }));
  b.with({ color: SHADE, pattern: PATTERN.stone, ink: 'foot' }, () => b.box([-X - 0.06, 0, z0 - 0.06], [X + 0.06, 0.2, z1 + 0.06], { skip: ['bottom'] }));
  b.with({ color: RAMPS.stone[3]!, pattern: PATTERN.stone, ink: 'walls' }, () => b.box([-X, 0.2, z0], [X, H, z1], { skip: ['bottom'] }));
  // Battlements along each wall.
  b.with({ color: PALE, pattern: PATTERN.none, ink: 'parapet' }, () => {
    b.box([-X - 0.06, H - 0.06, z0 - 0.06], [X + 0.06, H + 0.06, z1 + 0.06]);
    for (let i = 0; i < 5; i++) { const u = -0.56 + i * 0.28; for (const z of [z0, z1]) b.boxAt([u, H + 0.06, z], [0.16, 0.16, 0.12], { skip: ['bottom'] }); for (const x of [-X, X]) b.boxAt([x, H + 0.06, (z0 + z1) / 2 + u], [0.12, 0.16, 0.16], { skip: ['bottom'] }); }
  });
  // The four turrets under their golden cones.
  for (const x of [-X, X]) for (const z of [z0, z1]) b.at(translation(x, 0, z), () => {
    const id = `${x}${z}`, top = H + 0.52;
    b.with({ color: SHADE, pattern: PATTERN.none, ink: `t-foot${id}` }, () => b.lathe([[T + 0.07, 0], [T + 0.07, 0.2], [T, 0.24]], { segments: 18 }));
    b.with({ color: PALE, pattern: PATTERN.stone, ink: `turret${id}` }, () => b.lathe([[T, 0.2], [T - 0.03, top]], { segments: 18 }));
    b.with({ color: WHITE, pattern: PATTERN.none, ink: `t-ring${id}` }, () => b.lathe([[T - 0.03, top - 0.08], [T + 0.06, top], [T + 0.06, top + 0.06]], { segments: 18 }));
    b.with({ color: GOLD, pattern: PATTERN.shingles, ink: `cone${id}` }, () => b.lathe([[T + 0.11, top + 0.04], [T * 0.55, top + 0.42], [0, top + 0.92]], { segments: 18, capBottom: true }));
    b.with({ color: PALETTE.redDark, pattern: PATTERN.none, ink: `cone-ball${id}` }, () => ball(b, 0, top + 0.94, 0, 0.05));
    for (const a of [z > 0 ? 0 : Math.PI, x > 0 ? Math.PI / 2 : -Math.PI / 2]) b.at(compose(rotationY(a), translation(0, 1.42, T - 0.02)), () => pane(b, `t-light${id}${a}`, 0.1, 0.3, PALETTE.yellow, true));
  });
  // The press hall over the middle, lit all round, its roof of gold; the chimney of the melting house.
  b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'hall-light' }, () => b.box([-0.56, H, -0.67], [0.56, H + 0.42, 0.45], { skip: ['bottom'] }));
  b.with({ color: PALE, pattern: PATTERN.none, ink: 'hall-bars' }, () => {
    for (let i = 0; i <= 5; i++) { const u = -0.56 + i * 0.224; for (const z of [-0.67, 0.45]) b.boxAt([u, H, z], [0.06, 0.44, 0.06]); for (const x of [-0.56, 0.56]) b.boxAt([x, H, u - 0.11], [0.06, 0.44, 0.06]); }
    b.box([-0.62, H + 0.4, -0.73], [0.62, H + 0.48, 0.51]);
  });
  b.with({ color: GOLD, pattern: PATTERN.shingles, ink: 'hall-roof' }, () => {
    const c: Vec3 = [0, H + 1.12, -0.11], q: Vec3[] = [[-0.68, H + 0.47, 0.57], [0.68, H + 0.47, 0.57], [0.68, H + 0.47, -0.79], [-0.68, H + 0.47, -0.79]], out: Vec3[] = [[0, 1, 1], [1, 1, 0], [0, 1, -1], [-1, 1, 0]];
    for (let i = 0; i < 4; i++) flat(b, [q[i]!, q[(i + 1) % 4]!, c], out[i]!);
  });
  flag(b, 0, H + 1.08, -0.11, 0.75, PALETTE.redDark, 0.9);
  b.with({ color: BRICK.brick, pattern: PATTERN.brick, ink: 'chimney' }, () => b.box([0.41, H + 0.3, -0.61], [0.63, H + 1.44, -0.39]));
  b.with({ color: CREAM, pattern: PATTERN.none, ink: 'chimney-cap' }, () => b.box([0.38, H + 1.44, -0.64], [0.66, H + 1.51, -0.36]));
  // The great round door, standing in its arch.
  b.at(translation(0, 0, z1), () => {
    b.with({ color: SHADE, pattern: PATTERN.stone, ink: 'porch' }, () => b.box([-0.56, 0, 0], [0.56, 1.24, 0.16], { skip: ['bottom', 'n'] }));
    b.with({ color: WHITE, pattern: PATTERN.none, ink: 'porch-cap' }, () => b.box([-0.62, 1.24, 0], [0.62, 1.33, 0.22]));
    b.at(compose(translation(0, 0.62, 0.16), rotationX(Math.PI / 2)), () => {
      b.with({ color: IRON, pattern: PATTERN.metal, ink: 'door-ring' }, () => b.lathe([[0.5, 0], [0.5, 0.05], [0.41, 0.07], [0.41, 0.03]], { segments: 26 }));
      b.with({ color: '#8d93a6', pattern: PATTERN.metal, ink: 'door' }, () => b.lathe([[0.41, 0.03], [0.39, 0.06], [0, 0.06]], { segments: 26 }));
      b.with({ color: GOLD, pattern: PATTERN.none, ink: 'door-hub' }, () => b.lathe([[0.15, 0.06], [0.15, 0.09], [0.1, 0.1], [0, 0.1]], { segments: 18 }));
    });
    b.with({ color: IRON, pattern: PATTERN.none, ink: 'door-bolts' }, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.at(translation(0, 0.62, 0.225), () => stick(b, [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0], [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0], 0.04)); } });
    b.with({ color: GOLD, pattern: PATTERN.none, ink: 'door-wheel' }, () => { for (let i = 0; i < 3; i++) b.at(compose(translation(0, 0.62, 0.275), rotationZ((i / 3) * Math.PI)), () => b.box([-0.22, -0.014, -0.012], [0.22, 0.014, 0.012])); });
  });
  // Barred windows.
  const barred = (id: string): void => {
    pane(b, id, 0.24, 0.5, DARK);
    b.with({ color: IRON, pattern: PATTERN.none, ink: `${id}-iron` }, () => { for (const x of [-0.07, 0, 0.07]) b.box([x - 0.012, 0, 0.02], [x + 0.012, 0.46, 0.04]); });
  };
  for (const s of [1, -1]) for (const z of [-0.42, 0.2]) b.at(compose(translation(s * X, 0.56, z), rotationY((s * Math.PI) / 2)), () => barred(`side${s}${z}`));
  for (const x of [-0.4, 0.4]) b.at(compose(translation(x, 0.56, z0), rotationY(Math.PI)), () => barred(`back${x}`));
  // What it makes, stacked before the door.
  ingots(b, -0.92, 0.025, 1.3, 4, 3, 'bars-w');
  ingots(b, 0.95, 0.025, 1.3, 3, 2, 'bars-e');
  crate(b, 1.33, 0.025, 1.3, 0.2);
  for (const s of [1, -1]) lantern(b, s * 0.52, 0.025, 1.28);
}

export const drawEarner: Readonly<Record<EarnerKind, (b: MeshBuilder) => void>> = { fishmarket: drawFishMarket, countinghouse: drawCountingHouse, glassworks: drawGlassworks, exchange: drawExchange, mint: drawMint, rocketworks: (b) => drawRocketworks(b), charthouse: (b) => drawCharthouse(b) };
