// The Brickworks and the Factory (Home 19), the Sawpit and the Quarry (Home 19b), laid whole, and what each grows at its levels. Meshes only. Owner: Home.
// Frames: on the floor, the middle of the first square at the origin, +Z the way it runs (@/core/whole.ts). The Factory's
// squares lie to −X of that line, so its own middle line is x = −0.5; `drawFactory` and its parts are drawn round x = 0
// and the caller moves them (FACTORY_X).
//
//   brickworks   a round bottle furnace on the first square, banded in iron; a low brick firing shed on the second under
//                one slate roof, its back to the wall and its front open; between them the stoke hole with the fire in it,
//                coal by it, fired bricks stacked before the shed. Its open side is −X.
//      level 2   more bricks stacked, and a second smoke hole in the shed's roof
//      level 3   a second, taller chimney at the shed's far end
//   factory      a long brick hall under a saw-tooth roof of glass, tall arched windows down both sides, two tall chimneys
//                at the back, a great flywheel turning on each side wall; before it the loading bay: the big doors, a belt
//                that carries bricks out of the wall, crates, a wagon
//      level 2   a third chimney, taller and ringed in white; a travelling hoist over the bay with a crate on its hook
//   sawpit       an open shed along the back of both squares, its roof falling away behind: under it the logs stacked, their
//                round ends to the front, and the sawn planks; before it the pit, and the log on its trestles that the two
//                sawyers saw (./work-yard.ts drawSawing, moved to SAWING). Its open side is −X.
//      level 2   a loading crane at its near end, a log in the sling
//      level 3   the wind engine over the shed, its wheel to the front (./brick-yard.ts)
//   quarry       the rail and the sledge on the first square, the cut face and its shear-legs on the second (./work-yard.ts)

import { CELL_H, keyX, keyY, keyZ, type CellKey, type Dir4 } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, translation, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { flat, stick } from '@/parts/actors/boats/hull';
import { PALETTE, RAMPS } from '@/style/palette';
import { cached } from './art';
import { BRICK, brickStack } from './brick-yard';
import { drawCutFace, drawLog, drawSawing, drawStoneCart, YARD } from './work-yard';

const IRON = PALETTE.metal, SLATE = RAMPS.roof[4]!, STONE = RAMPS.stone[1]!, SOOT = '#5a4b4b', CREAM = '#f3ead7';
/** The hall's brick: a shade warmer and lighter than the furnace's, so its size does not weigh on the town. */
const WALL = '#d6866a', PIER = '#c4705a', DOOR = '#5f9c8f';

/** From the first square's middle to the Factory's own middle line. */
export const FACTORY_X = -0.5;

/** Where a whole's first square stands and the yaw that turns +Z the way it runs. */
export function wholeFrame(first: CellKey, rot: Dir4): { x: number; y: number; z: number; yaw: number } {
  const d = [[0, -1], [1, 0], [0, 1], [-1, 0]][rot]!;
  return { x: keyX(first) + 0.5, y: keyY(first) * CELL_H, z: keyZ(first) + 0.5, yaw: Math.atan2(d[0]!, d[1]!) };
}

/** An arched outline w wide and h tall, its foot's middle at the origin, on the plane z. */
export function arch(w: number, h: number, z: number, n = 8): Vec3[] {
  const r = w / 2, out: Vec3[] = [[-r, 0, z], [r, 0, z]];
  for (let i = 0; i <= n; i++) out.push([Math.cos((i / n) * Math.PI) * r, h - r + Math.sin((i / n) * Math.PI) * r, z]);
  return out;
}

/** A round chimney from (x, y0, z) up to y1: brick, tapering, a sooted lip; `ring`: white bands near its top. */
function chimney(b: MeshBuilder, x: number, y0: number, z: number, y1: number, r0: number, r1: number, id: string, ring = false): void {
  b.at(translation(x, 0, z), () => {
    const rAt = (y: number): number => r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    b.with({ color: BRICK.brick, pattern: PATTERN.brick, ink: `${id}-shaft` }, () => b.lathe([[r0, y0], [r1, y1 - 0.12]], { segments: 14 }));
    for (const [k, y] of (ring ? [y1 - 0.42, y1 - 0.78] : [y1 - 0.4]).entries())
      b.with({ color: CREAM, pattern: PATTERN.none, ink: `${id}-ring${k}` }, () => b.lathe([[rAt(y), y], [rAt(y) + 0.014, y], [rAt(y + 0.15) + 0.014, y + 0.15], [rAt(y + 0.15), y + 0.15]], { segments: 14 }));
    b.with({ color: SOOT, pattern: PATTERN.none, ink: `${id}-lip` }, () => b.lathe([[r1, y1 - 0.14], [r1 + 0.05, y1 - 0.08], [r1 + 0.05, y1], [r1 - 0.045, y1], [r1 - 0.05, y1 - 0.1], [0, y1 - 0.1]], { segments: 14 }));
  });
}

