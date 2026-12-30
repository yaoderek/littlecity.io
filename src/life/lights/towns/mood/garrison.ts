// What guards each town (World 30). Derek, 2026-12-29: "a bit too easy to conquer all of them … all of them should at least have a
// brig or some protective ship, maybe a cog or two … and at least 2 cannons … just smaller defenses and more of them". Haverstock
// keeps its one cannon. Pure: how many, how strong, and where they stand and lie. Owner: World.

import { CELL_H, key } from '@/core/grid';
import type { FoeArms } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { stageOf } from '@/empire/lights/sea/pay';
import { drawnHullOf, headingOf } from '@/empire/voyage/sailing';

export type GuardKind = 'cog' | 'brig';
/** A town's ships: the hull each is drawn with, its guns, its pace. A brig is the frigate's hull with three guns a side. */
export const GUARD: Readonly<Record<GuardKind, { hull: 'cog' | 'frigate'; armed: FoeArms; speed: number }>> = {
  cog: { hull: 'cog', armed: { reach: 14, lay: 2, wait: 4, reload: 6 }, speed: 2 },
  brig: { hull: 'frigate', armed: { reach: 15, volley: 3, lay: 2, wait: 6, reload: 7.5 }, speed: 2 },
};
/** Hits each takes, by its water: home's, the middle's, the far. */
const HITS: Readonly<Record<GuardKind | 'gun', readonly [number, number, number]>> = { gun: [3, 6, 8], cog: [6, 12, 16], brig: [14, 28, 38] };

/** A town's cannons: how many, or where each stands (columns from its berth); its ships. */
interface Garrison { guns: number | readonly (readonly [number, number])[]; ships: readonly GuardKind[]; /** Columns along the front its ships lie from the berth. */ lies?: number }
const SMALL: Garrison = { guns: 2, ships: ['cog'] };
const GARRISONS: Readonly<Record<string, Garrison>> = {
  'town-1': { guns: 1, ships: [] },
  // The rock in its bay, and an arm of the shore on either side.
  kalliste: { guns: [[-2, 6], [-10, 8], [9, 10]], ships: ['brig', 'cog', 'cog'] },
  goldacre: { guns: [[-11, -3], [5, -3], [-22, -6]], ships: ['brig', 'cog'] },
  // Both moles, and the ends of the quay. (Its ships lie to the west, clear of the waters it fights its games in: ../ports/deeds.rules.ts.)
  marmora: { guns: [[-14, 5], [12, 7], [-13, -7], [12, -7]], ships: ['brig', 'cog', 'cog'], lies: -24 },
  // The gate's two sides, and both shores of its bay.
  longwatch: { guns: [[1, -7], [-22, -8], [19, 3], [15, -6], [-29, -7]], ships: ['brig', 'cog', 'cog'] },
  // The ends of its long front, and the islet before it.
  'saint-maren': { guns: [[-14, -4], [14, -4], [-21, 6]], ships: ['brig', 'cog', 'cog', 'cog'] },
  drumhill: { guns: [[-14, -4], [-6, -4], [8, -4], [18, -4]], ships: ['brig', 'cog'] },
};

export interface Post { id: string; x: number; z: number; y: number; hits: number }
export interface Mooring { id: string; kind: GuardKind; x: number; z: number; heading: number; hits: number }
export interface Garrisoned { /** Its crews are practised (the middle's water and past it): they lead a steady turn, and fire one after another. */ drilled: boolean; guns: Post[]; ships: Mooring[]; /** The water its ships keep to. */ home: { x: number; z: number; r: number } | null }
export interface Guarded { id: string; x: number; z: number; berth?: { x: number; z: number }; deed?: { x: number; z: number }; trader?: { x: number; z: number } }

/** Columns from the berth a cannon's ground is looked for: the first's, the others'; and between two of them. */
const SHORE = 12, FRONT = 20, APART = 7;
/** Columns a ship lies off the berth, the port's own trader and one another; the open water all round it. */
const OFF = 8, CLEAR = 3.6;

