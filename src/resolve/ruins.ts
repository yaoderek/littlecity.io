// Ruins in the town plan (design section 13b, "What is left"). Owner: Mischief.
//
// A damaged block keeps its kind, structure, role and features, so a ruin is
// drawn as the very building it was (the generators' output is then broken
// up by src/gen/damage). What a half-destroyed or destroyed building loses is
// its life: nobody lives in it, and nothing hangs on it or stands at it (no
// laundry, flower boxes, lamps on its walls, signs, stall goods). This file
// drops that dressing after the rules have run, and lays an orchard ladder
// down on the grass when the tree it leans on is gone. A town with no ruins passes
// through untouched (the same object).

import { above, edgeOf, neighbor, NO_CELL, opposite, type CellKey, type Dir4 } from '@/core/grid';
import { ruinUninhabitable } from '@/world/damage';
import { ruinedCells } from '@/world/standing';
import { footingCounts, lostFloor } from '@/world/stands';
import type { World } from '@/core/world';
import { hashDressing, hashItem, hashShape, hashStructure } from './engine/hash';
import { createFacts, type FactsBase } from './facts/api';
import type { Actor, Anchor, DressingPlan, Prop, ShapePlan, Socket, StructureId } from './plan';

const damaged = new WeakMap<World, readonly CellKey[]>();
/**
 * (Platform 33) The world's damaged pieces, in its own order, found once: a world never changes once made, and every
 * reader of its ruins walked every piece of it again each time a district was dressed or let go.
 */
export function damagedCells(world: World): readonly CellKey[] {
  let out = damaged.get(world);
  if (!out) {
    damaged.set(world, (out = ruinedCells(world)));
  }
  return out;
}

/** Structures with a half-destroyed or destroyed block: they house nobody and carry no dressing. */
export function ruinedStructures(shape: ShapePlan): ReadonlySet<StructureId> {
  const out = new Set<StructureId>();
  for (const cell of damagedCells(shape.world)) {
    if (!ruinUninhabitable(shape.world.blocks.get(cell)!.ruin)) continue;
    const s = shape.structureAt.get(cell);
    if (s !== undefined) out.add(s);
  }
  return out;
}

/**
 * Ladders leaning into a tree that is a stump, burnt bare or growing back (U18's orchard; a tree's ruin
 * of stage 2 or more, or mending): with nothing to rest on they lie on the grass beside it (the ladder
 * part's `fallen`), and nobody climbs them (their activity sockets go). Whole again, they stand.
 */
export function fallenLadders(shape: ShapePlan, dressing: DressingPlan, ruined: ReadonlySet<StructureId>): ReadonlySet<string> {
  const out = new Set<string>();
  for (const p of dressing.props) {
    if (p.type !== 'ladder' || !('cell' in p.at) || p.at.face === undefined) continue;
    const behind = neighbor(p.at.cell, opposite(p.at.face));
    const s = behind === NO_CELL ? undefined : shape.structureAt.get(behind);
    if (s !== undefined && ruined.has(s) && shape.structures.get(s)?.kind === 'tree') out.add(p.id);
  }
  return out;
}

/** What of a dressing goes with these structures: the ids of what hangs on them or stands at them, and on that in turn. */
export function goneWith(shape: ShapePlan, dressing: DressingPlan, ruined: ReadonlySet<StructureId>, world: World = shape.world): { gone: ReadonlySet<string>; fallen: ReadonlySet<string>; anchorGone(at: Anchor | null): boolean; socketGone(id: string): boolean } {
  const inRuin = (cell: CellKey | undefined): boolean => {
    if (cell === undefined) return false;
    const s = shape.structureAt.get(cell);
    // (Fighting 39: or it stood on the paving of a roof that is down, or was lifted out.)
    return s === undefined ? lostFloor(world, cell) : ruined.has(s);
  };
  const sockets = new Map<string, Socket>();
  for (const s of shape.sockets) sockets.set(s.id, s);
  for (const s of dressing.sockets) sockets.set(s.id, s);
  const gone = new Set<string>();
  // Features of a ruined structure (its chimney, its sign) take what hangs on them along.
  for (const f of shape.features) if (ruined.has(f.structure)) gone.add(f.id);
  const fallen = fallenLadders(shape, dressing, ruined);
  const socketGone = (id: string): boolean => {
    const s = sockets.get(id);
    if (!s) return false;
    return (
      gone.has(id) ||
      (s.structure !== undefined && ruined.has(s.structure)) ||
      inRuin(s.cell) ||
      (s.owner !== undefined && (gone.has(s.owner) || fallen.has(s.owner)))
    );
  };
  const anchorGone = (at: Anchor | null): boolean => {
    if (!at) return false;
    if ('socket' in at) return socketGone(at.socket);
    if ('cell' in at) return inRuin(at.cell);
    return socketGone(at.from) || socketGone(at.to);
  };
  // Items hang on sockets owned by other items (a lamp head on a lamp): repeat until nothing more goes.
  let changed = true;
  while (changed) {
    changed = false;
    for (const s of sockets.values()) {
      if (!gone.has(s.id) && socketGone(s.id)) {
        gone.add(s.id);
        changed = true;
      }
    }
    for (const p of dressing.props) {
      if (!gone.has(p.id) && anchorGone(p.at)) {
        gone.add(p.id);
        changed = true;
      }
    }
  }
  return { gone, fallen, anchorGone, socketGone };
}