// ── the brickworks ───────────────────────────────────────────────────────

/** Where its smoke leaves: the furnace's neck, and level 3's chimney. */
export const FURNACE_TOP: Vec3 = [0, 2.02, 0];
export const FURNACE_STACK: Vec3 = [0.2, 2.9, 1.2];
/** Where the stoker stands, facing the fire. */
export const STOKE_AT: Vec3 = [-0.4, 0, 0.5];

export function drawBrickworks(b: MeshBuilder): void {
  // The trodden ground both stand on.
  b.with({ color: PALETTE.dirtDark, pattern: PATTERN.earth, ink: 'ground' }, () => b.box([-0.48, 0, -0.48], [0.48, 0.025, 1.48], { skip: ['bottom'] }));
  // The furnace.
  b.with({ color: BRICK.brick, pattern: PATTERN.brick, ink: 'furnace' }, () =>
    b.lathe([[0.45, 0.02], [0.465, 0.3], [0.46, 0.62], [0.42, 0.95], [0.33, 1.28], [0.235, 1.6], [0.2, 1.8], [0.195, 1.96]], { segments: 20 }));
  b.with({ color: BRICK.band, pattern: PATTERN.none, ink: 'furnace-bands' }, () => {
    for (const [r, y] of [[0.465, 0.36], [0.445, 0.8]] as const) b.lathe([[r - 0.01, y], [r + 0.018, y + 0.01], [r + 0.014, y + 0.055], [r - 0.02, y + 0.065]], { segments: 20 });
    b.lathe([[0.195, 1.88], [0.24, 1.91], [0.24, 2.0], [0.15, 2.0], [0.13, 1.9], [0, 1.9]], { segments: 16 });
  });
  // The shed: a brick back and end, posts along its open front, one tiled roof running up against the furnace.
  const back = 0.45, front = -0.2, z0 = 0.4, z1 = 1.45, E = 0.56, R = 0.88, mid = (back + front) / 2;
  b.with({ color: BRICK.brick, pattern: PATTERN.brick, ink: 'shed' }, () => {
    b.box([back - 0.06, 0, z0], [back, E, z1], { skip: ['bottom'] });
    b.box([front, 0, z1 - 0.06], [back, E, z1], { skip: ['bottom'] });
    for (const s of [0, -0.06]) flat(b, [[front, E, z1 + s], [back, E, z1 + s], [mid, R, z1 + s]], [0, 0, s === 0 ? 1 : -1]);
  });
  b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'shed-frame' }, () => {
    for (const z of [0.99, z1 - 0.03]) b.box([front - 0.025, 0, z - 0.025], [front + 0.025, E, z + 0.025], { skip: ['bottom'] });
    b.box([front - 0.03, E - 0.05, 0.66], [front + 0.03, E, z1]);
  });
  b.with({ color: SOOT, pattern: PATTERN.none, ink: 'shed-dark' }, () => b.box([front + 0.04, 0.02, 0.68], [back - 0.05, 0.03, z1 - 0.06]));
  b.with({ color: SLATE, pattern: PATTERN.shingles, ink: 'shed-roof' }, () => {
    const o = 0.09, dy = ((R - E) * o) / (back - mid), t = 0.035, za = 0.3, zb = z1 + 0.05;
    for (const s of [1, -1]) {
      const x = mid + s * (back - mid + o), y = E - dy;
      flat(b, [[mid, R + t, za], [mid, R + t, zb], [x, y + t, zb], [x, y + t, za]], [s, 1, 0]);
      flat(b, [[mid, R, za], [mid, R, zb], [x, y, zb], [x, y, za]], [-s, -1, 0]);
      flat(b, [[x, y, za], [x, y, zb], [x, y + t, zb], [x, y + t, za]], [s, 0, 0]);
      flat(b, [[mid, R, zb], [mid, R + t, zb], [x, y + t, zb], [x, y, zb]], [0, 0, 1]);
    }
  });
  // The stoke hole, where the two meet: a brick breast with an arch in it, the fire behind.
  b.at(compose(translation(-0.26, 0, 0.5), rotationY(-Math.PI / 2)), () => {
    b.with({ color: BRICK.brickDark, pattern: PATTERN.brick, ink: 'breast' }, () => b.box([-0.18, 0, -0.5], [0.18, 0.52, 0], { skip: ['bottom'] }));
    b.with({ color: STONE, pattern: PATTERN.none, ink: 'mouth-arch' }, () => flat(b, arch(0.3, 0.4, 0.006), [0, 0, 1]));
    b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'mouth' }, () => flat(b, arch(0.22, 0.35, 0.012), [0, 0, 1]));
    b.with({ color: BRICK.fire, pattern: PATTERN.glow, ink: 'mouth-fire' }, () => flat(b, [[-0.09, 0.02, 0.018], [0.09, 0.02, 0.018], [0.085, 0.13, 0.018], [0.045, 0.21, 0.018], [0.01, 0.15, 0.018], [-0.04, 0.25, 0.018], [-0.085, 0.13, 0.018]]as Vec3[], [0, 0, 1]));
  });
  // Coal against the furnace's foot; fired bricks in the shed and before it.
  b.with({ color: BRICK.coal, pattern: PATTERN.rock, ink: 'coal' }, () => b.at(translation(-0.35, 0.02, 0.2), () => b.lathe([[0.14, 0], [0.11, 0.07], [0.05, 0.12], [0, 0.13]], { segments: 8 })));
  brickStack(b, 0.1, 0.03, 0.85, 5, 8, 2, BRICK.brick);
  brickStack(b, 0.1, 0.03, 1.2, 5, 6, 2, BRICK.raw);
  brickStack(b, -0.36, 0.025, 1.3, 3, 5, 2, BRICK.brick);
}

