// The world of "The lights went out" (design section 5; docs/lights/CONTRACTS.md, the world). Owner: Engine.
//
// One big map (EMPIRE_SIZE a side), open sea running to every edge. The HOME landmass (the landing) lies
// toward one corner but well in from the edges: an island about 60 to 70 columns across with a cove cut
// into its outer shore where the boat ran aground, the fire lit at the cove's head, a stream running on
// inland from it, wooded shores, a stand of good timber and a ruined hut. The fire lights only the cove
// and the clearing beside it (FIRE_REACH, 10): the rest of the home landmass is under mist, so from the
// first house on every building opens more of it; and all of it lies within the fire's tether (TETHER
// 45 + SMALL_REACH 5) so a town can grow across it before the first Lighthouse. Just past its far side,
// close enough to be seen in pencil from its far shore, is the first island of the wilds.
//
// The ruined capital with the Great Lighthouse is toward the opposite corner. Between them, landmasses
// and islets, each in a BAND by how far it lies along the way from the home landmass's shore to the
// capital (its "share": 0 on the home landmass, 1 at the capital), and each band holds what the design
// says it holds. Every landmass is an island from the island generator (generator 2, made on its own 48
// map), drawn at its own size (the home landmass smoothly enlarged) and stamped onto the sea.
//
// Margins (columns from every edge of the map): everything of the first two bands (the home landmass,
// the wilds and what they hold) MARGIN_HOME; the capital MARGIN_CAPITAL; any land at all MARGIN_LAND.
//
// (World 01.) The world is made on the near sea, NEAR_SIZE a side (as every Empire's always was), and laid on the
// hand-made chart (./chart.ts, CHART_SIZE a side): in its first corner before World 15, and (landing 7 on) at
// NEAR_AT, block (1,1), every column, piece and point of it moved there whole. An Empire begun on the chart (landing 4, and 5 on the wide chart) also has its wonders stamped
// into their slots beyond the near sea (./wonders.ts); one saved before it has open sea there.
//
// Pure and seeded. `plan` is plain data later stages read: the landing and its fire, every landmass with
// its band and what it holds (finds, towns and forts are placeholders here: a kind and a column), and
// the pairs of landmasses near enough to bridge.

import { key, keyX, keyY, keyZ, MAP_DEFAULT, setMapSize, SIZE_X, type CellKey } from '@/core/grid';
import { hash, rand, randInt, randRange } from '@/core/rand';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import { MAT, type Block, type Terrain, type World } from '@/core/world';
import { generateTerrain } from '@/terrain/terrain';
import { MAT_RIVER } from '@/terrain/terrain2';
import { placeFinds, type Find } from './finds';
import { composeLights, type LightPlace } from './near-lights';
import { ISLES_REACH } from './near-places';
import { greenLands } from './greens';
import { landOfLaid, reserveTowns, settleTowns, type ReserveInput, type WorldTown } from './towns';
import { settleNations, type WorldNation } from './nations';
import { placeLighthouses, wonderLights, type WorldLighthouse } from './lighthouses';
import { CHART_SIZE, NEAR_SIZE, nearAt, onSlot, SLOTS } from './chart';
import { stampWonders, type WorldWonder } from './wonders';
import { stampPlaces, type WorldPlace } from './places';
import { stampTowers } from './towers';
import { REGIONS } from './regions';
import { geography, type Land } from './geography/geography';
import { harbourIsland, type Harbour } from './harbour';
import { island as natural, outline, type Isle, type IsleKind } from './isles/isle';
import { laidAt, layIsle } from './isles/lay';
import { stampPorts, type PortLaid } from './ports';
import { farTree, NEAR_ISLES, NEAR_ISLETS, unlike } from './isles/waters';

export type { Find, FindKind } from './finds';
export type { WorldTown } from './towns';
export type { WorldNation } from './nations';
export type { WorldLighthouse } from './lighthouses';
export type { WorldWonder } from './wonders';
export type { WorldPlace } from './places';

/** The empire's map, columns a side: the hand-made chart's (World 01; the seeded world fills its first NEAR_SIZE corner). */
export const EMPIRE_SIZE = CHART_SIZE;
/** Columns kept from every edge of the map: the first two bands, the capital, any land at all. */
export const MARGIN_HOME = 48;
export const MARGIN_CAPITAL = 40;
export const MARGIN_LAND = 12;
/**
 * The light numbers the home landmass is shaped for (src/empire/light.ts owns them; the world may not
 * import it, so they are repeated here and the world's test holds them equal): the fire's reach, how far
 * from a great light a small light still shines, and a small light's reach.
 */
export const SHAPED_FOR = { fireReach: 10, tether: 45, smallReach: 5 } as const;

export type Band = 'landing' | 'wilds' | 'survivors' | 'red-sails' | 'iron-fleet' | 'grey-court' | 'capital';
/** Each band's share of the way across, from (inclusive) to (exclusive; the capital's to 1 and beyond). */
export const BANDS: readonly { band: Band; from: number; to: number }[] = [
  { band: 'landing', from: 0, to: 0.1 },
  { band: 'wilds', from: 0.1, to: 0.3 },
  { band: 'survivors', from: 0.3, to: 0.5 },
  { band: 'red-sails', from: 0.5, to: 0.65 },
  { band: 'iron-fleet', from: 0.65, to: 0.8 },
  { band: 'grey-court', from: 0.8, to: 0.95 },
  { band: 'capital', from: 0.95, to: Infinity },
];
export function bandOf(share: number): Band {
  return BANDS.find((b) => share < b.to)!.band;
}

export type HoldingKind =
  | 'fire'
  | 'wreck'
  | 'ruins'
  | 'dead-beacon'
  | 'shoal'
  | 'woods'
  | 'river'
  | 'survivor-town'
  | 'fort'
  | 'capital'
  | 'great-lighthouse'
  /** The home landmass's first-hour finds, in its misted part: a stand of good timber, a ruined hut. */
  | 'good-timber'
  | 'ruined-hut';
export interface Holding {
  kind: HoldingKind;
  x: number;
  z: number;
  /** A fort's or a town's nation, where it has one. */
  nation?: 'red-sails' | 'iron-fleet' | 'grey-court';
  /** A survivor town's mood. */
  mood?: 'friendly' | 'wary';
}

export interface PlanLand {
  id: number;
  band: Band;
  /** Its middle's share of the way from the home landmass to the capital. */
  share: number;
  /** The middle of its land (columns). */
  x: number;
  z: number;
  /** Its land's box: columns x0 ≤ x < x1, z0 ≤ z < z1. */
  box: [number, number, number, number];
  /** How many columns of land. */
  area: number;
  /** An islet (small, nobody on it). */
  islet: boolean;
  holds: Holding[];
  /** (World 21) One of the first town's own islands (./near-places.ts ISLES). */
  theirs?: true;
  /** (World 23) What an ordinary island is (./isles/isle.ts), from landing 13. */
  isle?: IsleKind;
  /** (World 23) The middle of a level place by its shore, three columns a side with nothing on it, for something worth stopping for. */
  stop?: { x: number; z: number };
}

export interface WorldPlan {
  size: number;
  /**
   * The landing: the middle of the home landmass, the fire's column, the cove's head (water, where the
   * boat ran aground), the stream's columns, and the first hour's finds in the misted part (a stand of
   * good timber, a ruined hut: also in the landmass's `holds`).
   */
  landing: {
    /**
     * (Home 04.) Where the wreck lies: the middle and heading of the strand laid for it. None in a landing shaped as before Home 04.
     * (Platform 06.) Landing 3 also says where its six crates lie on the strand (`tide`, world columns as points).
     */
    wreck?: { x: number; z: number; yaw: number; tide?: { x: number; z: number }[] };
    /**
     * (World 12) Landing 6's harbour (./harbour.ts): the bay's middle, its half width and half depth (columns), and
     * the way out through its mouth (a grid axis). None on an older landing.
     */
    bay?: { x: number; z: number; across: number; deep: number; out: { x: number; z: number } };
    land: number;
    x: number;
    z: number;
    fire: { x: number; z: number };
    cove: { x: number; z: number };
    stream: number[];
    finds: Holding[];
  };
  /** The ruined capital's middle (the Great Lighthouse stands there). */
  capital: { land: number; x: number; z: number };
  lands: PlanLand[];
  /** Landmasses near enough to bridge: [a, b, columns of water between them at the narrowest]. */
  near: [number, number, number][];
  /**
   * Chapter 3's finds (Voyage, ./finds.ts): the dead beacon on a headland of the nearest other landmass,
   * wrecks on reefs and shoals along the way to it, a chart fragment in a bottle, ruins on the first wild
   * landmasses (real blocks at damage stage 3), the good timber and the ruined hut. Also in `holds`.
   */
  finds: Find[];
  /** The way by sea from the cove to the beacon (columns, every few), along the coast: finds lie within sight of it. */
  seaway: { x: number; z: number }[];
  /**
   * Chapter 4's survivor towns (Towns, ./towns.ts): the first within a skiff's reach of home, two more in the
   * survivors' band; each a small island of its own with a whole town grown on it. Also in `holds`.
   */
  towns: WorldTown[];
  /**
   * Stage 5a's nations (Nations, ./nations.ts): the Red Sails' fort on a headland of their band, its landing and
   * harbour, their outposts. Placed after everything else, so nothing earlier moves. Also a `fort` in `holds`.
   */
  nations: WorldNation[];
  /**
   * The chain of lighthouses (Lighthouses, ./lighthouses.ts): numbers 1 to 10 and the Great one (11), placed
   * last, so nothing earlier moves. Numbers 2 to 5 and 7 to 10 and the Great one are also `beacon` finds.
   */
  lighthouses: WorldLighthouse[];
  /** (World 22) The composed islands of the small lights and those in their view (./near-lights.ts), where each was laid. None before landing 12. */
  lightPlaces?: LightPlace[];
  /** (World 23) The ordinary islands of the whole chart, near and far, from landing 13: what each is, its middle, and the level place by its shore left open for something worth stopping for (none: it had no room). */
  isles?: { kind: IsleKind; x: number; z: number; stop?: { x: number; z: number } }[];
  /**
   * (World 01.) The chart's wonders (./chart.ts), each in its slot beyond the near sea: built ones standing, the
   * rest open sea kept for them. None in an Empire begun before the chart (landing 1 to 3).
   */
  wonders: WorldWonder[];
  /**
   * (World 07.) The chart's ordinary places (./places.ts), each in its region beyond the near sea, stamped after the
   * wonders. None in an Empire begun before the chart.
   */
  places?: WorldPlace[];
}

export interface EmpireWorld {
  world: World;
  terrain: Terrain;
  plan: WorldPlan;
  /** (World 26) The ports of the far sea as they were laid, for a kept Empire that has them not (./ports.ts). */
  ports?: PortLaid[];
}

/** Runs fn on a map of `n` columns, then puts the map open before back. */
function onMap<T>(n: number, fn: () => T): T {
  const was = SIZE_X;
  setMapSize(n);
  try {
    return fn();
  } finally {
    setMapSize(was);
  }
}

interface Island {
  terrain: Terrain;
  bx0: number;
  bz0: number;
  bx1: number;
  bz1: number;
}
function islandFor(seed: number): Island {
  return onMap(MAP_DEFAULT, () => {
    const t = generateTerrain(seed, 2);
    let bx0 = 99, bz0 = 99, bx1 = -1, bz1 = -1;
    for (let z = 0; z < MAP_DEFAULT; z++) {
      for (let x = 0; x < MAP_DEFAULT; x++) {
        if (t.height[x + z * MAP_DEFAULT] === 0) continue;
        bx0 = Math.min(bx0, x);
        bz0 = Math.min(bz0, z);
        bx1 = Math.max(bx1, x);
        bz1 = Math.max(bz1, z);
      }
    }
    return { terrain: t, bx0, bz0, bx1, bz1 };
  });
}

/** An island drawn at a scale: its own w × d grid of heights and materials, and its land's box in it. */
interface Drawn {
  w: number;
  d: number;
  height: Uint8Array;
  material: Uint8Array;
  /** Its land's box in its own grid: x0 ≤ x < x1. */
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  area: number;
}

/**
 * Draws an island at `scale`. Smaller or the same: each column takes its nearest island column. Larger:
 * smoothly, so the coast runs in clean lines instead of scale-sized steps: a column is land where the
 * land around its point (weighted between the four nearest island columns) is half or more, at the
 * weighted height of that land and the material of its nearest land column; rivers stay rivers.
 */
