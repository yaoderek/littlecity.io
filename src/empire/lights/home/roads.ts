// Roads bring customers (Home 39). Owner: Home. Pure.
//
// Derek, 2026-12-25: "the number of buildings connected by a road to a specific building should boost its like gold production."
//
//   a road       Path or Plaza; steps, and the tops of Docks and Arches, carry it on. One square leads to the four beside it,
//                on its own level or one up or down
//   joined       a building with a road square right beside one of its own ground squares
//   near         (Home 43, Derek 2026-12-29: "the new building with road connect is HORRID, like it's so confusing") a house within
//                NEAR squares of a building that sells is its customer by itself, road or none: a road only brings those further off
//   what it does every house of hers so joined raises what each building that sells on that road pays by STEP, up to as many as that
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
import { NEAR, SERVES, STEP } from './tuning';
import { paidWith } from './works';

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
  /** Each building that sells, by its producer's key: the roads it stands on (their numbers), and its houses, near or by road (each once). */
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

/** (Home 43) What a building pays with so many customers: `plain` its own gold a second, `share` what it is paid of it. */
export const paidTo = (kind: ProducerKind, plain: number, share: number, houses: number): number => paidWith(plain, share, STEP, Math.min(houses, SERVES[kind] ?? 0));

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

interface Box {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
const boxOf = (cells: readonly CellKey[]): Box => {
  const b = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  for (const c of cells) {
    const x = keyX(c), z = keyZ(c);
    [b.x0, b.z0, b.x1, b.z1] = [Math.min(b.x0, x), Math.min(b.z0, z), Math.max(b.x1, x), Math.max(b.z1, z)];
  }
  return b;
};
/** A house of it is a customer of the other without any road. */
const isNear = (a: Box, b: Box): boolean => Math.max(a.x0 - b.x1, b.x0 - a.x1) <= NEAR && Math.max(a.z0 - b.z1, b.z0 - a.z1) <= NEAR;

/** Which houses each building serves: those near it, and those the roads bring. */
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
  if (roads.length)
    for (const h of houses) {
      const met = new Set<number>();
      besideRoad(w, h.cells, (n) => {
        const r = roadAt.get(n);
        if (r !== undefined) met.add(r);
      });
      for (const r of met) roads[r]!.houses.push(h.id);
    }
  const by = new Map<string, { roads: number[]; houses: number[] }>(), boxes = houses.map((h) => boxOf(h.cells));
  for (const p of sellers) {
    const mine = on.get(p.key)!, box = boxOf(p.cells), all = new Set<number>();
    houses.forEach((h, i) => void (isNear(box, boxes[i]!) && all.add(h.id)));
    for (const r of mine) for (const h of roads[r]!.houses) all.add(h);
    if (all.size || mine.size) by.set(p.key, { roads: [...mine], houses: [...all] });
  }
  return { roads, by };
}

