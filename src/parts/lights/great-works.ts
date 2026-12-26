// The great works of her harbour (Home 18, part 2), meshes only: src/life/lights/home/great/great.show.ts places them.
// Each is one drawing a stage (1 to 4), everything of the stages before it standing in the next.
//
//   market  a stone quay; the hall's pillars and its stalls; the great tiled roof; the clock tower, awnings and flag
//   dock    two stone moles; the floor laid and the gates hung, so it is dry; the keel blocks, the shears and the pump
//           house; the timber frames over it, the sheds and the flags (the hull in it is the show's)
//   fort    a rock and stone foot; the round wall with its gun ports; the gun deck and the keep; the guns, roof and flag
//
// Till the last stage the builders' things stand on it: a crane, squared timber, cut stone, scaffolding.
//
// The hand is the Free game's: coursed stone with a paler kerb, battlements as its towers have, its clock face, its
// stalls, its cannon, its roof tiles. Frame: the middle of the footprint's shore side at the origin, +Z straight out to
// sea, y in the world (the sea at SEA_Y, a quay's top at CELL_H). Owner: Home.

import { CELL_H, N, S } from '@/core/grid';
import type { GreatKind } from '@/core/whole';
import { compose, rotationX, rotationY, scaling, translation, type Vec3 } from '@/core/mat4';
import { drawCannon } from '@/gen/cannon/draw';
import { drawStall } from '@/gen/stall/draw';
import { MeshBuilder, PATTERN, type ColorInput, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { mound } from '@/parts/ground/kit';
import { coneCap, pyramidCap } from '@/parts/monuments/caps';
import { around, ball, TAU } from '@/parts/monuments/kit';
import { arrowSlit, clockFace, slitWindow, towerDoor } from '@/parts/monuments/openings';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';
import { craneMesh, timberMesh } from './shipyard-pieces';


/** Its top over the sea at each stage (tags stand over it, clicks meet it). */
export const GREAT_TOP: Readonly<Record<GreatKind, readonly number[]>> = { greatmarket: [1, 1.6, 2.6, 4, 5.2], drydock: [1, 1.8, 2, 3.2, 3.6], seafort: [1, 1.6, 2.6, 4.6, 6] };
/** The dry floor of the dock, and the tops of its moles. */
export const DOCK_FLOOR = 0.5;
export const DOCK_WALL = CELL_H * 2;

const STONE = RAMPS.stone[3]!;
const PALE = PALETTE.stone;
const SHADE = PALETTE.stoneShade;
const DARK = '#5a5350';
const TIMBER = RAMPS.wood[3]!;
const FRESH = RAMPS.wood[5]!;
const FOOT = -0.5;

/** A quay of coursed stone, its paler kerb proud of it and a paved top. */
function quay(b: MeshBuilder, x0: number, z0: number, x1: number, z1: number, top: number, ink: string): void {
  b.with({ color: STONE, pattern: PATTERN.stone, ink }, () => b.box([x0, FOOT, z0], [x1, top - 0.1, z1], { skip: ['bottom', 'top'] }));
  b.with({ color: PALE, pattern: PATTERN.none, ink: `${ink}-kerb` }, () => b.box([x0 - 0.05, top - 0.1, z0 - (z0 > 0 ? 0.05 : 0)], [x1 + 0.05, top, z1 + 0.05], { skip: ['bottom', 'top'] }));
  b.with({ color: PALETTE.plaza, pattern: PATTERN.paving, ink: `${ink}-top` }, () => b.box([x0 - 0.05, top - 0.1, z0 - (z0 > 0 ? 0.05 : 0)], [x1 + 0.05, top, z1 + 0.05], { only: ['top'] }));
}

/** A dark round-headed arch with a ring of paler stone, on a wall facing +Z at the origin, its sill at y 0. */
function archway(b: MeshBuilder, w: number, h: number, ink: string): void {
  const head = (r: number, y0: number, z: number): Vec3[] => {
    const pts: Vec3[] = [[-r, y0, z], [r, y0, z]];
    for (let i = 0; i <= 8; i++) pts.push([r * Math.cos((i / 8) * Math.PI), h - w / 2 + r * Math.sin((i / 8) * Math.PI), z]);
    return pts;
  };
  b.with({ color: PALE, pattern: PATTERN.none, ink: `${ink}-ring` }, () => b.polygon(head(w / 2 + 0.07, 0, 0.012)));
  b.with({ color: DARK, pattern: PATTERN.none, ink: `${ink}-dark` }, () => b.polygon(head(w / 2, 0, 0.024)));
}

/** A mooring post with a pale cap. */
export function bollard(b: MeshBuilder, x: number, y: number, z: number): void {
  b.at(translation(x, y, z), () => {
    b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'bollard' }, () => b.lathe([[0.07, 0], [0.055, 0.14], [0.09, 0.17], [0.09, 0.21], [0, 0.23]], { segments: 8 }));
  });
}

/** Cut blocks of stone, stacked. */
function cutStone(b: MeshBuilder, x: number, y: number, z: number): void {
  b.with({ color: PALE, pattern: PATTERN.none, ink: 'cut-stone' }, () => {
    for (const [i, j, k] of [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1], [0.5, 1, 0.4]] as const) b.boxAt([x + i * 0.3, y + j * 0.19, z + k * 0.24], [0.27, 0.18, 0.21], { skip: ['bottom'] });
  });
}

