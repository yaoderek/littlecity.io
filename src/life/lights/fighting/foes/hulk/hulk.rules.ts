// The hulk (Fighting, order 02a): a burnt-out longship adrift, the gun's first real foe. She lies 10 to 20
// columns from the boat on open water, drifts a column a minute, takes 3 hits and never fires. Sunk, her timber
// is 4 blocks (salvage), given once; another comes after 600 s of play. Pure: where the boat is comes from the
// foes' rule (`herOf`, told by the gun's act at the helm). Drawn by 02b.
//
// Its bag (`state.content.hulk`): where she lies (columns), her heading and the way she drifts, the hits she has
// taken, how many have come and been sunk, when the next comes (seconds of play), and the last one sunk.

import { key } from '@/core/grid';
import { rand } from '@/core/rand';
import { herOf } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';

export const HULK = {
  /** A new hulk lies this many columns from the boat. */
  near: 10,
  far: 20,
  /** Columns a second she drifts (a column a minute). */
  drift: 1 / 60,
  /** Hits she takes before she sinks; her hull's radius (columns). */
  hits: 3,
  hull: 0.9,
  /** Her timber, sunk: blocks. */
  blocks: 4,
  /** Seconds of play before the next comes. */
  again: 600,
  /** Open water this many columns all round where she is laid; tries at a spot. */
  clear: 2,
  tries: 48,
  /** Seconds of play after which where the boat was last told is too old to lay a hulk by. */
  stale: 2,
} as const;

export interface HulkBag {
  at: { x: number; z: number } | null;
  /** Her bow (degrees) and the way she drifts (radians). */
  heading: number;
  way: number;
  taken: number;
  /** How many have come, and how many sunk. */
  n: number;
  sunk: number;
  next: number;
  /** The last one sunk: where, when (seconds of play), and the blocks her timber gave. */
  last: { x: number; z: number; at: number; blocks: number } | null;
}

export interface Hulk {
  /** The foe's id now (`hulk-<n>`), or null with none afloat. */
  readonly id: string | null;
  readonly at: { x: number; z: number } | null;
  readonly heading: number;
  readonly taken: number;
  readonly sunk: number;
  readonly last: HulkBag['last'];
  /** Lays a hulk at (x, z) now (a prepared scene), her bow at `heading`. */
  lay(x: number, z: number, heading?: number): void;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);

export default defineRules<HulkBag, Hulk>({
  name: 'hulk',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const at = o.at as Record<string, unknown> | null | undefined;
    const last = o.last as Record<string, unknown> | null | undefined;
    const lies = at && typeof at === 'object' && Number.isFinite(at.x) && Number.isFinite(at.z) ? { x: at.x as number, z: at.z as number } : null;
    const n = Math.max(0, Math.floor(num(o.n, 0)));
    return {
      at: lies,
      heading: num(o.heading, 0),
      way: num(o.way, 0),
      taken: Math.max(0, Math.min(HULK.hits - 1, Math.floor(num(o.taken, 0)))),
      n: Math.max(n, lies ? 1 : 0),
      sunk: Math.max(0, Math.floor(num(o.sunk, 0))),
      next: Math.max(0, num(o.next, 0)),
      last: last && typeof last === 'object' ? { x: num(last.x, 0), z: num(last.z, 0), at: num(last.at, 0), blocks: Math.max(0, Math.floor(num(last.blocks, HULK.blocks))) } : null,
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const open = (x: number, z: number): boolean => {
      for (let dz = -HULK.clear; dz <= HULK.clear; dz++) for (let dx = -HULK.clear; dx <= HULK.clear; dx++) if (!ctx.isWater!(Math.floor(x) + dx, Math.floor(z) + dz)) return false;
      return true;
    };
    function lay(x: number, z: number, heading?: number): void {
      bag.n++;
      bag.at = { x, z };
      bag.taken = 0;
      bag.heading = heading ?? Math.floor(rand(seed, 'hulk', bag.n, 'heading') * 360);
      bag.way = rand(seed, 'hulk', bag.n, 'way') * Math.PI * 2;
    }
    function come(): boolean {
      const her = herOf(ctx);
      if (!her || s.played - her.at > HULK.stale || !ctx.isWater) return false;
      for (let i = 0; i < HULK.tries; i++) {
        const a = rand(seed, 'hulk', bag.n, i, 'a') * Math.PI * 2;
        const r = HULK.near + rand(seed, 'hulk', bag.n, i, 'r') * (HULK.far - HULK.near);
        const x = Math.floor(her.x + Math.cos(a) * r) + 0.5, z = Math.floor(her.z + Math.sin(a) * r) + 0.5;
        if (!open(x, z)) continue;
        lay(x, z);
        return true;
      }
      return false;
    }
    function sink(): void {
      const at = bag.at!;
      bag.at = null;
      bag.taken = 0;
      bag.sunk++;
      bag.next = s.played + HULK.again;
      bag.last = { x: at.x, z: at.z, at: s.played, blocks: HULK.blocks };
      ctx.addBlocks(HULK.blocks, key(Math.floor(at.x), 0, Math.floor(at.z)), 'salvage');
    }
    const id = (): string | null => (bag.at ? `hulk-${bag.n}` : null);
    ctx.claimFoes(
      'hulk',
      () => (bag.at ? [{ id: id()!, x: bag.at.x, z: bag.at.z, r: HULK.hull, hits: HULK.hits, taken: bag.taken, afloat: true, heading: bag.heading }] : []),
      (struck) => {
        if (!bag.at || struck !== id()) return;
        bag.taken++;
        if (bag.taken >= HULK.hits) sink();
        ctx.emit('changed', null);
      },
    );
    return {
      tick(dt) {
        if (bag.at) {
          // Adrift: a column a minute, held where she would touch land.
          if (!ctx.isWater || dt <= 0) return false;
          const x = bag.at.x + Math.cos(bag.way) * HULK.drift * dt, z = bag.at.z + Math.sin(bag.way) * HULK.drift * dt;
          const ahead = 1.5;
          if (ctx.isWater(Math.floor(x + Math.cos(bag.way) * ahead), Math.floor(z + Math.sin(bag.way) * ahead))) bag.at = { x, z };
          return false;
        }
        return s.boatRepaired && s.played >= bag.next ? come() : false;
      },
      api: {
        get id() {
          return id();
        },
        get at() {
          return bag.at;
        },
        get heading() {
          return bag.heading;
        },
        get taken() {
          return bag.taken;
        },
        get sunk() {
          return bag.sunk;
        },
        get last() {
          return bag.last;
        },
        lay,
      },
    };
  },
});