/** Level 2: more bricks stacked before the shed, and a second smoke hole through its roof. */
export const SHED_VENT: Vec3 = [0.125, 1.16, 0.98];
export function brickworksMoreMesh(): MeshData {
  return cached('brickworks-more', () => {
    const b = new MeshBuilder({ ink: 'brickworks-more' });
    brickStack(b, -0.36, 0.025, 1.04, 3, 8, 2, BRICK.brick);
    brickStack(b, -0.36, 0.205, 1.3, 3, 3, 2, BRICK.brick);
    brickStack(b, -0.36, 0.025, 0.8, 3, 4, 2, BRICK.raw);
    b.with({ color: BRICK.brickDark, pattern: PATTERN.brick, ink: 'vent' }, () => b.box([0.01, 0.78, 0.86], [0.24, 1.1, 1.1], { skip: ['bottom'] }));
    b.with({ color: SOOT, pattern: PATTERN.none, ink: 'vent-lip' }, () => b.box([-0.015, 1.1, 0.835], [0.265, 1.15, 1.125]));
    return b.build();
  });
}
/** Level 3: the second chimney, taller than the furnace, at the shed's far end. */
export function brickworksStackMesh(): MeshData {
  return cached('brickworks-stack', () => {
    const b = new MeshBuilder({ ink: 'brickworks-stack' });
    const [x, y, z] = FURNACE_STACK;
    b.with({ color: BRICK.brickDark, pattern: PATTERN.brick, ink: 'foot' }, () => b.box([x - 0.2, 0, z - 0.2], [x + 0.2, 1.02, z + 0.2], { skip: ['bottom'] }));
    b.with({ color: STONE, pattern: PATTERN.none, ink: 'foot-cap' }, () => b.box([x - 0.225, 1.02, z - 0.225], [x + 0.225, 1.07, z + 0.225]));
    chimney(b, x, 1.07, z, y, 0.17, 0.115, 'stack', true);
    return b.build();
  });
}

// ── the sawpit ───────────────────────────────────────────────────────────

/** Where the sawing stands in the Sawpit's frame (./work-yard.ts draws it round the yard's own line). */
export const SAWING = { x: -0.22, z: 0.12 } as const;
/** The wind engine's foot, on the shed's roof, and how far it is turned so its wheel faces the open side. */
export const SAW_ENGINE = { x: 0.24, z: 0.98, yaw: Math.PI / 2 } as const;
/** Where the sawn planks are stacked. */
export const SAW_PLANKS: Vec3 = [0.23, 0.03, 0.98];
const SHED = { back: 0.45, front: 0.04, z0: -0.42, z1: 1.42, low: 0.76, high: 1.04 } as const;

