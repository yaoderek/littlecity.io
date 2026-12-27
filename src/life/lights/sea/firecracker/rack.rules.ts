// The Firecracker's rack (Fighting 44): the firework rockets in the tubes on her deck, her own and free. Pure. Owner: Fighting.
//
//   the rack   as many as she has tubes (src/empire/lights/sea/boats/firecracker.ts; one more a level of her guns' upgrade).
//              One fired, its tube stands empty; the empty ones fill one after another, `every` seconds each, wherever she is
//   by hand    at her helm a click takes one, and she flies it (../start.ts, the firework's own pilot)
//   by herself not steered, she takes them as her reload allows (../../fighting/fleet/fleet.rules.ts)
//
// Its bag (`state.content.firecracker`): by her id, how many stood ready at a time (seconds of play). A full rack is not kept.

import { boatOf } from '@/empire/lights/sea/boats';
import { levelsOf } from '@/empire/lights/sea/upgrades';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';

export interface RackBag {
  racks: Record<string, { n: number; at: number }>;
}

export interface Rack {
  /** How many she has tubes for (0: no such ship of hers). */
  most(ship: number): number;
  /** How many stand ready; and how far on the next one is, 0 to 1. */
  left(ship: number): number;
  filling(ship: number): number;
  /** One leaves its tube. False: they are all empty. */
  take(ship: number): boolean;
}

const racks = new WeakMap<Ctx, Rack>();
/** On a context, for the fleet's rules. */
export const rackOf = (ctx: Ctx): Rack | null => racks.get(ctx) ?? null;

export default defineRules<RackBag, Rack>({
  name: 'firecracker',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? (saved as { racks?: unknown }).racks : null) ?? {}, out: RackBag['racks'] = {};
    if (typeof o === 'object' && !Array.isArray(o))
      for (const [k, v] of Object.entries(o as Record<string, { n?: unknown; at?: unknown } | null>))
        if (/^\d+$/.test(k) && typeof v?.n === 'number' && typeof v.at === 'number' && Number.isFinite(v.n) && Number.isFinite(v.at)) out[k] = { n: Math.max(0, Math.floor(v.n)), at: v.at };
    return { racks: out };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const tubes = (ship: number): { rack: number; every: number } | null => {
      const kind = s.ships.find((x) => x.id === ship)?.kind, own = kind ? boatOf(kind)?.tubes : undefined;
      return own ? { rack: own.rack + levelsOf(s.sea?.up, String(ship)).guns, every: own.every } : null;
    };
    /** Her rack brought up to now; null: it is full. */
    const now = (ship: number): { n: number; at: number } | null => {
      const t = tubes(ship), r = bag.racks[ship];
      if (!t || !r) return null;
      const more = Math.max(0, Math.floor((s.played - r.at) / t.every));
      if (r.n + more >= t.rack) {
        delete bag.racks[ship];
        return null;
      }
      if (more) Object.assign(r, { n: r.n + more, at: r.at + more * t.every });
      return r;
    };
    const api: Rack = {
      most: (ship) => tubes(ship)?.rack ?? 0,
      left: (ship) => now(ship)?.n ?? api.most(ship),
      filling(ship) {
        const r = now(ship), t = tubes(ship);
        return r && t ? Math.max(0, Math.min(1, (s.played - r.at) / t.every)) : 0;
      },
      take(ship) {
        const n = api.left(ship);
        if (n <= 0) return false;
        const r = bag.racks[ship];
        if (r) r.n = n - 1;
        else bag.racks[ship] = { n: n - 1, at: s.played };
        ctx.emit('changed', null);
        return true;
      },
    };
    racks.set(ctx, api);
    return { api };
  },
});
