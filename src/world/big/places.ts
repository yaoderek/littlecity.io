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
  /**
   * (World 09) It stands in open water (a reef, a stack, a wreck, an islet off a chain's end): the islands keep out
   * of its box. Left out: it is SET INTO the land (see `setIn`), but a place with no pier, which stands in water.
   */
  afloat?: boolean;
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

/** Water kept round a place that stands in open water, and round a place's front. */
const SET_CLEAR = 3;
/** How far past its box a set-in place's fairway is cut (columns). */
const FAIRWAY = 12;

/**
 * (World 09) How a place sits in the islands (./geography): what of them is cut away for it. A place with a pier is
 * SET INTO the land: the islands are kept behind it (its recipe's own land joins them: a village on a coast) and cut
 * away in front, where its pier is, with a fairway out to sea. One that stands in open water (`afloat`, or no pier)
 * has the water of its whole box kept, a little past it, round (no square bite out of a coast).
 * `cut(x, z)`: is the islands' land at this column taken away for the place.
 */
function setIn(rp: RegionPlace, lay: ReturnType<typeof layOf>, A: number): { x0: number; z0: number; x1: number; z1: number; cut(x: number, z: number): boolean; behind(x: number, z: number): boolean } {
  const [bx0, bz0, bx1, bz1] = lay.box;
  const cx = (bx0 + bx1 - 1) / 2, cz = (bz0 + bz1 - 1) / 2, R = A / 2;
  const pier = lay.marks.find((m) => m.kind === 'pier');
  if (rp.afloat || !pier) {
    const r = R * 1.1 + SET_CLEAR;
    return { x0: Math.floor(cx - r), z0: Math.floor(cz - r), x1: Math.ceil(cx + r), z1: Math.ceil(cz + r), cut: (x, z) => Math.hypot(x - cx, z - cz) <= r, behind: () => false };
  }
  // Its front: the side its pier is on (east, south, west or north).
  const dx = pier.x - cx, dz = pier.z - cz;
  const ux = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0, uz = ux ? 0 : Math.sign(dz) || 1;
  const front = (x: number, z: number): number => (x - cx) * ux + (z - cz) * uz;
  const side = (x: number, z: number): number => Math.abs((x - cx) * uz - (z - cz) * ux);
  const reach = R + SET_CLEAR + FAIRWAY;
  return {
    x0: Math.floor(cx - reach),
    z0: Math.floor(cz - reach),
    x1: Math.ceil(cx + reach),
    z1: Math.ceil(cz + reach),
    cut(x, z) {
      const f = front(x, z), l = side(x, z);
      if (f <= 0.5) return false;
      // Beside and before the place itself, rounded at its corners; then the fairway, narrowing to a channel.
      if (f <= R + SET_CLEAR) return l <= R + SET_CLEAR && Math.hypot(Math.max(0, l - R * 0.6), Math.max(0, f - R * 0.6)) <= R * 0.4 + SET_CLEAR;
      return l <= Math.max(5, R * 0.6 - (f - R - SET_CLEAR) * 0.5);
    },
    behind: (x, z) => front(x, z) <= 0.5,
  };
}

/** Every region's places onto the map (see the header), after the wonders. */
export function stampPlaces(o: StampInput, regions: readonly StampRegion[], seed: number): { places: WorldPlace[]; nextSeq: number } {
  let seq = o.nextSeq;
  const places: WorldPlace[] = [];
  // (World 09) First the islands are cut away for every place (see `setIn`), then the places are laid: one place's
  // fairway never cuts another's land.
  const sets: { rp: RegionPlace; p: Place; lay: ReturnType<typeof layOf>; set: ReturnType<typeof setIn> }[] = [];
  for (const r of regions) {
    for (const rp of r.places) {
      const p = placeOf(rp.kind, rp.variant);
      if (!p) continue;
      const lay = layOf(rp, p, seed);
      const set = setIn(rp, lay, p.across);
      sets.push({ rp, p, lay, set });
      for (let z = Math.max(0, set.z0); z <= Math.min(o.size - 1, set.z1); z++) {
        for (let x = Math.max(0, set.x0); x <= Math.min(o.size - 1, set.x1); x++) {
          const i = x + z * o.size;
          if (o.height[i]! > 0 && set.cut(x, z)) {
            o.height[i] = 0;
            o.material[i] = 0;
          }
        }
      }
    }
  }
  // The islands' land as it is behind each place, before any place's own is laid: what a place's land is joined to.
  const before = sets.map(({ lay }) => {
    const [x0, z0, x1, z1] = lay.box;
    const w = x1 - x0 + 4, land = new Uint8Array(w * (z1 - z0 + 4));
    for (let z = z0 - 2; z < z1 + 2; z++) for (let x = x0 - 2; x < x1 + 2; x++) if (x >= 0 && z >= 0 && x < o.size && z < o.size && o.height[x + z * o.size]! > 0) land[x - x0 + 2 + (z - z0 + 2) * w] = 1;
    return { w, land, x0: x0 - 2, z0: z0 - 2 };
  });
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
  // (World 09) Behind each set-in place, the sliver of water left between its own land and the islands' is closed:
  // a water column of its box with its land within 2 one way and the islands' within 2 another becomes low shore.
  sets.forEach(({ lay, set }, n) => {
    const [x0, z0, x1, z1] = lay.box, b = before[n]!;
    const fill: number[] = [];
    for (let z = z0; z < z1; z++) {
      for (let x = x0; x < x1; x++) {
        const i = x + z * o.size;
        if (o.height[i]! > 0 || !set.behind(x, z)) continue;
        let own = false, isle = false;
        for (let dz = -2; dz <= 2; dz++) {
          for (let dx = -2; dx <= 2; dx++) {
            const xx = x + dx, zz = z + dz;
            if (xx < 0 || zz < 0 || xx >= o.size || zz >= o.size || !o.height[xx + zz * o.size]) continue;
            if (b.land[xx - b.x0 + (zz - b.z0) * b.w]) isle = true;
            else own = true;
          }
        }
        if (own && isle) fill.push(i);
      }
    }
    for (const i of fill) {
      o.height[i] = 1;
      o.material[i] = 2;
    }
  });
  return { places, nextSeq: seq };
}