export function drawSawpit(b: MeshBuilder): void {
  const { back, front, z0, z1, low, high } = SHED;
  b.with({ color: PALETTE.dirt, pattern: PATTERN.earth, ink: 'ground' }, () => b.box([-0.48, 0, -0.48], [0.48, 0.02, 1.48], { skip: ['bottom'] }));
  b.at(translation(SAWING.x, 0.02, SAWING.z), () => drawSawing(b, 0.4));
  // The shed: posts, the plates they carry, a brace at each front post, boards up its back.
  const posts = [z0 + 0.03, (z0 + z1) / 2, z1 - 0.03];
  b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'shed-frame' }, () => {
    for (const z of posts) {
      b.box([front - 0.03, 0.02, z - 0.03], [front + 0.03, high, z + 0.03], { skip: ['bottom'] });
      b.box([back - 0.05, 0.02, z - 0.03], [back, low, z + 0.03], { skip: ['bottom'] });
    }
    b.box([front - 0.035, high - 0.06, z0 - 0.02], [front + 0.035, high, z1 + 0.02]);
    for (const [z, s] of [[posts[0]!, 1], [posts[1]!, 1], [posts[1]!, -1], [posts[2]!, -1]] as const) stick(b, [front, high - 0.26, z], [front, high - 0.04, z + s * 0.22], 0.024);
  });
  b.with({ color: RAMPS.wood[2]!, pattern: PATTERN.planks, ink: 'shed-back' }, () => b.box([back - 0.03, 0.02, z0 + 0.03], [back - 0.005, low, z1 - 0.03], { skip: ['bottom'] }));
  b.with({ color: RAMPS.roof[3]!, pattern: PATTERN.shingles, ink: 'shed-roof' }, () => {
    const xf = front - 0.13, xb = back + 0.07, k = (high - low) / (back - front), yf = high + 0.13 * k, yb = low - 0.07 * k, t = 0.045, a = z0 - 0.07, e = z1 + 0.07;
    flat(b, [[xf, yf + t, a], [xf, yf + t, e], [xb, yb + t, e], [xb, yb + t, a]], [0.5, 1, 0]);
    flat(b, [[xf, yf, a], [xf, yf, e], [xb, yb, e], [xb, yb, a]], [-0.5, -1, 0]);
    flat(b, [[xf, yf, a], [xf, yf, e], [xf, yf + t, e], [xf, yf + t, a]], [-1, 0, 0]);
    flat(b, [[xb, yb, a], [xb, yb, e], [xb, yb + t, e], [xb, yb + t, a]], [1, 0, 0]);
    for (const [z, s] of [[a, -1], [e, 1]] as const) flat(b, [[xf, yf, z], [xb, yb, z], [xb, yb + t, z], [xf, yf + t, z]], [0, 0, s]);
  });
  // The logs waiting, stacked with their round ends to the front.
  const r = 0.078;
  for (const [row, n] of [4, 3, 2].entries())
    for (let i = 0; i < n; i++)
      b.at(compose(translation(0.4, 0.02 + r + row * r * 1.74, 0.02 + (i - (n - 1) / 2) * r * 2.02), rotationY(-Math.PI / 2)), () => drawLog(b, 0, 0, 0, 0.38 - ((i + row) % 2) * 0.03, r));
}

/** The sawn planks under the shed: two stacks, `n` (0–6) courses on the two they never fall below. */
export function sawnPlanksMesh(n: number): MeshData {
  const k = 2 + Math.max(0, Math.min(6, Math.round(n)));
  return cached(`sawpit-planks-${k}`, () => {
    const b = new MeshBuilder({ ink: 'sawpit-planks' });
    b.with({ color: YARD.timber, pattern: PATTERN.none, ink: 'bearers' }, () => { for (const z of [-0.24, 0.24]) b.box([-0.16, 0, z - 0.025], [0.16, 0.035, z + 0.025], { skip: ['bottom'] }); });
    for (let i = 0; i < k; i++)
      b.with({ color: i % 2 ? YARD.sawnDark : YARD.sawn, pattern: PATTERN.none, ink: `course${i}` }, () => {
        const y = 0.035 + i * 0.042, s = (i % 2) * 0.025;
        for (const x of [-0.105, 0, 0.105]) b.box([x - 0.048, y, -0.35 + s], [x + 0.048, y + 0.034, 0.33 + s]);
      });
    return b.build();
  });
}

/** Level 2: the loading crane at the near end, its jib along the log, the next one in its sling. */
export function sawpitCraneMesh(): MeshData {
  return cached('sawpit-crane', () => {
    const b = new MeshBuilder({ ink: 'sawpit-crane' });
    const x = SAWING.x, z = -0.4, top = 1.86, end = 0.36;
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'crane' }, () => {
      b.box([x - 0.045, 0.02, z - 0.045], [x + 0.045, top, z + 0.045], { skip: ['bottom'] });
      stick(b, [x, top - 0.08, z - 0.06], [x, top + 0.06, end + 0.06], 0.045);
      stick(b, [x, top - 0.56, z], [x, top, 0.12], 0.03);
      for (const s of [-1, 1]) stick(b, [x + s * 0.18, 0.02, z], [x, 0.42, z], 0.028);
    });
    b.with({ color: '#d9c7a0', pattern: PATTERN.none, ink: 'sling' }, () => {
      stick(b, [x, top + 0.04, end], [x, 1.66, end], 0.014);
      for (const s of [-1, 1]) stick(b, [x, 1.66, end], [x, 1.5, end + s * 0.24], 0.012);
    });
    drawLog(b, x, 1.45, end - 0.4, end + 0.4, 0.075);
    return b.build();
  });
}
/** Level 3: the timber deck on the shed's roof that the wind engine stands on. */
export function sawpitDeckMesh(): MeshData {
  return cached('sawpit-deck', () => {
    const b = new MeshBuilder({ ink: 'sawpit-deck' });
    const { x, z } = SAW_ENGINE;
    b.with({ color: YARD.timber, pattern: PATTERN.planks, ink: 'deck' }, () => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box([x + sx * 0.2 - 0.03, sx < 0 ? 1.03 : 0.79, z + sz * 0.2 - 0.03], [x + sx * 0.2 + 0.03, 1.12, z + sz * 0.2 + 0.03]);
      b.box([x - 0.26, 1.1, z - 0.26], [x + 0.26, 1.15, z + 0.26]);
    });
    return b.build();
  });
}

