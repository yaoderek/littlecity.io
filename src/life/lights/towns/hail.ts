// A town hailed from the sea (Neighbours 03). Owner: Neighbours.
//
// Sailing up to a survivor town, her pier wears "Hail <name>": E rings the ship's bell, her name stands over
// the town (as a lighthouse found is named), her banner runs up (./towns.system.ts, once she is met), and she
// says over her pier, one line at a time, what the neighbours' rules give her to say (`hailWords`). Hailed
// again she says her want again. The boat takes a load on at Home's pier ("Take on 10 apples", the good the
// nearest town's open want asks) and gives it to her at hers; the carrying is drawn by ./hail.show.ts.
//
// The sea's acts (src/life/lights/sea/acts/{hail,take-on,give}.act.ts) read the towns from here: ./start.ts
// hands them in (`useTownsAtSea`) and plays the lines (`tickHail`). With none handed in (the Free build, a
// test that makes none), no town is offered.

import { CELL_H, key, SEA_Y } from '@/core/grid';
import type { World } from '@/core/world';
import type { Empire, Good } from '@/empire/lights-api';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { num, t } from '@/i18n';
import type { WorldTown } from '@/world/big/towns';
import type { Voyage } from '@/empire/voyage/voyage';
import { fromHer, type ActTarget, type ActWorld } from '../sea/acts/act';
import { sayAtSea } from '../sea/show';

/** A load carried for a town, as the word counts it: "Take on 10 apples". */
export const LOAD = 10;
/** Columns from her within which a town's acts are offered (her pier lies across her berth). */
export const TOWN_REACH = 6;
/** Seconds each of her lines is held, at least (and a little more for a long one). */
const LINE_LIFE = 3.4;

/** A place to stand (world units: x, the foot's y, z). */
export interface Spot {
  x: number;
  y: number;
  z: number;
}

/** A town's pier as her people walk it: its head beside her berth, then up it toward the town, a column at a time. */
export interface TownPier {
  /** The pier's head: the dock or shore column nearest her berth. */
  head: Spot;
  /** Up the pier from its head (its first is a column past the head), toward the town's middle. */
  up: Spot[];
}

export interface TownsAtSea {
  empire: Empire;
  towns: readonly WorldTown[];
  piers: ReadonlyMap<string, TownPier>;
  /** The ground a figure stands on at a column (world units), or null: water. */
  stand(x: number, z: number): number | null;
  /** The ship's bell (silent in tests). */
  bell(): void;
}

let inUse: TownsAtSea | null = null;
/** The nearest town to Home in sight (./start.ts keeps it): the logbook's stop is hers. */
let sighted: string | null = null;
/** Her lines waiting to be said, in order, and the seconds until the next. */
let queue: { text: string; x: number; y: number; z: number; ui: string }[] = [];
let wait = 0;
/** Carrying asked of the show (./hail.show.ts takes them in order). */
const carries: Carry[] = [];

export type Carry = { kind: 'aboard'; good: Good } | { kind: 'ashore'; town: string; good: Good; met: boolean };

/** The towns at sea now (./start.ts; null: none). Handing in null forgets the lines and the carrying asked. */
export function useTownsAtSea(s: TownsAtSea | null): void {
  inUse = s;
  sighted = null;
  queue = [];
  wait = 0;
  carries.length = 0;
}

export function townsAtSea(): TownsAtSea | null {
  return inUse;
}

/** (./start.ts) The nearest town to Home that is in sight now, or null. */
export function noteSighted(id: string | null): void {
  sighted = id;
}

/** The nearest town to Home in sight, with the rules' word on her (the logbook's stop), or null. */
export function townInSight(): { town: WorldTown; empire: Empire } | null {
  const tw = sighted ? inUse?.towns.find((q) => q.id === sighted) : undefined;
  return tw && inUse ? { town: tw, empire: inUse.empire } : null;
}

/** The carrying asked since last taken (./hail.show.ts). */
export function takeCarries(): Carry[] {
  return carries.splice(0);
}

/** A good's name, as the shared words name it ("apples", "bread" for loaves). */
export function goodName(g: Good): string {
  return t(g === 'loaves' ? 'bread' : g);
}

/** One of her hail's lines, filled in: her name, the good's name, the gold. */
export function hailLine(w: { key: string; town: string; good?: Good; gold?: number }): string {
  return t(w.key, { town: w.town, good: w.good ? goodName(w.good) : '', gold: w.gold !== undefined ? num(w.gold) : '' });
}