function drawIsland(isl: Island, scale: number): Drawn {
  const N = MAP_DEFAULT;
  const sw = isl.bx1 - isl.bx0 + 1, sd = isl.bz1 - isl.bz0 + 1;
  const w = Math.ceil(sw * scale), d = Math.ceil(sd * scale);
  const height = new Uint8Array(w * d), material = new Uint8Array(w * d);
  const hAt = (x: number, z: number): number => (x < 0 || z < 0 || x >= sw || z >= sd ? 0 : isl.terrain.height[isl.bx0 + x + (isl.bz0 + z) * N]!);
  const mAt = (x: number, z: number): number => (x < 0 || z < 0 || x >= sw || z >= sd ? MAT.water : isl.terrain.material[isl.bx0 + x + (isl.bz0 + z) * N]!);
  let x0 = w, z0 = d, x1 = 0, z1 = 0, area = 0;
  for (let tz = 0; tz < d; tz++) {
    for (let tx = 0; tx < w; tx++) {
      let h = 0, m: number;
      if (scale <= 1) {
        const ix = Math.floor(tx / scale), iz = Math.floor(tz / scale);
        h = hAt(ix, iz);
        m = mAt(ix, iz);
      } else {
        const u = (tx + 0.5) / scale - 0.5, v = (tz + 0.5) / scale - 0.5;
        const i0 = Math.floor(u), j0 = Math.floor(v), fu = u - i0, fv = v - j0;
        let land = 0, hs = 0, best = -1, wetBest = -1;
        let bestM: number = MAT.water, wetM: number = MAT.water;
        for (const [di, dj, wt] of [[0, 0, (1 - fu) * (1 - fv)], [1, 0, fu * (1 - fv)], [0, 1, (1 - fu) * fv], [1, 1, fu * fv]] as const) {
          const ch = hAt(i0 + di, j0 + dj);
          if (ch > 0) {
            land += wt;
            hs += wt * ch;
            if (wt > best) [best, bestM] = [wt, mAt(i0 + di, j0 + dj)];
          } else if (wt > wetBest) [wetBest, wetM] = [wt, mAt(i0 + di, j0 + dj)];
        }
        if (land >= 0.5) {
          h = Math.max(1, Math.round(hs / land));
          m = bestM;
        } else m = wetM;
      }
      const c = tx + tz * w;
      height[c] = h;
      material[c] = h > 0 ? m : m === MAT_RIVER ? MAT_RIVER : MAT.water;
      if (h === 0) continue;
      area++;
      x0 = Math.min(x0, tx);
      z0 = Math.min(z0, tz);
      x1 = Math.max(x1, tx + 1);
      z1 = Math.max(z1, tz + 1);
    }
  }
  return { w, d, height, material, x0, z0, x1, z1, area };
}

/** Water kept between two landmasses' land (columns, at the narrowest). */
const GAP = 4;
/** Landmasses wanted in each band past the landing (the capital is one more), and islets in the wilds. */
const WANT: Partial<Record<Band, [number, number]>> = { wilds: [4, 5], survivors: [3, 4], 'red-sails': [2, 3], 'iron-fleet': [2, 3], 'grey-court': [2, 3] };
const ISLETS: [number, number] = [5, 8];
/** Water columns at most this far apart count as near enough to bridge. */
const BRIDGE = 12;
/** The home landmass's size across (columns, its longer side), before its cove is cut. */
const HOME_ACROSS: [number, number] = [62, 72];

/**
 * The designed world for a seed. The map is opened at EMPIRE_SIZE when it is made and left open at
 * that size (the caller is about to play it).
 */
export function generateEmpireWorld(seed: number, opts: { nations?: boolean; landing?: Shape } = {}): EmpireWorld {
  const landing = opts.landing ?? 1;
  // (World 06) 4 and 5 are both the near sea landed as 3 on the chart with its wonders: the chart is the wide one now,
  // so a shape 4 save's wonders stand at the new slots (its record is moved there on load, ./save.ts `relayRecord`).
  return onChart(nearWorld(seed, { nations: opts.nations, landing: nearShape(landing) }), landing >= 4, nearAt(landing), landOf(landing));
}

/**
 * (Platform 17) `generateEmpireWorld`, the same world, with `between` awaited once the near sea is made and before it
 * is laid on the chart: the page makes the chart's geography in a worker meanwhile (./geography/soon.ts).
 */
export async function generateEmpireWorldSoon(seed: number, opts: { nations?: boolean; landing?: Shape }, between: Promise<unknown>, keep?: NearKeep, soon?: Promise<unknown> | (() => Promise<unknown>)): Promise<EmpireWorld> {
  const landing = opts.landing ?? 1;
  const nearOpts = { nations: opts.nations, landing: nearShape(landing) } as const;
  // (Platform 17b) The near sea is the same for a seed every time (0.75 to 1 s on every load, a saved Empire's too): a
  // copy kept by the page is taken when it is whole, else it is made and a copy kept.
  const key = nearKeyOf(seed, opts);
  let near = keep ? keptNear(await keep.get(key).catch(() => null)) : null;
  let made = false;
  // (Platform 31) Else the one a worker made meanwhile (src/app/near-soon.ts), the very same world.
  if (!(near && near.world.seed === seed) && soon) {
    near = keptNear(await (typeof soon === 'function' ? soon() : soon).catch(() => null));
    made = true;
  }
  if (near && near.world.seed === seed) {
    setMapSize(near.plan.size);
    if (made) keep?.put(key, near);
  } else {
    near = nearWorld(seed, nearOpts);
    keep?.put(key, near);
  }
  if (landing >= 4) await between;
  return onChart(near, landing >= 4, nearAt(landing), landOf(landing));
}

/**
 * (Platform 17b) Where the page keeps the near sea between loads (src/app/near-keep.ts): `get` a copy kept under
 * `key` (or null), `put` a copy of one just made (copied at once: the world is played on after). The keeper answers
 * for its copies being made by this very build of the generator.
 */
export interface NearKeep {
  get(key: string): Promise<unknown>;
  put(key: string, made: unknown): void;
}

/** A kept near sea if it is whole (anything else: null, and it is made again). */
export function keptNear(v: unknown): EmpireWorld | null {
  const g = v as Partial<EmpireWorld> | null;
  if (!g || typeof g !== 'object' || !g.world || !g.terrain || !g.plan) return null;
  const { world, terrain, plan } = g;
  if (!(world.blocks instanceof Map) || !(world.floors instanceof Map) || !(world.edges instanceof Map) || typeof world.seed !== 'number') return null;
  const n = plan.size;
  if (typeof n !== 'number' || n <= 0 || !(terrain.height instanceof Uint8Array) || !(terrain.material instanceof Uint8Array)) return null;
  if (terrain.height.length !== n * n || terrain.material.length !== n * n || !plan.landing || !Array.isArray(plan.towns) || !Array.isArray(plan.finds)) return null;
  return g as EmpireWorld;
}

/** (Platform 31) The near sea's key, as kept (./near-keep) and as a worker is asked for it (src/app/near-soon.ts). */
export function nearKeyOf(seed: number, opts: { nations?: boolean; landing?: Shape }): string {
  return `${seed}:${opts.nations === false ? 0 : 1}:${nearShape(opts.landing ?? 1)}`;
}

/** (Platform 31) The near sea for a seed as `generateEmpireWorldSoon` makes it (for its worker, src/app/near.worker.ts). */
export function nearWorldOf(seed: number, opts: { nations?: boolean; landing?: Shape }): EmpireWorld {
  return nearWorld(seed, { nations: opts.nations, landing: nearShape(opts.landing ?? 1) });
}

/** What the tries at one seed's world share: the plain islands drawn and the towns grown (null: none would grow), by their own seeds, and the harbour homes shaped, by their turn. */
interface Kept { islands: Map<number, Island>; towns: NonNullable<ReserveInput['grown']>; homes: Map<number, { hb: Harbour; shaped: Landing | null; height: Uint8Array; material: Uint8Array; owner: Int32Array }> }

/** The seeded world on the near sea (NEAR_SIZE a side), as every Empire's world was made before the chart. */
function nearWorld(seed: number, opts: { nations?: boolean; landing: NearShape }): EmpireWorld {
  // (Towns, Stage 3: the towns' islands are reserved before the bands; on the rare seed where they leave the
  // finds no room, they are reserved again elsewhere.)
  const landing = opts.landing;
  // (Home 04: and on the rarer seed where no reserving gives the finds room, about one in fifty, the next
  // island that can be shaped into a landing is taken. As landing 1 is shaped, that seed threw.)
  // (Platform 06: and where none of those can be made, the beacon and the wrecks take the best places there
  // are (finds.ts, `lenient`), from the first try again. Only a world that threw before is made so: every
  // world made before is made exactly as it was.)
  // (World 23: from landing 11 the composed town's waters and the home bay's between them left the wrecks no room on two
  // starts in three, and a world was made up to twenty times over, 7 to 20 s. Now they find it at the first try, in the
  // outer part of the town's waters (finds.ts, `crowded`), and what no try changes is made once: `kept`.)
  let first: unknown = null;
  const kept: Kept = { islands: new Map(), towns: new Map(), homes: new Map() };
  for (const lenient of [false, true]) {
    for (let skip = 0; skip <= (landing < 2 ? 0 : 3); skip++) {
      for (let variant = 0; variant <= 5; variant++) {
        try {
          return generate(seed, variant, opts.nations !== false, landing, false, skip, lenient, kept, landing >= 11);
        } catch (e) {
          first ??= e;
        }
      }
    }
  }
  throw first;
}

/**
 * How a landing is shaped (Home 04). 1: as every Empire saved before Home 04 was (the fire on the nearest
 * dry grass to the cove's head, whatever the ground, and no word of the wreck: the town finds a place
 * for it). 2: the fire on level ground with room for a roof beside it, and a strand of sand laid beside the
 * cove for the wreck, clear of the stream (`landing.wreck`). 3 (Platform 06): as 2, but the strand lies at the
 * water's level with the water beside the hull and no bank over it, and the six crates' places are laid on it
 * (`landing.wreck.tide`). A save keeps the number it was made with (`state.landing`; none: 1) and is opened
 * with it, so no saved landing, fire or town ever moves. `generateEmpireWorld(seed)` with no `landing` said
 * shapes it as 1; a new Empire and every prepared scene ask for LANDING (src/app/lights.ts, lights-ready.ts).
 */
export const LANDING = 15;
/**
 * How a landing may be shaped: 1 (before Home 04), 2 (Home 04), 3 (Platform 06: the strand at the water's level, its
 * crates on it), 4 (World 01: landed as 3, on the hand-made chart with its wonders), 5 (World 06: as 4 on the wide
 * chart, 1024 a side, the wonders spread out), 6 (World 12: as 5, but the home island a harbour home, ./harbour.ts: a
 * wide flat island round a big C-shaped bay, the wreck on the bay's sandy shore), 7 (World 15: as 6, but the near sea
 * laid in the chart's block (1,1), ./chart.ts NEAR_AT, the chart's blocks rearranged round it), 8 (World 17: as 7, but
 * the sea's mountains have sharp ridges: `landOf`), 9 (Sea 46: as 8, but the shipwrecked lie on rocks off the harbour's tip,
 * and nothing else is found in the home waters: ./finds.ts `rescue`), 10 (as 9, but there is water all round those rocks),
 * 11 (World 21: as 10, but the first town and the islands round it are composed: ./near-places.ts), 12 (World 22: as 11, but
 * each small lighthouse stands on an island of its own, and the bare ones in its view are composed: ./near-lights.ts), 13 (World 23: as 12,
 * but the ordinary islands, near and far, are each one thing: ./isles), 14 (World 21: as 13, but the second town and its islands are composed too), 15 (Platform 37: as 14, but always three towns). 7 to 14 are opened as they were made, for good. 4 to 6 are never made
 * new, and a save of 4 to 6 is not opened (src/app/lights.ts: it is put aside and a new Empire begun).
 */
export type Shape = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
/** A save's landing number, read so that a missing or broken one is 1 and a known one is itself. */
export function shapeOf(v: unknown): Shape {
  return v === 2 || v === 3 || v === 4 || v === 5 || v === 6 || v === 7 || v === 8 || v === 9 || v === 10 || v === 11 || v === 12 || v === 13 || v === 14 || v === 15 ? v : 1;
}
/** (World 17) The land beyond the near sea that an Empire of this landing was begun on, and keeps (./geography). */
export function landOf(landing: number): Land {
  return landing >= 13 ? 6 : landing >= 8 ? 5 : 4;
}
/** How the near sea of a landing is made: 1 to 3 as they always were (4 and 5 are 3 on the chart), 6 to 8 the harbour home, 9 the shipwrecked off its tip, 10 water all round them, 11 the first town composed, 12 the lights' islands, 13 the ordinary islands, 14 the second town composed, 15 never a town short. */
type NearShape = 1 | 2 | 3 | 6 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
function nearShape(landing: Shape): NearShape {
  return landing >= 15 ? 15 : landing >= 14 ? 14 : landing >= 13 ? 13 : landing >= 12 ? 12 : landing >= 11 ? 11 : landing >= 10 ? 10 : landing >= 9 ? 9 : landing >= 6 ? 6 : landing >= 4 ? 3 : (landing as 1 | 2 | 3);
}

/**
 * The near sea's world laid on the chart at `at` (see the header): every column, piece and point moved there whole,
 * the rest of the chart open sea, and (`withWonders`) the wonders stamped in their slots. Leaves the map open at the
 * chart's size.
 */
