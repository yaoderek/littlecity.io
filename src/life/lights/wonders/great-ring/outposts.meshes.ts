// The drowned field's ten outposts and the shield's generator, as they are drawn on their blocks (World 24;
// docs/studio/areas/wonders/orders/03-the-last-battle.md): each known at a glance from the wall. Owner: World.
//
//   mirror      a tall black tower holding up one great lens, as wide as a house is long
//   flak        a low drum, and on it four long barrels pointing at the sky
//   mortar      a round pit, and in it one squat pot with a mouth a boat could lie in
//   foundry     a works round a slip, its furnace open at the slip's end, tall stacks, a crane over the water
//   prison      a pen of black walls, a grille across its mouth, three masted ships chained in it
//   generator   a black shaft in glowing hoops, claws at its head round a ball of cold light
//
// Frames: an outpost's own, its middle on the water at (0, 0, 0), +Z the way it faces. World units.

import { CELL_H } from '@/core/grid';
import { compose, rotationX, rotationY, rotationZ, translation } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { Outpost } from '../great-lighthouse.plan';
import { BLACK, BLACKER, by, COLD, DEEP, EMBER, IRON, LIT, LOW, RUST, SHADE, STEEL, TRIM, WET, wedge, type Paint } from './great-ring.meshes';

type Flat = readonly (readonly [number, number])[];
const GLASS: Paint = { color: '#dcecec', pattern: PATTERN.glow, ink: 'glass' };
/** An upright piece on a flat outline ([x, z], turning from +X toward +Z), its foot `grow` wider than its head. */
function prism(b: MeshBuilder, pts: Flat, y0: number, y1: number, side: Paint, top: Paint, grow = 0): void {
  const foot = pts.map(([x, z]) => { const l = Math.hypot(x, z) || 1; return [x + (x / l) * grow, z + (z / l) * grow] as const; });
  by(b, side, () => pts.forEach(([x, z], i) => {
    const j = (i + 1) % pts.length, [x1, z1] = pts[j]!, f = foot[i]!, g = foot[j]!;
    b.quad([g[0], y0, g[1]], [f[0], y0, f[1]], [x, y1, z], [x1, y1, z1]);
  }));
  by(b, top, () => b.polygon([...pts].reverse().map(([x, z]) => [x, y1, z])));
}
/** Where a dock's slip begins (along the way it faces) and half its width: ../great-lighthouse.plan.ts `basin`. */
export const SLIP = { foundry: { from: 1, half: 2.6 }, prison: { from: -4, half: 6 } } as const;
/** A dock's three pieces round its slip, `r` wide: behind it, and either side of it. */
export function dockPieces(kind: 'foundry' | 'prison', r: number): readonly Flat[] {
  // (A little over its water, so the blocks' corners stay behind it.)
  const from = SLIP[kind].from + 0.75, half = SLIP[kind].half - 0.75, arc = (a0: number, a1: number): [number, number][] => Array.from({ length: 11 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 10; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const back = Math.asin(from / r), mouth = Math.acos(half / r);
  return [arc(Math.PI - back, Math.PI * 2 + back), [[half, from], ...arc(back, mouth)], [...arc(Math.PI - mouth, Math.PI - back), [-half, from]]];
}

/** What an outpost's island wears, and never loses: a dark apron of stone over its shore. */
export function apron(b: MeshBuilder, o: Outpost): void {
  const y = o.land * CELL_H + 0.06, r = o.island + 0.85;
  if (o.kind === 'foundry' || o.kind === 'prison') for (const p of dockPieces(o.kind, r)) prism(b, p, -2, y, WET, SHADE);
  else {
    by(b, WET, () => b.lathe([[r + 0.6, -2], [r, y - 0.5]], { segments: 20 }));
    by(b, SHADE, () => b.lathe([[r, y - 0.5], [r - 0.3, y], [0, y]], { segments: 20 }));
  }
}

/** The generator's rock, the same. */
export function rockApron(b: MeshBuilder, rad: number, y: number): void {
  by(b, BLACKER, () => b.lathe([[rad + 1.5, -2], [rad + 1.1, y - 0.3]], { segments: 18 }));
  by(b, BLACK, () => b.lathe([[rad + 1.1, y - 0.3], [rad + 0.9, y], [0, y]], { segments: 18 }));
}

/** One of a dock's three pieces in its dark skin, from the ground to `y1`. */
export function dockMesh(kind: 'foundry' | 'prison', part: number, r: number, y0: number, y1: number): MeshData {
  const b = new MeshBuilder({ ink: `dock-${kind}-${part}` }), pts = dockPieces(kind, r)[part]!, iron = kind === 'foundry';
  prism(b, pts, y0, y1 - 0.9, iron ? LOW : BLACK, SHADE, 0.3);
  prism(b, pts.map(([x, z]) => { const l = Math.hypot(x, z) || 1; return Math.abs(l - r) < 0.01 ? [x * 1.05, z * 1.05] : [x, z]; }), y1 - 0.9, y1 + 0.08, iron ? RUST : BLACKER, iron ? SHADE : BLACK);
  if (iron && part === 0) b.at(translation(0, 0, 0.75), () => {
    // The furnace, open on the slip.
    by(b, DEEP, () => b.quad([-1.75, y0 - 0.4, 1.05], [1.75, y0 - 0.4, 1.05], [1.75, y0 + 5.6, 1.05], [-1.75, y0 + 5.6, 1.05]));
    by(b, EMBER, () => b.quad([-1.45, y0 - 0.3, 1.1], [1.45, y0 - 0.3, 1.1], [1.45, y0 + 4.4, 1.1], [-1.45, y0 + 4.4, 1.1]));
    by(b, IRON, () => { for (const x of [-1.1, 0, 1.1]) b.box([x - 0.12, y0 - 0.4, 1.05], [x + 0.12, y0 + 5, 1.3]); });
  });
  by(b, LIT, () => pts.forEach(([x, z], i) => {
    if (i % 2 || Math.abs(Math.hypot(x, z) - r) > 0.01) return;
    b.at(rotationY(Math.PI / 2 - Math.atan2(z, x)), () => { for (const y of [0.42, 0.62]) { const h = y0 + (y1 - y0) * y; b.quad([-0.09, h, r + 0.3], [0.09, h, r + 0.3], [0.09, h + 0.34, r + 0.3], [-0.09, h + 0.34, r + 0.3]); } });
  }));
  return b.build();
}

/** A mirror's great lens: its own middle at (0, 0, 0), throwing its light along +Z. */
export function lensMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'mirror-lens' });
  b.at(rotationX(Math.PI / 2), () => {
    by(b, RUST, () => b.lathe([[5.6, -0.7], [6.6, -0.5], [6.6, 0.6], [5.7, 0.8], [5.5, 0.2]], { segments: 28 }));
    by(b, GLASS, () => b.lathe([[5.6, 0.2], [3.6, 0.75], [0, 1.05]], { segments: 28 }));
    by(b, IRON, () => b.lathe([[0, -1.7], [3.4, -1.4], [5.7, -0.6]], { segments: 28 }));
  });
  by(b, STEEL, () => { for (const s of [-1, 1]) b.box([s * 7 - 0.5, -0.5, -0.5], [s * 7 + 0.5, 0.5, 0.5]); });
  return b.build();
}
/** The fork that holds it, on the tower's head (`y`: its lens's middle), and the weight behind. */
export const LENS_OUT = 5;
export function forkMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'mirror-fork' });
  by(b, IRON, () => {
    b.box([-7.9, -4.6, -1.3], [7.9, -3.2, 1.3]);
    for (const s of [-1, 1]) {
      b.box([s * 7.4 - 0.5, -4.6, 0.9], [s * 7.4 + 0.5, -3.2, LENS_OUT + 0.6]);
      wedge(b, s * 7.4, LENS_OUT, -3.2, 0.9, [1, 1.5], [1, 0.9]);
    }
  });
  by(b, RUST, () => {
    wedge(b, 0, -4.4, -3.6, 0.6, [4.4, 2.4], [3.6, 2]);
    wedge(b, 0, 0, 0.1, 2.2, [4.2, 4.2], [1.4, 1.4]);
  });
  return b.build();
}