// ── the quarry ───────────────────────────────────────────────────────────

/** `rise`: how many levels the rock stands over it. */
export function drawQuarry(b: MeshBuilder, rise: number): void {
  b.with({ color: YARD.dust, pattern: PATTERN.sand, ink: 'ground' }, () => b.box([-0.48, 0, -0.48], [0.48, 0.012, 1.3], { skip: ['bottom'] }));
  drawStoneCart(b, 0.4);
  b.at(translation(0, 0, 1), () => drawCutFace(b, rise, 0.4));
}

// ── the factory ──────────────────────────────────────────────────────────

const HALL = { x: 0.95, z0: -0.46, z1: 1.5, h: 1.3, teeth: 3, rise: 0.46 } as const;
/** Its chimneys' tops (its own middle line). */
export const FACTORY_TOPS: readonly Vec3[] = [[-0.58, 3.5, -0.16], [0.58, 3.5, -0.16]];
export const FACTORY_TALL: Vec3 = [0, 4.35, -0.2];
/** The flywheels, on the side walls: their middles, one each side. */
export const FLYWHEEL = { x: HALL.x + 0.09, y: 0.62, z: 0.08, r: 0.46 } as const;
/** The belt: from the wall down to its foot in the bay. */
export const BELT = { x: 0.6, y0: 0.72, z0: 1.46, y1: 0.3, z1: 2.24 } as const;
/** Where the hands stand: at the belt's foot, by the wagon. */
export const FACTORY_AT: readonly Vec3[] = [[0.34, 0, 2.2], [-0.42, 0, 2.37]];