/** Scaffolding along X from x0 to x1 at depth z: poles, two walks of planks, a brace. */
function scaffold(b: MeshBuilder, x0: number, x1: number, z: number, y: number, h: number): void {
  const n = Math.max(1, Math.round((x1 - x0) / 1.1));
  b.with({ color: TIMBER, pattern: PATTERN.none, ink: 'scaffold' }, () => {
    for (let i = 0; i <= n; i++) for (const dz of [0, 0.36]) stick(b, [x0 + ((x1 - x0) * i) / n, y, z + dz], [x0 + ((x1 - x0) * i) / n, y + h, z + dz], 0.045);
    for (let i = 0; i < n; i++) stick(b, [x0 + ((x1 - x0) * i) / n, y + 0.05, z + 0.38], [x0 + ((x1 - x0) * (i + 1)) / n, y + h * 0.9, z + 0.38], 0.03);
  });
  b.with({ color: FRESH, pattern: PATTERN.planks, ink: 'scaffold-walk' }, () => {
    for (const u of [0.45, 0.88]) b.box([x0 - 0.12, y + h * u, z - 0.02], [x1 + 0.12, y + h * u + 0.04, z + 0.38]);
  });
}

/** A pole with a flag flying along +X. */
export function flag(b: MeshBuilder, x: number, y: number, z: number, h: number, color: ColorInput, k = 1): void {
  b.at(translation(x, y, z), () => {
    b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'pole' }, () => b.lathe([[0.03 * k, 0], [0.018 * k, h]], { segments: 7 }));
    b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'pole-ball' }, () => ball(b, 0, h + 0.03, 0, 0.045 * k));
    b.with({ color, pattern: PATTERN.cloth, ink: 'flag', sway: 0.35 }, () => {
      const n = 5, L = 0.78 * k, H = 0.42 * k, at = (i: number, low: number, s: number): Vec3 => [(i / n) * L + 0.02, h - 0.04 - low * H - (i / n) * 0.05, Math.sin((i / n) * 4.4) * 0.07 * k + s * 0.006];
      for (let i = 0; i < n; i++) {
        b.quad(at(i, 1, 1), at(i + 1, 1, 1), at(i + 1, 0, 1), at(i, 0, 1));
        b.quad(at(i, 0, -1), at(i + 1, 0, -1), at(i + 1, 1, -1), at(i, 1, -1));
      }
    });
  });
}

/** A lantern on an iron post, lit at dusk. */
export function lantern(b: MeshBuilder, x: number, y: number, z: number): void {
  b.with({ color: PALETTE.metal, pattern: PATTERN.none, ink: 'lantern-post' }, () => {
    b.boxAt([x, y, z], [0.045, 0.62, 0.045], { skip: ['bottom'] });
    b.boxAt([x, y + 0.8, z], [0.17, 0.035, 0.17]);
  });
  b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'lantern' }, () => b.boxAt([x, y + 0.62, z], [0.12, 0.18, 0.12]));
}

// ───────────────────────────────────────────────────────────── the great market ──

const M = { x: 2.75, z0: 0.75, z1: 4.25, y: CELL_H, pillar: 1.5, eave: 0.42, rise: 1.25 };