/** A flak island's four barrels on their mount, its foot on the pillar. */
export function flakMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'flak-gun' });
  by(b, RUST, () => b.lathe([[2.5, -0.9], [2.7, 0], [2.4, 0.8], [0, 0.8]], { segments: 14 }));
  for (const s of [-1, 1]) by(b, IRON, () => wedge(b, s * 2.5, 0, 0, 3.4, [0.7, 2.6], [0.6, 1.2]));
  b.at(compose(translation(0, 2.8, 0), rotationX(0.5)), () => {
    by(b, IRON, () => b.box([-2.1, -1.2, -1.2], [2.1, 1.1, 1.2]));
    for (const x of [-1.35, 1.35]) for (const z of [-0.65, 0.65]) b.at(translation(x, 0, z), () => {
      by(b, BLACK, () => b.lathe([[0.5, 0.8], [0.5, 4.4], [0.34, 4.6], [0.3, 10.4]], { segments: 8 }));
      by(b, RUST, () => b.lathe([[0.3, 10.2], [0.55, 11.3], [0.36, 11.3], [0.2, 10.8], [0, 10.8]], { segments: 8 }));
    });
  });
  return b.build();
}
/** A mortar battery's great pot, its foot on the pit's floor. */
export function potMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'mortar-pot' });
  by(b, RUST, () => { for (const s of [-1, 1]) wedge(b, s * 1.75, 0, 0, 3.2, [0.6, 3], [0.5, 1.4]); });
  b.at(compose(translation(0, 1.9, 0), rotationX(0.42)), () => {
    by(b, IRON, () => b.lathe([[0, -1.7], [1.1, -1.4], [1.5, -0.4], [1.6, 3.6], [2.15, 4], [2.15, 5.2], [1.6, 5.2], [1.5, 3.4]], { segments: 16 }));
    by(b, RUST, () => b.lathe([[1.62, 1.2], [1.8, 1.3], [1.8, 1.9], [1.62, 2]], { segments: 16 }));
    by(b, EMBER, () => b.lathe([[1.55, 4.1], [0, 4.1]], { segments: 16 }));
  });
  return b.build();
}
/** The pit's round wall in its dark skin, `rad` to its outside. */
export function pitMesh(rad: number, hollow: number, y0: number, y1: number): MeshData {
  const b = new MeshBuilder({ ink: 'mortar-pit' }), r = rad + 0.7;
  by(b, LOW, () => b.lathe([[r + 0.5, y0], [r + 0.1, y1 - 0.8]], { segments: 22 }));
  by(b, TRIM, () => b.lathe([[r + 0.1, y1 - 0.8], [r + 0.5, y1 - 0.4], [r + 0.4, y1 + 0.3], [hollow - 0.8, y1 + 0.3]], { segments: 22 }));
  by(b, SHADE, () => b.lathe([[hollow - 0.8, y1 + 0.3], [hollow - 0.8, y0 + 0.6]], { segments: 22 }));
  return b.build();
}

