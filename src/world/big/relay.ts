// The old-save move (World 06; docs/studio/areas/world/WORLD-PLAN.md §3). Owner: World. Pure.
//
// The sea beyond the near sea comes from the seed and the chart (its slots, each recipe's version, the regions).
// When those change, a kept Empire's outer sea is laid anew round her: a record of landing shape 4 (the 512 chart,
// the wonders at their first slots), or one of shape 5 whose saved `outer` hash is not today's. Players never lose
// their towns, so:
//
//   1. Everything inside the near sea stays exactly as saved.
//   2. Beyond it, the world's own pieces go: those numbered below `baseSeq`, or inside a `laid` range.
//   3. The outer sea is stamped anew from today's world, numbered on from the record's `nextSeq`; that range is
//      pushed onto the empire's `laid`, so the rules count it the world's (./save.ts `worldsSeq`).
//   4. Her pieces beyond the near sea keep their ground: `ground` (the record's, or for shape 4 the old recipes'
//      land at their old slots), her land edits there merged into it.
//   5. Lit and taken states are kept by id: a lit or taken wonder's light moves with it, and it is stamped
//      without its cannons. An outer light or mend whose id is gone is dropped. (World 08) So are a guarded
//      place's: one taken or done (`content.places`: an outpost taken, an armed watchtower blasted) is stamped
//      without its cannons, and its sea light (`place:<id>`) moves with it.
//   6. Outer `seen` and outer land edits go (those under her pieces are in her ground already).
//   7. Ships whose saved pose lies beyond the near sea open at her home berth (their pose is forgotten).
//   (Fighting 25) A save whose outer sea differs only in a wonder's recipe (`BEFORE`) keeps all but that wonder's own water
//   as it was saved: the world's pieces, her digging, what she had seen, her ships.
//
// Nothing of the world's is stamped on a column where a piece of hers stands. Floors and edges beyond the near sea
// carry no number: those on a column of hers are kept, the rest are the world's and go.

import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import { MAT, type Block, type Terrain, type World } from '@/core/world';
import { packRuin } from '@/world/damage';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import { BLOCK, CHART_SIZE, inNear, NEAR_AT, NEAR_SIZE, SLOTS, SLOTS_4, slotBox } from './chart';
import { worldsSeq } from './save';
import { wonderOf, wonderVersion } from './wonders';
import { placeVersions } from './places';
import { REGIONS } from './regions';
import { DESIGN } from './geography/chains';
import { TOWERS_DESIGN } from './towers';
import { landOf, type EmpireWorld } from './empire-world';

/** [column index, height, material] under a piece of hers beyond the near sea. */
export type Ground = [number, number, number];

/**
 * (Fighting 25) Recipe versions as they were on today's very chart and land: a save on one of these had only what is
 * named here built otherwise. No other land moved, so only the changed wonder's own water is laid anew.
 */
const BEFORE: readonly Readonly<Record<string, number>>[] = [
  // (World 29, Fighting 56: its canals and moats wider, the lighthouse's hill drawn in from the inner wall; v220 had them close. What she shot of the city stays shot.)
  { 'great-lighthouse': 7 },
  // (World 27: the walled city whole; v211 had its corner alone, and what is built there is as it was.)
  { 'great-lighthouse': 6 },
  // (World 24: the last ring round the Great Lighthouse, its slot widened: SMALLER.)
  { 'great-lighthouse': 2 },
  // (The ring as first tried on the preview, its wall higher.)
  { 'great-lighthouse': 3 },
  // (The ring on the preview from v204 to v206, its blocks pale.)
  { 'great-lighthouse': 4 },
  // (The ring drawn, v207: the walled city stands in its place, World 25.)
  { 'great-lighthouse': 5 },
  // (World 20: the World Tree alive; its land is as it was. Every save from before it has the old one, whatever else it has.)
  { 'great-lighthouse': 2, 'world-tree': 1 },
  // (Lighthouses 11: the Great Lighthouse's tower drawn, its city moved off its foot; its land is as it was.)
  { 'great-lighthouse': 1, 'world-tree': 1 },
  { cathedral: 1, colossus: 1, 'great-lighthouse': 1, 'world-tree': 1 },
  { colossus: 1, 'great-lighthouse': 1, 'world-tree': 1 },
  { cathedral: 1, colossus: 1, 'great-lighthouse': 2, 'world-tree': 1 },
  // (World 18: the Colossus sculpted; its land is as it was.)
  { colossus: 1, 'great-lighthouse': 2, 'world-tree': 1 },
];