interface Kept {
  of: readonly unknown[];
  joined: Joined;
  homes: readonly Standing[];
  /** What a piece in hand asks, found at its first question: which road a square is of, the houses beside a square, and the roads that serve nobody yet. */
  ask?: { roadAt: Map<CellKey, number>; beside: Map<CellKey, number[]>; houses: (readonly number[])[] };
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

function asking(k: Kept, w: World): NonNullable<Kept['ask']> {
  if (k.ask) return k.ask;
  const roadAt = new Map<CellKey, number>(), beside = new Map<CellKey, number[]>();
  k.joined.roads.forEach((r, i) => r.cells.forEach((c) => roadAt.set(c, i)));
  for (const h of k.homes) besideRoad(w, h.cells, (n) => void (beside.get(n)?.push(h.id) ?? beside.set(n, [h.id])));
  return (k.ask = { roadAt, beside, houses: k.joined.roads.map((r) => r.houses) });
}
/** The road this square is of; one that serves nobody is walked at the first question and kept. */
function roadOf(w: World, a: NonNullable<Kept['ask']>, from: CellKey): number {
  const had = a.roadAt.get(from);
  if (had !== undefined) return had;
  const id = a.houses.length, cells = [from], mine = new Set<number>();
  a.houses.push([]);
  a.roadAt.set(from, id);
  for (let i = 0; i < cells.length && i < FARTHEST; i++) {
    for (const h of a.beside.get(cells[i]!) ?? []) mine.add(h);
    next(w, cells[i]!, (n) => {
      if (a.roadAt.has(n)) return;
      a.roadAt.set(n, id);
      cells.push(n);
    });
  }
  a.houses[id] = [...mine];
  return id;
}

/** (Home 43) How many customers a building that sells would have on these squares. */
export function customersAt(ctx: Ctx, cells: readonly CellKey[]): number {
  const k = kept.get(ctx), w = ctx.world;
  if (!w || !k || !cells.length) return 0;
  const ask = asking(k, w), box = boxOf(cells), all = new Set<number>();
  for (const h of k.homes) if (isNear(box, boxOf(h.cells))) all.add(h.id);
  besideRoad(w, cells, (n) => ask.houses[roadOf(w, ask, n)]!.forEach((h) => all.add(h)));
  return all.size;
}

/**
 * One more house, or road, on these squares: each building that sells it would bring customers to, and how many more. (Home 43: the
 * roads it touches are looked up. Every road of the town was walked again for every square the pointer crossed.)
 */
export function wouldJoin(ctx: Ctx, cells: readonly CellKey[], what: 'house' | 'road'): Map<string, number> {
  const k = kept.get(ctx), out = new Map<string, number>(), w = ctx.world;
  if (!w || !k || !cells.length) return out;
  // (One more storey is no other house.)
  if (what === 'house' && cells.every((c) => keyY(c) > 0 && w.blocks.get(below(c))?.kind === 'house')) return out;
  const { by } = k.joined, ask = asking(k, w), touched = new Set<number>();
  if (what === 'house' && cells.some((c) => isRoad(w, c))) {
    // (It takes the place of the road that lies there: the town as it would be, which may well be less.)
    const at = new Set(cells), then = { blocks: w.blocks, floors: { get: (c: CellKey) => (at.has(c) ? undefined : w.floors.get(c)) } } as unknown as World;
    const joined = joinedBy(then, [...k.homes, { id: -1, cells }], ctx.found.filter((p) => sells(p.kind)));
    for (const p of ctx.found) {
      if (!sells(p.kind)) continue;
      const most = SERVES[p.kind]!, more = Math.min(most, joined.by.get(p.key)?.houses.length ?? 0) - Math.min(most, by.get(p.key)?.houses.length ?? 0);
      if (more) out.set(p.key, more);
    }
    return out;
  }
  if (what === 'house') {
    const box = boxOf(cells);
    besideRoad(w, cells, (n) => touched.add(roadOf(w, ask, n)));
    for (const p of ctx.found) {
      if (!sells(p.kind)) continue;
      const on = by.get(p.key);
      if ((on?.houses.length ?? 0) < SERVES[p.kind]! && (isNear(box, boxOf(p.cells)) || on?.roads.some((r) => touched.has(r)))) out.set(p.key, 1);
    }
    return out;
  }
  const fresh = new Set(cells.filter((c) => !isRoad(w, c)));
  if (!fresh.size) return out;
  const brought = new Set<number>();
  for (const c of fresh) next(w, c, (n) => touched.add(roadOf(w, ask, n)));
  for (const r of touched) for (const h of ask.houses[r]!) brought.add(h);
  // (The houses and the buildings right beside the squares themselves: the town as it would be with them.)
  const floors = new Map([...fresh].map((c) => [c, 'path' as const]));
  const then = { ...w, floors: { get: (c: CellKey) => floors.get(c) ?? w.floors.get(c) } as unknown as World['floors'] };
  const near = boxOf(cells), about = (l: readonly CellKey[]): boolean => {
    const b = boxOf(l);
    return b.x0 <= near.x1 + 1 && b.x1 >= near.x0 - 1 && b.z0 <= near.z1 + 1 && b.z1 >= near.z0 - 1;
  };
  const touches = (l: readonly CellKey[]): boolean => {
    let yes = false;
    if (about(l)) besideRoad(then, l, (n) => void (yes ||= fresh.has(n)));
    return yes;
  };
  for (const h of k.homes) if (touches(h.cells)) brought.add(h.id);
  for (const p of ctx.found) {
    if (!sells(p.kind)) continue;
    const on = by.get(p.key), most = SERVES[p.kind]!, had = on?.houses ?? [];
    if (had.length >= most || !(on?.roads.some((r) => touched.has(r)) || touches(p.cells))) continue;
    const more = Math.min(most, new Set([...had, ...brought]).size) - had.length;
    if (more > 0) out.set(p.key, more);
  }
  return out;
}
