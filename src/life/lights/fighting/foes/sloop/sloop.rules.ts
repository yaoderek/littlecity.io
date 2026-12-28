// The wreckers' sloop (Fighting, order 05a): an armed foe that the duel's rules run (../../duel/duel.rules.ts).
// 7 hits (6 till Fighting 32), one gun a side of reach 12.5 (hers is 19: at 14 she fires and it cannot) firing every 11 s
// at most, it hunts her inside its home water, closes alongside once a ball has hit her and throws grapnels beam to
// beam, at 1.2 times the first boat's speed. Beaten, it does
// not sink: it strikes its flag and lies still, a prize the helm can take ("Take her"). Drawn by 05b.
//
// Any content places one by its own name: `placeSloop(ctx, id, home, radius)` lays it on the open water nearest
// `home` (once the water is known), inside a home circle of `radius`; `beaten(ctx, id)` and `taken(ctx, id)`
// answer for it. Lighthouse 4 (Wreckers' Rock) places `wreckers` and asks `beaten(ctx, 'wreckers')` in its claim's
// `ready()`. Pure.
//
// (Lighthouses 07) One added option: `placeSloop(…, holds)` lays one that holds its place (`moves: 'hold'`) until a
// ship of hers it sees comes within `holds` columns of it, and hunts from then on (`woke`, saved). Left out: it hunts.
//
// Its bag (`state.content.sloop`): each sloop by its id: where it lies, its bow, its home, the hits it has taken,
// struck (beaten, flag down) and won (taken by her); and each one asked for before the water was known.

import { HELM } from '@/empire/voyage/sailing';
import { craftSea, nearestClear, solidOfSea } from '@/empire/voyage/solid';
import { shipsSeen, type FoeArms } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { mayBeLaid, nowAndThen, pageOpens } from '../unseen';

export const SLOOP = {
  hits: 7,
  /** Her hull's radius for a ball (columns): within this of her middle a ball strikes her. */
  r: 1.2,
  armed: { reach: 12.5, lay: 3, wait: 8, reload: 11 } as FoeArms,
  /** Columns a second: 1.2 times the first boat's top speed (she cannot outrun it: she leaves its home water or fights). */
  speed: 1.2 * HELM.top,
  /** Open water this many columns all round where it is laid; searched out to this many columns from its home. */
  clear: 1,
  search: 40,
} as const;

/** Her length as she is drawn, on the water (columns): what a ring laid round her hull is sized by. */
export const SLOOP_LONG = 4.0;
/** Her beam as she is drawn (columns): with her length, the hull a ship laid alongside keeps clear of. */
export const SLOOP_BEAM = 1.2;
/**
 * (Fighting 06c) Her drawing was 4.8 long with its bowsprit, 1.32 abeam: drawn at this size it is her 4 by 1.2
 * (measured in ../../fleet/hulls.test.ts), the duel's sizing kept; and laid this far astern, so the drawn hull's
 * middle is where she is.
 */
export const SLOOP_DRAWN = 0.83;
export const SLOOP_MIDDLE = 0.35;

export interface SloopHome {
  x: number;
  z: number;
}

export interface SloopShip {
  x: number;
  z: number;
  heading: number;
  home: { x: number; z: number; r: number };
  taken: number;
  struck: boolean;
  won: boolean;
  /** (Lighthouses 07) It holds its place until a ship of hers comes within this many columns, then hunts (left out: it hunts). */
  holds?: number;
  /** It has seen her within `holds`: it hunts. */
  woke?: boolean;
}

export interface SloopBag {
  ships: Record<string, SloopShip>;
  /** Asked for before the water was known: laid on the first tick that knows it. */
  waiting: Record<string, { x: number; z: number; r: number; holds?: number }>;
}

