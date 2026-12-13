// Cast the net (Sea, order 04): a shoal fished from the boat. The crew throw a net over the bar; NET.haul
// seconds on it comes back aboard and pays NET.gold of fish. Each shoal may be fished once a town day.
//
// Its bag (`state.content.net`): the town day each shoal was last fished, and the haul still to come in.

import { key } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';
import { TOWN_DAY } from '@/empire/lights/home/tuning';

export const NET = {
  /** The pay: gold. */
  gold: 25,
  /** Seconds of play from the throw to the fish aboard. */
  haul: 2.6,
} as const;

export interface NetBag {
  /** The town day each shoal was last fished (by its find's id). */
  days: Record<string, number>;
  /** A net in the water: whose shoal, where, and when it comes aboard (seconds of play). */
  due: { id: string; x: number; z: number; at: number } | null;
}

export interface Net {
  /** May this shoal be fished now (not yet today, no net in the water)? */
  can(id: string): boolean;
  /** Fished already this town day. */
  fished(id: string): boolean;
  /** Throws the net over the shoal at (x, z) (columns). False: it may not be fished now. */
  cast(id: string, x: number, z: number): boolean;
  /** The net in the water now: over which shoal, and how far through the haul it is (0 to 1). */
  readonly out: { id: string; x: number; z: number; k: number } | null;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);

export default defineRules<NetBag, Net>({
  name: 'net',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const days: Record<string, number> = {};
    if (o.days && typeof o.days === 'object') for (const [id, d] of Object.entries(o.days as Record<string, unknown>)) if (typeof d === 'number' && Number.isFinite(d)) days[id] = Math.floor(d);
    const due = o.due as Record<string, unknown> | null | undefined;
    return {
      days,
      due: due && typeof due === 'object' && typeof due.id === 'string' ? { id: due.id, x: Math.floor(num(due.x, 0)), z: Math.floor(num(due.z, 0)), at: num(due.at, 0) } : null,
    };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const today = (): number => Math.floor(s.played / TOWN_DAY);
    const fished = (id: string): boolean => bag.days[id] === today();
    const can = (id: string): boolean => s.boatRepaired && !bag.due && !fished(id);
    return {
      tick() {
        const d = bag.due;
        if (!d || s.played < d.at) return false;
        bag.due = null;
        ctx.payGold(NET.gold, key(d.x, 0, d.z), 'salvage');
        return true;
      },
      api: {
        can,
        fished,
        cast(id, x, z) {
          if (!can(id)) return false;
          bag.days[id] = today();
          bag.due = { id, x: Math.floor(x), z: Math.floor(z), at: s.played + NET.haul };
          return true;
        },
        get out() {
          const d = bag.due;
          return d ? { id: d.id, x: d.x, z: d.z, k: Math.max(0, Math.min(1, 1 - (d.at - s.played) / NET.haul)) } : null;
        },
      },
    };
  },
});