/** The columns of a town's pier from its berth: the nearest dock (or dry shore) to her berth, and on up toward her middle. */
export function pierOf(tw: WorldTown, world: World, height: ArrayLike<number>, size: number): TownPier | null {
  const ground = groundAt(world, height, size);
  const bx = tw.berth.x + 0.5, bz = tw.berth.z + 0.5;
  let head: { x: number; z: number; y: number; d: number } | null = null;
  for (let dz = -6; dz <= 6; dz++)
    for (let dx = -6; dx <= 6; dx++) {
      const x = tw.berth.x + dx, z = tw.berth.z + dz;
      const y = ground(x, z);
      if (y === null) continue;
      const d = Math.hypot(x + 0.5 - bx, z + 0.5 - bz);
      if (!head || d < head.d) head = { x, z, y, d };
    }
  if (!head) return null;
  // Up the pier: each step the next free column (of the eight round) nearer her middle, never back.
  const up: Spot[] = [];
  const been = new Set<number>([head.x + head.z * size]);
  let at = { x: head.x, z: head.z };
  for (let i = 0; i < 5; i++) {
    let best: { x: number; z: number; y: number; d: number } | null = null;
    const here = Math.hypot(at.x + 0.5 - tw.x, at.z + 0.5 - tw.z);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = at.x + dx, z = at.z + dz;
        if ((!dx && !dz) || been.has(x + z * size)) continue;
        const y = ground(x, z);
        if (y === null) continue;
        const d = Math.hypot(x + 0.5 - tw.x, z + 0.5 - tw.z);
        if (d < here - 0.3 && (!best || d < best.d)) best = { x, z, y, d };
      }
    if (!best) break;
    been.add(best.x + best.z * size);
    up.push({ x: best.x + 0.5, y: best.y, z: best.z + 0.5 });
    at = best;
  }
  return { head: { x: head.x + 0.5, y: head.y, z: head.z + 0.5 }, up };
}

/** Where a figure stands at a column: on a dock over the water, or on dry ground clear of any piece; null: water or built over. */
export function groundAt(world: World, height: ArrayLike<number>, size: number): (x: number, z: number) => number | null {
  return (x, z) => {
    if (x < 0 || z < 0 || x >= size || z >= size) return null;
    const h = height[x + z * size] ?? 0;
    if (h === 0) return world.blocks.has(key(x, 0, z)) && !world.blocks.has(key(x, 1, z)) ? CELL_H : null;
    return world.blocks.has(key(x, h, z)) ? null : h * CELL_H;
  };
}

// ── what the acts are offered on ──

/** Home's berth, where she lies at her own pier (the full voyage has it; a test's may not). */
function homeBerth(w: ActWorld): { x: number; z: number } | null {
  return (w.voyage as Partial<Pick<Voyage, 'berth'>>).berth ?? null;
}

const seenAt = (w: ActWorld, tw: WorldTown): boolean => w.mist(tw.berth.x, tw.berth.z) > 0 || w.mist(Math.round(tw.x), Math.round(tw.z)) > 0;

const townTarget = (tw: WorldTown): ActTarget => ({ id: tw.id, x: tw.berth.x + 0.5, z: tw.berth.z + 0.5, reach: TOWN_REACH, r: 2 });

/** Every town in sight: hailed at her berth. */
export function hailTargets(w: ActWorld): ActTarget[] {
  return (inUse?.towns ?? []).filter((tw) => seenAt(w, tw)).map(townTarget);
}

/** A town whose want asks for what is in the hold: given at her berth. */
export function giveTargets(w: ActWorld): ActTarget[] {
  const n = neighboursOf(w.empire);
  const hold = n.hold;
  if (hold === null) return [];
  return (inUse?.towns ?? []).filter((tw) => n.hailed(tw.id) && n.wantOf(tw.id)?.good === hold && seenAt(w, tw)).map(townTarget);
}

/** The good the nearest hailed town's open want asks (nearest her), and that town; null: none. */
export function wantedNow(w: ActWorld): { town: WorldTown; good: Good } | null {
  const n = neighboursOf(w.empire);
  const b = w.voyage.boat;
  let best: { town: WorldTown; good: Good; d: number } | null = null;
  for (const tw of inUse?.towns ?? []) {
    const want = n.hailed(tw.id) ? n.wantOf(tw.id) : null;
    if (!want) continue;
    const d = Math.hypot(tw.berth.x - b.x, tw.berth.z - b.z);
    if (!best || d < best.d) best = { town: tw, good: want.good, d };
  }
  return best ? { town: best.town, good: best.good } : null;
}

