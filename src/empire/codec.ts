// A region's world as plain data (design 11): kinds and floors by name, so new pieces never run out of
// room; the land edits; each block's colour, turn, style and damage. Not the share code, and never
// given to it. Owner: Ledger. Pure.

import type { CellKey, EdgeKey } from '@/core/grid';
import { EDGE_KINDS, EVERY_KIND, FLOOR_KINDS, type EdgeKind, type FloorKind, type PlacedKind } from '@/core/kinds';
import type { Block, Rot, World } from '@/core/world';
import type { SavedWorld } from './api';

/** Placed kinds this code knows. Cannon and Flag are added to the kind table by their owner; their names are read as they come. */
function knownKind(name: string): boolean {
  // Every kind, Empire's own (Flag, Cannon) among them: a saved Flag must open as a Flag.
  return name === 'auto' || (EVERY_KIND as readonly string[]).includes(name);
}

export function saveWorld(world: World): SavedWorld {
  const blocks: SavedWorld['blocks'] = [];
  for (const [cell, b] of world.blocks) blocks.push([cell, b.kind, b.color, b.rot, b.seq, b.style ?? 0, b.ruin ?? 0]);
  const floors: SavedWorld['floors'] = [];
  for (const [cell, f] of world.floors) floors.push([cell, f]);
  const edges: SavedWorld['edges'] = [];
  for (const [edge, k] of world.edges) edges.push([edge, k]);
  const land: SavedWorld['land'] = [];
  for (const [col, h] of world.terrainEdits ?? []) land.push([col, h]);
  const out: SavedWorld = { v: 1, seed: world.seed, nextSeq: world.nextSeq, blocks, floors, edges, land };
  if (world.terrainGen) out.gen = world.terrainGen;
  return out;
}

/**
 * The world back from its saved form. A kind name this code does not know (a newer piece) is read as an
 * Auto block, so the town still opens with something standing there; an unknown floor or edge is left out.
 */
export function loadWorld(saved: SavedWorld): World {
  const blocks = new Map<CellKey, Block>();
  let maxSeq = 0;
  for (const [cell, kind, color, rot, seq, style, ruin] of saved.blocks) {
    const b: Block = { kind: (knownKind(kind) ? kind : 'auto') as PlacedKind, color, rot: (rot & 3) as Rot, seq };
    if (style) b.style = style;
    if (ruin) b.ruin = ruin;
    blocks.set(cell, b);
    if (seq > maxSeq) maxSeq = seq;
  }
  const floors = new Map<CellKey, FloorKind>();
  for (const [cell, f] of saved.floors) if ((FLOOR_KINDS as readonly string[]).includes(f)) floors.set(cell, f as FloorKind);
  const edges = new Map<EdgeKey, EdgeKind>();
  for (const [edge, k] of saved.edges) if ((EDGE_KINDS as readonly string[]).includes(k)) edges.set(edge, k as EdgeKind);
  const world: World = { version: 1, seed: saved.seed, nextSeq: Math.max(saved.nextSeq, maxSeq + 1), blocks, floors, edges };
  if (saved.gen) world.terrainGen = saved.gen;
  if (saved.land.length > 0) world.terrainEdits = new Map(saved.land);
  return world;
}