/**
 * (World 24) A slot that was narrower up to a version of its recipe, and what of the chart its widening laid anew: its
 * whole block, for the geography keeps its islands off every slot (./geography `keepOut`), and those that were there are gone.
 */
const SMALLER: Readonly<Record<string, { upTo: number; across: number }>> = { 'great-lighthouse': { upTo: 2, across: 80 } };
const wasSmaller = (id: string, version: number): boolean => version <= (SMALLER[id]?.upTo ?? -1);
/** The box laid anew where this wonder was built otherwise. */
function anew(id: string): readonly [number, number, number, number] {
  const s = SLOTS.find((q) => q.id === id)!;
  if (!SMALLER[id]) return slotBox(s);
  const x = Math.floor(s.x / BLOCK) * BLOCK, z = Math.floor(s.z / BLOCK) * BLOCK;
  return [x, z, x + BLOCK, z + BLOCK];
}

/** The wonders built otherwise in a save of this outer sea, all else being as today; null: more has changed than that. */
export function onlyRecipes(outer: unknown, landing: number): readonly string[] | null {
  const was = BEFORE.find((b) => outerHash(landing, b) === outer);
  return was ? Object.keys(was) : null;
}

/**
 * Today's outer sea for an Empire of this landing, as a number: a kept Empire's saved one differing means its outer sea is
 * laid anew. (World 17) Each landing keeps its own land, so new mountains for new Empires never lay a kept one's sea
 * anew. `was`: with these recipe versions.
 */
export function outerHash(landing: number, was: Readonly<Record<string, number>> = {}): number {
  let h = hash(CHART_SIZE, 'outer', SLOTS.length);
  for (const s of SLOTS) {
    const v = was[s.id] ?? wonderVersion(s.id);
    h = hash(h, s.id, s.x, s.z, wasSmaller(s.id, v) ? SMALLER[s.id]!.across : s.across, s.guarded ? 1 : 0, v);
  }
  // (World 07) The regions' tables and every place recipe's version: a new or moved place lays the outer sea anew.
  // (With no region and no recipe the number is World 06's: a save of then was laid on what that number said.)
  const kinds = placeVersions();
  if (!REGIONS.length && !kinds.length) return h >>> 0;
  for (const r of REGIONS) {
    h = hash(h, 'region', r.id, r.block[0], r.block[1], r.palette.join(','));
    for (const p of r.places) h = hash(h, p.id, p.kind, p.variant, p.x, p.z, p.turn ?? -1, p.mirror === undefined ? -1 : p.mirror ? 1 : 0, p.chest === undefined ? -1 : p.chest ? 1 : 0, p.afloat ? 1 : 0);
  }
  for (const [k, v] of kinds) h = hash(h, 'kind', k, v);
  // (World 09, 10) The land and the water: the generator's version and the whole design.
  h = hash(h, 'geography', landOf(landing), DESIGN.ranges.length);
  h = hash(h, JSON.stringify(DESIGN));
  // (World 11) The lookout towers.
  h = hash(h, 'towers', JSON.stringify(TOWERS_DESIGN));
  return h >>> 0;
}

/** (World 15) The near sea where it lies (a save of landing 7 on: one of 4 to 6 is never relaid, src/app/lights.ts). */
const near = inNear;
const nearCell = (c: CellKey): boolean => near(keyX(c), keyZ(c));
const rec = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** What the empire's state says of whose a piece is: its `baseSeq` (null: nothing is hers yet) and `laid`. */
export function mineOf(empire: Record<string, unknown> | null): { baseSeq: number | null; laid: [number, number][] } {
  const b = empire?.baseSeq;
  const laid = Array.isArray(empire?.laid) ? (empire.laid as unknown[]).filter((r): r is [number, number] => Array.isArray(r) && r.length === 2 && Number.isInteger(r[0]) && Number.isInteger(r[1]) && r[0] < r[1]) : [];
  return { baseSeq: isNum(b) ? b : null, laid };
}

/** Her pieces' columns beyond the near sea (column index on a `size` map). */
export function herOuterColumns(w: World, empire: Record<string, unknown> | null, size: number): Set<number> {
  const { baseSeq, laid } = mineOf(empire);
  const out = new Set<number>();
  if (baseSeq === null) return out;
  for (const [c, b] of w.blocks) if (!nearCell(c) && !worldsSeq(b.seq, baseSeq, laid)) out.add(keyX(c) + keyZ(c) * size);
  return out;
}