function market(b: MeshBuilder, stage: number): void {
  quay(b, -3.4, 0, 3.4, 4.95, CELL_H, 'quay');
  for (let i = 0; i < 4; i++) b.at(translation(-2.4 + i * 1.6, 0.05, 4.95), () => archway(b, 0.86, 0.56, `quay-arch${i}`));
  for (const s of [1, -1]) for (const z of [1.7, 3.4]) b.at(compose(translation(s * 3.4, 0.05, z), rotationY((s * Math.PI) / 2)), () => archway(b, 0.86, 0.56, `quay-arch-s${s}${z}`));
  for (const x of [-3.1, -1.05, 1.05, 3.1]) bollard(b, x, CELL_H, 4.72);
  if (stage < 2) {
    // The hall's plan marked out in its first course, the stone to go on with.
    b.with({ color: SHADE, pattern: PATTERN.stone, ink: 'course' }, () => {
      for (const z of [M.z0, M.z1]) b.box([-M.x - 0.12, CELL_H, z - 0.14], [M.x + 0.12, CELL_H + 0.12, z + 0.14], { skip: ['bottom'] });
      for (const x of [-M.x, M.x]) b.box([x - 0.14, CELL_H, M.z0 + 0.14], [x + 0.14, CELL_H + 0.12, M.z1 - 0.14], { skip: ['bottom'] });
    });
  }
  if (stage >= 2) {
    b.with({ color: PALE, pattern: PATTERN.none, ink: 'floor' }, () => b.box([-M.x - 0.24, CELL_H, M.z0 - 0.24], [M.x + 0.24, CELL_H + 0.09, M.z1 + 0.24], { skip: ['bottom'] }));
    const y = CELL_H + 0.09, spots: [number, number][] = [];
    for (let i = 0; i < 5; i++) for (const z of [M.z0, M.z1]) spots.push([-M.x + (i * M.x) / 2, z]);
    for (const x of [-M.x, M.x]) spots.push([x, (M.z0 + M.z1) / 2]);
    for (const [x, z] of spots) {
      b.at(translation(x, y, z), () => {
        b.with({ color: SHADE, pattern: PATTERN.none, ink: 'pillar-foot' }, () => b.boxAt([0, 0, 0], [0.36, 0.13, 0.36], { skip: ['bottom'] }));
        b.with({ color: PALE, pattern: PATTERN.stone, ink: 'pillar' }, () => b.lathe([[0.135, 0.13], [0.125, M.pillar - 0.14]], { segments: 12 }));
        b.with({ color: SHADE, pattern: PATTERN.none, ink: 'pillar-head' }, () => b.lathe([[0.125, M.pillar - 0.16], [0.2, M.pillar - 0.05], [0.2, M.pillar]], { segments: 12, capTop: true }));
      });
    }
    // Its stalls: the Free game's own, their counters out between the pillars.
    const goods = ['fruit', 'pots', 'bread', 'cloth'] as const;
    for (let i = 0; i < 4; i++) {
      const x = -M.x + M.x / 4 + (i * M.x) / 2;
      b.at(compose(translation(x, y, M.z1 - 0.62), scaling(0.98)), () => drawStall(b, { role: 'market-stall', goods: goods[i]!, front: S, seed: 0.2 + i * 0.21, color: i + 1 }));
      b.at(compose(translation(x, y, M.z0 + 0.62), scaling(0.98)), () => drawStall(b, { role: 'market-stall', goods: goods[(i + 2) % 4]!, front: N, seed: 0.3 + i * 0.17, color: ((i + 4) % 7) + 1 }));
    }
  }
  const top = CELL_H + 0.09 + M.pillar;
  if (stage >= 2) {
    // The beam round their heads, which the roof is laid on.
    b.with({ color: stage < 3 ? FRESH : PALE, pattern: stage < 3 ? PATTERN.planks : PATTERN.none, ink: 'beam' }, () => {
      for (const z of [M.z0, M.z1]) b.box([-M.x - 0.17, top, z - 0.11], [M.x + 0.17, top + 0.17, z + 0.11]);
      for (const x of [-M.x, M.x]) b.box([x - 0.11, top, M.z0 + 0.11], [x + 0.11, top + 0.17, M.z1 - 0.11]);
    });
  }
  if (stage === 2) {
    // The first rafters up.
    b.with({ color: FRESH, pattern: PATTERN.planks, ink: 'rafters' }, () => {
      const zc = (M.z0 + M.z1) / 2, r = top + M.rise;
      stick(b, [-1.6, r, zc], [1.6, r, zc], 0.09);
      for (let i = 0; i < 5; i++) for (const z of [M.z0, M.z1]) stick(b, [-1.6 + i * 0.8, r, zc], [-1.6 + i * 0.8, top + 0.17, z], 0.06);
    });
  }
  if (stage >= 3) {
    const y0 = top + 0.12, y1 = top + 0.12 + M.rise, ex = M.x + M.eave, z0 = M.z0 - M.eave, z1 = M.z1 + M.eave, zc = (z0 + z1) / 2, rx = 1.55, t = 0.09;
    b.with({ color: RAMPS.roof[0]!, pattern: PATTERN.shingles, ink: 'roof' }, () => {
      // Hipped: two long slopes to a ridge, two ends.
      b.quad([-ex, y0 + t, z1], [ex, y0 + t, z1], [rx, y1, zc], [-rx, y1, zc]);
      b.quad([ex, y0 + t, z0], [-ex, y0 + t, z0], [-rx, y1, zc], [rx, y1, zc]);
      b.tri([ex, y0 + t, z1], [ex, y0 + t, z0], [rx, y1, zc]);
      b.tri([-ex, y0 + t, z0], [-ex, y0 + t, z1], [-rx, y1, zc]);
    });
    b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'eave' }, () => b.box([-ex, y0, z0], [ex, y0 + t, z1], { skip: ['top'] }));
    b.with({ color: PALETTE.redDark, pattern: PATTERN.none, ink: 'ridge' }, () => {
      stick(b, [-rx - 0.05, y1 + 0.01, zc], [rx + 0.05, y1 + 0.01, zc], 0.1);
      for (const sx of [1, -1]) for (const z of [z0, z1]) stick(b, [sx * rx, y1, zc], [sx * ex, y0 + t + 0.01, z], 0.075);
    });
    // A gable over the middle of each long side.
    for (const s of [1, -1]) {
      b.at(compose(translation(0, y0 + 0.02, s > 0 ? z1 - 0.12 : z0 + 0.12), rotationY(s > 0 ? 0 : Math.PI)), () => {
        b.with({ color: PALE, pattern: PATTERN.plaster, ink: `gable${s}` }, () => b.polygon([[-0.75, 0, 0], [0.75, 0, 0], [0.75, 0.2, 0], [0, 0.86, 0], [-0.75, 0.2, 0]]));
        b.with({ color: RAMPS.roof[0]!, pattern: PATTERN.shingles, ink: `gable-roof${s}` }, () => {
          b.quad([0, 0.95, 0.12], [0.92, 0.14, 0.12], [0.92, 0.14, -1.2], [0, 0.95, -1.2]);
          b.quad([-0.92, 0.14, 0.12], [0, 0.95, 0.12], [0, 0.95, -1.2], [-0.92, 0.14, -1.2]);
        });
        b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: `gable-edge${s}` }, () => {
          stick(b, [0, 0.93, 0.12], [0.94, 0.12, 0.12], 0.06, 0.08);
          stick(b, [0, 0.93, 0.12], [-0.94, 0.12, 0.12], 0.06, 0.08);
        });
        if (stage >= 4) b.at(translation(0, 0.38, 0.01), () => void clockFace(b, `clock${s}`, 0.23, 10.2));
      });
    }
    if (stage >= 4) {
      // The bell tower on the ridge, the Free game's square tower in little.
      b.at(translation(0, y1 - 0.35, zc), () => {
        b.with({ color: PALE, pattern: PATTERN.stone, ink: 'tower' }, () => b.boxAt([0, 0, 0], [0.86, 0.95, 0.86], { skip: ['bottom'] }));
        b.with({ color: SHADE, pattern: PATTERN.none, ink: 'tower-band' }, () => b.boxAt([0, 0.9, 0], [0.98, 0.08, 0.98]));
        for (const x of [-0.34, 0.34]) for (const z of [-0.34, 0.34]) b.with({ color: PALE, pattern: PATTERN.none, ink: 'tower-post' }, () => b.boxAt([x, 0.98, z], [0.15, 0.55, 0.15]));
        b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'bell' }, () => b.at(translation(0, 1.5, 0), () => b.lathe([[0.2, -0.36], [0.17, -0.32], [0.13, -0.2], [0.1, -0.07], [0, 0]], { segments: 12, capBottom: true })));
        b.at(compose(translation(0, 1.53, 0), scaling(1.12, 1.1, 1.12)), () => void pyramidCap(b, 0.43, { stone: PALE, roof: RAMPS.roof[1]!, vary: 0.4 }));
        flag(b, 0, 2.15, 0, 0.85, PALETTE.red, 0.9);
      });
      // Striped awnings along both fronts, lanterns on the quay.
      for (const [z, s] of [[M.z1 + 0.1, 1], [M.z0 - 0.1, -1]] as const)
        for (let i = 0; i < 4; i++) {
          const x = -M.x + M.x / 4 + (i * M.x) / 2, w = 0.58, y = top - 0.02, n = 6;
          b.with({ pattern: PATTERN.none, ink: `awning${i}${s}` }, () => {
            for (let k = 0; k < n; k++) {
              b.setColor(k % 2 ? PALETTE.white : [PALETTE.red, RAMPS.roof[1]!, RAMPS.roof[3]!, RAMPS.roof[2]!][i]!);
              const a = x - w + (2 * w * k) / n, c = x - w + (2 * w * (k + 1)) / n, out = z + s * 0.52;
              const P: Vec3[] = [[a, y - 0.3, out], [c, y - 0.3, out], [c, y, z], [a, y, z]], V: Vec3[] = [[a, y - 0.42, out], [c, y - 0.42, out], [c, y - 0.3, out], [a, y - 0.3, out]];
              for (const q of [P, V]) {
                b.quad(q[0]!, q[1]!, q[2]!, q[3]!);
                b.quad(q[3]!, q[2]!, q[1]!, q[0]!);
              }
            }
          });
        }
      for (const x of [-2.1, 2.1]) lantern(b, x, CELL_H, 4.72);
    }
  }
  if (stage < 4) {
    b.at(compose(translation(2.95, CELL_H, 4.5), rotationY(-0.7)), () => b.add(craneMesh()));
    if (stage < 3) {
      b.at(compose(translation(-0.9, CELL_H + (stage > 1 ? 0.09 : 0), 2.5), rotationY(1.3)), () => b.add(timberMesh()));
      cutStone(b, 0.8, CELL_H + (stage > 1 ? 0.09 : 0), 2.3);
    } else scaffold(b, -2.4, -0.2, 4.45, CELL_H, 1.75);
  }
}

