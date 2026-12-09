// Little Empire's things in the town (design 6.2–6.6), meshes only: src/life/empire places them.
//
//   pouch     a small leather purse by a door or on a counter, a coin peeping out of its neck
//   sack      a fat sack of gold, its mouth open on a heap of coins (a full purse; a raider's dropped sack)
//   glint     a four-pointed sparkle that shines by itself (a full sack, a dropped one)
//   sign      "hands wanted": a small board on a post with an open hand painted on both faces
//   crate     a gift crate and its lid (the lid jumps off when it opens)
//   card      a picture of a piece (what a gift crate held, what a request asks for) on a round card
//             with a tail, turned to the camera by whoever draws it
//
// Every mesh is built once and cached. Colours come from the empire style (src/style/empire.ts),
// read when a mesh is first built.

import { rotationX, translation, type Mat4Like, type Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothLathe } from '@/gen/soft';
import { balloon, dot, stroke } from '@/parts/people/balloon';
import { EMPIRE_LOOK as E } from '@/style/empire';
import { PALETTE, RAMPS } from '@/style/palette';

type P2 = readonly [number, number];

const cache = new Map<string, MeshData>();
function cached(key: string, make: () => MeshData): MeshData {
  let m = cache.get(key);
  if (!m) cache.set(key, (m = make()));
  return m;
}

const ell = (cx: number, cy: number, rx: number, ry: number, n = 20): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
};
const rect = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A flat shape facing +Z at depth z, in its own ink group (wound either way). */
function shape(b: MeshBuilder, ink: string, colour: string, pts: readonly P2[], z: number): void {
  b.setInk(ink).setColor(colour);
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]!, [x1, y1] = pts[(i + 1) % pts.length]!;
    area += x0 * y1 - x1 * y0;
  }
  const ccw = area >= 0 ? pts : [...pts].reverse();
  b.polygon(ccw.map(([x, y]): Vec3 => [x, y, z]));
}
function line(b: MeshBuilder, ink: string, colour: string, pts: readonly P2[], w: number, z: number): void {
  b.setInk(ink).setColor(colour);
  stroke(b, pts, w, z);
}
function spot(b: MeshBuilder, ink: string, colour: string, x: number, y: number, r: number, z: number): void {
  b.setInk(ink).setColor(colour);
  dot(b, x, y, r, z, 10);
}

/** Layers of a picture, each a hair proud of the one under it. */
const L0 = 0, L1 = 0.003, L2 = 0.006;

// ───────────────────────────────────────────────────────────── purses ──

/** A coin lying flat (or tipped by `tilt` about x), its middle at the origin. */
function flatCoin(b: MeshBuilder, ink: string, r = 0.034, tilt = 0): void {
  b.setInk(ink).setColor(E.gold).setPattern(PATTERN.metal);
  b.at(rotationX(tilt), () => b.lathe([[0, -0.006], [r, -0.006], [r + 0.002, 0], [r, 0.006], [0, 0.006]], { segments: 12 }));
}

/** The squash and lean that make a lathed bag slump like cloth rather than stand like a pot. */
const SLUMP: Mat4Like = [1.12, 0, 0, 0, 0.05, 0.94, 0, 0, 0, 0, 0.9, 0, 0, 0, 0, 1];

/**
 * A small leather purse standing on the ground, about 0.2 across and 0.17 tall: a slumped body, its
 * neck tied with a cord, the leather frilled above the tie; two coins spilled beside it.
 */
