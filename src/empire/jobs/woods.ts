// The trees of the world as the felling job sees them, and the felled ones drawn in the town (design 9:
// "the tree regrows"). Owner: Jobs.
//
//   treesOf(shape)       every tree block: its cell, its structure, the foot of its trunk and its size
//   createWoods(host)    draws each felled tree (./felled.ts) without touching the world: its structure
//                        is lifted out of its chunk (stage.liftStructure) and hidden, a stump stands at its
//                        foot; after a minute the same tree shows again scaled small about its foot (the
//                        sapling) and grows back, and when it is grown the lift is let go: the tree as it was.
//
// The tree block is never erased (nothing in Empire deletes a placed block). Lifts are let go and taken
// again whenever the town's plans change (a rebuild bakes structures afresh).

import { CELL_H, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { compose, scaling, translation, type Mat4 } from '@/core/mat4';
import { speciesOf, standing, type TreeRole } from '@/gen/tree/tree.gen';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { place } from '@/life/motion/pose';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { rngOf } from '@/parts/ground/kit';
import { TREE } from '@/style/ground';
import { jobMeshes } from './art';
import { treeState, type Felled } from './felled';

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

export interface WoodsHost {
  stage: LifeStage;
  shape(): ShapePlan | null;
  felled(): Felled | null;
  /** Clock ms (the regrowth runs on the clock, also while the game is closed). */
  now(): number;
  /** The tree the felling job holds now (drawn by the job, not here). */
  busy(): CellKey | null;
}

export interface Woods {
  /** Once a frame. */
  frame(): void;
  /** Look again now (a tree was just felled). */
  refresh(): void;
  dispose(): void;
}

interface Drawn {
  tree: TreeAt;
  lift: InstanceHandle | null;
  stump: InstanceHandle;
  size: number;
}

/** Frames between looks at the felled trees (the sapling's growth is too slow to see between them). */
const EVERY = 20;

export function createWoods(host: WoodsHost): Woods {
  const drawn = new Map<CellKey, Drawn>();
  let shapeSeen: ShapePlan | null = null;
  let version = -1;
  let tick = 0;
  const m: Mat4 = new Array<number>(16).fill(0);

  const drop = (cell: CellKey): void => {
    const d = drawn.get(cell);
    if (!d) return;
    d.lift?.release();
    d.stump.release();
    drawn.delete(cell);
  };

  const look = (): void => {
    const shape = host.shape();
    const felled = host.felled();
    if (!shape || !felled) {
      for (const cell of [...drawn.keys()]) drop(cell);
      return;
    }
    const now = host.now();
    for (const cell of felled.sweep(now)) drop(cell);
    // A rebuilt town: every lift is taken again.
    const rebuilt = shape !== shapeSeen;
    shapeSeen = shape;
    version = felled.version;
    const busy = host.busy();
    const want = new Set<CellKey>();
    for (const cell of felled.cells()) {
      if (cell === busy) continue;
      const tree = treeAt(shape, cell);
      // Erased by the player meanwhile: nothing to grow back.
      if (!tree) {
        felled.drop(cell);
        continue;
      }
      want.add(cell);
      let d = drawn.get(cell);
      if (d && (rebuilt || d.tree.id !== tree.id)) {
        d.lift?.release();
        d.lift = null;
        d.tree = tree;
        d.stump.setMatrix(stumpAt(tree, m));
      }
      if (!d) {
        d = { tree, lift: null, stump: host.stage.spawnMesh(jobMeshes().stump, stumpAt(tree)), size: -1 };
        drawn.set(cell, d);
      }
      d.lift ??= host.stage.liftStructure(tree.id);
      const st = treeState(felled.at(cell)!, now);
      if (st.phase === 'stump') {
        d.lift?.setVisible(false);
        d.size = 0;
      } else if (st.phase === 'sapling') {
        d.lift?.setVisible(true);
        d.lift?.setMatrix(compose(translation(tree.x, tree.y, tree.z), scaling(st.size), translation(-tree.x, -tree.y, -tree.z)));
        d.size = st.size;
      }
    }
    for (const cell of [...drawn.keys()]) if (!want.has(cell)) drop(cell);
  };

  return {
    frame() {
      const felled = host.felled();
      if (host.shape() !== shapeSeen || (felled && felled.version !== version) || tick++ % EVERY === 0) look();
    },
    refresh: look,
    dispose() {
      for (const cell of [...drawn.keys()]) drop(cell);
    },
  };
}