/** (Home 43) The same found block by block, along a walk that is made anyway (./save.ts `packSteps`). */
export function groundWalk(empire: Record<string, unknown> | null, t: Terrain, size: number): { each(c: CellKey, b: { seq: number }): void; ground(): Ground[] } {
  const { baseSeq, laid } = mineOf(empire), out = new Set<number>();
  return {
    each(c, b) {
      if (baseSeq !== null && !nearCell(c) && !worldsSeq(b.seq, baseSeq, laid)) out.add(keyX(c) + keyZ(c) * size);
    },
    ground: () => [...out].sort((a, b) => a - b).map((i) => [i, t.height[i]!, t.material[i]!]),
  };
}

/** The ground under her pieces beyond the near sea, as the terrain has it now (written into the record). */
export function groundOf(w: World, empire: Record<string, unknown> | null, t: Terrain, size: number): Ground[] {
  return [...herOuterColumns(w, empire, size)].sort((a, b) => a - b).map((i) => [i, t.height[i]!, t.material[i]!]);
}

/** Lays her ground into the terrain (in place). */
export function applyGround(t: Terrain, ground: readonly Ground[]): void {
  for (const [i, h, m] of ground) {
    if (i < 0 || i >= t.height.length) continue;
    t.height[i] = h;
    t.material[i] = m;
  }
}

/** A shape 4 record's ground at a column of the wider map: the old recipe's land at its old slot, or open sea. */
function ground4(x: number, z: number): [number, number] {
  for (const s of SLOTS_4) {
    const [x0, z0, x1, z1] = slotBox(s);
    if (x < x0 || z < z0 || x >= x1 || z >= z1) continue;
    const w = wonderOf(s.id);
    if (!w || w.across !== s.across) return [0, MAT.water];
    const j = x - x0 + (z - z0) * w.across;
    return w.height[j]! > 0 ? [w.height[j]!, w.material[j]!] : [0, MAT.water];
  }
  return [0, MAT.water];
}

export interface Laid {
  world: World;
  seen: Uint8Array;
  /** The record's state, moved (a copy: the empire's state inside it too). */
  state: Record<string, unknown>;
  ground: Ground[];
}

/**
 * Lays a kept Empire's outer sea anew round her (see the header). `read`: the record as read (the map open at `g`'s
 * size); `g`: today's world on its seed; `shape`: the landing shape the record was saved with (4 or 5).
 */