export function pouchMesh(): MeshData {
  return cached('pouch', () => {
    const b = new MeshBuilder({ ink: 'empire-pouch' });
    b.at(SLUMP, () => {
      b.setInk('pouch').setColor(E.purse).setPattern(PATTERN.cloth);
      smoothLathe(b, [[0, 0], [0.068, 0.004], [0.094, 0.045], [0.082, 0.088], [0.04, 0.114], [0.026, 0.124], [0.03, 0.135], [0.06, 0.168], [0.05, 0.172], [0, 0.15]], { segments: 9, crease: 0.9 });
      b.setInk('cord').setColor(E.cord).setPattern(PATTERN.none);
      b.lathe([[0.03, 0.114], [0.03, 0.13]], { segments: 9 });
      // The cord's two loose ends.
      b.boxAt([0.045, 0.085, 0.02], [0.012, 0.04, 0.012]);
      b.boxAt([0.05, 0.08, -0.008], [0.012, 0.045, 0.012]);
    });
    b.at(translation(0.13, 0.006, 0.03), () => flatCoin(b, 'coin-a'));
    b.at(translation(0.09, 0.012, 0.09), () => flatCoin(b, 'coin-b', 0.032, 0.3));
    return b.build();
  });
}

/**
 * A fat sack of gold, about 0.32 across and 0.32 tall: slumped, tied at the neck, its frilled mouth
 * full of coins with a few on edge; coins spilled on the ground at its foot. Standing at the origin.
 */
export function sackMesh(): MeshData {
  return cached('sack', () => {
    const b = new MeshBuilder({ ink: 'empire-sack' });
    b.at(SLUMP, () => {
      b.setInk('sack').setColor(E.sack).setPattern(PATTERN.cloth);
      smoothLathe(b, [[0, 0], [0.12, 0.01], [0.158, 0.07], [0.152, 0.15], [0.12, 0.205], [0.07, 0.238], [0.062, 0.25], [0.075, 0.265], [0.112, 0.3], [0.1, 0.305], [0, 0.285]], { segments: 11, crease: 0.9 });
      b.setInk('cord').setColor(E.cord).setPattern(PATTERN.none);
      b.lathe([[0.071, 0.236], [0.066, 0.256]], { segments: 11 });
      // The heap of coins in its mouth: a gold dome and a few coins on edge.
      b.setInk('gold').setColor(E.gold).setPattern(PATTERN.metal);
      smoothLathe(b, [[0, 0.28], [0.095, 0.29], [0.06, 0.318], [0, 0.33]], { segments: 10 });
      for (const [x, z, a] of [[0.035, 0.01, 0.3], [-0.04, -0.02, -0.5], [0.0, 0.045, 1.2]] as const) {
        b.at(translation(x, 0.325, z), () => b.at([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1], () => b.at(rotationX(Math.PI / 2 - 0.35), () => b.lathe([[0, -0.006], [0.036, -0.006], [0.038, 0], [0.036, 0.006], [0, 0.006]], { segments: 12 }))));
      }
    });
    b.at(translation(0.2, 0.006, 0.04), () => flatCoin(b, 'spill-a', 0.036));
    b.at(translation(0.15, 0.006, 0.13), () => flatCoin(b, 'spill-b', 0.036));
    b.at(translation(0.06, 0.014, 0.19), () => flatCoin(b, 'spill-c', 0.034, 0.35));
    return b.build();
  });
}