function onChart(near: EmpireWorld, withWonders: boolean, at: { x: number; z: number }, land: Land): EmpireWorld {
  const n = near.plan.size, size = CHART_SIZE;
  const height = new Uint8Array(size * size), material = new Uint8Array(size * size);
  for (let z = 0; z < n; z++) {
    height.set(near.terrain.height.subarray(z * n, z * n + n), (z + at.z) * size + at.x);
    material.set(near.terrain.material.subarray(z * n, z * n + n), (z + at.z) * size + at.x);
  }
  setMapSize(size);
  const moved = (c: CellKey): CellKey => (at.x || at.z ? key(keyX(c) + at.x, keyY(c), keyZ(c) + at.z) : c);
  const blocks = new Map([...near.world.blocks].map(([c, b]) => [moved(c), b]));
  const floors = new Map([...near.world.floors].map(([c, f]) => [moved(c), f]));
  // An edge is its west or north cell's key, twice, and which side.
  const edges = new Map([...near.world.edges].map(([e, k]) => [moved(e >> 1) * 2 + (e & 1), k]));
  const stamped = withWonders ? stampWonders({ size, height, material, blocks, floors, edges, nextSeq: near.world.nextSeq }) : { wonders: [], nextSeq: near.world.nextSeq };
  const plan = movePlan(near.plan, at);
  const landing = landingOnChart(near.plan.landing, n, at);
  // (Slice 01c) The wonders' lights join the chain after the Great one, dark, each a beacon find at its foot.
  // (World 09: found before the islands are laid, so each stands where it always did; the islands keep clear of it.)
  const lit = wonderLights(stamped.wonders, height, size, landing.fire);
  // (World 09) The islands and shallows of the sea beyond the near sea (./geography): under the wonders and the
  // places, which are set into them.
  const geo = withWonders ? geography(land) : null;
  if (geo) {
    for (let k = 0; k < geo.height.length; k++) {
      if (height[k]) continue;
      // (World 10b) A river's water is marked so the ground's mesh draws it flowing.
      if (!geo.height[k]) {
        if (geo.material[k] === MAT_RIVER) material[k] = MAT_RIVER;
        continue;
      }
      height[k] = geo.height[k]!;
      material[k] = geo.material[k]!;
    }
  }
  // (World 07) The ordinary places, after the wonders: their pieces numbered on from theirs.
  const regional = withWonders ? stampPlaces({ size, height, material, blocks, floors, edges, nextSeq: stamped.nextSeq }, REGIONS, near.world.seed) : { places: [], nextSeq: stamped.nextSeq };
  // (World 11) The lookout towers, on the ground where each stands (./towers.ts): places of the chart too.
  const towers = withWonders ? stampTowers({ size, height, material, blocks, floors, edges, nextSeq: regional.nextSeq }, near.world.seed) : { places: [], nextSeq: regional.nextSeq };
  const placed: { places: WorldPlace[]; nextSeq: number } = { places: [...regional.places, ...towers.places], nextSeq: towers.nextSeq };
  // (World 09) The islands' trees, numbered after everything else (no wonder's or place's number moves): on the
  // islands' own ground only, never inside a wonder's or a place's box.
  let seq = placed.nextSeq;
  if (geo) {
    const boxes = [...stamped.wonders.filter((w) => !ROUND.some((q) => q.id === w.id)).map((w) => w.box), ...placed.places.map((p) => p.box)];
    for (const k of geo.trees) {
      const x = k % size, z = (k - x) / size, h = height[k]!;
      if (h !== geo.height[k] || material[k] !== geo.material[k]) continue;
      if (boxes.some(([x0, z0, x1, z1]) => x >= x0 - 1 && x <= x1 && z >= z0 - 1 && z <= z1) || ROUND.some((q) => onSlot(q, x, z, 1))) continue;
      const c = key(x, h, z);
      if (!blocks.has(c)) blocks.set(c, { kind: 'tree', color: 0, rot: 0, seq: seq++, ...(land >= 6 ? { style: farTree(x, z, h) } : {}) });
    }
  }
  // (World 23) What stands on the ordinary islands out there, clear of the wonders and the places.
  const isles: NonNullable<WorldPlan['isles']> = plan.lands.filter((l) => l.isle).map((l) => ({ kind: l.isle!, x: l.x, z: l.z, ...(l.stop ? { stop: l.stop } : {}) }));
  if (geo?.isles) {
    const boxes = [...stamped.wonders.filter((w) => !ROUND.some((q) => q.id === w.id)).map((w) => w.box), ...placed.places.map((p) => p.box)];
    const free = (x: number, z: number): boolean => !boxes.some(([x0, z0, x1, z1]) => x >= x0 - 1 && x <= x1 && z >= z0 - 1 && z <= z1) && !ROUND.some((q) => onSlot(q, x, z, 1));
    for (const i of geo.isles) {
      seq = layIsle(i, { size, height, blocks, floors, edges, nextSeq: seq }, free);
      isles.push({ kind: i.kind, x: i.x + (i.w >> 1), z: i.z + (i.w >> 1), ...(i.stop && free(i.stop.x, i.stop.z) ? { stop: i.stop } : {}) });
    }
  }
  // (World 26) The ports, last of all: whatever stood there makes way.
  const ports = withWonders && land >= 4 && at.x > 0 ? stampPorts({ size, height, material, shelf: geo ? (x, z, n) => shelfPatch(geo.shelf, height, size, x, z, n) : undefined, blocks, floors, edges, nextSeq: seq }, near.world.seed) : null;
  const great = new Set(lit.filter((l) => l.kind === 'great').map((l) => l.id));
  return {
    ...(ports ? { ports: ports.ports } : {}),
    world: { ...near.world, nextSeq: ports?.nextSeq ?? seq, blocks, floors, edges },
    terrain: { ...near.terrain, height, material, ...(geo ? { shelf: shelfRound(geo.shelf, height, size) } : {}) },
    plan: {
      ...plan,
      size,
      landing,
      ...(ports ? { towns: [...plan.towns, ...ports.towns] } : {}),
      wonders: stamped.wonders,
      places: placed.places,
      ...(isles.length ? { isles } : {}),
      // (World 04) With the Great Lighthouse built, the Great one is its light: the near sea's is taken away.
      lighthouses: [...(plan.lighthouses ?? []).filter((l) => !great.has(l.id)), ...lit],
      finds: [...plan.finds.filter((f) => !great.has(f.id)), ...lit.map((l): Find => ({ id: l.id, kind: 'beacon', x: l.x, z: l.z, landmass: l.landmass }))],
    },
  };
}

/** (World 24) The wonders whose ground is a circle: islands may lie in the corners of their boxes. */
const ROUND = SLOTS.filter((s) => s.round);

/** A landing said on the near sea's own map (`generateLanding`'s), as the chart says it with the near sea laid at
 * `at` (./chart.ts `nearAt`; a new Empire's, LANDING's, if not said): its points moved there, its stream (column indices) the same columns on the wider map. */
export function landingOnChart(l: WorldPlan['landing'], n = NEAR_SIZE, at: { x: number; z: number } = nearAt(LANDING)): WorldPlan['landing'] {
  const moved = at.x || at.z ? movePoints(l, at) : l;
  return { ...moved, stream: l.stream.map((i) => (i % n) + at.x + (Math.floor(i / n) + at.z) * CHART_SIZE) };
}

/**
 * (World 15) The near sea's plan said where it is laid (`at`): a copy with every point in it moved. A point is any
 * object with a numeric `x` and `z` (a find, a town and its berth, a fort's every part, a lighthouse and the water off
 * it, the landing's fire, cove, wreck, crates and bay, but not the bay's way `out`); a landmass's `box` and a ruin's
 * `cells` (cell keys) too. The landing's stream is moved by `landingOnChart`; the pairs of landmasses (`near`) carry
 * no point. ./empire-world.test.ts holds every point of the near sea's plan inside it once laid.
 */
function movePlan(plan: WorldPlan, at: { x: number; z: number }): WorldPlan {
  if (!at.x && !at.z) return plan;
  const out = movePoints(plan, at);
  out.lands = plan.lands.map((l) => ({ ...movePoints(l, at), box: [l.box[0] + at.x, l.box[1] + at.z, l.box[2] + at.x, l.box[3] + at.z] }));
  out.near = plan.near;
  return out;
}
function movePoints<T>(v: T, at: { x: number; z: number }): T {
  if (Array.isArray(v)) return v.map((e) => movePoints(e, at)) as T;
  if (!v || typeof v !== 'object' || ArrayBuffer.isView(v)) return v;
  const o = v as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, e] of Object.entries(o)) {
    if (k === 'cells' && Array.isArray(e)) out[k] = e.map((c: CellKey) => key(keyX(c) + at.x, keyY(c), keyZ(c) + at.z));
    // The bay's way out is a way, not a point.
    else if (k === 'out' && 'across' in o) out[k] = e;
    else out[k] = movePoints(e, at);
  }
  if (typeof o.x === 'number' && typeof o.z === 'number') {
    out.x = o.x + at.x;
    out.z = o.z + at.z;
  }
  return out as T;
}

/**
 * A seed's landing alone: the home landmass exactly as `generateEmpireWorld` shapes it (the same code, left
 * before the rest of the world is made), with its trees. For looking at many seeds quickly.
 */
export function generateLanding(seed: number, opts: { landing?: Shape } = {}): Pick<EmpireWorld, 'terrain'> & { landing: WorldPlan['landing']; blocks: ReadonlyMap<CellKey, Block> } {
  // (World 01: a landing on the chart is shaped as 3; the landing alone is on the near sea's own map.)
  const v = opts.landing ?? LANDING;
  const g = generate(seed, 0, false, nearShape(v), true, 0);
  return { terrain: g.terrain, landing: g.plan.landing, blocks: g.world.blocks };
}