// ───────────────────────────────────────────────────────────────── the dry dock ──

function dock(b: MeshBuilder, stage: number): void {
  const W = 2.45, I = 1.35, L = 7.9, T = DOCK_WALL;
  // Two moles and the head by the shore.
  for (const s of [1, -1]) quay(b, s > 0 ? I : -W, 0, s > 0 ? W : -I, L, T, `mole${s}`);
  quay(b, -I + 0.05, 0, I - 0.05, 0.9, T, 'head');
  for (const s of [1, -1]) for (const z of [2.2, 4.6, 7]) bollard(b, s * (W - 0.22), T, z);
  if (stage >= 2) {
    // The floor, its stepped sides, and the gates shut on the sea.
    b.with({ color: SHADE, pattern: PATTERN.paving, ink: 'floor' }, () => b.box([-I, 0, 0.9], [I, DOCK_FLOOR, L - 0.5], { only: ['top'] }));
    b.with({ color: STONE, pattern: PATTERN.stone, ink: 'steps' }, () => {
      for (const s of [1, -1]) for (const [k, h] of [[0.34, 0.36], [0.17, 0.72]] as const) b.box([s > 0 ? I - k : -I, DOCK_FLOOR, 0.9], [s > 0 ? I : -I + k, DOCK_FLOOR + h, L - 0.55], { skip: ['bottom'] });
      for (const [k, h] of [[0.4, 0.36], [0.2, 0.72]] as const) b.box([-I, DOCK_FLOOR, 0.9], [I, DOCK_FLOOR + h, 0.9 + k], { skip: ['bottom'] });
    });
    for (const s of [1, -1])
      b.at(compose(translation(s * I, 0, L - 0.45), rotationY(s * -0.2)), () => {
        const x0 = s > 0 ? -I - 0.02 : 0, x1 = s > 0 ? 0 : I + 0.02;
        b.with({ color: FRESH, pattern: PATTERN.planks, ink: `gate${s}` }, () => b.box([x0, FOOT, -0.07], [x1, T - 0.1, 0.07]));
        b.with({ color: PALETTE.trunk, pattern: PATTERN.none, ink: `gate-bars${s}` }, () => {
          for (const y of [0.6, 1.05, 1.42]) for (const z of [0.07, -0.13]) b.box([x0, y, z], [x1, y + 0.1, z + 0.06]);
        });
        // The great beam it is swung by.
        b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: `gate-beam${s}` }, () => b.box([s > 0 ? -I : -0.85, T + 0.02, -0.07], [s > 0 ? 0.85 : I, T + 0.15, 0.07]));
      });
  } else {
    // Piles driven across the mouth, to keep the sea out while the floor is laid.
    b.with({ color: TIMBER, pattern: PATTERN.planks, ink: 'piles' }, () => {
      for (let i = 0; i < 11; i++) b.at(translation(-I + 0.12 + i * 0.246, FOOT, L - 0.4), () => b.lathe([[0.11, 0], [0.11, 1.35 + ((i * 7) % 5) * 0.05], [0.02, 1.5 + ((i * 7) % 5) * 0.05]], { segments: 7 }));
    });
  }
  if (stage >= 3) {
    // The blocks a keel is laid on.
    b.with({ color: PALETTE.trunk, pattern: PATTERN.none, ink: 'blocks' }, () => {
      for (let i = 0; i < 7; i++) b.boxAt([0, DOCK_FLOOR, 1.85 + i * 0.75], [0.5, 0.2, 0.24], { skip: ['bottom'] });
    });
    // The pump house at the head: a stone house with a tall chimney, its wheel on the wall.
    b.at(translation(-1.72, T, 0.72), () => {
      b.with({ color: RAMPS.wall[5]!, pattern: PATTERN.plaster, ink: 'pump' }, () => {
        b.boxAt([0, 0, 0], [1.1, 0.82, 1.1], { skip: ['bottom'] });
        for (const s of [1, -1]) b.polygon(s > 0 ? [[-0.55, 0.82, 0.55], [0.55, 0.82, 0.55], [0, 1.3, 0.55]] : [[0.55, 0.82, -0.55], [-0.55, 0.82, -0.55], [0, 1.3, -0.55]]);
      });
      b.with({ color: RAMPS.roof[1]!, pattern: PATTERN.shingles, ink: 'pump-roof' }, () => {
        for (const s of [1, -1]) {
          const a: Vec3 = [0, 1.37, 0.68], c: Vec3 = [s * 0.7, 0.75, 0.68], d: Vec3 = [s * 0.7, 0.75, -0.68], e: Vec3 = [0, 1.37, -0.68];
          if (s > 0) b.quad(a, c, d, e);
          else b.quad(e, d, c, a);
          const low = (p: Vec3): Vec3 => [p[0], p[1] - 0.07, p[2]];
          if (s > 0) b.quad(low(e), low(d), low(c), low(a));
          else b.quad(low(a), low(c), low(d), low(e));
          b.with({ color: PALETTE.white, ink: `pump-edge${s}`, pattern: PATTERN.none }, () => {
            for (const z of [0.68, -0.68]) stick(b, [0, 1.34, z], [s * 0.71, 0.72, z], 0.05, 0.08);
          });
        }
      });
      b.with({ color: PALETTE.brick, pattern: PATTERN.brick, ink: 'chimney' }, () => b.box([-0.42, 0.6, -0.42], [-0.12, 1.95, -0.12]));
      b.with({ color: PALE, pattern: PATTERN.none, ink: 'chimney-top' }, () => b.box([-0.46, 1.95, -0.46], [-0.08, 2.04, -0.08]));
      b.at(translation(0, 0, 0.552), () => towerDoor(b, PALE, PALETTE.wood));
      b.at(compose(translation(0.555, 0.42, 0.05), rotationY(Math.PI / 2)), () => {
        b.with({ color: PALETTE.red, pattern: PATTERN.none, ink: 'wheel' }, () => {
          for (let i = 0; i < 12; i++) stick(b, [0.27 * Math.cos((i / 12) * TAU), 0.27 * Math.sin((i / 12) * TAU), 0.05], [0.27 * Math.cos(((i + 1) / 12) * TAU), 0.27 * Math.sin(((i + 1) / 12) * TAU), 0.05], 0.05);
          for (let i = 0; i < 3; i++) stick(b, [0.27 * Math.cos((i / 6) * TAU), 0.27 * Math.sin((i / 6) * TAU), 0.05], [-0.27 * Math.cos((i / 6) * TAU), -0.27 * Math.sin((i / 6) * TAU), 0.05], 0.035);
        });
      });
    });
    // The shears: two great legs over the basin, and their tackle.
    b.with({ color: TIMBER, pattern: PATTERN.none, ink: 'shears' }, () => {
      for (const s of [1, -1]) stick(b, [s * (I + 0.35), T, 5.4], [0, 3.7, 4.7], 0.12);
      stick(b, [0, 3.7, 4.7], [0, T, 0.6], 0.035);
    });
    b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'tackle' }, () => {
      stick(b, [0, 3.6, 4.7], [0, 2.75, 4.7], 0.025);
      b.boxAt([0, 2.6, 4.7], [0.12, 0.17, 0.08]);
    });
  }
  if (stage >= 4) {
    // The store by it, a sail drying, lanterns, and her flags at the gates.
    b.at(translation(1.9, T, 1.55), () => {
      b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.planks, ink: 'store' }, () => b.boxAt([0, 0, 0], [0.95, 0.74, 2], { skip: ['bottom'] }));
      b.with({ color: RAMPS.roof[0]!, pattern: PATTERN.shingles, ink: 'store-roof' }, () => {
        b.quad([-0.62, 0.7, 1.12], [0.62, 1.12, 1.12], [0.62, 1.12, -1.12], [-0.62, 0.7, -1.12]);
        b.quad([-0.62, 0.62, -1.12], [0.62, 1.04, -1.12], [0.62, 1.04, 1.12], [-0.62, 0.62, 1.12]);
      });
      b.with({ color: PALETTE.white, pattern: PATTERN.none, ink: 'store-edge' }, () => {
        for (const z of [1.12, -1.12]) stick(b, [-0.62, 0.66, z], [0.62, 1.08, z], 0.05, 0.09);
        stick(b, [-0.62, 0.66, 1.12], [-0.62, 0.66, -1.12], 0.05, 0.09);
      });
      b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.planks, ink: 'store-end' }, () => {
        for (const s of [1, -1]) b.polygon(s > 0 ? [[-0.475, 0.7, 1], [0.475, 0.7, 1], [0.475, 1.04, 1]] : [[0.475, 0.7, -1], [-0.475, 0.7, -1], [0.475, 1.04, -1]]);
        b.quad([0.475, 0.7, 1], [0.475, 0.7, -1], [0.475, 1.05, -1], [0.475, 1.05, 1]);
      });
      b.with({ color: DARK, pattern: PATTERN.none, ink: 'store-mouth' }, () => b.quad([-0.48, 0.02, -0.7], [-0.48, 0.02, 0.7], [-0.48, 0.58, 0.7], [-0.48, 0.58, -0.7]));
    });
    for (const s of [1, -1]) {
      flag(b, s * 2.05, T, 7.45, 1.5, s > 0 ? PALETTE.red : RAMPS.roof[1]!);
      lantern(b, s * 1.62, T, 6.4);
    }
    b.at(compose(translation(-1.95, T, 4.4), rotationY(Math.PI / 2)), () => b.add(timberMesh()));
  } else {
    b.at(compose(translation(1.9, T, 6.1), rotationY(-Math.PI / 2)), () => b.add(craneMesh()));
    b.at(compose(translation(-1.95, T, 3.3), rotationY(0.1)), () => b.add(timberMesh()));
    cutStone(b, 1.7, T, 3.4);
  }
}