export function withoutRuinedDressing(shape: ShapePlan, dressing: DressingPlan): DressingPlan {
  const ruined = ruinedStructures(shape);
  if (ruined.size === 0) return dressing;
  const { gone, fallen, anchorGone } = goneWith(shape, dressing, ruined);
  const keepProp = (p: Prop): boolean => !gone.has(p.id);
  const keepActor = (a: Actor): boolean => !anchorGone(a.at) && !(a.home !== undefined && ruined.has(a.home));
  const fell = (p: Prop): Prop => {
    if (!fallen.has(p.id)) return p;
    const down: Prop = { ...p, params: { ...p.params, fallen: 1 } };
    down.hash = hashItem(down);
    return down;
  };
  const props = dressing.props.filter(keepProp).map(fell);
  const actors = dressing.actors.filter(keepActor);
  const kept = dressing.sockets.filter((s) => !gone.has(s.id));
  if (fallen.size === 0 && props.length === dressing.props.length && actors.length === dressing.actors.length && kept.length === dressing.sockets.length) {
    return dressing;
  }
  const plan: DressingPlan = { ...dressing, props, actors, sockets: kept, hash: 0 };
  (plan as { hash: number }).hash = hashDressing(plan);
  return plan;
}

/**
 * The shape of a world that differs from `prev`'s only in damage (a fire charring, builders mending), or
 * null if anything else changed. Nothing in the shape stage reads a block's damage (kinds, structures,
 * supports, roles, joinery: only a structure's content hash does), so the rules need not run again: the
 * plan is `prev`'s with the new world, fresh facts, and new hashes for the structures whose damage changed.
 * The same plan a full resolve gives (src/resolve/ruins.test.ts), for a fraction of the cost: a big fire
 * changes the town several times a second.
 */
export function reshapeRuins(prev: ShapePlan, world: World): ShapePlan | null {
  const was = prev.world;
  if (world === was) return prev;
  if (world.seed !== was.seed || world.nextSeq !== was.nextSeq || world.terrainGen !== was.terrainGen) return null;
  if (world.floors !== was.floors || world.edges !== was.edges || world.terrainEdits !== was.terrainEdits) return null;
  if (world.blocks.size !== was.blocks.size) return null;
  const changed = new Set<StructureId>();
  for (const [cell, b] of world.blocks) {
    const o = was.blocks.get(cell);
    if (o === b) continue;
    if (!o || o.kind !== b.kind || o.color !== b.color || o.rot !== b.rot || o.seq !== b.seq || (o.style ?? 0) !== (b.style ?? 0) || o.front !== b.front) return null;
    if ((o.ruin ?? 0) === (b.ruin ?? 0)) continue;
    // The block's structure, and a floor lying in the same cell (a tree on a plaza): both hash its damage.
    const s = prev.structureAt.get(cell);
    if (s !== undefined) changed.add(s);
    const f = prev.floorAt.get(cell);
    if (f !== undefined) changed.add(f);
    // (Fighting 39) What lies over it in ruins lies lower, or higher, for it.
    if (footingCounts()) for (let up = above(cell); up !== NO_CELL; up = above(up)) {
      const over = prev.structureAt.get(up);
      if (over !== undefined && world.blocks.get(up)?.ruin) changed.add(over);
      // (And the paving or the railing on it, there or gone.)
      if (up !== above(cell)) continue;
      const lies = prev.floorAt.get(up);
      if (lies !== undefined) changed.add(lies);
      for (let d = 0; d < 4; d++) {
        const e = edgeOf(up, d as Dir4), rail = e === NO_CELL ? undefined : prev.edgeAt.get(e);
        if (rail !== undefined) changed.add(rail);
      }
    }
  }
  const structures = new Map(prev.structures);
  for (const id of changed) structures.set(id, { ...prev.structures.get(id)! });
  const base: FactsBase = { world, terrain: prev.terrain, kinds: prev.kinds, structures, structureAt: prev.structureAt, floorAt: prev.floorAt, edgeAt: prev.edgeAt, supports: prev.supports };
  const facts = createFacts(base);
  const plan: ShapePlan = { ...prev, world, structures, facts };
  for (const id of changed) {
    const s = structures.get(id)!;
    s.hash = hashStructure(s, plan);
  }
  plan.hash = hashShape(plan);
  facts.attachShape(plan);
  return plan;
}
