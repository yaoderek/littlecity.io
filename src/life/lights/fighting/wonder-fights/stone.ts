// A moving part of a wonder, built of the blocks the wonder is built of (Fighting 25). Owner: Fighting.
//
// A wonder's own stones are baked into the world and stand still. A part that moves (the Colossus's arm) is built here on
// a little map of its own, by the builder every wonder's recipe uses, and drawn by the game's own generators: the same
// courses, corners, brackets and ink as the stone beside it. What comes back is one mesh in the piece's own frame.
//
//   stoneMesh(24, (b) => { for (let y = 1; y < 9; y++) b.block('marble', 12, y, 12, { color: 1 }); }, [12.5, 0.8, 12.5])

import { allChunks, type CellKey } from '@/core/grid';
import { identity, translation, type Mat4Like } from '@/core/mat4';
import { AIRBORNE } from '@/gen/airborne';
import { allGenerators, allParts } from '@/gen/discover';
import { mergeMeshes, transformMesh, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { resolveShape } from '@/resolve/index';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import type { TownBuilder } from '@/scenario/builder';
import { builder, land, onOwnMap } from '../../wonders/kit';

/** The level a piece begins at: the map is land one level high, never drawn. */
export const GROUND = 1;

/** What `build` places on a map `across` columns a side (level GROUND up), drawn as the town draws it, `origin` (world units) its frame's origin. */
export function stoneMesh(across: number, build: (b: TownBuilder) => void, origin: readonly [number, number, number]): MeshData {
  return onOwnMap(across, () => {
    const terrain = land(across, 1, () => GROUND);
    const b = builder(terrain, 'stone');
    build(b);
    const shape = resolveShape(b.world, terrain);
    const gen = allGenerators(), parts = allParts();
    const out: MeshData[] = [];
    for (const s of shape.structures.values()) out.push(gen.build(s, shape, parts).mesh);
    for (const l of gen.layers()) if (l.layer === 'supports') for (const c of allChunks()) out.push(l.build(c, shape, parts).mesh);
    return inTheAir(transformMesh(mergeMeshes(out), translation(-origin[0], -origin[1], -origin[2])));
  });
}

/** Marked as in the air, so that moving it is free (@/gen/airborne: no ground shade to draw again each frame). */
function inTheAir(m: MeshData): MeshData {
  const pattern = m.pattern.slice();
  for (let i = 0; i < pattern.length; i++) pattern[i] = pattern[i]! | AIRBORNE;
  return { ...m, pattern };
}

/**
 * A part of a standing wonder cut loose to move whole (the Colossus's head, a leg): the structures its cells are of are
 * lifted out of the baked world and hidden, and one mesh of them, as the town draws them, is posed in their place
 * (`pose`, over where they stand). `extra`: more drawn with them (the sole under a lifted foot, in world space).
 * Told of a new town (`sync`), it lets go; it is cut again at the next `pose`. `release` bakes them back.
 */
export class Cut {
  private mesh: InstanceHandle | null = null;
  private lifted: InstanceHandle[] = [];
  /** What was last built, and of which structures: a new town that left them as they were is not built again (the world
   *  comes in piece by piece as she sails: each piece is a new town). */
  private built: { of: readonly unknown[]; mesh: MeshData } | null = null;

  constructor(private readonly stage: LifeStage, private readonly cells: readonly CellKey[], private readonly extra: (() => MeshData) | null = null) {}

  /** Poses it (world matrix over its own place); false: it is not drawn now (too far, or not built). */
  pose(shape: ShapePlan | null, m: Mat4Like): boolean {
    if (!this.mesh && !this.cut(shape)) return false;
    this.mesh!.setMatrix(m);
    return true;
  }

  private cut(shape: ShapePlan | null): boolean {
    if (!shape) return false;
    const ids = new Set<StructureId>();
    for (const c of this.cells) {
      const id = shape.structureAt.get(c);
      if (id !== undefined) ids.add(id);
    }
    const lifted: InstanceHandle[] = [];
    for (const id of ids) {
      const h = this.stage.liftStructure(id);
      if (h) lifted.push(h);
    }
    if (!ids.size || lifted.length < ids.size) {
      for (const h of lifted) h.release();
      return false;
    }
    const of = [...ids].map((id) => shape.structures.get(id)!), was = this.built;
    if (!was || was.of.length !== of.length || of.some((s, i) => s !== was.of[i])) {
      const gen = allGenerators(), parts = allParts();
      const out = of.map((s) => gen.build(s, shape, parts).mesh);
      if (this.extra) out.push(this.extra());
      this.built = { of, mesh: inTheAir(mergeMeshes(out)) };
    }
    for (const h of lifted) h.setVisible(false);
    this.lifted = lifted;
    this.mesh = this.stage.spawnMesh(this.built!.mesh, identity());
    return true;
  }

  release(): void {
    this.mesh?.release();
    for (const h of this.lifted) h.release();
    this.mesh = null;
    this.lifted = [];
  }
}