// ───────────────────────────────────────────────────────────────── the sea fort ──

/** Where the fort's guns look out (radians round it), clear of its gate on the shore side. */
const PORTS = [-105, -70, -35, 0, 35, 70, 105].map((d) => (d * Math.PI) / 180);
const R = 2.35;

/** Battlements on a round wall: the parapet's ring at y 0 and its merlons. */
function crown(b: MeshBuilder, r: number, n: number, h: number, ink: string): void {
  b.with({ color: STONE, pattern: PATTERN.stone, ink }, () => {
    b.lathe([[r, -0.28], [r + 0.07, -0.17], [r + 0.13, -0.08], [r + 0.13, h * 0.5], [r - 0.06, h * 0.5], [r - 0.06, 0]], { segments: 32 });
    const sweep = (TAU / n) * 0.56, a = r + 0.13, c = r - 0.06;
    for (let i = 0; i < n; i++) {
      const t0 = (i / n) * TAU;
      b.lathe([[a, h * 0.5], [a, h], [c, h], [c, h * 0.5]], { segments: 2, start: t0, sweep });
      const at = (rad: number, y: number, t: number): Vec3 => [rad * Math.cos(t), y, rad * Math.sin(t)];
      for (const [t, flip] of [[t0, false], [t0 + sweep, true]] as const) {
        const q = [at(a, h * 0.5, t), at(a, h, t), at(c, h, t), at(c, h * 0.5, t)] as const;
        if (flip) b.quad(q[0], q[1], q[2], q[3]);
        else b.quad(q[3], q[2], q[1], q[0]);
      }
    }
  });
}