export interface Sloops {
  /** Places sloop `id` on the open water nearest `home`, its home water a circle of `radius` there; nothing if already placed. `holds`: it holds till she is that near. */
  place(id: string, home: SloopHome, radius: number, holds?: number): void;
  /** Lays sloop `id` at (x, z) now, its bow at `heading` (a prepared scene), its home water the circle `home`. */
  lay(id: string, x: number, z: number, heading: number, home: { x: number; z: number; r: number }): void;
  /** Struck (beaten): its flag is down, whether or not it has been taken since. */
  beaten(id: string): boolean;
  /** Taken by her: one of her ships now. */
  taken(id: string): boolean;
  /** Every sloop placed. */
  readonly ships: Readonly<Record<string, Readonly<SloopShip>>>;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const circle = (x: unknown): { x: number; z: number; r: number } | null => {
  const o = rec(x);
  return Number.isFinite(o.x) && Number.isFinite(o.z) && num(o.r, 0) > 0 ? { x: o.x as number, z: o.z as number, r: o.r as number } : null;
};
const foeId = (id: string): string => `sloop-${id}`;
const holdsOf = (x: unknown): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : undefined);

/** Each empire's sloops, by its context (so other content asks through `placeSloop`, `beaten`, `taken`). */
const byCtx = new WeakMap<Ctx, Sloops>();

/** Places sloop `id` on the open water nearest `home` (once), its home water a circle of `radius`; `holds`: it holds its place till she is that near. */
export function placeSloop(ctx: Ctx, id: string, home: SloopHome, radius: number, holds?: number): void {
  byCtx.get(ctx)?.place(id, home, radius, holds);
}

/** Sloop `id` has struck its flag (beaten). */
export function beaten(ctx: Ctx, id: string): boolean {
  return byCtx.get(ctx)?.beaten(id) ?? false;
}

/** Sloop `id` was taken by her. */
export function taken(ctx: Ctx, id: string): boolean {
  return byCtx.get(ctx)?.taken(id) ?? false;
}

