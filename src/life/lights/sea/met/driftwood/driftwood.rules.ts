// Driftwood (the trial card of docs/studio/areas/platform/orders/04): a log adrift on the sea. Sailing within
// DRIFT.reach columns of it once pays a block (`salvage`) and the log is gone; after DRIFT.again seconds of
// play another comes, somewhere else. Pure: the town's drawing (driftwood.show.ts) tells it where the boat is.
//
// Its bag (`state.content.driftwood`): where the log lies (columns), when the next comes (seconds of play),
// how many have come.

import { rand } from '@/core/rand';
import { defineRules } from '@/empire/lights/shared/content';
import { calmHome } from '../../rescue/early';

export const DRIFT = {
  /** Columns from the log at which the boat picks it up. */
  reach: 3,
  /** Seconds of play before the next log comes. */
  again: 300,
  /** The pay: blocks. */
  blocks: 1,
  /** A new log lies this many columns from the boat (or the fire, before she has sailed). */
  near: 8,
  far: 18,
  /** Open water this many columns all round it, and this far from the last one. */
  clear: 2,
  apart: 6,
  tries: 48,
} as const;

export interface DriftBag {
  at: { x: number; z: number } | null;
  next: number;
  n: number;
}

export interface Driftwood {
  /** Where the log lies (columns), or null. */
  readonly at: { x: number; z: number } | null;
  /** The boat is at (x, z) (columns): within reach, the log is picked up (true: picked up now). */
  sail(x: number, z: number): boolean;
  /** Lays the log at (x, z) now (a prepared scene). */
  lay(x: number, z: number): void;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);

export default defineRules<DriftBag, Driftwood>({
  name: 'driftwood',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const at = o.at as Record<string, unknown> | null | undefined;
    return {
      at: at && typeof at === 'object' ? { x: Math.floor(num(at.x, 0)), z: Math.floor(num(at.z, 0)) } : null,
      next: Math.max(0, num(o.next, 0)),
      n: Math.max(0, Math.floor(num(o.n, 0))),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    // Where the boat was last told to be (not saved: until she is, the fire).
    let boat: { x: number; z: number } | null = null;
    const open = (x: number, z: number): boolean => {
      for (let dz = -DRIFT.clear; dz <= DRIFT.clear; dz++) for (let dx = -DRIFT.clear; dx <= DRIFT.clear; dx++) if (!ctx.isWater!(x + dx, z + dz)) return false;
      return true;
    };
    function drift(): boolean {
      const from = boat ?? (s.fire.x !== null && s.fire.z !== null ? { x: s.fire.x, z: s.fire.z } : null);
      if (!from || !ctx.isWater) return false;
      const last = bag.at;
      for (let i = 0; i < DRIFT.tries; i++) {
        const a = rand(seed, 'driftwood', bag.n, i, 'a') * Math.PI * 2;
        const r = DRIFT.near + rand(seed, 'driftwood', bag.n, i, 'r') * (DRIFT.far - DRIFT.near);
        const x = Math.round(from.x + Math.cos(a) * r), z = Math.round(from.z + Math.sin(a) * r);
        if (last && Math.hypot(x - last.x, z - last.z) < DRIFT.apart) continue;
        if (!open(x, z) || calmHome(ctx, x, z)) continue;
        bag.at = { x, z };
        bag.n++;
        return true;
      }
      return false;
    }
    return {
      tick: () => (s.boatRepaired && bag.at === null && s.played >= bag.next ? drift() : false),
      api: {
        get at() {
          return bag.at;
        },
        sail(x, z) {
          const first = boat === null;
          boat = { x, z };
          if (!bag.at || Math.hypot(x - bag.at.x, z - bag.at.z) > DRIFT.reach) return false;
          // She has to sail to it: a log found lying beside her where she is first seen (tied up at the pier
          // as the town opens) drifts off to somewhere else instead of paying.
          if (first) {
            if (!drift()) bag.at = null;
            return false;
          }
          bag.at = null;
          bag.next = s.played + DRIFT.again;
          ctx.addBlocks(DRIFT.blocks, null, 'salvage');
          return true;
        },
        lay(x, z) {
          bag.at = { x: Math.floor(x), z: Math.floor(z) };
          bag.n++;
        },
      },
    };
  },
});