function fort(b: MeshBuilder, stage: number): void {
  const deck = 2.55;
  b.at(translation(0, 0, 3.5), () => {
    // The rock it is founded on, and its stone foot.
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * TAU + Math.sin(i * 7.1) * 0.1, r = 2.78 + Math.sin(i * 3.7) * 0.14, k = 0.42 + (Math.sin(i * 5.3) + 1) * 0.12;
      b.with({ color: i % 3 ? PALETTE.rock : SHADE, pattern: PATTERN.none, ink: `rock${i}` }, () => mound(b, Math.cos(a) * r, 0.1, Math.sin(a) * r, k, 0.5 + (Math.sin(i * 2.9) + 1) * 0.11, k * 0.9, { seg: 7, rings: 3, twist: i }));
    }
    b.with({ color: SHADE, pattern: PATTERN.stone, ink: 'foot' }, () => b.lathe([[2.75, FOOT], [2.62, CELL_H - 0.06]], { segments: 32 }));
    b.with({ color: PALE, pattern: PATTERN.none, ink: 'foot-kerb' }, () => b.lathe([[2.62, CELL_H - 0.1], [2.68, CELL_H - 0.08], [2.68, CELL_H], [0, CELL_H]], { segments: 32 }));
    // Its landing stage on the shore side.
    b.with({ color: STONE, pattern: PATTERN.stone, ink: 'landing' }, () => {
      b.box([-0.5, FOOT, -3.4], [0.5, 0.56, -2.4], { skip: ['bottom'] });
      b.box([-0.5, FOOT, -2.95], [0.5, CELL_H, -2.4], { skip: ['bottom'] });
    });
    if (stage < 2) {
      b.with({ color: STONE, pattern: PATTERN.stone, ink: 'course' }, () => b.lathe([[R, CELL_H], [R, CELL_H + 0.2], [R - 0.45, CELL_H + 0.2], [R - 0.45, CELL_H]], { segments: 32 }));
      cutStone(b, 0.5, CELL_H, 0.6);
    }
    if (stage >= 2) {
      const h = stage === 2 ? 2.1 : deck;
      b.with({ color: STONE, pattern: PATTERN.stone, ink: 'wall' }, () => b.lathe(stage === 2 ? [[R + 0.12, CELL_H], [R, h], [R - 0.45, h], [R - 0.45, CELL_H]] : [[R + 0.12, CELL_H], [R, h]], { segments: 32 }));
      b.with({ color: PALE, pattern: PATTERN.none, ink: 'string-course' }, () => b.lathe([[R + 0.08, 1.04], [R + 0.15, 1.06], [R + 0.15, 1.13], [R + 0.07, 1.15]], { segments: 32 }));
      PORTS.forEach((a, i) =>
        b.at(compose(rotationY(a), translation(0, 1.32, R + 0.075)), () => {
          b.with({ color: PALE, pattern: PATTERN.none, ink: `port${i}` }, () => b.box([-0.28, -0.07, -0.1], [0.28, 0.5, 0.03], { skip: ['n'] }));
          b.with({ color: DARK, pattern: PATTERN.none, ink: `port-dark${i}` }, () => b.quad([-0.19, 0, 0.036], [0.19, 0, 0.036], [0.19, 0.41, 0.036], [-0.19, 0.41, 0.036]));
          if (stage >= 4) {
            // Its shutter raised, and the gun run out.
            b.with({ color: PALETTE.red, pattern: PATTERN.none, ink: `shutter${i}` }, () => b.at(compose(translation(0, 0.43, 0.04), rotationX(-1.05)), () => b.box([-0.2, -0.38, 0], [0.2, 0, 0.035])));
            b.with({ color: '#5d5a63', pattern: PATTERN.metal, ink: `gun${i}` }, () => b.at(compose(translation(0, 0.17, -0.1), rotationX(Math.PI / 2 - 0.06)), () => b.lathe([[0.1, 0], [0.085, 0.42], [0.11, 0.44], [0.11, 0.52], [0.05, 0.52]], { segments: 10, capTop: true })));
          }
        }),
      );
      b.at(compose(rotationY(Math.PI), translation(0, CELL_H, R + 0.09), scaling(1.7)), () => towerDoor(b, PALE, PALETTE.wood));
    }
    if (stage >= 3) {
      b.with({ color: PALETTE.plaza, pattern: PATTERN.none, ink: 'deck' }, () => b.lathe([[R - 0.05, deck], [0, deck]], { segments: 32 }));
      b.at(translation(0, deck, 0), () => crown(b, R, 20, 0.34, 'crown'));
      // The keep in the middle: the Free game's round tower, twice over.
      const r0 = 0.98, top = 4.55;
      b.with({ color: SHADE, pattern: PATTERN.none, ink: 'keep-foot' }, () => b.lathe([[r0 + 0.12, deck], [r0 + 0.12, deck + 0.12], [r0, deck + 0.17]], { segments: 24 }));
      b.with({ color: STONE, pattern: PATTERN.stone, ink: 'keep' }, () => b.lathe([[r0, deck + 0.12], [r0 - 0.07, top]], { segments: 24 }));
      b.with({ color: PALE, pattern: PATTERN.none, ink: 'keep-band' }, () => b.lathe([[r0 - 0.03, 3.62], [r0 + 0.03, 3.64], [r0 + 0.03, 3.72], [r0 - 0.04, 3.74]], { segments: 24 }));
      around(b, 6, r0 - 0.035, 0.52, (i) => b.at(translation(0, 3.05, 0), () => void slitWindow(b, `slit${i}`, PALE)));
      around(b, 6, r0 - 0.055, 0, (i) => b.at(translation(0, 3.92, 0), () => arrowSlit(b, `loop${i}`, PALE)));
      b.at(compose(rotationY(Math.PI), translation(0, deck + 0.05, r0 - 0.01)), () => towerDoor(b, PALE, PALETTE.wood));
      b.at(translation(0, top, 0), () => {
        crown(b, r0 - 0.07, 10, 0.3, 'keep-crown');
        b.with({ color: SHADE, pattern: PATTERN.none, ink: 'keep-top' }, () => b.lathe([[r0 - 0.11, 0], [0, 0]], { segments: 24 }));
      });
      if (stage >= 4) {
        // A turret with a red cone on the keep, her flag over it, banners down the wall, guns on the deck.
        b.at(translation(0, top, 0), () => {
          b.with({ color: STONE, pattern: PATTERN.stone, ink: 'turret' }, () => b.lathe([[0.42, 0], [0.4, 0.62]], { segments: 18 }));
          around(b, 4, 0.4, 0.4, (i) => b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: `turret-light${i}` }, () => b.box([-0.08, 0.2, -0.02], [0.08, 0.46, 0.02], { skip: ['n'] })));
          b.at(translation(0, 0.66, 0), () => void coneCap(b, 0.4, { stone: PALE, roof: PALETTE.red, vary: 0.5 }));
          flag(b, 0, 1.35, 0, 0.85, PALETTE.red, 1.05);
        });
        for (const d of [-52, -18, 18, 52]) b.at(compose(rotationY((d * Math.PI) / 180), translation(0, deck, R - 0.62), scaling(0.92)), () => drawCannon(b, { seed: d, color: 0, noBalls: true }));
        for (const d of [-152, 152])
          b.at(compose(rotationY((d * Math.PI) / 180), translation(0, 0, R + 0.13)), () => {
            b.with({ color: PALETTE.red, pattern: PATTERN.cloth, ink: `banner${d}` }, () => b.polygon([[-0.2, 2.2, 0], [-0.2, 1.38, 0], [0, 1.22, 0], [0.2, 1.38, 0], [0.2, 2.2, 0]]));
            b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: `banner-sign${d}` }, () => b.polygon([[-0.09, 1.78, 0.008], [0, 1.64, 0.008], [0.09, 1.78, 0.008], [0, 1.92, 0.008]]));
            b.with({ color: PALETTE.wood, pattern: PATTERN.none, ink: `banner-pole${d}` }, () => stick(b, [-0.25, 2.2, 0.01], [0.25, 2.2, 0.01], 0.04));
          });
        for (const x of [-0.42, 0.42]) lantern(b, x, CELL_H, -2.5);
      }
    }
    if (stage < 4) {
      const y = stage === 1 ? CELL_H : stage === 2 ? CELL_H : deck;
      b.at(compose(translation(-1.3, y, 0.7), rotationY(-0.9)), () => b.add(craneMesh()));
      if (stage < 3) b.at(compose(translation(-0.3, y, -0.9), rotationY(1.2)), () => b.add(timberMesh()));
      if (stage === 2) b.at(rotationY(2.3), () => scaffold(b, -0.9, 0.9, R + 0.14, CELL_H - 0.05, 1.5));
      if (stage === 3) b.at(translation(0, 0, 0.98), () => scaffold(b, -0.7, 0.7, 0.05, deck, 1.8));
    }
  });
}