export function relayRecord(read: { world: World; seen: Uint8Array; state: Record<string, unknown>; ground: readonly Ground[] }, g: EmpireWorld, shape: number): Laid {
  const size = g.plan.size;
  const state: Record<string, unknown> = { ...read.state };
  const empire = rec(state.empire) ? { ...(state.empire as Record<string, unknown>) } : null;
  if (empire) state.empire = empire;
  const { baseSeq, laid } = mineOf(empire);
  const isHers = (seq: number): boolean => baseSeq !== null && !worldsSeq(seq, baseSeq, laid);
  const w = read.world;
  const recipes = onlyRecipes(state.outer, shape);
  // What stays as saved: the near sea; and when only a wonder's recipe changed, all but that wonder's own water, her
  // digging and the wreckage out there too (no land moved, so there is nothing to lay anew).
  const changed = recipes?.map(anew);
  const stays = (x: number, z: number): boolean => near(x, z) || (!!changed && !changed.some(([x0, z0, x1, z1]) => x >= x0 && z >= z0 && x < x1 && z < z1));
  const keptCell = (c: CellKey): boolean => stays(keyX(c), keyZ(c));

  // 1, 2. The near sea as saved; beyond it, her pieces only.
  const blocks = new Map<CellKey, Block>();
  const cols = new Set<number>();
  for (const [c, b] of w.blocks) {
    const hers = !nearCell(c) && isHers(b.seq);
    if (hers || keptCell(c)) blocks.set(c, b);
    if (hers) cols.add(keyX(c) + keyZ(c) * size);
  }
  const colOf = (c: CellKey): number => keyX(c) + keyZ(c) * size;
  const floors = new Map<CellKey, FloorKind>();
  for (const [c, f] of w.floors) if (keptCell(c) || cols.has(colOf(c))) floors.set(c, f);
  const edges = new Map<number, EdgeKind>();
  for (const [e, k] of w.edges) if (keptCell(e >> 1) || cols.has(colOf(e >> 1))) edges.set(e, k);

  // 4, 6. Her ground beyond the near sea (her land edits there merged in); every other outer land edit goes.
  const saved = new Map<number, [number, number]>();
  for (const [i, h, m] of read.ground) saved.set(i, [h, m]);
  const land = new Map<number, number>();
  const ground: Ground[] = [];
  for (const [i, h] of w.terrainEdits ?? []) if (stays(i % size, Math.floor(i / size))) land.set(i, h);
  for (const i of [...cols].sort((a, b) => a - b)) {
    let [h, m] = saved.get(i) ?? (shape === 4 ? ground4(i % size, Math.floor(i / size)) : [g.terrain.height[i]!, g.terrain.material[i]!]);
    const edit = w.terrainEdits?.get(i);
    if (edit !== undefined) {
      h = edit;
      if (h > 0 && (m === MAT.water || m > MAT.rock)) m = MAT.grass;
      if (h === 0) m = MAT.water;
    }
    ground.push([i, h, m]);
  }

  // 5. Lit and taken wonders: stamped without their cannons.
  const relit = Array.isArray(empire?.relit) ? (empire.relit as unknown[]) : [];
  const litIds = new Set(relit.map((r) => rec(r)?.id).filter((id): id is string => typeof id === 'string'));
  const won = rec(rec(empire?.content)?.conquest)?.won;
  const taken = new Set(Array.isArray(won) ? won.filter((x): x is string => typeof x === 'string') : []);
  const placesBag = rec(rec(empire?.content)?.places);
  const strs = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);
  const quiet = new Set([...strs(placesBag?.taken), ...strs(placesBag?.done)]);
  const gunless = [
    ...(g.plan.wonders ?? []).filter((v) => v.built && (taken.has(v.id) || litIds.has(`wonder-${v.id}`))).map((v) => v.box),
    ...(g.plan.places ?? []).filter((p) => quiet.has(p.id)).map((p) => p.box),
  ];
  const inGunless = (c: CellKey): boolean => gunless.some(([x0, z0, x1, z1]) => keyX(c) >= x0 && keyX(c) < x1 && keyZ(c) >= z0 && keyZ(c) < z1);
  const camps = (g.plan.places ?? []).filter((p) => p.kind === 'raider-camp' && quiet.has(p.id)).map((p) => p.box);
  const inCamp = (c: CellKey): boolean => camps.some(([x0, z0, x1, z1]) => keyX(c) >= x0 && keyX(c) < x1 && keyZ(c) >= z0 && keyZ(c) < z1);

  // 3. The outer sea stamped anew, numbered on from the record's.
  const citySlot = SLOTS.find((q) => q.id === 'great-lighthouse'), city = citySlot && shape >= 7 ? slotBox(citySlot) : null;
  const inCity = (c: CellKey): boolean => !!city && keyX(c) >= city[0] && keyX(c) < city[2] && keyZ(c) >= city[1] && keyZ(c) < city[3];
  // (World 29) How far down each column of the city she had shot was broken away: what is built there otherwise now lies in rubble as well.
  const shotTo = new Map<number, { y: number; ruin: number }>();
  const stood = new Map<number, number>();
  for (const [c, b] of w.blocks) if (inCity(c) && !b.ruin) stood.set(colOf(c), Math.max(stood.get(colOf(c)) ?? -1, keyY(c)));
  for (const [c, b] of w.blocks) if (b.ruin && inCity(c) && keyY(c) > (stood.get(colOf(c)) ?? -1) && keyY(c) < (shotTo.get(colOf(c))?.y ?? Infinity)) shotTo.set(colOf(c), { y: keyY(c), ruin: b.ruin });
  const from = w.nextSeq;
  let seq = from;
  const outer = [...g.world.blocks].filter(([c]) => !keptCell(c)).sort((a, b) => a[1].seq - b[1].seq);
  for (const [c, b] of outer) {
    if (cols.has(colOf(c)) || (b.kind === 'cannon' && inGunless(c))) continue;
    // (World 27) What of a wonder's older recipe stands as it did, and she had shot, stays shot; the walled city's whatever else has changed.
    const old = recipes || inCity(c) ? w.blocks.get(c) : undefined;
    const shot = shotTo.get(colOf(c)), ruin = old?.ruin && (old.kind === b.kind || inCity(c)) ? old.ruin : shot && keyY(c) >= shot.y ? shot.ruin : 0;
    if (ruin) {
      blocks.set(c, { ...b, seq: seq++, ruin });
      continue;
    }
    // (World 08) A done raider camp's tents lie as its blast left them.
    blocks.set(c, b.kind === 'stall' && inCamp(c) ? { ...b, seq: seq++, ruin: packRuin({ stage: 3, cause: 'blast' }) } : { ...b, seq: seq++ });
  }
  for (const [c, f] of g.world.floors) if (!keptCell(c) && !cols.has(colOf(c))) floors.set(c, f);
  const stampedEdges: number[] = [];
  for (const [e, k] of g.world.edges) {
    if (keptCell(e >> 1) || cols.has(colOf(e >> 1))) continue;
    edges.set(e, k);
    stampedEdges.push(e);
  }
  // (World 07) The outer sea's own fences and walls (a fishing village's nets) are the world's, not hers: her
  // `naturalEdges` are the near sea's as saved, and the outer sea's as stamped now.
  if (empire && Array.isArray(empire.naturalEdges)) {
    const kept = (empire.naturalEdges as unknown[]).filter((e): e is number => typeof e === 'number' && (keptCell(e >> 1) || cols.has(colOf(e >> 1))));
    empire.naturalEdges = [...kept, ...stampedEdges].sort((a, b) => a - b);
  }
  if (empire && seq > from) empire.laid = [...laid, [from, seq]];
  else if (empire) empire.laid = laid;

  // 5. Lights and mends by id: moved to the new plan's place; an outer one whose id is gone is dropped.
  const places = new Map<string, { x: number; z: number }>();
  for (const f of g.plan.finds) places.set(f.id, f);
  for (const l of g.plan.lighthouses ?? []) places.set(l.id, l);
  const moveAll = (list: unknown): unknown[] =>
    (Array.isArray(list) ? list : []).flatMap((r) => {
      const o = rec(r);
      if (!o || typeof o.id !== 'string') return [r];
      const at = places.get(o.id);
      if (at) return [{ ...o, x: at.x, z: at.z }];
      return isNum(o.x) && isNum(o.z) && !near(Math.floor(o.x), Math.floor(o.z)) ? [] : [r];
    });
  if (empire) {
    empire.relit = moveAll(empire.relit);
    empire.mended = moveAll(empire.mended);
    // A wonder's sea light (`wonder:<id>`) moves with it.
    const sea = rec(empire.sea);
    if (sea && Array.isArray(sea.seaLights)) {
      const wonders = new Map<string, { x: number; z: number }>([...(g.plan.wonders ?? []).map((v): [string, { x: number; z: number }] => [`wonder:${v.id}`, v]), ...(g.plan.places ?? []).map((p): [string, { x: number; z: number }] => [`place:${p.id}`, p])]);
      empire.sea = {
        ...sea,
        seaLights: (sea.seaLights as unknown[]).map((l) => {
          const o = rec(l);
          const v = o && typeof o.id === 'string' ? wonders.get(o.id) : undefined;
          return v ? { ...o, x: v.x, z: v.z } : l;
        }),
      };
    }
  }

  // 6. What she had seen beyond the near sea is under the mist again.
  // (Not when only a wonder's recipe changed: the land is as she saw it.)
  const seen = recipes ? read.seen.slice() : new Uint8Array(size * size);
  for (let z = NEAR_AT.z; z < NEAR_AT.z + NEAR_SIZE; z++) seen.set(read.seen.subarray(z * size + NEAR_AT.x, z * size + NEAR_AT.x + NEAR_SIZE), z * size + NEAR_AT.x);

  // 7. Ships beyond the near sea open at her home berth.
  sentHome(state, (x, z) => !stays(x, z));

  const world: World = { ...w, nextSeq: seq, blocks, floors, edges };
  if (land.size) world.terrainEdits = land;
  else delete world.terrainEdits;
  return { world, seen, state, ground };
}

/** The ships that lie where `gone` says open at her home berth: their pose is forgotten (`state.voyage`, a copy of it). */
export function sentHome(state: Record<string, unknown>, gone: (x: number, z: number) => boolean): void {
  const voyage = rec(state.voyage);
  if (!voyage) return;
  const v: Record<string, unknown> = { ...voyage };
  const away = (p: unknown): boolean => {
    const o = rec(p);
    return !!o && isNum(o.x) && isNum(o.z) && gone(Math.floor(o.x), Math.floor(o.z));
  };
  if (away(v)) {
    delete v.x;
    delete v.z;
    delete v.heading;
  }
  const ships = rec(v.ships);
  if (ships) {
    const kept: Record<string, unknown> = {};
    for (const [id, p] of Object.entries(ships)) if (!away(p)) kept[id] = p;
    v.ships = kept;
    if (typeof v.craft === 'number' && !(String(v.craft) in kept)) delete v.craft;
  }
  if (away(v.dinghy)) {
    delete v.dinghy;
    if (v.craft === 'dinghy') delete v.craft;
  }
  state.voyage = v;
}