export default defineRules<SloopBag, Sloops>({
  name: 'sloop',
  read(saved) {
    const o = rec(saved);
    const ships: Record<string, SloopShip> = {};
    for (const [id, raw] of Object.entries(rec(o.ships))) {
      const s = rec(raw), home = circle(s.home);
      if (!home || !Number.isFinite(s.x) || !Number.isFinite(s.z)) continue;
      const struck = s.struck === true;
      ships[id] = {
        x: s.x as number,
        z: s.z as number,
        heading: num(s.heading, 0),
        home,
        taken: struck ? SLOOP.hits : Math.max(0, Math.min(SLOOP.hits - 1, Math.floor(num(s.taken, 0)))),
        struck,
        won: struck && s.won === true,
      };
      const holds = holdsOf(s.holds);
      if (holds !== undefined) Object.assign(ships[id]!, { holds, woke: s.woke === true });
    }
    const waiting: SloopBag['waiting'] = {};
    for (const [id, raw] of Object.entries(rec(o.waiting))) {
      const c = circle(raw), holds = holdsOf(rec(raw).holds);
      if (c && !ships[id]) waiting[id] = holds !== undefined ? { ...c, holds } : c;
    }
    return { ships, waiting };
  },
  install({ ctx, bag }) {
    pageOpens(ctx);
    const looks = nowAndThen(ctx);
    // (Sea 19b) Laid only on water nothing is built in.
    const open = (x: number, z: number): boolean => {
      const sea = craftSea(ctx.isWater, ctx.world)!;
      for (let dz = -SLOOP.clear; dz <= SLOOP.clear; dz++) for (let dx = -SLOOP.clear; dx <= SLOOP.clear; dx++) if (!sea(x + dx, z + dz)) return false;
      return true;
    };
    /** The open water nearest (x, z), ring by ring outward. */
    function nearest(x: number, z: number): { x: number; z: number } | null {
      const cx = Math.floor(x), cz = Math.floor(z);
      for (let r = 0; r <= SLOOP.search; r++)
        for (let dz = -r; dz <= r; dz++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
            if (open(cx + dx, cz + dz)) return { x: cx + dx + 0.5, z: cz + dz + 0.5 };
          }
      return null;
    }
    function lay(id: string, x: number, z: number, heading: number, home: { x: number; z: number; r: number }): void {
      bag.ships[id] = { x, z, heading, home: { x: home.x, z: home.z, r: Math.max(1, home.r) }, taken: 0, struck: false, won: false };
      delete bag.waiting[id];
    }
    function settle(id: string, c: { x: number; z: number; r: number; holds?: number }): boolean {
      if (!ctx.isWater) return false;
      const at = nearest(c.x, c.z);
      if (!at) return false;
      // (Platform 37) Its whole hull clear, turned if need be: one clear column round its middle left its bow half a column in its own pier.
      const lie = nearestClear(solidOfSea(craftSea(ctx.isWater, ctx.world)!), { ...at, heading: 0, long: SLOOP_LONG, beam: SLOOP_BEAM }, 3) ?? { ...at, heading: 0 };
      // (Fighting 48) Never before her eyes: it waits.
      if (!mayBeLaid(ctx, lie.x, lie.z)) return false;
      bag.ships[id] = { x: lie.x, z: lie.z, heading: lie.heading, home: { x: c.x, z: c.z, r: Math.max(1, c.r) }, taken: 0, struck: false, won: false, ...(c.holds !== undefined ? { holds: c.holds, woke: false } : {}) };
      delete bag.waiting[id];
      return true;
    }
    function place(id: string, home: SloopHome, radius: number, holds?: number): void {
      if (bag.ships[id] || bag.waiting[id] || !Number.isFinite(home.x) || !Number.isFinite(home.z) || !(radius > 0)) return;
      const h = holdsOf(holds);
      const c = { x: home.x, z: home.z, r: radius, ...(h !== undefined ? { holds: h } : {}) };
      if (!settle(id, c)) bag.waiting[id] = c;
    }
    const ofFoe = (fid: string): [string, SloopShip] | null => {
      if (!fid.startsWith('sloop-')) return null;
      const id = fid.slice(6), s = bag.ships[id];
      return s ? [id, s] : null;
    };
    ctx.claimFoes(
      'sloop',
      () =>
        Object.entries(bag.ships)
          .filter(([, s]) => !s.struck)
          .map(([id, s]) => ({
            id: foeId(id),
            x: s.x,
            z: s.z,
            heading: s.heading,
            r: SLOOP.r,
            long: SLOOP_LONG,
            beam: SLOOP_BEAM,
            hits: SLOOP.hits,
            taken: s.taken,
            afloat: true,
            armed: SLOOP.armed,
            boards: true,
            moves: s.holds !== undefined && !s.woke ? ('hold' as const) : ('hunt' as const),
            home: s.home,
            speed: SLOOP.speed,
          })),
      (fid) => {
        const s = ofFoe(fid)?.[1];
        if (!s || s.struck) return;
        s.taken++;
        if (s.taken >= SLOOP.hits) s.struck = true;
        ctx.emit('changed', null);
      },
      {
        moved(fid, x, z, heading) {
          const s = ofFoe(fid)?.[1];
          if (s && !s.struck) Object.assign(s, { x, z, heading });
        },
        whole(fid) {
          const s = ofFoe(fid)?.[1];
          if (s && !s.struck) s.taken = 0;
        },
        prizes: () =>
          Object.entries(bag.ships)
            .filter(([, s]) => s.struck && !s.won)
            .map(([id, s]) => ({ id: foeId(id), x: s.x, z: s.z, heading: s.heading, long: SLOOP_LONG, beam: SLOOP_BEAM })),
        taken(fid) {
          const s = ofFoe(fid)?.[1];
          if (s?.struck) s.won = true;
        },
      },
    );
    const api: Sloops = {
      place,
      lay,
      beaten: (id) => bag.ships[id]?.struck ?? false,
      taken: (id) => bag.ships[id]?.won ?? false,
      get ships() {
        return bag.ships;
      },
    };
    byCtx.set(ctx, api);
    return {
      tick() {
        let changed = false;
        if (looks()) for (const [id, c] of Object.entries(bag.waiting)) if (settle(id, c)) changed = true;
        // One that holds wakes once a ship of hers it sees comes within `holds` of it.
        for (const s of Object.values(bag.ships)) {
          if (s.holds === undefined || s.woke || s.struck) continue;
          if (shipsSeen(ctx).some((o) => Math.hypot(o.x - s.x, o.z - s.z) <= s.holds!)) {
            s.woke = true;
            changed = true;
          }
        }
        return changed;
      },
      api,
    };
  },
});