/** A four-pointed sparkle, self-lit, about 0.16 across, facing +Z. */
export function glintMesh(): MeshData {
  return cached('glint', () => {
    const b = new MeshBuilder({ ink: 'empire-glint' });
    b.setPattern(PATTERN.glow).setInk('glint').setColor(PALETTE.yellow);
    const pts: P2[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 === 0 ? 0.08 : 0.018;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    shape(b, 'glint', PALETTE.yellow, pts, 0.002);
    b.setPattern(PATTERN.glow);
    shape(b, 'glint-back', PALETTE.yellow, [...pts].reverse().map(([x, y]) => [x, y] as const), -0.002);
    return b.build();
  });
}

// ──────────────────────────────────────────────────────── hands wanted ──

function handPicture(b: MeshBuilder, z: number, ink: string): void {
  // An open hand raised, palm out: a palm, four fingers and a thumb.
  shape(b, `${ink}-palm`, E.hand, [[-0.045, -0.07], [0.045, -0.07], [0.05, 0.01], [-0.05, 0.01]], z + L0);
  for (let i = 0; i < 4; i++) {
    const x = -0.037 + i * 0.025;
    const top = 0.06 + (i === 1 || i === 2 ? 0.012 : 0);
    shape(b, `${ink}-f${i}`, E.hand, [[x - 0.011, 0.0], [x + 0.011, 0.0], [x + 0.011, top], [x, top + 0.008], [x - 0.011, top]], z + L1);
  }
  shape(b, `${ink}-thumb`, E.hand, [[0.04, -0.04], [0.085, -0.005], [0.078, 0.01], [0.04, -0.01]], z + L1);
}

/** "Hands wanted": a little board on a post, 0.5 tall; the open hand on both faces. The board faces ±Z. */
export function signMesh(): MeshData {
  return cached('sign', () => {
    const b = new MeshBuilder({ ink: 'empire-sign' });
    b.setInk('post').setColor(PALETTE.wood).setPattern(PATTERN.planks);
    b.boxAt([0, 0, 0], [0.04, 0.34, 0.04], { skip: ['bottom'] });
    b.setInk('board').setColor(E.signBoard).setPattern(PATTERN.planks);
    b.boxAt([0, 0.3, 0], [0.24, 0.22, 0.03]);
    b.setPattern(PATTERN.none);
    b.at(translation(0, 0.41, 0.016), () => handPicture(b, 0, 'front'));
    b.at(translation(0, 0.41, -0.016), () => b.at([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1], () => handPicture(b, 0, 'back')));
    return b.build();
  });
}

// ─────────────────────────────────────────────────────────── the gift ──

/** A gift crate without its lid, 0.36 square and 0.3 tall, standing at the origin: tied with a red ribbon, a present. */
export function crateMesh(): MeshData {
  return cached('crate', () => {
    const b = new MeshBuilder({ ink: 'empire-crate' });
    b.setInk('crate').setColor(E.crate).setPattern(PATTERN.planks);
    b.boxAt([0, 0, 0], [0.36, 0.28, 0.36], { skip: ['bottom'] });
    // The ribbon round it, both ways, standing proud of the boards.
    b.setInk('ribbon').setColor(PALETTE.red).setPattern(PATTERN.none);
    b.boxAt([0, 0, 0], [0.07, 0.285, 0.375], { skip: ['bottom'] });
    b.boxAt([0, 0, 0], [0.375, 0.285, 0.07], { skip: ['bottom'] });
    return b.build();
  });
}

/** The crate's lid, 0.38 square, its underside at the origin: the ribbon crosses it and ties in a bow. */
export function lidMesh(): MeshData {
  return cached('lid', () => {
    const b = new MeshBuilder({ ink: 'empire-lid' });
    b.setInk('lid').setColor(E.crate).setPattern(PATTERN.planks);
    b.boxAt([0, 0, 0], [0.38, 0.04, 0.38]);
    b.setInk('lid-ribbon').setColor(PALETTE.red).setPattern(PATTERN.none);
    b.boxAt([0, 0, 0], [0.07, 0.048, 0.395]);
    b.boxAt([0, 0, 0], [0.395, 0.048, 0.07]);
    // The bow: two loops and a knot.
    b.setInk('bow').setColor(PALETTE.red);
    for (const sd of [1, -1]) b.at(translation(sd * 0.06, 0.075, 0), () => b.at([0.9, 0.35 * sd, 0, 0, -0.35 * sd, 0.9, 0, 0, 0, 0, 0.6, 0, 0, 0, 0, 1], () => smoothLathe(b, [[0, -0.045], [0.04, -0.02], [0.045, 0.02], [0, 0.045]], { segments: 8 })));
    b.setInk('knot').setColor(PALETTE.redDark);
    b.boxAt([0, 0.05, 0], [0.05, 0.05, 0.05]);
    return b.build();
  });
}

/** What a card can show: a stock's piece, coins, a house to build, a fish, a sheaf. */
export type CardPicture =
  | 'blocks' | 'stairs' | 'windmill' | 'marble' | 'pillar' | 'path' | 'plaza' | 'garden' | 'field' | 'fence' | 'wall' | 'stall' | 'tree' | 'fountain' | 'cannon' | 'flag'
  | 'coins' | 'build' | 'fish' | 'sheaf' | 'purse' | 'star';

export const CARD_PICTURES: readonly CardPicture[] = [
  'blocks', 'stairs', 'windmill', 'marble', 'pillar', 'path', 'plaza', 'garden', 'field', 'fence', 'wall', 'stall', 'tree', 'fountain', 'cannon', 'flag',
  'coins', 'build', 'fish', 'sheaf', 'purse', 'star',
];

function coin(b: MeshBuilder, x: number, y: number, r: number, z: number, ink: string): void {
  shape(b, ink, E.gold, ell(x, y, r, r, 20), z);
  line(b, `${ink}-ring`, E.goldDark, [...ell(x, y, r * 0.62, r * 0.62, 16), [x + r * 0.62, y]], r * 0.14, z + L1);
}

function house(b: MeshBuilder, x: number, y: number, k: number, z: number, ink: string, wall: string, roof: string): void {
  shape(b, `${ink}-wall`, wall, rect(x - 0.06 * k, y - 0.06 * k, x + 0.06 * k, y + 0.02 * k), z + L0);
  shape(b, `${ink}-roof`, roof, [[x - 0.078 * k, y + 0.015 * k], [x + 0.078 * k, y + 0.015 * k], [x, y + 0.075 * k]], z + L1);
  shape(b, `${ink}-door`, PALETTE.redDark, rect(x - 0.015 * k, y - 0.06 * k, x + 0.015 * k, y - 0.015 * k), z + L1);
}

/** One picture, about 0.2 across round (0, 0), facing +Z at depth z. */
function drawCard(b: MeshBuilder, pic: CardPicture, z: number): void {
  const stone = RAMPS.stone[1]!, roof = RAMPS.roof[0]!, wall = RAMPS.wall[0]!;
  switch (pic) {
    case 'blocks':
      house(b, -0.035, -0.01, 0.9, z, 'h1', RAMPS.wall[4]!, RAMPS.roof[1]!);
      house(b, 0.04, 0.0, 1.05, z + L2, 'h2', wall, roof);
      break;
    case 'build':
      house(b, -0.02, 0.0, 1.2, z, 'h', wall, roof);
      // A hammer across the corner: the town wants it built.
      line(b, 'haft', PALETTE.wood, [[0.02, -0.08], [0.09, 0.02]], 0.016, z + L2);
      shape(b, 'head', PALETTE.metal, [[0.065, 0.03], [0.11, -0.005], [0.12, 0.008], [0.077, 0.045]], z + L2 + L1);
      break;
    case 'stairs':
      shape(b, 'steps', stone, [[-0.08, -0.07], [0.08, -0.07], [0.08, 0.07], [0.035, 0.07], [0.035, 0.025], [-0.01, 0.025], [-0.01, -0.02], [-0.08, -0.02]], z + L0);
      line(b, 'nosing', PALETTE.stoneShade, [[-0.08, -0.02], [-0.01, -0.02], [-0.01, 0.025], [0.035, 0.025], [0.035, 0.07], [0.08, 0.07]], 0.008, z + L1);
      break;
    case 'windmill':
      shape(b, 'tower', PALETTE.white, [[-0.04, -0.085], [0.04, -0.085], [0.025, 0.02], [-0.025, 0.02]], z + L0);
      shape(b, 'cap', roof, [[-0.03, 0.015], [0.03, 0.015], [0, 0.045]], z + L1);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        const c = Math.cos(a), s = Math.sin(a);
        const px = (u: number, v: number): readonly [number, number] => [c * u - s * v, 0.025 + s * u + c * v];
        shape(b, `sail${i}`, PALETTE.wood, [px(0.01, -0.012), px(0.085, -0.012), px(0.085, 0.012), px(0.01, 0.012)], z + L2);
      }
      spot(b, 'hub', PALETTE.metal, 0, 0.025, 0.01, z + L2 + L1);
      break;
    case 'marble':
      shape(b, 'block', PALETTE.marble, rect(-0.075, -0.07, 0.075, 0.06), z + L0);
      line(b, 'vein', '#c9c3d6', [[-0.06, 0.03], [-0.02, 0.0], [0.01, 0.02], [0.06, -0.04]], 0.007, z + L1);
      line(b, 'bevel', PALETTE.stoneShade, [[-0.075, 0.045], [0.075, 0.045]], 0.008, z + L1);
      break;
    case 'pillar':
      shape(b, 'base', PALETTE.stoneShade, rect(-0.055, -0.085, 0.055, -0.065), z + L1);
      shape(b, 'shaft', PALETTE.marble, rect(-0.032, -0.07, 0.032, 0.065), z + L0);
      shape(b, 'capital', PALETTE.stoneShade, rect(-0.055, 0.06, 0.055, 0.085), z + L1);
      for (const x of [-0.015, 0.005]) line(b, `flute${x}`, '#ddd6cc', [[x, -0.06], [x, 0.055]], 0.006, z + L1);
      break;
    case 'path':
      shape(b, 'grass', PALETTE.grass, ell(0, 0, 0.09, 0.07, 18), z + L0);
      shape(b, 'path', PALETTE.path, [[-0.09, -0.03], [0.0, -0.035], [0.09, 0.02], [0.09, 0.05], [0.0, -0.005], [-0.09, 0.0]], z + L1);
      break;
    case 'plaza':
      shape(b, 'plaza', PALETTE.plaza, rect(-0.08, -0.07, 0.08, 0.07), z + L0);
      for (const x of [-0.027, 0.027]) line(b, `gx${x}`, PALETTE.stoneShade, [[x, -0.07], [x, 0.07]], 0.006, z + L1);
      for (const y of [-0.023, 0.023]) line(b, `gy${y}`, PALETTE.stoneShade, [[-0.08, y], [0.08, y]], 0.006, z + L1);
      break;
    case 'garden':
      shape(b, 'lawn', PALETTE.garden, ell(0, -0.01, 0.09, 0.065, 18), z + L0);
      for (const [x, y, c] of [[-0.04, 0.0, PALETTE.pink], [0.01, 0.02, PALETTE.yellow], [0.045, -0.025, PALETTE.red], [-0.01, -0.035, PALETTE.white]] as const) spot(b, `fl${x}`, c, x, y, 0.016, z + L1);
      break;
    case 'field':
    case 'sheaf':
      if (pic === 'field') shape(b, 'soil', PALETTE.dirt, rect(-0.085, -0.07, 0.085, -0.04), z + L0);
      for (let i = 0; i < 5; i++) {
        const x = -0.06 + i * 0.03;
        line(b, `stalk${i}`, '#c8a54a', [[x, -0.06], [x + (pic === 'sheaf' ? (2 - i) * -0.01 : 0), 0.04]], 0.008, z + L1);
        shape(b, `ear${i}`, '#e8c25a', ell(x + (pic === 'sheaf' ? (2 - i) * -0.011 : 0), 0.055, 0.012, 0.025, 10), z + L2);
      }
      if (pic === 'sheaf') line(b, 'tie', E.cord, [[-0.035, -0.015], [0.035, -0.015]], 0.012, z + L2 + L1);
      break;
    case 'fence':
      for (let i = 0; i < 4; i++) {
        const x = -0.06 + i * 0.04;
        shape(b, `picket${i}`, PALETTE.white, [[x - 0.012, -0.07], [x + 0.012, -0.07], [x + 0.012, 0.04], [x, 0.06], [x - 0.012, 0.04]], z + L1);
      }
      shape(b, 'rail', PALETTE.white, rect(-0.085, -0.02, 0.085, 0.0), z + L0);
      break;
    case 'wall':
      shape(b, 'wall', stone, rect(-0.085, -0.065, 0.085, 0.05), z + L0);
      for (const y of [-0.025, 0.012]) line(b, `course${y}`, PALETTE.stoneShade, [[-0.085, y], [0.085, y]], 0.006, z + L1);
      for (const [x, y0, y1] of [[-0.03, -0.065, -0.025], [0.04, -0.065, -0.025], [0.005, -0.025, 0.012], [-0.06, 0.012, 0.05], [0.05, 0.012, 0.05]] as const) line(b, `joint${x}${y0}`, PALETTE.stoneShade, [[x, y0], [x, y1]], 0.006, z + L1);
      shape(b, 'coping', PALETTE.stoneShade, rect(-0.09, 0.05, 0.09, 0.068), z + L1);
      break;
    case 'stall':
      shape(b, 'counter', PALETTE.wood, rect(-0.07, -0.075, 0.07, -0.02), z + L0);
      line(b, 'pole-l', PALETTE.wood, [[-0.065, -0.02], [-0.065, 0.04]], 0.01, z + L0);
      line(b, 'pole-r', PALETTE.wood, [[0.065, -0.02], [0.065, 0.04]], 0.01, z + L0);
      shape(b, 'awning', PALETTE.red, [[-0.085, 0.035], [0.085, 0.035], [0.07, 0.08], [-0.07, 0.08]], z + L1);
      for (const x of [-0.04, 0.0, 0.04]) shape(b, `stripe${x}`, PALETTE.white, [[x - 0.012, 0.035], [x + 0.012, 0.035], [x + 0.01, 0.08], [x - 0.01, 0.08]], z + L2);
      for (const x of [-0.035, 0.0, 0.035]) spot(b, `ware${x}`, PALETTE.red, x, -0.008, 0.014, z + L1);
      break;
    case 'tree':
      shape(b, 'trunk', PALETTE.trunk, rect(-0.014, -0.085, 0.014, -0.02), z + L0);
      shape(b, 'crown', PALETTE.leaf, ell(0, 0.02, 0.07, 0.065, 20), z + L1);
      shape(b, 'crown2', PALETTE.leafDark, ell(0.03, -0.01, 0.035, 0.03, 14), z + L2);
      break;
    case 'fountain':
      shape(b, 'basin', stone, [[-0.085, -0.075], [0.085, -0.075], [0.075, -0.03], [-0.075, -0.03]], z + L0);
      shape(b, 'water', PALETTE.shallow, rect(-0.07, -0.042, 0.07, -0.03), z + L1);
      line(b, 'spout', PALETTE.stoneShade, [[0, -0.03], [0, 0.03]], 0.016, z + L0);
      for (const s of [-1, 1]) line(b, `jet${s}`, PALETTE.sea, [[0, 0.035], [s * 0.035, 0.06], [s * 0.06, 0.0]], 0.01, z + L1);
      break;
    case 'cannon':
      shape(b, 'carriage', PALETTE.wood, [[-0.07, -0.05], [0.04, -0.05], [0.04, -0.015], [-0.07, -0.015]], z + L0);
      shape(b, 'barrel', '#b8893a', [[-0.06, -0.015], [0.085, 0.03], [0.085, 0.06], [-0.065, 0.02]], z + L1);
      shape(b, 'wheel', PALETTE.wood, ell(-0.02, -0.055, 0.03, 0.03, 16), z + L2);
      spot(b, 'hub', PALETTE.metal, -0.02, -0.055, 0.008, z + L2 + L1);
      break;
    case 'flag':
      line(b, 'pole', PALETTE.wood, [[-0.05, -0.09], [-0.05, 0.085]], 0.012, z + L0);
      shape(b, 'banner', E.banner, [[-0.045, 0.08], [0.085, 0.065], [0.07, 0.035], [0.085, 0.005], [-0.045, 0.01]], z + L1);
      spot(b, 'finial', E.gold, -0.05, 0.088, 0.01, z + L1);
      break;
    case 'coins':
      coin(b, -0.035, -0.025, 0.055, z + L0, 'coin-a');
      coin(b, 0.035, -0.015, 0.055, z + L1, 'coin-b');
      coin(b, 0.0, 0.035, 0.055, z + L2, 'coin-c');
      break;
    case 'purse':
      shape(b, 'bag', E.purse, [[-0.06, -0.07], [0.06, -0.07], [0.07, -0.02], [0.035, 0.03], [0.05, 0.06], [-0.05, 0.06], [-0.035, 0.03], [-0.07, -0.02]], z + L0);
      line(b, 'cord', E.cord, [[-0.04, 0.03], [0.04, 0.03]], 0.012, z + L1);
      coin(b, 0.0, -0.02, 0.03, z + L1, 'coin');
      break;
    case 'fish':
      shape(b, 'fish', '#8fc3e8', ell(-0.015, 0, 0.085, 0.045, 22), z + L0);
      shape(b, 'tail', '#6a9cc4', [[0.06, 0], [0.115, 0.05], [0.105, 0], [0.115, -0.05]], z + L1);
      spot(b, 'eye', PALETTE.ink, -0.065, 0.012, 0.009, z + L1);
      break;
    case 'star': {
      const pts: P2[] = [];
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
        const r = i % 2 === 0 ? 0.085 : 0.036;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      shape(b, 'star', E.gold, pts, z + L0);
      break;
    }
  }
}