export function drawFactory(b: MeshBuilder): void {
  const { x: X, z0, z1, h, teeth, rise } = HALL, len = z1 - z0, step = len / teeth;
  // The yard it stands in: cobbles, a stone kerb at the hall's foot.
  b.with({ color: RAMPS.stone[7]!, pattern: PATTERN.cobbles, ink: 'yard' }, () => b.box([-0.98, 0, -0.48], [0.98, 0.025, 2.48], { skip: ['bottom'] }));
  b.with({ color: STONE, pattern: PATTERN.stone, ink: 'kerb' }, () => b.box([-X - 0.025, 0, z0 - 0.015], [X + 0.025, 0.13, z1 + 0.025], { skip: ['bottom'] }));
  // The hall, its piers, its cornice.
  b.with({ color: WALL, pattern: PATTERN.brick, ink: 'hall' }, () => b.box([-X, 0.13, z0], [X, h, z1], { skip: ['bottom', 'top'] }));
  b.with({ color: PIER, pattern: PATTERN.brick, ink: 'piers' }, () => {
    for (let i = 0; i <= 4; i++) {
      const z = z0 + 0.05 + ((len - 0.1) * i) / 4;
      for (const s of [1, -1]) b.box([s > 0 ? X : -X - 0.035, 0.13, z - 0.05], [s > 0 ? X + 0.035 : -X, h, z + 0.05], { skip: ['bottom'] });
    }
    for (const x of [-X + 0.05, 0.08, X - 0.05]) b.box([x - 0.05, 0.13, z1], [x + 0.05, h, z1 + 0.035], { skip: ['bottom'] });
  });
  b.with({ color: STONE, pattern: PATTERN.none, ink: 'cornice' }, () => b.box([-X - 0.055, h - 0.03, z0 - 0.055], [X + 0.055, h + 0.05, z1 + 0.055]));
  // The saw teeth: glass standing upright toward the bay, a long slope of slates behind each.
  for (let i = 0; i < teeth; i++) {
    const zb = z0 + i * step, zf = zb + step, y = h + 0.05, top = y + rise, back = zf - 0.02;
    for (const s of [1, -1]) b.with({ color: WALL, pattern: PATTERN.brick, ink: `gable${i}` }, () => flat(b, [[s * X, y, zb], [s * X, y, back], [s * X, top, back]], [s, 0, 0]));
    b.with({ color: SLATE, pattern: PATTERN.shingles, ink: `slates${i}` }, () => {
      flat(b, [[-X - 0.04, y + 0.03, zb], [X + 0.04, y + 0.03, zb], [X + 0.04, top + 0.035, back + 0.03], [-X - 0.04, top + 0.035, back + 0.03]], [0, 1, -0.6]);
      for (const s of [1, -1]) flat(b, [[s * (X + 0.04), y - 0.01, zb], [s * (X + 0.04), y + 0.03, zb], [s * (X + 0.04), top + 0.035, back + 0.03], [s * (X + 0.04), top - 0.01, back + 0.03]], [s, 0, 0]);
    });
    b.with({ color: CREAM, pattern: PATTERN.none, ink: `sash${i}` }, () => b.box([-X, y, back - 0.03], [X, top, back]));
    const n = 6, w = (2 * X - 0.06) / n;
    for (let k = 0; k < n; k++)
      b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: `light${i}-${k}` }, () => {
        const x0 = -X + 0.03 + k * w;
        flat(b, [[x0 + 0.018, y + 0.05, back + 0.006], [x0 + w - 0.018, y + 0.05, back + 0.006], [x0 + w - 0.018, top - 0.04, back + 0.006], [x0 + 0.018, top - 0.04, back + 0.006]], [0, 0, 1]);
      });
  }
  // Tall arched windows: down both sides (one bay is the flywheel's), and in the back wall.
  const pane = (id: string, w: number, H: number): void => {
    b.with({ color: STONE, pattern: PATTERN.none, ink: `${id}-frame` }, () => flat(b, arch(w + 0.07, H + 0.045, 0.006), [0, 0, 1]));
    b.with({ color: PALETTE.glass, pattern: PATTERN.glass, ink: `${id}-glass` }, () => flat(b, arch(w, H, 0.012), [0, 0, 1]));
    b.with({ color: CREAM, pattern: PATTERN.none, ink: `${id}-bars` }, () => {
      flat(b, [[-0.009, 0, 0.018], [0.009, 0, 0.018], [0.009, H - 0.01, 0.018], [-0.009, H - 0.01, 0.018]], [0, 0, 1]);
      for (const y of [H * 0.36, H * 0.68]) flat(b, [[-w / 2, y - 0.009, 0.018], [w / 2, y - 0.009, 0.018], [w / 2, y + 0.009, 0.018], [-w / 2, y + 0.009, 0.018]], [0, 0, 1]);
    });
  };
  const bay = (len - 0.1) / 4;
  for (const s of [1, -1])
    for (const i of [2, 3]) b.at(compose(translation(s * X, 0.33, z0 + 0.05 + bay * (i + 0.5)), rotationY((s * Math.PI) / 2)), () => pane(`side${s}-${i}`, 0.26, 0.76));
  for (const x of [-0.62, -0.21, 0.21, 0.62]) b.at(compose(translation(x, 0.33, z0), rotationY(Math.PI)), () => pane(`back${x}`, 0.26, 0.76));
  // The flywheels' beds: an iron plate on the wall, the bearing on its bracket.
  for (const s of [1, -1]) {
    b.with({ color: PIER, pattern: PATTERN.brick, ink: `bed${s}` }, () => b.box([s > 0 ? X : -X - 0.03, 0.13, z0 + 0.1], [s > 0 ? X + 0.03 : -X, h - 0.03, FLYWHEEL.z + 0.44], { skip: ['bottom'] }));
    b.with({ color: IRON, pattern: PATTERN.metal, ink: `bearing${s}` }, () => b.box([s * (X + 0.09) - 0.07, FLYWHEEL.y - 0.06, FLYWHEEL.z - 0.06], [s * (X + 0.09) + 0.07, FLYWHEEL.y + 0.06, FLYWHEEL.z + 0.06]));
  }
  // The big doors, one leaf standing open, under a stone arch; the clock over them.
  b.at(translation(-0.43, 0.025, z1), () => {
    b.with({ color: STONE, pattern: PATTERN.none, ink: 'door-arch' }, () => flat(b, arch(0.86, 1.06, 0.008), [0, 0, 1]));
    b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'door-dark' }, () => flat(b, arch(0.74, 1.0, 0.014), [0, 0, 1]));
    b.with({ color: BRICK.fire, pattern: PATTERN.glow, ink: 'door-glow' }, () => flat(b, [[0.06, 0.02, 0.019], [0.33, 0.02, 0.019], [0.33, 0.24, 0.019], [0.22, 0.34, 0.019], [0.12, 0.22, 0.019]], [0, 0, 1]));
    b.with({ color: DOOR, pattern: PATTERN.planksAcross, ink: 'door' }, () => {
      flat(b, [[-0.36, 0.01, 0.024], [0, 0.01, 0.024], [0, 0.99, 0.024], [-0.13, 0.96, 0.024], [-0.27, 0.87, 0.024], [-0.345, 0.74, 0.024], [-0.36, 0.63, 0.024]], [0, 0, 1]);
      b.at(compose(translation(0.38, 0, 0.02), rotationY(-1.25)), () => b.box([-0.34, 0.01, 0], [0, 0.78, 0.03]));
    });
    b.with({ color: IRON, pattern: PATTERN.none, ink: 'hinges' }, () => { for (const y of [0.2, 0.6]) b.box([-0.35, y, 0.024], [-0.08, y + 0.035, 0.034]); });
  });
  // The belt's hole in the wall, and the belt on its trestles.
  b.at(translation(BELT.x, 0, z1), () => {
    b.with({ color: STONE, pattern: PATTERN.none, ink: 'hole-frame' }, () => b.box([-0.2, 0.56, 0], [0.2, 1.04, 0.03]));
    b.with({ color: PALETTE.ink, pattern: PATTERN.none, ink: 'hole' }, () => flat(b, [[-0.15, 0.62, 0.036], [0.15, 0.62, 0.036], [0.15, 0.99, 0.036], [-0.15, 0.99, 0.036]], [0, 0, 1]));
  });
  b.with({ color: IRON, pattern: PATTERN.none, ink: 'belt-frame' }, () => {
    for (const s of [1, -1]) {
      stick(b, [BELT.x + s * 0.13, BELT.y0 - 0.02, BELT.z0], [BELT.x + s * 0.13, BELT.y1 - 0.02, BELT.z1], 0.035, 0.05);
      for (const k of [0.45, 0.94]) stick(b, [BELT.x + s * 0.13, 0.02, BELT.z0 + (BELT.z1 - BELT.z0) * k], [BELT.x + s * 0.13, BELT.y0 + (BELT.y1 - BELT.y0) * k, BELT.z0 + (BELT.z1 - BELT.z0) * k], 0.03);
    }
  });
  b.with({ color: SOOT, pattern: PATTERN.none, ink: 'belt' }, () => {
    const [ya, yb, w] = [BELT.y0, BELT.y1, 0.12];
    flat(b, [[BELT.x - w, ya, BELT.z0], [BELT.x + w, ya, BELT.z0], [BELT.x + w, yb, BELT.z1], [BELT.x - w, yb, BELT.z1]], [0, 1, 0]);
  });
  // Crates by the doors, bricks at the belt's foot, a wagon loaded with bricks.
  crate(b, -0.82, 0.025, 1.76, 0.24);
  crate(b, -0.8, 0.265, 1.77, 0.2);
  crate(b, -0.83, 0.025, 2.03, 0.22);
  brickStack(b, 0.82, 0.025, 2.33, 4, 6, 2, BRICK.brick);
  b.at(compose(translation(-0.42, 0.025, 2.12), rotationY(Math.PI / 2)), () => wagon(b));
  // The two chimneys, on their square feet at the back.
  FACTORY_TOPS.forEach(([x, y, z], i) => {
    b.with({ color: PIER, pattern: PATTERN.brick, ink: `foot${i}` }, () => b.box([x - 0.23, h, z - 0.23], [x + 0.23, h + 0.62, z + 0.23], { skip: ['bottom'] }));
    b.with({ color: STONE, pattern: PATTERN.none, ink: `foot-cap${i}` }, () => b.box([x - 0.26, h + 0.62, z - 0.26], [x + 0.26, h + 0.68, z + 0.26]));
    chimney(b, x, h + 0.68, z, y, 0.2, 0.13, `chimney${i}`);
  });
}