function generate(seed: number, variant: number, withNations: boolean, landingV: NearShape, landingOnly: boolean, skip: number, lenient = false, kept?: Kept, crowded = false): EmpireWorld {
  const size = NEAR_SIZE;
  const height = new Uint8Array(size * size);
  const material = new Uint8Array(size * size);
  const owner = new Int32Array(size * size).fill(-1);
  /** How many landmasses' land lies within GAP of each column (a new one keeps off those). */
  const crowd = new Uint16Array(size * size);
  const lands: PlanLand[] = [];
  /** Each landmass's land columns, and its rivers' columns, by id. */
  const cols: number[][] = [];
  const riverCols: number[][] = [];
  const islands = kept?.islands ?? new Map<number, Island>();
  const island = (s: number): Island => {
    let i = islands.get(s);
    if (!i) islands.set(s, (i = islandFor(s)));
    return i;
  };

  const crowdAround = (list: number[], delta: 1 | -1): void => {
    for (const c of list) {
      const x = c % size, z = (c - x) / size;
      for (let dz = -GAP; dz <= GAP; dz++) {
        const zz = z + dz;
        if (zz < 0 || zz >= size) continue;
        for (let dx = -GAP; dx <= GAP; dx++) {
          const xx = x + dx;
          if (xx >= 0 && xx < size) crowd[xx + zz * size] += delta;
        }
      }
    }
  };

  /**
   * Stamps a drawn island with its land's middle near (cx, cz), if all its land keeps `margin` from every
   * edge and GAP from every other landmass's land. Its band and share are set by the caller.
   */
  const stamp = (dr: Drawn, cx: number, cz: number, margin: number, islet: boolean): PlanLand | null => {
    const lx = Math.round(cx - (dr.x0 + dr.x1) / 2), lz = Math.round(cz - (dr.z0 + dr.z1) / 2);
    if (lx + dr.x0 < margin || lz + dr.z0 < margin || lx + dr.x1 > size - margin || lz + dr.z1 > size - margin) return null;
    const mine: number[] = [];
    for (let z = dr.z0; z < dr.z1; z++) {
      for (let x = dr.x0; x < dr.x1; x++) {
        if (dr.height[x + z * dr.w] === 0) continue;
        const c = lx + x + (lz + z) * size;
        if (crowd[c]! > 0) return null;
        mine.push(c);
      }
    }
    if (mine.length === 0) return null;
    const id = lands.length;
    let sx = 0, sz = 0;
    let bx0 = size, bz0 = size, bx1 = 0, bz1 = 0;
    for (const c of mine) {
      const x = c % size, z = (c - x) / size;
      const s = x - lx + (z - lz) * dr.w;
      height[c] = dr.height[s]!;
      material[c] = dr.material[s]!;
      owner[c] = id;
      sx += x;
      sz += z;
      bx0 = Math.min(bx0, x);
      bz0 = Math.min(bz0, z);
      bx1 = Math.max(bx1, x + 1);
      bz1 = Math.max(bz1, z + 1);
    }
    // Rivers inside its box are its own water.
    const rivers: number[] = [];
    for (let z = dr.z0; z < dr.z1; z++) {
      for (let x = dr.x0; x < dr.x1; x++) {
        const s = x + z * dr.w, c = lx + x + (lz + z) * size;
        if (dr.height[s] === 0 && dr.material[s] === MAT_RIVER && owner[c] === -1 && height[c] === 0) {
          material[c] = MAT_RIVER;
          rivers.push(c);
        }
      }
    }
    crowdAround(mine, 1);
    cols.push(mine);
    riverCols.push(rivers);
    const area = mine.length;
    const land: PlanLand = { id, band: 'landing', share: 0, x: Math.round(sx / area), z: Math.round(sz / area), box: [bx0, bz0, bx1, bz1], area, islet, holds: [] };
    lands.push(land);
    return land;
  };
  const unstamp = (land: PlanLand): void => {
    const box = land.box;
    for (let z = box[1]; z < box[3]; z++) {
      for (let x = box[0]; x < box[2]; x++) {
        const i = x + z * size;
        if (owner[i] !== land.id) continue;
        owner[i] = -1;
        height[i] = 0;
        material[i] = MAT.water;
      }
    }
    for (const c of riverCols.pop()!) material[c] = MAT.water;
    crowdAround(cols.pop()!, -1);
    lands.pop();
  };

  // The home landmass: an island drawn 62 to 72 across, its land MARGIN_HOME from the edges (and two
  // more, so a find in the water beside it is too), its cove facing the near corner.
  let home: PlanLand | null = null;
  let shaped: Landing | null = null;
  // (World 12) Landing 6: the harbour home (./harbour.ts), drawn for the seed (and drawn again only where it cannot
  // be shaped, or is passed over).
  for (let k = 0; landingV >= 6 && !shaped && k < 12; k++) {
    // (Nothing but the home is on the map yet: the same for every try.)
    const had = kept?.homes.get(k), hb = had?.hb ?? harbourIsland(k === 0 ? seed : hash(seed, 'harbour-again', k) | 0);
    const m = MARGIN_HOME + 2;
    home = stamp(hb, m + (hb.x1 - hb.x0) / 2 + randInt(0, 3, seed, 'lx', k), m + (hb.z1 - hb.z0) / 2 + randInt(0, 3, seed, 'lz', k), m, false);
    if (!home) continue;
    if (had) {
      height.set(had.height);
      material.set(had.material);
      owner.set(had.owner);
      shaped = structuredClone(had.shaped);
    } else {
      shaped = shapeHarbour(hash(seed, 'shape', k), home, hb, home.box[0] - hb.x0, home.box[1] - hb.z0, height, material, owner, size);
      kept?.homes.set(k, { hb, shaped: structuredClone(shaped), height: height.slice(), material: material.slice(), owner: owner.slice() });
    }
    if (shaped && skip > 0) {
      skip--;
      shaped = null;
    }
    if (!shaped) unstamp(home);
  }
  for (let k = 0; landingV < 6 && !shaped && k < 60; k++) {
    const isl = island(hash(seed, 'landing', k) | 0);
    if (isl.bx1 < 0) continue;
    const across = Math.max(isl.bx1 - isl.bx0, isl.bz1 - isl.bz0) + 1;
    const dr = drawIsland(isl, randRange(HOME_ACROSS[0], HOME_ACROSS[1], seed, 'landing-across', k) / across);
    if (!inOnePiece(dr)) continue;
    const m = MARGIN_HOME + 2;
    home = stamp(dr, m + (dr.x1 - dr.x0) / 2 + randInt(0, 3, seed, 'lx', k), m + (dr.z1 - dr.z0) / 2 + randInt(0, 3, seed, 'lz', k), m, false);
    if (!home) continue;
    shaped = shapeLanding(hash(seed, 'shape', k), home, height, material, owner, size, landingV as 1 | 2 | 3);
    // (Home 04: `skip` landings that could be shaped are passed over; see generateEmpireWorld.)
    if (shaped && skip > 0) {
      skip--;
      // The cove, the stream and the strand it cut are its own columns: gone with the island.
      for (const c of shaped.stream) material[c] = MAT.water;
      shaped = null;
    }
    if (!shaped) unstamp(home);
  }
  const lp = home!;
  const landingPlan = shaped!;
  if (landingOnly) {
    // (generateLanding: the home landmass and its trees, nothing else.)
    const blocks = new Map<CellKey, Block>();
    let seq = 1;
    for (const c of landingPlan.trees) blocks.set(key(c % size, height[c]!, Math.floor(c / size)), { kind: 'tree', color: 0, rot: 0, seq: seq++ });
    setMapSize(size);
    const landing: WorldPlan['landing'] = { land: lp.id, x: lp.x, z: lp.z, fire: landingPlan.fire, cove: landingPlan.cove, stream: landingPlan.stream, finds: landingPlan.finds, ...(landingPlan.wreck ? { wreck: landingPlan.wreck } : {}), ...(landingPlan.bay ? { bay: landingPlan.bay } : {}) };
    return { world: { version: 1, seed, terrainGen: 2, nextSeq: seq, blocks, floors: new Map(), edges: new Map() }, terrain: { seed, height, material }, plan: { size, landing } as WorldPlan };
  }
  // The cove and the stream took some of its land.
  cols[lp.id] = cols[lp.id]!.filter((c) => height[c]! > 0);
  lp.area = cols[lp.id]!.length;
  const M = { x: lp.x, z: lp.z };
  /** The home landmass's own radius: the way across begins at its shore. */
  const R0 = Math.sqrt(lp.area / Math.PI);

  // The capital, toward the far corner, MARGIN_CAPITAL from the edges.
  let capital: PlanLand | null = null;
  for (let k = 0; !capital && k < 40; k++) {
    const dr = drawIsland(island(hash(seed, 'capital', k) | 0), 0.95);
    const half = Math.max(dr.x1 - dr.x0, dr.z1 - dr.z0) / 2;
    const at = size - MARGIN_CAPITAL - half - 1;
    capital = stamp(dr, at - randInt(0, 4, seed, 'cx', k), at - randInt(0, 4, seed, 'cz', k), MARGIN_CAPITAL, false);
  }
  const cp = capital!;
  const D = Math.hypot(cp.x - M.x, cp.z - M.z);
  const shareOf = (x: number, z: number): number => Math.max(0, Math.hypot(x - M.x, z - M.z) - R0) / (D - R0);
  const settle = (land: PlanLand): void => {
    land.share = shareOf(land.x, land.z);
    land.band = bandOf(land.share);
  };
  settle(cp);
  lp.share = 0;
  lp.band = 'landing';

  /** (World 23) The ordinary islands made, by their landmass: the drawing, and where its own first column lies. */
  const isles = new Map<number, { isle: Isle; x: number; z: number; box: string }>();
  /** The next of the band's own islands (./isles/waters.ts), drawn. */
  const naturalIsle = (band: Band, s: number, scale: number, x: number, z: number, islet: boolean): { isle: Isle; land: Drawn } => {
    const list = (islet ? NEAR_ISLETS : NEAR_ISLES)[band] ?? NEAR_ISLES.wilds!;
    const of = lands.filter((l) => l.isle), kind = unlike(list, of.filter((l) => l.band === band && l.islet === islet).length, x, z, of.map((l) => ({ kind: l.isle!, x: l.x, z: l.z })));
    const front = Math.atan2(M.z - z, M.x - x);
    const o = outline(kind, 36 * scale, front, s), isle = natural(kind, o.w, o.d, o.land, front, s);
    return { isle, land: landOfLaid({ w: o.w, height: isle.height, material: isle.material }) };
  };

  const marginOf = (band: Band): number => (band === 'landing' || band === 'wilds' ? MARGIN_HOME + 2 : MARGIN_LAND);
  /** Stamps an island aimed at (x, z) and keeps it only if its middle falls in `band`. */
  const tryLand = (band: Band, islandSeed: number, scale: number, x: number, z: number, islet: boolean): PlanLand | null => {
    // Cheap refusals before an island is made: the aim off the map's margin, or on another's land.
    const m = marginOf(band);
    const r = 12 * scale;
    if (x - r < m || z - r < m || x + r >= size - m || z + r >= size - m) return null;
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]] as const) {
      if (crowd[Math.round(x + dx * 0.8) + Math.round(z + dz * 0.8) * size]! > 0) return null;
    }
    // (World 23) From landing 13 an ordinary island is made for what it is, its front toward home; as wide as it would have been.
    const drawn = landingV >= 13 ? naturalIsle(band, islandSeed, scale, x, z, islet) : null;
    const land = stamp(drawn?.land ?? drawIsland(island(islandSeed), scale), x, z, m, islet);
    if (!land) return null;
    settle(land);
    if (drawn && land.band === band) {
      land.isle = drawn.isle.kind;
      isles.set(land.id, { isle: drawn.isle, x: land.box[0] - drawn.land.x0, z: land.box[1] - drawn.land.z0, box: land.box.join() });
    }
    // A drawn island's middle can fall a little outside the band it was aimed at: keep it only inside.
    if (land.band !== band) {
      unstamp(land);
      return null;
    }
    return land;
  };

  // The next thing to reach: an island of the wilds just past the home landmass's far side, near enough
  // (BRIDGE) to be seen in pencil from its far shore once a house stands there.
  const toward = Math.atan2(cp.z - M.z, cp.x - M.x);
  let next: PlanLand | null = null;
  for (let k = 0; !next && k < 24; k++) {
    const a = toward + randRange(-0.5, 0.5, seed, 'next-a', k);
    const scale = randRange(0.45, 0.65, seed, 'next-k', k);
    for (let r = R0 + 6; !next && r < R0 + 40; r += 2) {
      const land = tryLand('wilds', hash(seed, 'next', k) | 0, scale, M.x + Math.cos(a) * r, M.z + Math.sin(a) * r, false);
      if (!land) continue;
      if (gapBetween(cols[lp.id]!, cols[land.id]!, size, BRIDGE) <= BRIDGE) next = land;
      else {
        unstamp(land);
        break;
      }
    }
  }

  // Chapter 4's survivor towns (./towns.ts): their small islands stamped, and a town grown on each, before the
  // bands' landmasses fill the sea (the first within a skiff's reach of home, two in the survivors' band).
  const reserved = reserveTowns({
    seed, variant, size, height,
    draw: (s, across) => {
      const isl = island(s);
      if (isl.bx1 < 0) return null;
      const dr = drawIsland(isl, across / (Math.max(isl.bx1 - isl.bx0, isl.bz1 - isl.bz0) + 1));
      return inOnePiece(dr) ? dr : null;
    },
    stamp: (dr, cx, cz, margin) => stamp(dr as Drawn, cx, cz, margin, false),
    unstamp: (land) => unstamp(land as PlanLand),
    settle: (land) => settle(land as PlanLand),
    share: shareOf,
    home: { x: M.x, z: M.z, r: R0, far: D },
    fire: landingPlan.fire,
    fireReach: SHAPED_FOR.fireReach,
    margins: { near: MARGIN_HOME + 2, far: MARGIN_LAND },
    grown: kept?.towns,
    composed: landingV >= 14 ? 2 : landingV >= 11 ? 1 : 0,
    longer: landingV >= 15,
  });
  // (Platform 37, landing 15: the two composed towns and their islands left the third no room on one start in forty: they are laid elsewhere.)
  if (landingV >= 15 && reserved.length < 3 && !lenient) throw new Error('the third town finds no room');
  const townLands = new Set(reserved.map((r) => r.land.id));
  for (const l of lands) if (l.theirs) townLands.add(l.id);
  /** (World 21) The composed towns: no island of the bands is drawn in their own waters. */
  const its = reserved.filter((r) => r.laid);

  // The bands between: positions at a share inside each band, at an angle into the map (a little past
  // square to either side: the margins refuse what would come too near an edge).
  const place = (band: Band, n: number, scale: [number, number], islet: boolean, tag: string): void => {
    const b = BANDS.find((x) => x.band === band)!;
    for (let i = 0, made = 0; made < n && i < n * 60; i++) {
      const s = randRange(b.from + 0.015, Math.min(b.to, 1) - 0.015, seed, tag, 's', i);
      const a = randRange(-0.45, Math.PI / 2 + 0.45, seed, tag, 'a', i);
      const r = R0 + s * (D - R0);
      if (its.some((t) => Math.hypot(M.x + Math.cos(a) * r - t.x, M.z + Math.sin(a) * r - t.z) < ISLES_REACH)) continue;
      if (tryLand(band, hash(seed, tag, i) | 0, randRange(scale[0], scale[1], seed, tag, 'k', i), M.x + Math.cos(a) * r, M.z + Math.sin(a) * r, islet)) made++;
    }
  };
  for (const band of ['wilds', 'survivors', 'red-sails', 'iron-fleet', 'grey-court'] as const) {
    const [lo, hi] = WANT[band]!;
    place(band, randInt(lo, hi, seed, 'want', band) - (band === 'wilds' && next ? 1 : 0), band === 'wilds' ? [0.45, 0.8] : [0.55, 0.9], false, band);
  }
  const islets = randInt(ISLETS[0], ISLETS[1], seed, 'islets');
  place('wilds', Math.ceil(islets / 2), [0.2, 0.3], true, 'islet');
  place('survivors', Math.floor(islets / 2), [0.2, 0.3], true, 'islet-far');

  const terrain: Terrain = { seed, height, material };

  // What each landmass holds (placeholders: a kind and a column).
  const landCols = (land: PlanLand): number[] => cols[land.id]!.filter((c) => height[c]! > 0);
  const waterBeside = (land: PlanLand, k: number): { x: number; z: number } => {
    const shore = landCols(land).filter((c) => [c - 1, c + 1, c - size, c + size].some((n) => height[n] === 0));
    const c = shore[Math.floor(rand(seed, 'shore', land.id, k) * shore.length)] ?? land.x + land.z * size;
    const n = [c - 1, c + 1, c - size, c + size].find((m) => height[m] === 0) ?? c;
    return { x: n % size, z: Math.floor(n / size) };
  };
  const onLand = (land: PlanLand, k: number): { x: number; z: number } => {
    const cs = landCols(land);
    const c = cs[Math.floor(rand(seed, 'on', land.id, k) * cs.length)]!;
    return { x: c % size, z: Math.floor(c / size) };
  };
  const nationOf: Partial<Record<Band, Holding['nation']>> = { 'red-sails': 'red-sails', 'iron-fleet': 'iron-fleet', 'grey-court': 'grey-court' };
  for (const land of lands) {
    const h = land.holds;
    if (land === lp) {
      h.push({ kind: 'fire', ...landingPlan.fire }, { kind: 'river', ...landingPlan.cove });
      for (const w of landingPlan.woods) h.push({ kind: 'woods', ...w });
      h.push(...landingPlan.finds);
      continue;
    }
    if (land === cp) {
      h.push({ kind: 'capital', x: land.x, z: land.z }, { kind: 'great-lighthouse', x: land.x, z: land.z });
      continue;
    }
    if (townLands.has(land.id)) continue;
    if (land.islet) {
      h.push({ kind: rand(seed, 'islet', land.id) < 0.5 ? 'wreck' : 'shoal', ...waterBeside(land, 0) });
      continue;
    }
    switch (land.band) {
      case 'wilds':
        h.push({ kind: 'ruins', ...onLand(land, 0) }, { kind: 'dead-beacon', ...onLand(land, 1) }, { kind: 'wreck', ...waterBeside(land, 2) }, { kind: 'woods', ...onLand(land, 3) });
        if (rand(seed, 'shoal', land.id) < 0.5) h.push({ kind: 'shoal', ...waterBeside(land, 4) });
        break;
      case 'survivors':
        h.push({ kind: 'ruins', ...onLand(land, 1) });
        break;
      case 'iron-fleet':
        h.push({ kind: 'survivor-town', ...onLand(land, 0), mood: 'wary', nation: 'iron-fleet' }, { kind: 'fort', ...onLand(land, 1), nation: 'iron-fleet' });
        break;
      default:
        h.push({ kind: 'fort', ...onLand(land, 0), nation: nationOf[land.band] });
    }
  }

  // Chapter 3's finds (./finds.ts): reefs stamped into the sea, ruins laid as blocks; the wilds' and the
  // landing's placeholders replaced by them.
  const blocks = new Map<CellKey, Block>();
  const floors = new Map<CellKey, FloorKind>(), edges = new Map<number, EdgeKind>();
  let seq = 1;
  for (const c of landingPlan.trees) blocks.set(key(c % size, height[c]!, Math.floor(c / size)), { kind: 'tree', color: 0, rot: 0, seq: seq++ });
  const timber = landingPlan.finds.find((f) => f.kind === 'good-timber')!, hut = landingPlan.finds.find((f) => f.kind === 'ruined-hut')!;
  const placed = placeFinds({
    seed, size, height, material, owner, lands, home: lp.id, next: next?.id ?? null, fire: landingPlan.fire, cove: landingPlan.cove,
    share: shareOf, timber, hut, margin: MARGIN_HOME, fireReach: SHAPED_FOR.fireReach, blocks, nextSeq: seq, lenient, crowded,
    ...(landingV >= 9 && landingPlan.bay ? { bay: landingPlan.bay, great: { x: cp.x, z: cp.z }, rocksClear: landingV >= 10 } : {}),
    ...(its.length ? { waters: its.map((t) => ({ x: t.x, z: t.z, reach: ISLES_REACH })) } : {}),
  });
  seq = placed.nextSeq;

  // Chapter 4's survivor towns, reserved before the bands (./towns.ts): their levelled ground, berths, names
  // and pieces, now that the finds are placed.
  const grown = settleTowns({ seed, size, height, material, share: shareOf, fire: landingPlan.fire, seaway: placed.seaway, blocks, floors, edges, nextSeq: seq }, reserved);
  seq = grown.nextSeq;
  // The chart fragment in the bottle shows the first survivor town.
  const firstTown = grown.towns[0];
  const bottle = placed.finds.find((f) => f.kind === 'fragment');
  if (bottle && firstTown) bottle.shows = { x: Math.round(firstTown.x), z: Math.round(firstTown.z), landmass: firstTown.landmass };
  const asHolding: Record<Find['kind'], HoldingKind> = { wreck: 'wreck', ruin: 'ruins', beacon: 'dead-beacon', timber: 'good-timber', shoal: 'shoal', fragment: 'shoal', rescue: 'wreck' };
  for (const land of lands) {
    if (land.band !== 'wilds' || land.islet) continue;
    land.holds = land.holds.filter((h) => !['wreck', 'ruins', 'dead-beacon', 'shoal'].includes(h.kind));
  }
  for (const f of placed.finds) {
    const land = lands[f.landmass]!;
    if (f.kind === 'fragment' || f.id === 'hut' || f.id === 'timber' || f.id.startsWith('islet-') || land.band !== 'wilds') continue;
    land.holds.push({ kind: asHolding[f.kind], x: f.x, z: f.z });
  }

  // Stage 5a's nations (./nations.ts, Nations): the Red Sails settled on their band's coast, their outposts' islets
  // stamped, after everything above (nothing earlier moves). `{ nations: false }` (tests) leaves them out.
  const settled = withNations
    ? settleNations({
        seed, size, height, material, owner, lands, share: shareOf,
        draw: (s, across) => {
          const isl = island(s);
          if (isl.bx1 < 0) return null;
          const dr = drawIsland(isl, across / (Math.max(isl.bx1 - isl.bx0, isl.bz1 - isl.bz0) + 1));
          return inOnePiece(dr) ? dr : null;
        },
        stamp: (dr, cx, cz, islet) => {
          const land = stamp(dr as Drawn, cx, cz, MARGIN_LAND, islet);
          if (land) settle(land);
          return land;
        },
        towns: grown.towns.map((t) => ({ x: t.x, z: t.z, landmass: t.landmass })),
        finds: placed.finds,
        home: M,
        seawayStart: placed.seaway[0]!,
        blocks,
        nextSeq: seq,
        longer: landingV >= 15,
      })
    : { nations: [], nextSeq: seq };
  seq = settled.nextSeq;
  // (World 21, landing 11) Woods on the plain islands just past the composed towns' own (from landing 13, those not made for what they are).
  const plain = isles.size ? lands.filter((l) => !isles.has(l.id)) : lands;
  for (const t of its) seq = greenLands({ seed, size, height, material, owner, lands: plain, town: { x: t.x, z: t.z, landmass: t.land.id }, blocks, nextSeq: seq });

  // Pairs near enough to bridge: the narrowest water between their land (searched within BRIDGE).
  const nearPairs = (): [number, number, number][] => {
    const near: [number, number, number][] = [];
    for (let a = 0; a < lands.length; a++) {
      for (let b = a + 1; b < lands.length; b++) {
        const A = lands[a]!, B = lands[b]!;
        if (A.box[0] - BRIDGE > B.box[2] || B.box[0] - BRIDGE > A.box[2] || A.box[1] - BRIDGE > B.box[3] || B.box[1] - BRIDGE > A.box[3]) continue;
        const g = gapBetween(landCols(A), landCols(B), size, BRIDGE);
        if (g <= BRIDGE) near.push([a, b, g]);
      }
    }
    return near;
  };

  // The home landmass's woods and the old empire's ruins are the only pieces at the start.
  const world: World = { version: 1, seed, terrainGen: 2, nextSeq: seq, blocks, floors, edges };
  setMapSize(size);
  const plan: WorldPlan = {
    size,
    landing: { land: lp.id, x: lp.x, z: lp.z, fire: landingPlan.fire, cove: landingPlan.cove, stream: landingPlan.stream, finds: landingPlan.finds, ...(landingPlan.wreck ? { wreck: landingPlan.wreck } : {}), ...(landingPlan.bay ? { bay: landingPlan.bay } : {}) },
    capital: { land: cp.id, x: cp.x, z: cp.z },
    lands,
    near: landingV >= 12 ? [] : nearPairs(),
    finds: placed.finds,
    seaway: placed.seaway,
    towns: grown.towns,
    nations: settled.nations,
    lighthouses: [],
    wonders: [],
  };
  // The chain of lighthouses (./lighthouses.ts, Lighthouses), last of all: number 1 is the beacon above, 6 the
  // Red Sails' fort; the rest and the Great one are appended to the finds as dead beacons.
  plan.lighthouses = placeLighthouses(seed, plan, height, owner);
  plan.finds = [
    ...placed.finds,
    ...plan.lighthouses
      .filter((l) => l.kind !== 'fort' && l.id !== 'beacon')
      .map((l): Find => ({ id: l.id, kind: 'beacon', x: l.x, z: l.z, landmass: l.landmass })),
  ];
  // (World 22) The small lights' islands, once every other thing of the near sea is where it is.
  if (landingV >= 12) {
    world.nextSeq = composeLights({ plan, height, material, owner, blocks, floors, edges, nextSeq: seq, margin: MARGIN_LAND, river: MAT_RIVER });
    for (const list of cols) list.length = 0;
    owner.forEach((id, c) => id >= 0 && cols[id]?.push(c));
    plan.near = nearPairs();
  }
  // (World 23) What grows and stands on the ordinary islands, after everything: clear of whatever is found, lit or held
  // there. One that gave way to a light's island is no longer what it was made.
  if (isles.size) {
    const kept = keptClear(plan, blocks, size);
    for (const [id, i] of isles) {
      const land = lands[id];
      if (!land) continue;
      if (land.box.join() !== i.box) {
        delete land.isle;
        continue;
      }
      const at = laidAt(i.isle, i.x, i.z);
      if (at.stop && !kept[at.stop.x + at.stop.z * size]) land.stop = at.stop;
      world.nextSeq = layIsle(at, { size, height, blocks, floors, edges, nextSeq: world.nextSeq }, (x, z) => !kept[x + z * size]);
    }
  }
  return { world, terrain, plan };
}