/** Where a town's cannons stand and its ships lie. */
export function garrisonOf(ctx: Ctx, t: Guarded): Garrisoned {
  const none: Garrisoned = { drilled: false, guns: [], ships: [], home: null }, { berth } = t;
  if (!berth || !ctx.isWater || !ctx.world) return none;
  const world = ctx.world, water = ctx.isWater, want = GARRISONS[t.id] ?? SMALL;
  const stage = stageOf(ctx.s, t.x, t.z), far = stage <= 2 ? 0 : stage === 3 ? 1 : 2;
  const built = (x: number, z: number): boolean => {
    for (let l = 0; l < 6; l++) if (world.blocks.has(key(x, l, z))) return true;
    return false;
  };
  const bare = (x: number, z: number): boolean => x >= 0 && z >= 0 && !water(x, z) && !built(x, z);
  const guns: Post[] = [];
  /** The best bare ground within `r` of (bx, bz): near, low, with room round it for choice. (Not on the pier, which her first shot breaks.) */
  const stand = (bx: number, bz: number, r: number): void => {
    let best: { x: number; z: number } | null = null, d = Infinity;
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const x = bx + dx, z = bz + dz, off = Math.hypot(dx, dz);
        if (off >= d || !bare(x, z) || guns.some((g) => Math.hypot(g.x - x - 0.5, g.z - z - 0.5) < APART)) continue;
        let shut = 0;
        for (let i = 0; i < 9; i++) if (!bare(x + (i % 3) - 1, z + Math.floor(i / 3) - 1)) shut++;
        const e = off + shut * 0.2 + 3 * Math.max(0, (ctx.ground?.(x, z) ?? 1) - 1);
        if (e < d) [best, d] = [{ x, z }, e];
      }
    // (The first keeps the name the one cannon had.)
    if (best) guns.push({ id: guns.length ? `${t.id}-${guns.length + 1}` : t.id, x: best.x + 0.5, z: best.z + 0.5, y: Math.max(1, ctx.ground?.(best.x, best.z) ?? 1) * CELL_H, hits: HITS.gun[far] });
  };
  if (typeof want.guns === 'number') for (let i = 0; i < want.guns; i++) stand(berth.x, berth.z, i ? FRONT : SHORE);
  else for (const [dx, dz] of want.guns) stand(berth.x + dx, berth.z + dz, 4);

  // Out from the berth, away from the town: her ships lie before it.
  const way = Math.hypot(berth.x - t.x, berth.z - t.z) || 1, ox = (berth.x - t.x) / way, oz = (berth.z - t.z) / way;
  const open = (x: number, z: number): boolean => {
    for (let r = 0; r <= CLEAR; r += 1.2) for (let i = 0; i < (r ? 12 : 1); i++) {
      const cx = Math.floor(x + Math.cos((i * Math.PI) / 6) * r), cz = Math.floor(z + Math.sin((i * Math.PI) / 6) * r);
      if (cx < 0 || cz < 0 || !water(cx, cz) || built(cx, cz)) return false;
    }
    return true;
  };
  const ships: Mooring[] = [], shut = [berth, ...(t.deed ? [t.deed] : []), ...(t.trader ? [t.trader] : [])];
  want.ships.forEach((kind, i) => {
    let best: { x: number; z: number } | null = null, d = Infinity;
    const side = want.lies ?? 0, tx = berth.x + ox * 11 + oz * side, tz = berth.z + oz * 11 - ox * side;
    for (let dz = -20; dz <= 20; dz++)
      for (let dx = -34; dx <= 34; dx++) {
        const x = berth.x + dx + 0.5, z = berth.z + dz + 0.5, e = Math.hypot(x - tx, z - tz);
        if (e >= d || shut.some((q) => Math.hypot(q.x - x, q.z - z) < OFF) || ships.some((q) => Math.hypot(q.x - x, q.z - z) < OFF) || !open(x, z)) continue;
        [best, d] = [{ x, z }, e];
      }
    // (Side on to the open sea, one one way and the next the other.)
    if (best) ships.push({ id: `${t.id}-${kind}-${i + 1}`, kind, ...best, heading: i % 2 ? headingOf(oz, -ox) : headingOf(-oz, ox), hits: HITS[kind][far] });
  });
  return { drilled: far > 0, guns, ships, home: ships.length ? { x: berth.x + ox * 13, z: berth.z + oz * 13, r: 27 } : null };
}
/** A guard ship's hull as it is drawn. */
export const hullOfGuard = (k: GuardKind): readonly [number, number] => drawnHullOf(GUARD[k].hull);
