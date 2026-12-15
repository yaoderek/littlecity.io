// The wonders, stamped into the chart (World 01; ./chart.ts). Owner: World.
//
// A wonder is built by its recipe (src/life/lights/wonders/*: the showcase kit's way, every piece through the
// game's own canApply, so the one blast breaks it like anything else) on a map of its own, its slot's
// `across` columns a side, and handed here as plain data: the land under it and its pieces. The world may not
// import the recipes (a later layer), so they are handed over: `setWonderMaker`, done by
// src/life/lights/wonders/make.ts (imported with the town maker, src/life/lights/towns/grow.ts). A slot
// with no recipe handed in stays open sea.
//
// Stamped by `stampWonders` onto the chart: its land laid at its slot (only ever over open sea), its pieces
// moved there and numbered on from the world's own. A recipe is the same every time (no seed), so it is built
// once a page and kept.

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import type { Block } from '@/core/world';
import { SLOTS, slotBox, type Ring, type WonderSlot } from './chart';

/** What a recipe builds, on its own map of `across` columns a side. */
export interface Wonder {
  across: number;
  /** across × across: the land's height (0 sea) and material (MAT), indexed x + z * across. */
  height: Uint8Array;
  material: Uint8Array;
  /** Its pieces on its own map, in the order they were placed. */
  blocks: readonly (readonly [CellKey, Block])[];
  floors: readonly (readonly [CellKey, FloorKind])[];
  edges: readonly (readonly [number, EdgeKind])[];
  /** Its light (its own map's columns and level: the lantern's cell). */
  light: { x: number; y: number; z: number };
  /** Its highest piece's level (for the far silhouette). */
  top: number;
  /** (World 04) Flat ledges where a gun tower may stand (its own map's columns, and the level a piece stands on). */
  ledges?: readonly { x: number; y: number; z: number }[];
}

/** A wonder on the chart, as the plan says it. */
export interface WorldWonder {
  id: string;
  name: string;
  ring: Ring;
  guarded: boolean;
  /** Its middle and its box (columns: x0 ≤ x < x1, z0 ≤ z < z1). */
  x: number;
  z: number;
  box: [number, number, number, number];
  /** Built and standing in the world (false: its slot is open sea, kept for it). */
  built: boolean;
  /** Its light's cell on the chart (columns and level), and its top level. Built wonders only. */
  light?: { x: number; y: number; z: number };
  top?: number;
  /** Its pieces' cells on the chart (the world's own: never the player's). */
  cells?: CellKey[];
  /** (World 04) Flat ledges where a gun tower may stand: columns on the chart and the level a piece stands on. */
  ledges?: { x: number; y: number; z: number }[];
}

export type WonderMaker = () => Wonder;
const makers = new Map<string, WonderMaker>();
const made = new Map<string, Wonder>();
const versions = new Map<string, number>();
/** Hands in a slot's recipe, with its version (World 06: ./relay.ts `outerHash` folds it in). Null takes it away. */
export function setWonderMaker(id: string, make: WonderMaker | null, version = 1): void {
  made.delete(id);
  if (make) {
    makers.set(id, make);
    versions.set(id, version);
  } else {
    makers.delete(id);
    versions.delete(id);
  }
}
/** (World 06) The version of the recipe handed in for a slot (0: none). */
export function wonderVersion(id: string): number {
  return versions.get(id) ?? 0;
}
/** The recipe's wonder, built once a page. Null: no recipe handed in. */
export function wonderOf(id: string): Wonder | null {
  const hit = made.get(id);
  if (hit) return hit;
  const make = makers.get(id);
  if (!make) return null;
  const w = make();
  made.set(id, w);
  return w;
}

export interface StampInput {
  size: number;
  height: Uint8Array;
  material: Uint8Array;
  blocks: Map<CellKey, Block>;
  floors: Map<CellKey, FloorKind>;
  edges: Map<number, EdgeKind>;
  /** The world's next piece number. */
  nextSeq: number;
}

/** Every slot of the chart onto the map (see the header). Returns the plan's wonders and the next piece number. */
export function stampWonders(o: StampInput, slots: readonly WonderSlot[] = SLOTS): { wonders: WorldWonder[]; nextSeq: number } {
  let seq = o.nextSeq;
  const wonders: WorldWonder[] = [];
  for (const s of slots) {
    const box = slotBox(s);
    const base: WorldWonder = { id: s.id, name: s.name, ring: s.ring, guarded: s.guarded, x: s.x, z: s.z, box, built: false };
    const w = wonderOf(s.id);
    if (!w || w.across !== s.across) {
      wonders.push(base);
      continue;
    }
    const [x0, z0] = box;
    for (let z = 0; z < w.across; z++) {
      for (let x = 0; x < w.across; x++) {
        const h = w.height[x + z * w.across]!;
        if (h === 0) continue;
        const i = x + x0 + (z + z0) * o.size;
        o.height[i] = h;
        o.material[i] = w.material[x + z * w.across]!;
      }
    }
    const move = (c: CellKey): CellKey => key(keyX(c) + x0, keyY(c), keyZ(c) + z0);
    const cells: CellKey[] = [];
    for (const [c, b] of w.blocks) {
      const at = move(c);
      o.blocks.set(at, { ...b, seq: seq++ });
      cells.push(at);
    }
    for (const [c, f] of w.floors) o.floors.set(move(c), f);
    // An edge's key is its cell's key twice, and one for its south side.
    for (const [e, k] of w.edges) o.edges.set(move(e >> 1) * 2 + (e & 1), k);
    const ledges = w.ledges?.map((l) => ({ x: l.x + x0, y: l.y, z: l.z + z0 }));
    wonders.push({ ...base, built: true, light: { x: w.light.x + x0, y: w.light.y, z: w.light.z + z0 }, top: w.top, cells, ...(ledges ? { ledges } : {}) });
  }
  return { wonders, nextSeq: seq };
}
