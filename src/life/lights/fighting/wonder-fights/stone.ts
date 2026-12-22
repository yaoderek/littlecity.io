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
import type { ShapePlan, Structure, StructureId } from '@/resolve/plan';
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

/** Milliseconds of building a frame. */
export const STEP = 3;

/**
 * A part of a standing wonder cut loose to move whole (the Colossus's head, a leg): the structures its cells are of are
 * lifted out of the baked world and hidden, and one mesh of them, as the town draws them, is posed in their place
 * (`pose`, over where they stand). `extra`: more drawn with them (the sole under a lifted foot, in world space).
 * Tell it of every new town (`sync`). `release` bakes them back.
 */
export class Cut {
  private mesh: InstanceHandle | null = null;
  private lifted: InstanceHandle[] = [];
  /** What was last built, and of which structures: a new town that left them as they were is not built again (the world
   *  comes in piece by piece as she sails: each piece is a new town). */
  private built: { of: readonly Structure[]; mesh: MeshData } | null = null;
  private part: { of: readonly Structure[]; out: MeshData[] } | null = null;

  constructor(private readonly stage: LifeStage, private readonly cells: readonly CellKey[], private readonly extra: (() => MeshData) | null = null) {}

  /** Poses it (world matrix over its own place); false: it is not drawn now (too far, or not built). */
  pose(shape: ShapePlan | null, m: Mat4Like): boolean {
    if (!this.mesh && !this.cut(shape)) return false;
    this.mesh!.setMatrix(m);
    return true;
  }

  /**
   * Builds its mesh for `shape` if that is still to be done, `ms` of it at a time (a few a frame, before it moves);
   * false: there is nothing left to build.
   */
  build(shape: ShapePlan, ms = Infinity): boolean {
    const of = this.of(shape), same = (was: readonly Structure[]): boolean => was.length === of.length && of.every((s, i) => s === was[i]);
    if (!of.length || (this.built && same(this.built.of))) return false;
    if (!this.part || !same(this.part.of)) this.part = { of, out: [] };
    const { out } = this.part, gen = allGenerators(), parts = allParts(), from = performance.now();
    while (out.length < of.length) {
      out.push(gen.build(of[out.length]!, shape, parts).mesh);
      if (out.length < of.length && performance.now() - from > ms) return true;
    }
    if (this.extra) out.push(this.extra());
    this.built = { of, mesh: inTheAir(mergeMeshes(out)) };
    this.part = null;
    return true;
  }
  /** The structures its cells are of. */
  private of(shape: ShapePlan): Structure[] {
    const ids = new Set<StructureId>();
    for (const c of this.cells) {
      const id = shape.structureAt.get(c);
      if (id !== undefined) ids.add(id);
    }
    return [...ids].map((id) => shape.structures.get(id)!);
  }

  /**
   * A new town: if it left what this is cut from as it was, it stands on where it is posed (its stones lifted out of
   * the world as it is now); else it lets go, and is cut again at the next `pose`.
   */
  sync(shape: ShapePlan | null): void {
    if (!this.mesh) return;
    const of = shape ? this.of(shape) : [], was = this.built!.of;
    const same = of.length === was.length && of.every((s, i) => s === was[i]);
    const lifted = same ? of.map((s) => this.stage.liftStructure(s.id)).filter((h) => h !== null) : [];
    if (!same || lifted.length < of.length) {
      for (const h of lifted) h.release();
      return this.release();
    }
    for (const h of lifted) h.setVisible(false);
    for (const h of this.lifted) h.release();
    this.lifted = lifted;
  }

  private cut(shape: ShapePlan | null): boolean {
    // (Built a few milliseconds a frame: till it is whole its stones stand in the world as they were.)
    if (!shape || (this.build(shape, STEP) && this.part)) return false;
    const of = this.of(shape), lifted: InstanceHandle[] = [];
    for (const s of of) {
      const h = this.stage.liftStructure(s.id);
      if (h) lifted.push(h);
    }
    if (!of.length || lifted.length < of.length) {
      for (const h of lifted) h.release();
      return false;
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
