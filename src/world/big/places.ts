// The chart's ordinary places, stamped into the sea beyond the near sea (World 07; docs/studio/areas/world/
// WORLD-PLAN.md §5 to §8). Owner: World.
//
// A place is small and plain: a fishing village, a hermit's house, a wreck on a reef, a small wooded island. Each
// KIND has a recipe (src/life/lights/places/<kind>/<kind>.place.ts), built with the wonders' kit on a small map of
// its own and handed here as plain data, the way the wonders are (./wonders.ts): the world may not import the
// recipes (a later layer), so src/life/lights/places/make.ts hands them over with `setPlaceMaker`.
//
// Each (kind, variant) is built once a page and kept. A region's table (./regions/<id>.region.ts) says where each of
// its places lies; `stampPlaces` lays them, after the wonders: land first (only ever over open sea), then pieces,
// numbered on from the world's own. Every place is turned 0 to 3 quarters, perhaps mirrored, and its houses' colours
// swapped within its region's palette, all seeded by its id (and the world's seed), so two of one kind never look
// the same. A recipe holds no stairs (their turn is not followed here).
//
// MARKS say where a place does its one thing: `pier` (her boat comes alongside), `find` (a thing to take),
// `door` (a house to call at), `light`, `guns`, `chest`; (World 08) `flag` (a guarded place's flagstaff, drawn by
// src/life/lights/places/guarded.show.ts) and `camp` (a raider camp's fire). Each is a column and the level she
// would stand on.

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import { hash } from '@/core/rand';
import type { Block } from '@/core/world';
import type { StampInput } from './wonders';

export type MarkKind = 'pier' | 'find' | 'door' | 'light' | 'guns' | 'chest' | 'flag' | 'camp';

/**
 * (World 08) A guarded place: its recipe marks `guns`, cannons of blocks that fight as a guarded wonder's do
 * (src/life/lights/fighting/wonder-guns): an outpost, an armed watchtower.
 */
export const isGuarded = (p: { readonly marks: readonly { kind: MarkKind }[] }): boolean => p.marks.some((m) => m.kind === 'guns');

export interface PlaceMark {
  kind: MarkKind;
  x: number;
  y: number;
  z: number;
}

/** What a recipe builds, on its own map of `across` columns a side (as a wonder: ./wonders.ts `Wonder`). */
export interface Place {
  across: number;
  /** across × across: the land's height (0 sea) and material, indexed x + z * across. */
  height: Uint8Array;
  material: Uint8Array;
  blocks: readonly (readonly [CellKey, Block])[];
  floors: readonly (readonly [CellKey, FloorKind])[];
  edges: readonly (readonly [number, EdgeKind])[];
  marks: readonly PlaceMark[];
}

/** One place in a region's table: picked by hand. */
export interface RegionPlace {
  id: string;
  kind: string;
  variant: number;
  /** Its middle (chart columns). */
  x: number;
  z: number;
  /** Quarter turns (0 to 3); left out: seeded by its id. */
  turn?: number;
  /** Mirrored; left out: seeded by its id. */
  mirror?: boolean;
  /** (A small island) it hides a chest; left out: one in three, seeded by its id. */
  chest?: boolean;
  /** The region's one signature place (may be bigger than the rest: WORLD-PLAN §8). */
  signature?: boolean;
}

/** A place on the chart. */
export interface WorldPlace {
  id: string;
  kind: string;
  variant: number;
  region: string;
  x: number;
  z: number;
  /** Its map's box on the chart (x0 ≤ x < x1, z0 ≤ z < z1). */
  box: [number, number, number, number];
  /** Its marks, on the chart. */
  marks: PlaceMark[];
  /** Its pieces' cells on the chart (the world's own). */
  cells: CellKey[];
  /** It hides a chest (its `chest` mark). */
  chest: boolean;
  signature: boolean;
}

export type PlaceMaker = (variant: number, seed: number) => Place;

const makers = new Map<string, { make: PlaceMaker; version: number }>();
const made = new Map<string, Place>();

/** Hands in a kind's recipe, with its version (./relay.ts `outerHash` folds it in). Null takes it away. */
export function setPlaceMaker(kind: string, make: PlaceMaker | null, version = 1): void {
  for (const k of [...made.keys()]) if (k.startsWith(`${kind}:`)) made.delete(k);
  if (make) makers.set(kind, { make, version });
  else makers.delete(kind);
}

