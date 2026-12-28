// Castaways (Sea, order 07): a thing met at sea, dealt by the deck (../deck/deck.rules.ts). Pure.
//
// A raft adrift with CAST.few or CAST.many people on it (by the seed), drifting the way the wind blows at
// CAST.drift columns a second (held where it would touch land). Within reach of her the free act "Take them
// aboard" (src/life/lights/sea/acts/castaways.act.ts) takes them: they are aboard her, and saved so. Sailed
// past (CAST.astern columns astern, or CAST.lost off however it lies) or left behind with the helm, the raft
// is gone, nobody on it having been the player's; the deck deals castaways again later.
//
// Those aboard come ashore the next time she lies at the home pier (the helm left at her berth): they join the
// town as settlers (the town's people, staffed as any are), and one of them points the way: the nearest find
// not yet seen, or dead lighthouse not yet seen, to the home pier is marked seen (a find rings its bell).
// Nobody is lost: aboard is saved; if her boat sinks they row home with her in the dinghy and come ashore at
// the home pier all the same; a ship's crew carries them until she is next left at the home pier.
//
// Its bag (`state.content.castaways`): aboard (people), landings (counted), last (the last landing: how many
// and the id pointed to, or null).

import { rand } from '@/core/rand';
import { mayGo } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { joinDeck, type Her } from '../deck/deck.rules';

export const CAST = {
  /** People on a raft: `few`, or one time in two `many`. */
  few: 2,
  many: 3,
  /** Columns a second the raft drifts, with the wind. */
  drift: 0.3,
  /** Columns from her within which they can be taken aboard. */
  reach: 4,
  /** The raft is gone this many columns astern; or this far off however it lies. */
  astern: 30,
  lost: 45,
  /** How high it stands (columns). */
  tall: 1.1,
} as const;

interface CastBag {
  aboard: number;
  landings: number;
  last: { n: number; pointed: string | null } | null;
}

/** The raft now (not saved). */
export interface Raft {
  x: number;
  z: number;
  /** People on it. */
  n: number;
}

/** What the castaways offer the act, the drawing and the scenes. */
export interface Castaways {
  /** The raft adrift now, or null. */
  readonly raft: Readonly<Raft> | null;
  /** People aboard her, waiting to come ashore at the home pier. */
  readonly aboard: number;
  /** Take them aboard (within CAST.reach of her bow, middle or stern): true if they came. */
  take(): boolean;
  /** Landings counted (the drawing says "Castaways ashore" as this rises), and the last one. */
  readonly landings: number;
  readonly last: Readonly<{ n: number; pointed: string | null }> | null;
}

const int = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0);

export default defineRules<CastBag, Castaways>({
  name: 'castaways',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const l = o.last && typeof o.last === 'object' ? (o.last as Record<string, unknown>) : null;
    return {
      aboard: int(o.aboard),
      landings: int(o.landings),
      last: l && int(l.n) > 0 ? { n: int(l.n), pointed: typeof l.pointed === 'string' ? l.pointed : null } : null,
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let raft: Raft | null = null, lost: number = CAST.lost;
    /** Where she was last told to be (the act takes them only within reach). */
    let her: { x: number; z: number; helm: boolean } | null = null;
    const water = (x: number, z: number): boolean => !ctx.isWater || ctx.isWater(Math.floor(x), Math.floor(z));

    /** One of them points the way: the nearest find or dead lighthouse not yet seen, to the home pier. */
    const point = (home: { x: number; z: number }): string | null => {
      let best: { id: string; d: number } | null = null;
      const consider = (id: string, x: number, z: number) => {
        if (s.seen.includes(id)) return;
        const d = Math.hypot(x + 0.5 - home.x, z + 0.5 - home.z);
        if (!best || d < best.d) best = { id, d };
      };
      for (const f of ctx.findsById.values()) if (f.kind !== 'rescue') consider(f.id, f.x, f.z);
      for (const l of ctx.lighthouseList?.() ?? []) if (!ctx.lighthouseLit?.(l.id)) consider(l.id, l.x, l.z);
      const id = (best as { id: string } | null)?.id ?? null;
      if (!id) return null;
      s.seen.push(id);
      const f = ctx.findsById.get(id);
      if (f) ctx.emit('found', { id, kind: f.kind, x: f.x, z: f.z });
      return id;
    };

    joinDeck(ctx, {
      name: 'castaways',
      still: true,
      tall: CAST.tall,
      begin(at, h, dealt) {
        lost = Math.max(CAST.lost, Math.hypot(at.x - h.x, at.z - h.z) + 15);
        raft = { x: at.x, z: at.z, n: rand(seed, 'castaways', dealt, 'n') < 0.5 ? CAST.few : CAST.many };
      },
      step(dt, h: Readonly<Her>) {
        const r = raft;
        if (!r) return false;
        const len = Math.hypot(h.wind.x, h.wind.z);
        if (len > 0) {
          const nx = r.x + (h.wind.x / len) * CAST.drift * dt, nz = r.z + (h.wind.z / len) * CAST.drift * dt;
          if (water(nx, nz)) {
            r.x = nx;
            r.z = nz;
          }
        }
        const d = Math.hypot(r.x - h.x, r.z - h.z);
        const [fx, fz] = directionOf(h.heading);
        const astern = (r.x - h.x) * fx + (r.z - h.z) * fz < 0;
        // (Sea 52: never out of the picture before her eyes.)
        if (((astern && d >= CAST.astern) || d >= lost || !h.helm) && mayGo(ctx, r.x, r.z, CAST.tall)) {
          raft = null;
          return false;
        }
        return true;
      },
      cut() {
        raft = null;
      },
      off: () => undefined,
      always(_dt, h) {
        her = { x: h.x, z: h.z, helm: h.helm };
        if (!h.docked || bag.aboard <= 0) return;
        // Ashore at the home pier: settlers.
        const n = bag.aboard;
        bag.aboard = 0;
        s.people += n;
        ctx.restaff();
        bag.landings++;
        bag.last = { n, pointed: point(h.home) };
        ctx.emit('changed', null);
      },
    });

    return {
      api: {
        get raft() {
          return raft;
        },
        get aboard() {
          return bag.aboard;
        },
        take() {
          const r = raft;
          if (!r || !her || !her.helm || Math.hypot(r.x - her.x, r.z - her.z) > CAST.reach + 2) return false;
          bag.aboard += r.n;
          raft = null;
          ctx.emit('changed', null);
          return true;
        },
        get landings() {
          return bag.landings;
        },
        get last() {
          return bag.last;
        },
      },
    };
  },
});