/** (World 23) The columns (1) the islands' own things keep off: round every find, light and nation's place, and beside every piece there is. */
function keptClear(plan: WorldPlan, blocks: ReadonlyMap<CellKey, Block>, size: number): Uint8Array {
  const out = new Uint8Array(size * size);
  const round = (x: number, z: number, r: number): void => {
    for (let b = Math.floor(z - r); b <= z + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) if (a >= 0 && b >= 0 && a < size && b < size && Math.hypot(a - x, b - z) <= r) out[a + b * size] = 1;
  };
  for (const c of blocks.keys()) round(keyX(c), keyZ(c), 1.5);
  for (const f of plan.finds) round(f.x, f.z, f.kind === 'ruin' ? 5 : 2.5);
  for (const l of plan.lighthouses) round(l.x, l.z, 7);
  /** Every point a nation's plan says (its fort, guns, landing, piers). */
  const points = (v: unknown): void => {
    if (!v || typeof v !== 'object') return;
    const p = v as { x?: unknown; z?: unknown };
    if (typeof p.x === 'number' && typeof p.z === 'number') round(p.x, p.z, 3);
    for (const e of Object.values(v)) points(e);
  };
  points(plan.nations);
  return out;
}

/** The drawn island's land is one piece (an archipelago would leave the home landmass in bits). */
function inOnePiece(dr: Drawn): boolean {
  const seen = new Uint8Array(dr.w * dr.d);
  const start = dr.height.findIndex((h) => h > 0);
  if (start < 0) return false;
  const stack = [start];
  seen[start] = 1;
  let n = 0;
  while (stack.length) {
    const c = stack.pop()!;
    n++;
    const x = c % dr.w;
    for (const m of [x > 0 ? c - 1 : -1, x < dr.w - 1 ? c + 1 : -1, c - dr.w, c + dr.w]) {
      if (m < 0 || m >= seen.length || seen[m] || dr.height[m] === 0) continue;
      seen[m] = 1;
      stack.push(m);
    }
  }
  return n >= dr.area * 0.97;
}

/**
 * The narrowest water between two sets of land columns (Chebyshev, columns of water between), or
 * more than `upTo` when they are further apart than that.
 */