/** The id the take-on act is offered on: Home's pier. */
export const HOME_PIER = 'home-pier';

/** Home's pier, while the hold is empty and the good a town wants is in stock. */
export function takeOnTargets(w: ActWorld): ActTarget[] {
  const at = homeBerth(w);
  if (!at || !inUse) return [];
  const want = wantedNow(w);
  if (!want || neighboursOf(w.empire).hold !== null || w.empire.stock(want.good) <= 0) return [];
  return [{ id: HOME_PIER, x: at.x, z: at.z, reach: 4, r: 1.8 }];
}

/** A town's act is in reach of her now (the net is not offered then). */
export function townActNear(w: ActWorld): boolean {
  const b = w.voyage.boat;
  const near = (ts: ActTarget[]): boolean => ts.some((q) => fromHer(b, q.x, q.z) <= q.reach);
  return near(takeOnTargets(w)) || near(hailTargets(w));
}

// ── what doing them shows ──

/** Her lines over her pier, one at a time from now (any not yet said are dropped). */
function sayOverPier(tw: WorldTown, lines: readonly string[], after: number): void {
  const p = inUse?.piers.get(tw.id);
  const at = p ? (p.up[1] ?? p.up[0] ?? p.head) : { x: tw.berth.x + 0.5, y: SEA_Y, z: tw.berth.z + 0.5 };
  queue = lines.map((text) => ({ text, x: at.x, y: at.y + 1.5, z: at.z, ui: 'town-says' }));
  wait = after;
}

/** E on "Hail <name>": the bell and her name the first time, and her lines; hailed again, her want again. */
export function hailTown(w: ActWorld, id: string): boolean {
  const tw = inUse?.towns.find((q) => q.id === id);
  if (!tw) return false;
  const n = neighboursOf(w.empire);
  const first = !n.hailed(id);
  n.hail(id);
  const words = n.hailWords(id).map(hailLine);
  if (first) {
    inUse!.bell();
    // (Her name over her roofs at the foot of her pole: the banner is run up above it. Over the pole's top it met
    // the top of the screen at the helm's eye and was held down across the banner.)
    sayAtSea({ ui: 'town-name', text: tw.name, x: tw.banner.x, y: Math.max(tw.banner.y + 0.2, SEA_Y + 2), z: tw.banner.z, life: 4, name: true });
    sayOverPier(tw, words, 1.4);
  } else {
    const want = n.wantOf(id);
    sayOverPier(tw, want ? [hailLine({ key: want.lines.asks, town: tw.name, good: want.good })] : words.slice(0, 1), 0);
  }
  return true;
}

/** E on "Take on 10 apples" at Home's pier: one load into the hold, and two of the town's people carry it down. */
export function takeOn(w: ActWorld): boolean {
  const want = wantedNow(w);
  if (!want || neighboursOf(w.empire).takeOn(want.good) !== null) return false;
  carries.push({ kind: 'aboard', good: want.good });
  return true;
}

/** E on "Give Haverstock her apples" at her pier: the load landed toward her want; her people carry it up, and she thanks you if it is met. */
export function giveTown(w: ActWorld, id: string): boolean {
  const tw = inUse?.towns.find((q) => q.id === id);
  const n = neighboursOf(w.empire);
  const want = n.wantOf(id);
  const good = n.hold;
  if (!tw || !want || good === null) return false;
  const before = n.wantsMet(id).length;
  if (n.give(id) !== null) return false;
  const met = n.wantsMet(id).length > before;
  carries.push({ kind: 'ashore', town: id, good, met });
  if (met) sayOverPier(tw, [hailLine({ key: want.lines.thanks, town: tw.name })], 2.4);
  return true;
}

/** Plays her lines (./start.ts calls it each frame). */
export function tickHail(dt: number): void {
  if (!queue.length) return;
  wait -= dt;
  if (wait > 0) return;
  const l = queue.shift()!;
  const life = LINE_LIFE + Math.min(2.5, l.text.length * 0.03);
  sayAtSea({ ui: l.ui, text: l.text, x: l.x, y: l.y, z: l.z, life });
  wait = life + 0.25;
}