/** The round card's size: half width, half height, the middle's height over the tail's tip. */
export const CARD = { rx: 0.17, ry: 0.16, cy: 0.25, t: 0.008 } as const;

/** A picture on a white card with a short tail, its tip at the origin; drawn both sides. Faces +Z. */
export function cardMesh(pic: CardPicture): MeshData {
  return cached(`card:${pic}`, () => {
    const { rx, ry, cy, t } = CARD;
    const b = new MeshBuilder({ ink: `empire-card-${pic}` });
    b.setPattern(PATTERN.none);
    b.setInk('card').setColor(PALETTE.white);
    balloon(b, { rx, ry, cy, t, left: -Math.PI / 2 - 0.16, right: -Math.PI / 2 + 0.16, tipX: 0, bow: 0, segments: 40 });
    for (const back of [0, Math.PI]) {
      b.at([Math.cos(back), 0, -Math.sin(back), 0, 0, 1, 0, 0, Math.sin(back), 0, Math.cos(back), 0, 0, 0, 0, 1], () => b.at(translation(0, cy, t + 0.004), () => drawCard(b, pic, 0)));
    }
    return b.build();
  });
}

/** The card's picture for a stock (what a gift crate holds). */
export function stockPicture(stock: string): CardPicture {
  return (CARD_PICTURES as readonly string[]).includes(stock) ? (stock as CardPicture) : 'star';
}