function gapBetween(a: number[], b: number[], size: number, upTo: number): number {
  if (a.length > b.length) [a, b] = [b, a];
  const inA = new Set(a), inB = new Set(b);
  let best = upTo + 1;
  // Only a's shore columns can be nearest; look round each within the best gap found so far.
  for (const c of a) {
    if (inA.has(c - 1) && inA.has(c + 1) && inA.has(c - size) && inA.has(c + size)) continue;
    const x = c % size, z = (c - x) / size;
    for (let r = 1; r <= best; r++) {
      let hit = false;
      for (let dz = -r; dz <= r && !hit; dz++) {
        const ring = Math.abs(dz) === r;
        for (let dx = -r; dx <= r; dx += ring ? 1 : 2 * r) {
          const xx = x + dx, zz = z + dz;
          if (xx >= 0 && zz >= 0 && xx < size && zz < size && inB.has(xx + zz * size)) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        best = Math.min(best, r - 1);
        break;
      }
    }
  }
  return best;
}

interface Landing {
  fire: { x: number; z: number };
  cove: { x: number; z: number };
  wreck?: { x: number; z: number; yaw: number; tide?: { x: number; z: number }[] };
  bay?: NonNullable<WorldPlan['landing']['bay']>;
  woods: { x: number; z: number }[];
  finds: Holding[];
  stream: number[];
  trees: number[];
}

/**
 * The home landmass's cove (an inlet cut into its outer shore, toward the near corner, deep enough that
 * the fire at its head is within the tether of every column of the land), the fire beside the cove's
 * head, the stream running on inland from it, the woods (one on the shore, others inland, a few trees
 * at the clearing's edge to cut) and the first hour's finds in the misted part. Null if this island
 * cannot be shaped so (the caller tries another).
 */
function shapeLanding(seed: number, land: PlanLand, height: Uint8Array, material: Uint8Array, owner: Int32Array, size: number, v: Shape = 1): Landing | null {
  const { fireReach, tether, smallReach } = SHAPED_FOR;
  const own = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && owner[x + z * size] === land.id && height[x + z * size]! > 0;
  const [bx0, bz0, bx1, bz1] = land.box;
  const landCols = (): number[] => {
    const out: number[] = [];
    for (let z = bz0; z < bz1; z++) for (let x = bx0; x < bx1; x++) if (own(x, z)) out.push(x + z * size);
    return out;
  };
  const all = landCols();
  const farthest = (x: number, z: number): number => {
    let f = 0;
    for (const c of all) f = Math.max(f, (c % size - x) ** 2 + (Math.floor(c / size) - z) ** 2);
    return Math.sqrt(f);
  };
  // The outer shore, facing the near corner or either side of it: the last land along a line from the
  // middle. Deep enough that a town can grow from the fire across the whole landmass, and no deeper:
  // of the ways in, the one that needs the shallowest cove (the nearer the corner, the better).
  const limit = tether + smallReach - 3;
  const turn0 = randRange(-0.15, 0.15, seed, 'cove-a');
  let out = { x: 0, z: 0 }, S = { x: 0, z: 0 }, depth = -1, shore = -1;
  for (const off of [0, -0.25, 0.25, -0.5, 0.5, -0.75, 0.75, -1, 1]) {
    const a = (5 * Math.PI) / 4 + turn0 + off;
    const o = { x: Math.cos(a), z: Math.sin(a) };
    let sh = -1;
    for (let t = 0; t < 60; t += 0.5) if (own(Math.round(land.x + o.x * t), Math.round(land.z + o.z * t))) sh = t;
    if (sh < 14) continue;
    const s = { x: land.x + o.x * sh, z: land.z + o.z * sh };
    for (let d = 8; d <= Math.min(depth < 0 ? 24 : depth - 3, sh - 8); d++) {
      if (farthest(s.x - o.x * d, s.z - o.z * d) <= limit - 1) {
        [out, S, depth, shore] = [o, s, d, sh];
        break;
      }
    }
  }
  if (depth < 0 || shore < 0) return null;
  const head = { x: S.x - out.x * depth, z: S.z - out.z * depth };
  // The cove: five columns wide at its mouth, three at its round head.
  const wet = (c: number, mat: number): void => {
    height[c] = 0;
    material[c] = mat;
  };
  const coveCols: number[] = [];
  for (let z = bz0 - 3; z < bz1 + 3; z++) {
    for (let x = bx0 - 3; x < bx1 + 3; x++) {
      if (!own(x, z)) continue;
      const rx = x - S.x, rz = z - S.z;
      const along = -(rx * out.x + rz * out.z), across = Math.abs(rx * out.z - rz * out.x);
      const inCove = (along >= -3 && along <= depth && across <= 2.5 - (1.1 * Math.max(0, along)) / depth) || Math.hypot(x - head.x, z - head.z) <= 1.5;
      if (inCove) coveCols.push(x + z * size);
    }
  }
  for (const c of coveCols) wet(c, MAT.water);
  // The stream: from the cove's head on inland, wandering a little, one column wide, 12 to 18 long.
  const stream: number[] = [];
  let px = head.x, pz = head.z, hx = -out.x, hz = -out.z;
  let cx = Math.round(px), cz = Math.round(pz);
  const want = randInt(12, 18, seed, 'stream');
  for (let i = 0; stream.length < want && i < 40; i++) {
    const turn = randRange(-0.35, 0.35, seed, 'bend', i);
    const nx = hx * Math.cos(turn) - hz * Math.sin(turn), nz = hx * Math.sin(turn) + hz * Math.cos(turn);
    // Keep heading inland: lean back toward the cove's line.
    [hx, hz] = [(nx + -out.x * 0.5) / 1.5, (nz + -out.z * 0.5) / 1.5];
    const l = Math.hypot(hx, hz);
    [hx, hz] = [hx / l, hz / l];
    px += hx;
    pz += hz;
    let stop = false;
    while (!stop && (cx !== Math.round(px) || cz !== Math.round(pz))) {
      if (Math.abs(Math.round(px) - cx) >= Math.abs(Math.round(pz) - cz)) cx += Math.sign(Math.round(px) - cx);
      else cz += Math.sign(Math.round(pz) - cz);
      const c = cx + cz * size;
      if (stream.includes(c) || coveCols.includes(c)) continue;
      // Never through to the sea on the far side: stop where land would no longer surround it.
      let shoreNear = false;
      for (let dz = -3; dz <= 3 && !shoreNear; dz++) for (let dx = -3; dx <= 3; dx++) if (!own(cx + dx, cz + dz) && !stream.includes(cx + dx + (cz + dz) * size) && !coveCols.includes(cx + dx + (cz + dz) * size)) shoreNear = true;
      if (!own(cx, cz) || shoreNear) stop = true;
      else stream.push(c);
    }
    if (stop) break;
  }
  if (stream.length < 6) return null;
  for (const c of stream) wet(c, MAT_RIVER);
  // Sand where land meets the new water at the lowest level.
  for (let z = bz0; z < bz1; z++) {
    for (let x = bx0; x < bx1; x++) {
      const c = x + z * size;
      if (!own(x, z) || height[c] !== 1) continue;
      if ([c - 1, c + 1, c - size, c + size].some((n) => height[n] === 0)) material[c] = MAT.sand;
    }
  }
  // The fire: on grass beside the cove's head, with land all round it.
  const dry = (x: number, z: number): boolean => {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!own(x + dx, z + dz)) return false;
    return true;
  };
  const grass = (x: number, z: number): boolean => own(x, z) && material[x + z * size] === MAT.grass;
  let fire: { x: number; z: number } | null = null;
  let best = Infinity;
  const camps: { x: number; z: number; d: number }[] = [];
  let wreck: Landing['wreck'];
  for (let z = Math.floor(head.z) - 6; z <= head.z + 6; z++) {
    for (let x = Math.floor(head.x) - 6; x <= head.x + 6; x++) {
      if (!grass(x, z) || !dry(x, z)) continue;
      const d = Math.hypot(x - head.x, z - head.z);
      if (d >= 2.5) camps.push({ x, z, d });
      if (d >= 2.5 && d < best) [best, fire] = [d, { x, z }];
    }
  }
  if (!fire) return null;
  /** (Platform 06.) Landing 3's strand: its sand columns (no tree is planted on them). */
  let strand: Set<number> | null = null;
  if (v >= 3) {
    // (Platform 06.) As landing 2, but the strand lies at the water's level: of the beds the shore offers
    // the cheapest that has the water beside the hull, no bank over it, and room for six crates on its sand.
    fire = null;
    camps.sort((a, b) => a.d - b.d);
    for (const c of camps) {
      if (!campGround(c, height, size)) continue;
      const laid = layStrand3(c, head, height, material, own, size);
      if (!laid) continue;
      fire = { x: c.x, z: c.z };
      wreck = { ...laid.bed, tide: laid.tide };
      strand = laid.strand;
      break;
    }
    if (!fire) return null;
  } else if (v >= 2) {
    // (Home 04.) The nearest of those places that is a sound camp: level ground, room for a roof beside it,
    // and a strand for the wreck. The first is the old choice, so a landing that was sound stays where it was.
    fire = null;
    camps.sort((a, b) => a.d - b.d);
    for (const c of camps) {
      if (!campGround(c, height, size)) continue;
      const laid = layStrand(c, head, height, material, own, size);
      if (!laid) continue;
      if (campGround(c, height, size)) {
        fire = { x: c.x, z: c.z };
        wreck = laid.bed;
        break;
      }
      for (const [i, h, m] of laid.was) [height[i], material[i]] = [h, m];
    }
    if (!fire) return null;
  }
  const F = fire;
  const dist = (x: number, z: number): number => Math.hypot(x - F.x, z - F.z);
  const left = landCols();
  // Every column of the land is within the tether's reach of the fire; the fire lights only a small
  // part of it (the cove and its clearing).
  if (farthest(F.x, F.z) > limit) return null;
  const lit = left.filter((c) => dist(c % size, Math.floor(c / size)) <= fireReach).length;
  if (lit > left.length * 0.15 || lit < 120) return null;

  // The first hour's finds, in the misted part and within the tether: good timber nearer, the ruined
  // hut further and elsewhere.
  const misted = left.filter((c) => {
    const x = c % size, z = Math.floor(c / size);
    return grass(x, z) && dry(x, z);
  });
  const pick = (tag: string, lo: number, hi: number, apart: { x: number; z: number }[]): { x: number; z: number } | null => {
    const cands = misted.filter((c) => {
      const x = c % size, z = Math.floor(c / size), d = dist(x, z);
      return d >= lo && d <= hi && apart.every((p) => Math.hypot(x - p.x, z - p.z) >= 14);
    });
    if (cands.length === 0) return null;
    const c = cands[Math.floor(rand(seed, tag) * cands.length)]!;
    return { x: c % size, z: Math.floor(c / size) };
  };
  const timber = pick('timber', fireReach + 6, fireReach + 16, []);
  const hut = timber && pick('hut', fireReach + 14, tether - 8, [timber]);
  if (!timber || !hut) return null;

  // Trees: never on the stream, the fire or the hut's column; a dense stand at the timber; woods on the
  // shore and inland, away from the clearing; and a few at the clearing's edge to cut.
  const trees: number[] = [];
  const taken = new Set<number>([hut.x + hut.z * size]);
  const plant = (x: number, z: number): boolean => {
    const c = x + z * size;
    if (!own(x, z) || taken.has(c) || dist(x, z) < 3 || strand?.has(c)) return false;
    taken.add(c);
    trees.push(c);
    return true;
  };
  const clump = (cx: number, cz: number, r: number, n: number, tag: string, keepOut: number): void => {
    for (let i = 0, made = 0; made < n && i < n * 30; i++) {
      const x = cx + randInt(-r, r, seed, tag, 'x', i), z = cz + randInt(-r, r, seed, tag, 'z', i);
      if (Math.hypot(x - cx, z - cz) > r + 0.5 || dist(x, z) < keepOut) continue;
      if (plant(x, z)) made++;
    }
  };
  clump(timber.x, timber.z, 2, 9, 'timber', fireReach + 1);
  const woods: { x: number; z: number }[] = [];
  const shoreCols = misted.filter((c) => [c - 2, c + 2, c - 2 * size, c + 2 * size].some((n) => height[n] === 0 && material[n] !== MAT_RIVER));
  const spots: [string, number[], number, number][] = [
    ['shore-woods', shoreCols, fireReach + 4, tether],
    ['inland-woods', misted, fireReach + 10, tether],
    ['far-woods', misted, fireReach + 20, tether + 5],
  ];
  for (const [tag, from, lo, hi] of spots) {
    const cands = from.filter((c) => {
      const x = c % size, z = Math.floor(c / size), d = dist(x, z);
      return d >= lo && d <= hi && [timber, hut, ...woods].every((p) => Math.hypot(x - p.x, z - p.z) >= 10);
    });
    if (cands.length === 0) continue;
    const c = cands[Math.floor(rand(seed, tag) * cands.length)]!;
    const w = { x: c % size, z: Math.floor(c / size) };
    woods.push(w);
    clump(w.x, w.z, 4, randInt(12, 18, seed, tag, 'n'), tag, fireReach + 2);
  }
  if (woods.length < 2) return null;
  // A few at the clearing's edge.
  const rim = left.filter((c) => {
    const d = dist(c % size, Math.floor(c / size));
    return d >= fireReach - 2 && d <= fireReach;
  });
  for (let i = 0, made = 0; made < 4 && i < 60 && rim.length; i++) {
    const c = rim[Math.floor(rand(seed, 'rim', i) * rim.length)]!;
    if (plant(c % size, Math.floor(c / size))) made++;
  }
  return {
    fire: F,
    cove: { x: Math.round(head.x), z: Math.round(head.z) },
    ...(wreck ? { wreck } : {}),
    woods,
    finds: [
      { kind: 'good-timber', ...timber },
      { kind: 'ruined-hut', ...hut },
    ],
    stream,
    trees,
  };
}