export function crate(b: MeshBuilder, x: number, y: number, z: number, s: number): void {
  const h = s / 2, id = `crate:${x}:${y}`;
  b.with({ color: RAMPS.wood[5]!, pattern: PATTERN.planks, ink: id }, () => b.box([x - h, y, z - h], [x + h, y + s, z + h], { skip: ['bottom'] }));
  b.with({ color: RAMPS.wood[3]!, pattern: PATTERN.none, ink: `${id}-edge` }, () => {
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box([x + sx * h - 0.014, y, z + sz * h - 0.014], [x + sx * h + 0.014, y + s + 0.006, z + sz * h + 0.014], { skip: ['bottom'] });
  });
}

/** A low flat wagon along Z, bricks on its bed. */
function wagon(b: MeshBuilder): void {
  b.with({ color: RAMPS.wood[1]!, pattern: PATTERN.planks, ink: 'wagon' }, () => {
    b.box([-0.14, 0.13, -0.25], [0.14, 0.165, 0.25]);
    for (const s of [1, -1]) b.box([s * 0.14 - 0.012, 0.165, -0.25], [s * 0.14 + 0.012, 0.215, 0.25]);
    for (const s of [0.05, -0.05]) stick(b, [s, 0.14, 0.25], [s * 0.7, 0.05, 0.5], 0.018);
  });
  for (const s of [1, -1])
    for (const z of [-0.15, 0.15])
      b.at(compose(translation(s * 0.165, 0.085, z), rotationZ(-Math.PI / 2)), () => {
        b.with({ color: PALETTE.redDark, pattern: PATTERN.none, ink: `wheel${s}${z}` }, () => b.lathe([[0, -0.014], [0.085, -0.014], [0.085, 0.014], [0, 0.014]], { segments: 12 }));
      });
  brickStack(b, 0, 0.166, 0, 4, 3, 4, BRICK.brick);
}