/** The kinds handed in, with their versions, sorted (for the outer hash). */
export function placeVersions(): [string, number][] {
  return [...makers].map(([k, m]): [string, number] => [k, m.version]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

/** A kind's variant, built once a page. Null: no recipe handed in. */
export function placeOf(kind: string, variant: number): Place | null {
  const k = `${kind}:${variant}`;
  const hit = made.get(k);
  if (hit) return hit;
  const m = makers.get(kind);
  if (!m) return null;
  const p = m.make(variant, hash(0x91ace5, kind, variant) >>> 0);
  made.set(k, p);
  return p;
}

/** The region a place table belongs to, as the stamp needs it. */
export interface StampRegion {
  id: string;
  /** Wall colours (RAMPS.wall indices) its houses may take: a house of one of these takes another of them. */
  palette: readonly number[];
  places: readonly RegionPlace[];
}

/** How a place is turned on the chart. */
export function poseOf(p: RegionPlace, seed: number): { turn: number; mirror: boolean } {
  return {
    turn: p.turn ?? (hash(seed, 'place-turn', p.id) >>> 0) % 4,
    mirror: p.mirror ?? ((hash(seed, 'place-mirror', p.id) >>> 0) & 1) === 1,
  };
}

/** A column of the place's own map, turned and mirrored, on the same map. */
export function turnXZ(x: number, z: number, across: number, turn: number, mirror: boolean): [number, number] {
  let a = mirror ? across - 1 - x : x, b = z;
  for (let q = 0; q < turn; q++) [a, b] = [across - 1 - b, a];
  return [a, b];
}

/** Where a place of a region's table lies on the chart: its box, its turn, how its own map's columns land, its marks. */
function layOf(rp: RegionPlace, p: Place, seed: number) {
  const { turn, mirror } = poseOf(rp, seed);
  const A = p.across;
  const x0 = rp.x - Math.floor(A / 2), z0 = rp.z - Math.floor(A / 2);
  const at = (x: number, z: number): [number, number] => {
    const [a, b] = turnXZ(x, z, A, turn, mirror);
    return [a + x0, b + z0];
  };
  const chest = rp.chest ?? (rp.kind === 'small-island' && (hash(seed, 'place-chest', rp.id) >>> 0) % 3 === 0);
  const marks = p.marks
    .filter((m) => m.kind !== 'chest' || chest)
    .map((m) => {
      const [mx, mz] = at(m.x, m.z);
      return { kind: m.kind, x: mx, y: m.y, z: mz };
    });
  const box: [number, number, number, number] = [x0, z0, x0 + A, z0 + A];
  return { at, chest, marks, box };
}

/**
 * Every region's places as `stampPlaces` lays them, without laying them (no cells): for the rules and the map, which
 * have the seed but not the world. Null-safe: a kind with no recipe handed in is left out, as it is from the world.
 */
export function placesOn(regions: readonly StampRegion[], seed: number): WorldPlace[] {
  const out: WorldPlace[] = [];
  for (const r of regions) {
    for (const rp of r.places) {
      const p = placeOf(rp.kind, rp.variant);
      if (!p) continue;
      const { chest, marks, box } = layOf(rp, p, seed);
      out.push({ id: rp.id, kind: rp.kind, variant: rp.variant, region: r.id, x: rp.x, z: rp.z, box, marks, cells: [], chest, signature: !!rp.signature });
    }
  }
  return out;
}

/** Every region's places onto the map (see the header), after the wonders. */
export function stampPlaces(o: StampInput, regions: readonly StampRegion[], seed: number): { places: WorldPlace[]; nextSeq: number } {
  let seq = o.nextSeq;
  const places: WorldPlace[] = [];
  for (const r of regions) {
    for (const rp of r.places) {
      const p = placeOf(rp.kind, rp.variant);
      if (!p) continue;
      const A = p.across;
      const { at, chest, marks, box } = layOf(rp, p, seed);
      for (let z = 0; z < A; z++) {
        for (let x = 0; x < A; x++) {
          const h = p.height[x + z * A]!;
          if (h === 0) continue;
          const [cx, cz] = at(x, z);
          const i = cx + cz * o.size;
          o.height[i] = h;
          o.material[i] = p.material[x + z * A]!;
        }
      }
      // The houses' colours, swapped within the region's palette.
      const pal = r.palette;
      const shift = pal.length > 1 ? 1 + ((hash(seed, 'place-colour', rp.id) >>> 0) % (pal.length - 1)) : 0;
      const colour = (b: Block): number => {
        if (b.kind !== 'house' || !shift) return b.color;
        const j = pal.indexOf(b.color);
        return j < 0 ? b.color : pal[(j + shift) % pal.length]!;
      };
      const move = (c: CellKey): CellKey => {
        const [cx, cz] = at(keyX(c), keyZ(c));
        return key(cx, keyY(c), cz);
      };
      const cells: CellKey[] = [];
      for (const [c, b] of p.blocks) {
        const to = move(c);
        o.blocks.set(to, { ...b, color: colour(b), seq: seq++ });
        cells.push(to);
      }
      for (const [c, f] of p.floors) o.floors.set(move(c), f);
      // An edge lies between its cell and the one east (side 0) or south (1) of it: both turned, it is the east or
      // south side of whichever of them is west or north.
      for (const [e, k] of p.edges) {
        const c = e >> 1, y = keyY(c);
        const [ax, az] = at(keyX(c), keyZ(c));
        const [bx, bz] = e & 1 ? at(keyX(c), keyZ(c) + 1) : at(keyX(c) + 1, keyZ(c));
        if (ax !== bx) o.edges.set(key(Math.min(ax, bx), y, az) * 2, k);
        else o.edges.set(key(ax, y, Math.min(az, bz)) * 2 + 1, k);
      }
      places.push({ id: rp.id, kind: rp.kind, variant: rp.variant, region: r.id, x: rp.x, z: rp.z, box, marks, cells, chest, signature: !!rp.signature });
    }
  }
  return { places, nextSeq: seq };
}