/**
 * (World 12) The landing on a harbour home (./harbour.ts, stamped `lx`, `lz` from its own grid): the fire on the flat
 * ground behind the bay's back shore where the island wants it (or the nearest sound camp to it), the wreck on the
 * bay's sandy shore below it with its six crates (Platform 06's strand, `layStrand3`), the cove the bay's water off that shore,
 * the stream the island's own; the first hour's finds in the misted part, woods and trees about the island but never
 * on the bay's shore or the flat ground between the fire and the bay (where the town, the docks and the shipyard
 * go). Null if it cannot be shaped so (the caller draws another).
 */
function shapeHarbour(seed: number, land: PlanLand, hb: Harbour, lx: number, lz: number, height: Uint8Array, material: Uint8Array, owner: Int32Array, size: number): Landing | null {
  const { tether, smallReach } = SHAPED_FOR;
  const own = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && owner[x + z * size] === land.id && height[x + z * size]! > 0;
  const [bx0, bz0, bx1, bz1] = land.box;
  const all: number[] = [];
  for (let z = bz0; z < bz1; z++) for (let x = bx0; x < bx1; x++) if (own(x, z)) all.push(x + z * size);
  const want = { x: hb.camp.x + lx, z: hb.camp.z + lz }, cove = { x: hb.cove.x + lx, z: hb.cove.z + lz };
  const bay = { x: hb.bay.x + lx, z: hb.bay.z + lz };
  if (height[cove.x + cove.z * size] !== 0) return null;
  const dry = (x: number, z: number): boolean => {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (!own(x + dx, z + dz)) return false;
    return true;
  };
  const grass = (x: number, z: number): boolean => own(x, z) && material[x + z * size] === MAT.grass;
  // The fire: the nearest sound camp to where the island wants it, with a strand for the wreck below it.
  const camps: { x: number; z: number; d: number }[] = [];
  for (let z = want.z - 5; z <= want.z + 5; z++)
    for (let x = want.x - 5; x <= want.x + 5; x++) if (grass(x, z) && dry(x, z)) camps.push({ x, z, d: Math.hypot(x - want.x, z - want.z) });
  camps.sort((a, b) => a.d - b.d);
  let fire: { x: number; z: number } | null = null;
  let wreck: Landing['wreck'];
  let strand: Set<number> | null = null;
  for (const c of camps) {
    if (!campGround(c, height, size)) continue;
    const laid = layStrand3(c, cove, height, material, own, size);
    if (!laid) continue;
    fire = { x: c.x, z: c.z };
    wreck = { ...laid.bed, tide: laid.tide };
    strand = laid.strand;
    break;
  }
  if (!fire || !wreck) return null;
  const F = fire;
  const dist = (x: number, z: number): number => Math.hypot(x - F.x, z - F.z);
  // A town can grow from the fire across the whole island.
  for (const c of all) if (dist(c % size, Math.floor(c / size)) > tether + smallReach - 3) return null;
  /** By the bay: its water and its shore, and the flat ground between it and the fire, are kept for the town. */
  const byBay = (x: number, z: number): boolean => Math.hypot(x - bay.x, z - bay.z) <= hb.size.width + 6 || dist(x, z) < 13;
  const misted = all.filter((c) => {
    const x = c % size, z = Math.floor(c / size);
    return grass(x, z) && dry(x, z);
  });
  const pick = (tag: string, lo: number, hi: number, apart: { x: number; z: number }[]): { x: number; z: number } | null => {
    const cands = misted.filter((c) => {
      const x = c % size, z = Math.floor(c / size), d = dist(x, z);
      return d >= lo && d <= hi && !byBay(x, z) && apart.every((p) => Math.hypot(x - p.x, z - p.z) >= 14);
    });
    if (cands.length === 0) return null;
    const c = cands[Math.floor(rand(seed, tag) * cands.length)]!;
    return { x: c % size, z: Math.floor(c / size) };
  };
  // (The first fire lights 20 round it now, src/empire/lights/home/tuning.ts FIRE_START_REACH: the finds lie past it.)
  const timber = pick('timber', 23, 33, []);
  const hut = timber && pick('hut', 28, tether - 2, [timber]);
  if (!timber || !hut) return null;
  const trees: number[] = [];
  const taken = new Set<number>([hut.x + hut.z * size]);
  const plant = (x: number, z: number): boolean => {
    const c = x + z * size;
    if (!own(x, z) || taken.has(c) || dist(x, z) < 3 || strand?.has(c) || material[c] === MAT.sand || material[c] === MAT.rock) return false;
    taken.add(c);
    trees.push(c);
    return true;
  };
  const clump = (cx: number, cz: number, r: number, n: number, tag: string): void => {
    for (let i = 0, made = 0; made < n && i < n * 30; i++) {
      const x = cx + randInt(-r, r, seed, tag, 'x', i), z = cz + randInt(-r, r, seed, tag, 'z', i);
      if (Math.hypot(x - cx, z - cz) > r + 0.5 || byBay(x, z)) continue;
      if (plant(x, z)) made++;
    }
  };
  clump(timber.x, timber.z, 2, 9, 'timber');
  const woods: { x: number; z: number }[] = [];
  const shoreCols = misted.filter((c) => [c - 2, c + 2, c - 2 * size, c + 2 * size].some((n) => height[n] === 0 && material[n] !== MAT_RIVER));
  const spots: [string, number[], number, number][] = [
    ['shore-woods', shoreCols, 16, tether],
    ['inland-woods', misted, 20, tether],
    ['far-woods', misted, 30, tether + 5],
    ['arm-woods', misted, 16, tether + 5],
    ['horn-woods', misted, 22, tether + 5],
    ['back-woods', misted, 26, tether + 5],
  ];
  for (const [tag, from, lo, hi] of spots) {
    const cands = from.filter((c) => {
      const x = c % size, z = Math.floor(c / size), d = dist(x, z);
      return d >= lo && d <= hi && !byBay(x, z) && [timber, hut, ...woods].every((p) => Math.hypot(x - p.x, z - p.z) >= 12);
    });
    if (cands.length === 0) continue;
    const c = cands[Math.floor(rand(seed, tag) * cands.length)]!;
    const w = { x: c % size, z: Math.floor(c / size) };
    woods.push(w);
    clump(w.x, w.z, 4, randInt(14, 20, seed, tag, 'n'), tag);
  }
  if (woods.length < 2) return null;
  // Lone trees over the misted part, thinner toward the town.
  const far = all.filter((c) => {
    const x = c % size, z = Math.floor(c / size);
    return dist(x, z) >= 17 && !byBay(x, z) && material[c] === MAT.grass;
  });
  for (let i = 0, made = 0; made < 80 && i < 400 && far.length; i++) {
    const c = far[Math.floor(rand(seed, 'lone', i) * far.length)]!;
    if (plant(c % size, Math.floor(c / size))) made++;
  }
  // A few at the clearing's edge, inland of the fire (her first timber).
  const rim = all.filter((c) => {
    const x = c % size, z = Math.floor(c / size), d = dist(x, z);
    return d >= 8 && d <= 11 && material[c] === MAT.grass && Math.hypot(x - bay.x, z - bay.z) > Math.hypot(F.x - bay.x, F.z - bay.z) + 2;
  });
  for (let i = 0, made = 0; made < 4 && i < 60 && rim.length; i++) {
    const c = rim[Math.floor(rand(seed, 'rim', i) * rim.length)]!;
    if (plant(c % size, Math.floor(c / size))) made++;
  }
  return {
    fire: F,
    cove,
    wreck,
    bay: { x: bay.x, z: bay.z, across: Math.round(hb.size.width * 10) / 10, deep: Math.round(hb.size.depth * 10) / 10, out: { ...hb.out } },
    woods,
    finds: [
      { kind: 'good-timber', ...timber },
      { kind: 'ruined-hut', ...hut },
    ],
    stream: hb.stream.map((k) => (k % hb.w) + lx + (Math.floor(k / hb.w) + lz) * size),
    trees,
  };
}

/**
 * A sound camp (Home 04): the ground about the fire is level (its eight neighbours at its height), a level
 * patch of 3 by 3 lies within three columns of it, and a level column with level ground on its four sides
 * lies two or three columns off (the first roof's square: src/ui/lights/guide/spot.ts).
 */
function campGround(f: { x: number; z: number }, height: Uint8Array, size: number): boolean {
  const h = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 0 : height[x + z * size]!);
  const fh = h(f.x, f.z);
  if (fh <= 0) return false;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (h(f.x + dx, f.z + dz) !== fh) return false;
  let patch = false, roof = false;
  for (let dz = -3; dz <= 3; dz++) {
    for (let dx = -3; dx <= 3; dx++) {
      const x = f.x + dx, z = f.z + dz;
      if (h(x, z) !== fh) continue;
      const d = Math.hypot(dx, dz);
      if (d >= 1.9 && d <= 3.2 && h(x + 1, z) === fh && h(x - 1, z) === fh && h(x, z + 1) === fh && h(x, z - 1) === fh) roof = true;
      if (Math.max(Math.abs(dx), Math.abs(dz)) < 2) continue;
      let ok = true;
      for (let az = -1; az <= 1 && ok; az++) for (let ax = -1; ax <= 1 && ok; ax++) if (h(x + ax, z + az) !== fh) ok = false;
      if (ok) patch = true;
    }
  }
  return patch && roof;
}

/** The wreck's hull as the town lays it (src/life/lights/beach.ts: HULL_HALF, HULL_BEAM, LIT). */
const STRAND = { half: 1.6, beam: 0.62, lit: 8.6 } as const;

/**
 * The strand (Home 04): a bed of sand at the lowest level beside the cove's water for the wreck, three to
 * six columns from the fire and inside its light, no stream within a column and a half of it, no water
 * between it and the fire, and nothing of the fire's own ground touched. Of the beds the shore offers, the
 * one that changes least. Lays it (heights to 1, sand) and answers the bed (the hull's middle and heading)
 * and what it changed, as [column, the height before, the material before]; null where the shore offers none.
 */
function layStrand(f: { x: number; z: number }, cove: { x: number; z: number }, height: Uint8Array, material: Uint8Array, own: (x: number, z: number) => boolean, size: number): { bed: { x: number; z: number; yaw: number }; was: [number, number, number][] } | null {
  const fx = f.x + 0.5, fz = f.z + 0.5;
  const at = (x: number, z: number): number => Math.floor(x) + Math.floor(z) * size;
  const inside = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size;
  let bestCols: number[] | null = null, bs = Infinity;
  let bed = { x: 0, z: 0, yaw: 0 };
  const R = 9;
  for (let z = f.z - R; z <= f.z + R; z++) {
    for (let x = f.x - R; x <= f.x + R; x++) {
      if (!own(x, z) || height[x + z * size]! > 2) continue;
      for (const [ox, oz] of [[0.5, 0.5], [0, 0.5], [0.5, 0]] as const) {
        const cx = x + ox, cz = z + oz;
        const d = Math.hypot(cx - fx, cz - fz);
        if (d < 3.6 || d > 7.4) continue;
        yaws: for (let k = 0; k < 16; k++) {
          const yaw = (k / 16) * Math.PI * 2;
          const dx = Math.sin(yaw), dz = Math.cos(yaw), rx = dz, rz = -dx;
          for (const a of [-STRAND.half, STRAND.half]) if (Math.hypot(cx + dx * a - fx, cz + dz * a - fz) > STRAND.lit) continue yaws;
          const cols = new Set<number>();
          let water = 0, stern = 0, bow = 0, bank = 0;
          for (let a = -STRAND.half - 1.4; a <= STRAND.half + 1.4 + 1e-6; a += 0.2) {
            for (let c = -STRAND.beam - 1.4; c <= STRAND.beam + 1.4 + 1e-6; c += 0.2) {
              const px = cx + dx * a + rx * c, pz = cz + dz * a + rz * c;
              if (!inside(px, pz)) continue yaws;
              const i = at(px, pz), h = height[i]!;
              const la = Math.abs(a) - STRAND.half, lc = Math.abs(c) - STRAND.beam;
              if (h === 0 && material[i] === MAT_RIVER) continue yaws;
              if (la <= 0.7 && lc <= 0.7) {
                // The bed and the sand about it.
                if (h === 0) {
                  if (la <= 0.05 && lc <= 0.05) continue yaws;
                  continue;
                }
                if (h > 2 || !own(Math.floor(px), Math.floor(pz))) continue yaws;
                if (Math.abs(Math.floor(px) - f.x) <= 1 && Math.abs(Math.floor(pz) - f.z) <= 1) continue yaws;
                cols.add(i);
              } else if (la <= 1.2 && lc <= 1.2) {
                if (h === 0) {
                  water++;
                  if (a < -0.5) stern++;
                  if (a > 0.5) bow++;
                } else if (h >= 2) bank++;
              }
            }
          }
          if (water < 6) continue;
          // The cargo is carried up to the fire: no water on the way.
          let steps = 0, was = 1;
          for (let j = 1; j < 12; j++) {
            const t = j / 12, h = height[at(cx + (fx - cx) * t, cz + (fz - cz) * t)]!;
            if (h === 0) continue yaws;
            if (h !== was) steps++;
            was = h;
          }
          let change = 0;
          for (const i of cols) if (height[i] !== 1 || material[i] !== MAT.sand) change++;
          // On the cove's side of the fire (the town grows on the other: a strand there would cut its ground).
          const cl = Math.hypot(cove.x - fx, cove.z - fz) || 1;
          const toCove = ((cx - fx) * (cove.x - fx) + (cz - fz) * (cove.z - fz)) / cl;
          const s = 0.5 * change + 0.01 * bank + 0.45 * Math.abs(d - 5) + 0.25 * Math.hypot(cx - cove.x, cz - cove.z) + (toCove < 1 ? 3 + 0.5 * (1 - toCove) : 0) + (bow > stern ? 1.2 : 0) + 0.8 * steps;
          if (s < bs) [bs, bestCols, bed] = [s, [...cols], { x: cx, z: cz, yaw }];
        }
      }
    }
  }
  if (!bestCols) return null;
  const laid: [number, number, number][] = [];
  for (const i of bestCols) {
    if (height[i] === 1 && material[i] === MAT.sand) continue;
    laid.push([i, height[i]!, material[i]!]);
    height[i] = 1;
    material[i] = MAT.sand;
  }
  return { bed, was: laid };
}

