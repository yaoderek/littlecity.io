// The trees of the town as the people who fell them see them (moved here from the retired first-person
// felling's woods, Home 02b). Owner: Work.
//
//   treesOf(shape)       every tree block: its cell, its structure, the foot of its trunk and its size
//   treeAt(shape, cell)  the tree standing in one cell, or null
//   tipToward / stumpAt  the matrices that tip a lifted tree over and stand a stump at its foot

import { PALETTE } from '@/style/palette';
import { mixColor, rngOf } from '@/parts/ground/kit';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, translation, type Mat4 } from '@/core/mat4';
import { speciesOf, standing, type TreeRole } from '@/gen/tree/tree.gen';
import { place } from '@/life/motion/pose';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { TREE } from '@/style/ground';

export interface TreeAt {
  cell: CellKey;
  id: StructureId;
  /** The foot of the trunk, world units. */
  x: number;
  y: number;
  z: number;
  /** The tree's drawn size (TREE.scale and a little either way). */
  scale: number;
  species: TreeRole;
  /** The small plant at its foot (a plain tree on open ground), world units, or null. */
  companion: [number, number] | null;
}

/** The trunk's radius near the ground, world units, for a tree of this size and kind. */
export function trunkRadius(t: Pick<TreeAt, 'scale' | 'species'>): number {
  // The species' own radius at the foot (src/gen/tree/species.ts), a little up the trunk where the notch is.
  const base = t.species === 'palm' ? 0.04 : t.species === 'bush' ? 0.03 : t.species === 'pine' ? 0.048 : 0.05;
  return base * t.scale;
}
/** How tall the tree stands, world units (to its crown's top, about). */
export function treeHeight(t: Pick<TreeAt, 'scale' | 'species'>): number {
  const base = t.species === 'bush' ? 0.35 : t.species === 'cypress' ? 1.3 : t.species === 'palm' ? 1.0 : 0.85;
  return base * t.scale;
}

const cache = new WeakMap<ShapePlan, TreeAt[]>();

/** The tree standing in one cell, or null. */
export function treeAt(shape: ShapePlan, cell: CellKey): TreeAt | null {
  const id = shape.structureAt.get(cell);
  const s = id === undefined ? undefined : shape.structures.get(id);
  if (!s || s.kind !== 'tree') return null;
  const species = speciesOf(s.seed, shape.roles.get(s.id)?.role);
  const { jx, jz, scale } = standing(s.seed, species);
  const x = keyX(cell) + 0.5 + jx, z = keyZ(cell) + 0.5 + jz;
  // As the tree generator draws it (src/gen/tree/tree.gen.ts): a plain tree may have a plant at its foot.
  const r = rngOf(s.seed);
  const plain = species === 'round-tree' || species === 'cypress';
  const a = r('companion-at') * 6.28;
  const companion: [number, number] | null = plain && r('companion?') < TREE.companion ? [x + Math.cos(a) * 0.3 * scale, z + Math.sin(a) * 0.3 * scale] : null;
  return { cell, id: s.id, x, y: keyY(cell) * CELL_H, z, scale, species, companion };
}

/** Every tree of the plans (worked out once per plan). */
export function treesOf(shape: ShapePlan): readonly TreeAt[] {
  let out = cache.get(shape);
  if (out) return out;
  out = [];
  for (const s of shape.structures.values()) {
    if (s.kind !== 'tree') continue;
    for (const cell of s.cells) {
      const t = treeAt(shape, cell);
      if (t) out.push(t);
    }
  }
  cache.set(shape, out);
  return out;
}

/** The matrix that turns a lifted tree by `angle` radians about a level axis through `p` (the axis along (ax, 0, az)). */
export function tipAbout(p: readonly [number, number, number], ax: number, az: number, angle: number, out?: Mat4): Mat4 {
  const l = Math.hypot(ax, az) || 1;
  const x = ax / l, z = az / l;
  const c = Math.cos(angle), s = Math.sin(angle), k = 1 - c;
  // Rodrigues about (x, 0, z), column-major.
  const r: Mat4 = [c + x * x * k, z * s, x * z * k, 0, -z * s, c, x * s, 0, x * z * k, -x * s, c + z * z * k, 0, 0, 0, 0, 1];
  const m = compose(translation(p[0], p[1], p[2]), r, translation(-p[0], -p[1], -p[2]));
  if (out) for (let i = 0; i < 16; i++) out[i] = m[i]!;
  return out ?? m;
}

/** The matrix that tips a lifted tree by `angle` radians toward the level way (dx, dz), about its foot `p`. */
export function tipToward(p: readonly [number, number, number], dx: number, dz: number, angle: number, out?: Mat4): Mat4 {
  return tipAbout(p, dz, -dx, angle, out);
}

/** Where the notch is cut (and the stump's top), above the foot, world units. */
export const NOTCH_Y = 0.13;

/** The stump's matrix for a tree (its mesh is 0.62 round at the foot and 0.95 tall: up to just over the notch). */
export function stumpAt(t: TreeAt, out?: Mat4): Mat4 {
  const k = trunkRadius(t) * 1.75;
  return place(t.x, t.y, t.z, t.cell * 0.37, k, (NOTCH_Y + 0.012) / 0.95, k, out);
}

/** A felled tree's stump: a short bark lathe, its pale sawn top with a ring and a splinter. Made once. */
let stump: MeshData | null = null;
export function stumpMesh(): MeshData {
  if (stump) return stump;
  const b = new MeshBuilder({ ink: 'job-stump' });
  b.setInk('bark').setColor(PALETTE.trunk).setPattern(PATTERN.bark);
  b.lathe([[0.62, 0], [0.55, 0.3], [0.5, 0.9], [0, 0.9]], { segments: 10 });
  b.setInk('top').setColor(mixColor(PALETTE.wood, PALETTE.white, 0.35)).setPattern(PATTERN.none);
  b.lathe([[0.5, 0.9], [0.3, 0.93], [0, 0.94]], { segments: 10 });
  b.setInk('ring').setColor(mixColor(PALETTE.wood, PALETTE.trunk, 0.5));
  b.lathe([[0.27, 0.935], [0.2, 0.945], [0, 0.95]], { segments: 10 });
  b.setInk('splinter').setColor(mixColor(PALETTE.wood, PALETTE.white, 0.2));
  b.boxAt([0.08, 0.9, -0.12], [0.22, 0.18, 0.08]);
  return (stump = b.build());
}