// ──────────────────────────────────────────────────────── purse markers ──

/**
 * The marker over a purse worth collecting, read from the whole-island view: a big gold coin with a
 * stamped crown, ringed in white so it stands off any roof, facing +Z (turned to the camera by whoever
 * draws it), its middle at the origin, about 0.3 across. Drawn on both faces.
 */
export function markerMesh(): MeshData {
  return cached('marker', () => {
    const b = new MeshBuilder({ ink: 'empire-marker' });
    b.setPattern(PATTERN.none);
    const t = 0.012;
    const ring = ell(0, 0, 0.17, 0.17, 28);
    // The white halo: a disc with a rim, both faces.
    b.setInk('halo').setColor(PALETTE.white);
    b.polygon(ring.map(([x, y]): Vec3 => [x, y, t]));
    b.polygon([...ring].reverse().map(([x, y]): Vec3 => [x, y, -t]));
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i]!, q = ring[(i + 1) % ring.length]!;
      const n0: Vec3 = [p[0] / 0.17, p[1] / 0.17, 0], n1: Vec3 = [q[0] / 0.17, q[1] / 0.17, 0];
      b.quad([p[0], p[1], -t], [q[0], q[1], -t], [q[0], q[1], t], [p[0], p[1], t], { normals: [n0, n1, n1, n0] });
    }
    for (const side of [1, -1]) {
      const z = side * (t + 0.002);
      const face = (fn: () => void): void => {
        if (side > 0) fn();
        else b.at([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1], fn);
      };
      face(() => {
        // Self-lit, so the town's money still shows at night (a lantern's glow).
        b.setPattern(PATTERN.glow);
        shape(b, `coin${side}`, E.gold, ell(0, 0, 0.135, 0.135, 26), Math.abs(z));
        b.setPattern(PATTERN.none);
        line(b, `rim${side}`, E.goldDark, [...ell(0, 0, 0.105, 0.105, 24), [0.105, 0]], 0.014, Math.abs(z) + L1);
        // A little crown stamped in the middle.
        shape(b, `crown${side}`, E.goldDark, [[-0.055, -0.035], [0.055, -0.035], [0.06, 0.03], [0.03, 0.0], [0, 0.045], [-0.03, 0.0], [-0.06, 0.03]], Math.abs(z) + L1);
        spot(b, `shine${side}`, '#fff3c4', -0.06, 0.06, 0.018, Math.abs(z) + L2);
      });
    }
    return b.build();
  });
}