/** (Platform 06.) A strand's crates: how many, how far from the hull's middle at most, how far apart at least. */
const TIDE = { n: 6, reach: 6, apart: 0.62 } as const;

/**
 * Landing 3's strand (Platform 06), for a camp that is sound: the beds `layStrand` would weigh, but only those
 * where the hull lies at the water's level (open water, never the stream, within a column and a bit of the hull,
 * and nothing higher than a level within that), its apron laid to sand at the lowest level with the bed, and six
 * crates' places on the strand's sand. Tried cheapest first, each laid and undone until one leaves the camp
 * sound and has room for the six. Answers the bed, the crates (`tide`) and the strand's sand columns; or null
 * (and the terrain as it was) where none will do.
 */
function layStrand3(f: { x: number; z: number }, cove: { x: number; z: number }, height: Uint8Array, material: Uint8Array, own: (x: number, z: number) => boolean, size: number): { bed: { x: number; z: number; yaw: number }; tide: { x: number; z: number }[]; strand: Set<number> } | null {
  const fx = f.x + 0.5, fz = f.z + 0.5;
  const at = (x: number, z: number): number => Math.floor(x) + Math.floor(z) * size;
  const inside = (x: number, z: number): boolean => x >= 1 && z >= 1 && x < size - 1 && z < size - 1;
  const fireGround = (x: number, z: number): boolean => Math.abs(Math.floor(x) - f.x) <= 1 && Math.abs(Math.floor(z) - f.z) <= 1;
  const beds: { s: number; bed: { x: number; z: number; yaw: number }; cols: number[] }[] = [];
  const R = 9, APRON = 1.3;
  for (let z = f.z - R; z <= f.z + R; z++) {
    for (let x = f.x - R; x <= f.x + R; x++) {
      if (!own(x, z) || height[x + z * size]! > 2) continue;
      for (const [ox, oz] of [[0.5, 0.5], [0, 0.5], [0.5, 0]] as const) {
        const cx = x + ox, cz = z + oz;
        const d = Math.hypot(cx - fx, cz - fz);
        if (d < 3.6 || d > 7.4) continue;
        yaws: for (let k = 0; k < 16; k++) {
          const yaw = (k / 16) * Math.PI * 2;
          const dx = Math.sin(yaw), dz = Math.cos(yaw), rx = dz, rz = -dx;
          for (const a of [-STRAND.half, STRAND.half]) if (Math.hypot(cx + dx * a - fx, cz + dz * a - fz) > STRAND.lit) continue yaws;
          let water = 0, stern = 0, bow = 0;
          for (let a = -STRAND.half - APRON; a <= STRAND.half + APRON + 1e-6; a += 0.2) {
            for (let c = -STRAND.beam - APRON; c <= STRAND.beam + APRON + 1e-6; c += 0.2) {
              const px = cx + dx * a + rx * c, pz = cz + dz * a + rz * c;
              if (!inside(px, pz)) continue yaws;
              const i = at(px, pz), h = height[i]!;
              if (h === 0 && material[i] === MAT_RIVER) continue yaws;
              const la = Math.abs(a) - STRAND.half, lc = Math.abs(c) - STRAND.beam;
              if (h === 0) {
                // Never afloat: the hull's own bed is dry.
                if (la <= 0.05 && lc <= 0.05) continue yaws;
                water++;
                if (a < -0.5) stern++;
                if (a > 0.5) bow++;
                continue;
              }
              // The bed and its apron, laid to the lowest level: never a bank higher than a level, never
              // another landmass's, never the fire's own ground.
              if (h > 2 || !own(Math.floor(px), Math.floor(pz)) || fireGround(px, pz)) continue yaws;
            }
          }
          if (water < 8 || stern < 3) continue;
          // The cargo is carried up to the fire: no water on the way.
          let steps = 0, was = 1;
          for (let j = 1; j < 12; j++) {
            const t = j / 12, h = height[at(cx + (fx - cx) * t, cz + (fz - cz) * t)]!;
            if (h === 0) continue yaws;
            if (h !== was) steps++;
            was = h;
          }
          // (Its columns are gathered only now: most beds are refused above.)
          const cols = new Set<number>();
          for (let a = -STRAND.half - APRON; a <= STRAND.half + APRON + 1e-6; a += 0.2) for (let c = -STRAND.beam - APRON; c <= STRAND.beam + APRON + 1e-6; c += 0.2) {
            const i = at(cx + dx * a + rx * c, cz + dz * a + rz * c);
            if (height[i]! > 0) cols.add(i);
          }
          let change = 0;
          for (const i of cols) if (height[i] !== 1 || material[i] !== MAT.sand) change++;
          const cl = Math.hypot(cove.x - fx, cove.z - fz) || 1;
          const toCove = ((cx - fx) * (cove.x - fx) + (cz - fz) * (cove.z - fz)) / cl;
          const s = 0.5 * change + 0.45 * Math.abs(d - 5) + 0.25 * Math.hypot(cx - cove.x, cz - cove.z) + (toCove < 1 ? 3 + 0.5 * (1 - toCove) : 0) + (bow > stern ? 1.2 : 0) + 0.8 * steps;
          beds.push({ s, bed: { x: cx, z: cz, yaw }, cols: [...cols] });
        }
      }
    }
  }
  beds.sort((a, b) => a.s - b.s);
  for (const b of beds.slice(0, 80)) {
    const was: [number, number, number][] = [];
    for (const i of b.cols) {
      if (height[i] === 1 && material[i] === MAT.sand) continue;
      was.push([i, height[i]!, material[i]!]);
      height[i] = 1;
      material[i] = MAT.sand;
    }
    const tide = campGround(f, height, size) ? tideOf(b.bed, f, height, material, own, size) : null;
    if (tide) return { bed: b.bed, tide: tide.places, strand: tide.strand };
    for (const [i, h, m] of was) [height[i], material[i]] = [h, m];
  }
  return null;
}

/**
 * The strand about a hull (Platform 06): its sand at the lowest level joined to the hull's bed, within reach of
 * the hull, and six crates' places on it nearest the water: none under the hull, none at the water's edge, none
 * by the fire. Null where it has no room for six.
 */
function tideOf(bed: { x: number; z: number; yaw: number }, f: { x: number; z: number }, height: Uint8Array, material: Uint8Array, own: (x: number, z: number) => boolean, size: number): { places: { x: number; z: number }[]; strand: Set<number> } | null {
  const at = (x: number, z: number): number => Math.floor(x) + Math.floor(z) * size;
  const sandy = (i: number): boolean => height[i] === 1 && material[i] === MAT.sand && own(i % size, Math.floor(i / size));
  const dx = Math.sin(bed.yaw), dz = Math.cos(bed.yaw), rx = dz, rz = -dx;
  // The strand: from the hull's bed through sand at the lowest level, within reach.
  const strand = new Set<number>();
  const q: number[] = [];
  for (let a = -STRAND.half + 0.2; a <= STRAND.half - 0.2 + 1e-6; a += 0.35) {
    for (let c = -STRAND.beam + 0.15; c <= STRAND.beam - 0.15 + 1e-6; c += 0.31) {
      const i = at(bed.x + dx * a + rx * c, bed.z + dz * a + rz * c);
      if (!sandy(i)) return null;
      if (!strand.has(i)) {
        strand.add(i);
        q.push(i);
      }
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h]!;
    for (const n of [i - 1, i + 1, i - size, i + size]) {
      if (strand.has(n) || !sandy(n) || Math.hypot((n % size) + 0.5 - bed.x, Math.floor(n / size) + 0.5 - bed.z) > TIDE.reach + 1) continue;
      strand.add(n);
      q.push(n);
    }
  }
  const wet = (x: number, z: number): boolean => height[at(x, z)] === 0;
  const cands: { x: number; z: number; s: number }[] = [];
  for (let r = 0.9; r <= TIDE.reach - 0.5 + 1e-6; r += 0.3) {
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      // (Rounded first, as it is kept: a place a hair inside a column must not be kept a hair outside it.)
      const x = Math.round((bed.x + Math.cos(a) * r) * 1000) / 1000, z = Math.round((bed.z + Math.sin(a) * r) * 1000) / 1000;
      // On the strand, firm all round (never the water's last edge), clear of the hull and the fire.
      if (!strand.has(at(x, z)) || [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([ox, oz]) => !strand.has(at(x + ox!, z + oz!)))) continue;
      const along = (x - bed.x) * dx + (z - bed.z) * dz, across = (x - bed.x) * rx + (z - bed.z) * rz;
      if (Math.abs(along) < STRAND.half + 0.45 && Math.abs(across) < STRAND.beam + 0.45) continue;
      if (Math.hypot(x - f.x - 0.5, z - f.z - 0.5) < 1.6) continue;
      let near = 9;
      for (let o = 0; o < 8; o++) for (const d of [0.6, 0.9, 1.3, 1.8]) if (wet(x + Math.cos((o * Math.PI) / 4) * d, z + Math.sin((o * Math.PI) / 4) * d)) near = Math.min(near, d);
      cands.push({ x, z, s: near + 0.25 * r });
    }
  }
  cands.sort((a, b) => a.s - b.s);
  const places: { x: number; z: number }[] = [];
  for (const c of cands) {
    if (places.length >= TIDE.n) break;
    if (places.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < TIDE.apart)) continue;
    places.push({ x: c.x, z: c.z });
  }
  return places.length >= TIDE.n ? { places, strand } : null;
}

/** (World 26) A square of them alone, worked out from the land as it is now (a shore reaches 10 columns). */
function shelfPatch(shelf: Uint8Array, height: Uint8Array, size: number, x0: number, z0: number, across: number): Uint8Array {
  const M = 11, A = across + 2 * M, s = new Uint8Array(A * A), h = new Uint8Array(A * A), out = new Uint8Array(across * across);
  for (let z = 0; z < A; z++) {
    const from = x0 - M + (z0 - M + z) * size;
    s.set(shelf.subarray(from, from + A), z * A);
    h.set(height.subarray(from, from + A), z * A);
  }
  const r = shelfRound(s, h, A);
  for (let z = 0; z < across; z++) out.set(r.subarray(M + (z + M) * A, M + (z + M) * A + across), z * across);
  return out;
}

/**
 * (World 09) The chart's shallows with every shore's own: the islands' shelves (./geography) and, round all the
 * land they do not know (the near sea's, the wonders', the places'), a narrow shelf worked out from the land itself
 * (the land's mask blurred over SHORE columns). Drawing only (the map): no rule reads it.
 */
function shelfRound(shelf: Uint8Array, height: Uint8Array, size: number): Uint8Array {
  const SHORE = 5;
  const f = new Float32Array(size * size), line = new Float32Array(size);
  for (let k = 0; k < f.length; k++) f[k] = height[k]! > 0 ? 1 : 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let axis = 0; axis < 2; axis++) {
      const step = axis ? size : 1;
      for (let j = 0; j < size; j++) {
        const base = axis ? j : j * size;
        let sum = 0;
        for (let i = 0; i < size; i++) line[i] = f[base + i * step]!;
        for (let i = 0; i < Math.min(size, SHORE + 1); i++) sum += line[i]!;
        for (let i = 0; i < size; i++) {
          f[base + i * step] = sum / (2 * SHORE + 1);
          if (i + SHORE + 1 < size) sum += line[i + SHORE + 1]!;
          if (i - SHORE >= 0) sum -= line[i - SHORE]!;
        }
      }
    }
  }
  const out = shelf.slice();
  for (let k = 0; k < out.length; k++) {
    const t = Math.min(1, Math.max(0, (f[k]! - 0.02) / 0.4));
    const v = Math.round(215 * t * t * (3 - 2 * t));
    if (v > out[k]!) out[k] = v;
  }
  return out;
}