/** The flywheel, its middle at the origin, on its axle along X (it turns about X): an iron rim, six spokes, a brass hub. */
export function flywheelMesh(): MeshData {
  return cached('factory-flywheel', () => {
    const b = new MeshBuilder({ ink: 'factory-flywheel' });
    const R = FLYWHEEL.r;
    b.with({ color: PALETTE.redDark, pattern: PATTERN.none, ink: 'rim' }, () =>
      b.at(rotationZ(Math.PI / 2), () => b.lathe([[R - 0.075, -0.035], [R, -0.035], [R, 0.035], [R - 0.075, 0.035], [R - 0.075, -0.035]], { segments: 28 })));
    b.with({ color: IRON, pattern: PATTERN.none, ink: 'spokes' }, () => {
      for (let i = 0; i < 6; i++) b.at(rotationX((i / 6) * Math.PI * 2), () => b.box([-0.016, 0.05, -0.02], [0.016, R - 0.07, 0.02]));
    });
    // (One weight on the rim, so the eye sees it go round.)
    b.with({ color: '#c9a24c', pattern: PATTERN.none, ink: 'hub' }, () => {
      b.at(rotationZ(Math.PI / 2), () => b.lathe([[0, -0.06], [0.075, -0.06], [0.075, 0.06], [0, 0.06]], { segments: 12 }));
      b.box([-0.045, R - 0.09, -0.07], [0.045, R + 0.008, 0.07]);
    });
    return b.build();
  });
}
/** One pair of bricks, as they ride the belt. */
export function beltBrickMesh(): MeshData {
  return cached('factory-belt-brick', () => {
    const b = new MeshBuilder({ ink: 'factory-belt-brick' });
    b.with({ color: BRICK.brick, pattern: PATTERN.none, ink: 'brick' }, () => { for (const x of [-0.05, 0.05]) b.box([x - 0.036, 0, -0.045], [x + 0.036, 0.055, 0.045]); });
    return b.build();
  });
}

/** Level 2: the third chimney, taller, ringed in white, at the back between the two. */
export function factoryTallMesh(): MeshData {
  return cached('factory-tall', () => {
    const b = new MeshBuilder({ ink: 'factory-tall' });
    const [x, y, z] = FACTORY_TALL, h = HALL.h;
    b.with({ color: PIER, pattern: PATTERN.brick, ink: 'foot' }, () => b.box([x - 0.25, h, z - 0.25], [x + 0.25, h + 0.92, z + 0.25], { skip: ['bottom'] }));
    b.with({ color: STONE, pattern: PATTERN.none, ink: 'foot-cap' }, () => b.box([x - 0.285, h + 0.92, z - 0.285], [x + 0.285, h + 0.99, z + 0.285]));
    chimney(b, x, h + 0.99, z, y, 0.225, 0.14, 'tall', true);
    return b.build();
  });
}
/** Level 2: the hoist's frame over the bay: four iron legs, two rails from the wall out to its end. */
export const HOIST = { y: 1.5, z0: 1.62, z1: 2.42, x: 0.9 } as const;
export function hoistMesh(): MeshData {
  return cached('factory-hoist', () => {
    const b = new MeshBuilder({ ink: 'factory-hoist' });
    b.with({ color: DOOR, pattern: PATTERN.none, ink: 'hoist' }, () => {
      for (const s of [1, -1]) {
        for (const z of [HOIST.z0, HOIST.z1]) stick(b, [s * HOIST.x, 0.02, z], [s * HOIST.x, HOIST.y, z], 0.055);
        stick(b, [s * HOIST.x, HOIST.y, HOIST.z0 - 0.08], [s * HOIST.x, HOIST.y, HOIST.z1 + 0.05], 0.07, 0.08);
        stick(b, [s * HOIST.x, HOIST.y - 0.3, HOIST.z1], [s * HOIST.x, HOIST.y - 0.02, HOIST.z1 - 0.28], 0.035);
      }
    });
    return b.build();
  });
}
/** Its bridge across the bay with the crab, its rope and a crate, at x = 0 on the rails (it goes to and fro along Z). */
export function hoistBridgeMesh(): MeshData {
  return cached('factory-hoist-bridge', () => {
    const b = new MeshBuilder({ ink: 'factory-hoist-bridge' });
    b.with({ color: PALETTE.yellow, pattern: PATTERN.none, ink: 'bridge' }, () => b.box([-HOIST.x - 0.05, 0.03, -0.045], [HOIST.x + 0.05, 0.12, 0.045]));
    b.with({ color: IRON, pattern: PATTERN.none, ink: 'crab' }, () => {
      b.box([-0.09, 0.0, -0.075], [0.09, 0.16, 0.075]);
      stick(b, [0, 0, 0], [0, -0.34, 0], 0.016);
    });
    crate(b, 0, -0.56, 0, 0.22);
    return b.build();
  });
}