/** The grille across a prison's mouth: `half` wide either side, `high`, on the water, facing +Z. */
export function grilleMesh(half: number, high: number): MeshData {
  const b = new MeshBuilder({ ink: 'prison-grille' });
  by(b, IRON, () => {
    for (let x = -half + 0.5; x <= half - 0.4; x += 1) b.box([x - 0.14, -1, -0.14], [x + 0.14, high, 0.14]);
  });
  by(b, RUST, () => { for (const y of [1.6, high - 1.2, high]) b.box([-half - 0.6, y - 0.25, -0.3], [half + 0.6, y + 0.25, 0.3]); });
  return b.build();
}
/** One ship's chains: from its rail to the walls either side. */
export function shacklesMesh(half: number): MeshData {
  const b = new MeshBuilder({ ink: 'prison-chains' });
  by(b, IRON, () => {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6, x = s * (0.5 + (half - 0.5) * t), y = 1.1 + 2.6 * t * t;
      b.at(compose(translation(x, y, 0), rotationZ(s * Math.atan2(5.2 * t, half)), rotationX(i % 2 ? Math.PI / 2 : 0)), () => b.box([-0.42, -0.2, -0.07], [0.42, -0.08, 0.07]).box([-0.42, 0.08, -0.07], [0.42, 0.2, 0.07]));
    }
  });
  return b.build();
}

/** A hoop of the generator, lying level round its shaft, on four arms. */
export function hoopMesh(r: number, shaft: number): MeshData {
  const b = new MeshBuilder({ ink: 'generator-hoop' });
  by(b, COLD, () => b.lathe([[r - 0.3, -0.35], [r + 0.3, -0.35], [r + 0.3, 0.35], [r - 0.3, 0.35], [r - 0.3, -0.35]], { segments: 26 }));
  by(b, BLACKER, () => { for (let q = 0; q < 4; q++) b.at(rotationY((q * Math.PI) / 2 + 0.4), () => b.box([-0.4, -0.7, shaft - 0.2], [0.4, 0.7, r + 0.7])); });
  return b.build();
}
/** Its head: three claws round a ball of cold light. */
export function headMesh(): MeshData {
  const b = new MeshBuilder({ ink: 'generator-head' });
  by(b, BLACK, () => b.lathe([[3.6, -0.4], [4.2, 0.4], [2.4, 1.2], [0, 1.2]], { segments: 14 }));
  by(b, COLD, () => b.lathe(Array.from({ length: 9 }, (_, i): [number, number] => [Math.sin((i / 8) * Math.PI) * 2.2, 4 - Math.cos((i / 8) * Math.PI) * 2.2]), { segments: 16 }));
  by(b, BLACKER, () => {
    for (let q = 0; q < 3; q++) b.at(rotationY((q * Math.PI * 2) / 3 + 0.5), () => {
      wedge(b, 0, 3.2, 0.2, 4, [1.5, 1.4], [1.1, 0.9], [0, 0.9]);
      wedge(b, 0, 4.1, 4, 8.6, [1.1, 0.9], [0.1, 0.1], [0, -2.6]);
    });
  });
  return b.build();
}
