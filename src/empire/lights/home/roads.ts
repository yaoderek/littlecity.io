// Roads bring customers (Home 39). Owner: Home. Pure.
//
// Derek, 2026-12-25: "the number of buildings connected by a road to a specific building should boost its like gold production."
//
//   a road       Path or Plaza; steps, and the tops of Docks and Arches, carry it on. One square leads to the four beside it,
//                on its own level or one up or down
//   joined       a building with a road square right beside one of its own ground squares
//   what it does every house of hers on a road raises what each building that sells on that road pays by STEP, up to as many as that
//                building can serve (SERVES). A house serves them all; a house that is itself a shop is no customer
//
// The roads are walked from the buildings that sell and no further, and again only when a road square, a house or one of those
// buildings is another than before (`joinHomes`: by what @/world/standing keeps along the edits). A road is told by its squares: what
// lights it up asks for them (`Joined.road`).

import { above, below, DIR4, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_Y, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import { cellsOfKind, laidCells } from '@/world/standing';
import type { ProducerKind } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { SERVES, STEP } from './tuning';

/** Road squares walked at the most from her buildings: a big town has a thousand. */
const FARTHEST = 12_000;

/** One stretch of road that serves a building of hers, and who stands on it. */
export interface Road {
  /** The squares she walks on (the cell over each top). */
  cells: readonly CellKey[];
  /** Houses of hers on it that are no shop. */
  houses: readonly number[];
}
export interface Joined {
  roads: readonly Road[];
  /** Each building that sells, by its producer's key: the roads it stands on (their numbers), and the houses they bring (each once). */
  by: ReadonlyMap<string, { roads: readonly number[]; houses: readonly number[] }>;
}
export interface Standing {
  id: number;
  cells: readonly CellKey[];
}
export interface Seller {
  key: string;
  kind: ProducerKind;
  cells: readonly CellKey[];
}
const NONE: Joined = { roads: [], by: new Map() };

/** Does this kind take customers by road? */
export const sells = (kind: string): kind is ProducerKind => (SERVES as Readonly<Record<string, number>>)[kind] !== undefined;
/** How many times its own pay so many houses by road make it. */
export const roadTimes = (kind: ProducerKind, houses: number): number => 1 + STEP * Math.min(houses, SERVES[kind] ?? 0);

/** She walks here on a road: Path or Plaza, steps, or the top of a Dock or an Arch. */
export function isRoad(w: World, c: CellKey): boolean {
  const f = w.floors.get(c);
  if (f === 'path' || f === 'plaza') return true;
  const b = w.blocks.get(c);
  if (b) return b.kind === 'stairs' && !b.ruin;
  const under = keyY(c) > 0 ? w.blocks.get(below(c)) : undefined;
  return !!under && (under.kind === 'dock' || under.kind === 'arch') && !under.ruin;
}
/** The road squares one step from this one. */
function next(w: World, c: CellKey, to: (n: CellKey) => void): void {
  const x = keyX(c), y = keyY(c), z = keyZ(c);
  for (const [dx, dz] of DIR4) {
    if (!inColumnBounds(x + dx, z + dz)) continue;
    for (const dy of [0, 1, -1]) {
      if (y + dy < 0 || y + dy >= SIZE_Y) continue;
      const n = key(x + dx, y + dy, z + dz);
      if (!isRoad(w, n)) continue;
      to(n);
      break;
    }
  }
}
/** The road squares right beside these of a building's: on their own level (from the water's, the shore's too). Only its lowest squares have a door. */
export function besideRoad(w: World, cells: readonly CellKey[], to: (n: CellKey) => void): void {
  let low = Infinity;
  for (const c of cells) low = Math.min(low, keyY(c));
  for (const c of cells) {
    if (keyY(c) !== low) continue;
    for (const [dx, dz] of DIR4) {
      const x = keyX(c) + dx, z = keyZ(c) + dz;
      if (!inColumnBounds(x, z)) continue;
      const n = key(x, low, z);
      if (isRoad(w, n)) to(n);
      else if (low === 0) {
        const up = above(n);
        if (up !== NO_CELL && isRoad(w, up)) to(up);
      }
    }
  }
}

/** Which houses the roads bring to which buildings. */
export function joinedBy(w: World, houses: readonly Standing[], sellers: readonly Seller[]): Joined {
  const roadAt = new Map<CellKey, number>(), roads: { cells: CellKey[]; houses: number[] }[] = [];
  let walked = 0;
  const walk = (from: CellKey): number => {
    const had = roadAt.get(from);
    if (had !== undefined) return had;
    const id = roads.length, cells = [from];
    roads.push({ cells, houses: [] });
    roadAt.set(from, id);
    for (let i = 0; i < cells.length && walked < FARTHEST; i++, walked++)
      next(w, cells[i]!, (n) => {
        if (roadAt.has(n)) return;
        roadAt.set(n, id);
        cells.push(n);
      });
    return id;
  };
  const on = new Map<string, Set<number>>();
  for (const p of sellers) {
    const mine = new Set<number>();
    besideRoad(w, p.cells, (n) => mine.add(walk(n)));
    on.set(p.key, mine);
  }
  if (!roads.length) return { roads: [], by: new Map() };
  for (const h of houses) {
    const met = new Set<number>();
    besideRoad(w, h.cells, (n) => {
      const r = roadAt.get(n);
      if (r !== undefined) met.add(r);
    });
    for (const r of met) roads[r]!.houses.push(h.id);
  }
  const by = new Map<string, { roads: number[]; houses: number[] }>();
  for (const [k, mine] of on) if (mine.size) by.set(k, { roads: [...mine], houses: mine.size === 1 ? roads[[...mine][0]!]!.houses : [...new Set([...mine].flatMap((r) => roads[r]!.houses))] });
  return { roads, by };
}

interface Kept {
  of: readonly unknown[];
  joined: Joined;
  homes: readonly Standing[];
}
const kept = new WeakMap<Ctx, Kept>();
const nameOf = (l: readonly { cells: readonly CellKey[]; id?: number; key?: string }[]): string => l.map((x) => `${x.id ?? x.key}:${x.cells.length}`).join();

/** The look found her houses and buildings (../shared/look.ts): who is joined to whom, walked again only if any of it is another. */
export function joinHomes(ctx: Ctx, w: World, houses: readonly Standing[]): void {
  const shops = new Set<number>();
  for (const p of ctx.found) if (p.structure !== null) shops.add(p.structure);
  const homes = houses.filter((h) => !shops.has(h.id)), sellers = ctx.found.filter((p) => sells(p.kind));
  const of = [laidCells(w), cellsOfKind(w, 'stairs'), cellsOfKind(w, 'dock'), cellsOfKind(w, 'arch'), nameOf(homes), nameOf(sellers)];
  const had = kept.get(ctx);
  if (had && had.of.every((x, i) => x === of[i])) return;
  kept.set(ctx, { of, joined: joinedBy(w, homes, sellers), homes });
}
export const joinedOf = (ctx: Ctx): Joined => kept.get(ctx)?.joined ?? NONE;

/** One more house, or road, on these squares: each building that sells it would bring customers to, and how many more. */
export function wouldJoin(ctx: Ctx, cells: readonly CellKey[], what: 'house' | 'road'): Map<string, number> {
  const { roads, by } = joinedOf(ctx), out = new Map<string, number>(), w = ctx.world, homes = kept.get(ctx)?.homes;
  if (!w || !homes || !cells.length) return out;
  const roadsBy = new Map<CellKey, number>();
  roads.forEach((r, i) => r.cells.forEach((c) => roadsBy.set(c, i)));
  if (what === 'house') {
    const met = new Set<number>();
    besideRoad(w, cells, (n) => {
      const r = roadsBy.get(n);
      if (r !== undefined) met.add(r);
    });
    for (const p of ctx.found) {
      const on = by.get(p.key);
      if (on && on.houses.length < SERVES[p.kind]! && on.roads.some((r) => met.has(r))) out.set(p.key, 1);
    }
    return out;
  }
  // A road: the town as it would be with it.
  const fresh = cells.filter((c) => !isRoad(w, c));
  if (!fresh.length) return out;
  const floors = new Map(fresh.map((c) => [c, 'path' as const]));
  const then = { ...w, floors: { get: (c: CellKey) => floors.get(c) ?? w.floors.get(c) } as unknown as World['floors'] };
  const joined = joinedBy(then, homes, ctx.found.filter((p) => sells(p.kind)));
  for (const p of ctx.found) {
    if (!sells(p.kind)) continue;
    const most = SERVES[p.kind]!, more = Math.min(most, joined.by.get(p.key)?.houses.length ?? 0) - Math.min(most, by.get(p.key)?.houses.length ?? 0);
    if (more > 0) out.set(p.key, more);
  }
  return out;
}