const DRAW: Readonly<Record<GreatKind, (b: MeshBuilder, stage: number) => void>> = { greatmarket: market, drydock: dock, seafort: fort };

/** Draws it with `stage` of its four stages up (4: finished). */
export const drawGreat = (b: MeshBuilder, kind: GreatKind, stage: number): void => DRAW[kind](b, stage);

/** A great work as it stands with `stage` of its four stages built (1 to 4). */
export function greatMesh(kind: GreatKind, stage: number): MeshData {
  return cached(`great-${kind}-${stage}`, () => {
    const b = new MeshBuilder({ ink: `great-${kind}` });
    DRAW[kind](b, stage);
    return b.build();
  });
}

/** The ground of a work marked out on the water before it is begun: a stake at each corner with a pennant, a rope between. */
export function stakesMesh(w: number, l: number): MeshData {
  return cached(`great-stakes-${w}-${l}`, () => {
    const b = new MeshBuilder({ ink: 'great-stakes' });
    const x = w / 2 - 0.2, at: [number, number][] = [[-x, 0.25], [x, 0.25], [x, l - 0.2], [-x, l - 0.2]];
    for (const [px, pz] of at) {
      b.with({ color: TIMBER, pattern: PATTERN.none, ink: 'stake' }, () => b.at(translation(px, 0, pz), () => b.lathe([[0.06, -0.3], [0.05, 1.35], [0, 1.42]], { segments: 7 })));
      b.with({ color: PALETTE.red, pattern: PATTERN.cloth, ink: 'pennant', sway: 0.4 }, () => {
        b.tri([px + 0.04, 1.02, pz], [px + 0.55, 1.18, pz], [px + 0.04, 1.34, pz]);
        b.tri([px + 0.04, 1.34, pz], [px + 0.55, 1.18, pz], [px + 0.04, 1.02, pz]);
      });
    }
    b.with({ color: '#d9c7a0', pattern: PATTERN.none, ink: 'rope' }, () => {
      for (let i = 0; i < 4; i++) {
        const [ax, az] = at[i]!, [cx, cz] = at[(i + 1) % 4]!, n = 8;
        const p = (k: number): Vec3 => [ax + ((cx - ax) * k) / n, 0.92 - Math.sin((k / n) * Math.PI) * 0.22, az + ((cz - az) * k) / n];
        for (let k = 0; k < n; k++) stick(b, p(k), p(k + 1), 0.03);
      }
    });
    return b.build();
  });
}