// ──────────────────────────────────────────────────────────── the festival ──

const FLAG_COLOURS = (): string[] => [PALETTE.red, PALETTE.yellow, RAMPS.roof[1]!, PALETTE.white, PALETTE.pink, RAMPS.roof[3]!];

/**
 * A string of bunting `len` long along +z between two poles `high` tall (their feet at y = 0, at z = 0
 * and z = len): a sagging line with big pennants in the festival colours, made to read from the whole
 * island. `poles`: 0 none, 1 the first only, 2 both (strings in a row share their poles).
 */
export function garlandMesh(len: number, high: number, poles: 0 | 1 | 2 = 2): MeshData {
  const L = Math.max(1, Math.round(len * 2) / 2);
  return cached(`garland:${L}:${high}:${poles}`, () => {
    const b = new MeshBuilder({ ink: `empire-garland-${L}` });
    b.setPattern(PATTERN.none);
    if (poles > 0) {
      b.setInk('poles').setColor(PALETTE.wood).setPattern(PATTERN.planks);
      for (const z of poles === 2 ? [0, L] : [0]) {
        b.at(translation(0, 0, z), () => b.lathe([[0.05, 0], [0.04, high], [0.07, high + 0.04], [0, high + 0.1]], { segments: 6, smooth: false }));
      }
      b.setPattern(PATTERN.none);
    }
    const sag = Math.min(0.6, L * 0.08);
    const yAt = (z: number): number => high - 0.04 - sag * 4 * (z / L) * (1 - z / L);
    // The line.
    b.setInk('line').setColor(RAMPS.wood[7]!);
    const n = Math.max(4, Math.ceil(L / 0.5));
    for (let i = 0; i < n; i++) {
      const z0 = (i / n) * L, z1 = ((i + 1) / n) * L;
      b.box([-0.012, yAt(z0) - 0.012, z0], [0.012, yAt(z0) + 0.012, z1]);
    }
    // Pennants hanging from it, both faces.
    const colours = FLAG_COLOURS();
    const step = 0.42;
    for (let k = 0, z = 0.3; z < L - 0.2; z += step, k++) {
      const y = yAt(z);
      b.setInk(`flag${k % 6}`).setColor(colours[k % colours.length]!);
      const a: Vec3 = [0, y, z - 0.15], c: Vec3 = [0, y, z + 0.15], d: Vec3 = [0, y - 0.36, z];
      b.tri(a, d, c);
      b.tri(c, d, a);
    }
    return b.build();
  });
}

/** A scrap of confetti, 0.09 square, both faces, in one of the festival colours. */
export function confettiMesh(colour: number): MeshData {
  const c = FLAG_COLOURS()[colour % 6]!;
  return cached(`confetti:${colour % 6}`, () => {
    const b = new MeshBuilder({ ink: `empire-confetti-${colour % 6}` });
    b.setPattern(PATTERN.none).setInk('bit').setColor(c);
    const pts: Vec3[] = [[-0.045, -0.045, 0], [0.045, -0.045, 0], [0.045, 0.045, 0], [-0.045, 0.045, 0]];
    b.polygon(pts);
    b.polygon([...pts].reverse());
    return b.build();
  });
}
