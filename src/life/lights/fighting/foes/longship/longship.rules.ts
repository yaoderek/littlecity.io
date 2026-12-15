// The raiders' longship (Fighting, order 06a): an armed foe the duel's rules run (../../duel/duel.rules.ts), the
// one the fleet is sized against. 3 hits, one gun of reach 8.5 (hers is 12), it hunts the nearest of her ships
// inside its home water at 0.8 of the first boat's speed, never boards, and sinks when beaten. Drawn by 06b.
//
// Any content places a band by its own name: `placeLongships(ctx, id, n, home, radius)` lays n longships on the
// open water nearest `home` (once the water is known), LONGSHIP.apart columns apart, each inside a home circle of
// `radius`; `beaten(ctx, id)` answers when every one of them is sunk. Lighthouse 6 (the Red Fort) asks it of
// five, Lighthouse 8 (the Anchorage) of fourteen beside two sloops. Pure.
//
// Its bag (`state.content.longship`): each band by its id: each ship's place, bow, hits taken and sunk; and each
// band asked for before the water was known.

import { HELM } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import type { FoeArms } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';

/**
 * (Sea 18) Its hull as it is drawn (columns): the raiders' longship (src/parts/raid/longship.ts `LONGSHIP_SPEC`, 5.4 by
 * 1.2) at the size the sea draws it (the battle's `LONG_SIZE`, 0.72). Every craft keeps off this rectangle.
 * (Fighting 06c: the spec leaves its curled stem and stern posts out, so it is drawn a little smaller, at
 * ./longship.show.ts `SIZE`, for the whole drawing to lie inside this; measured in ../../fleet/hulls.test.ts. Its
 * oars lie inside the water every craft keeps off it, FLEET.room.)
 */
export const LONGSHIP_LONG = 5.4 * 0.72;
export const LONGSHIP_BEAM = 1.2 * 0.72;

export const LONGSHIP = {
  hits: 3,
  /**
   * Its one gun. The reload and the lay are the fleet's sizing (../../fleet/fleet.sizing.test.ts): three cogs beat
   * three, lose to five. Reload 6 (from 5.0). Lay 2 (from 3, order 05f): since the duel's hunter wears off to 13
   * columns after each shot, beyond this gun's reach of 8, the lay is what paces its shots, not the reload.
   * Fighting 06c: her ships now each fire from their own station round it, never heaped where only one could bear,
   * and are hit at their hulls as drawn: lay 1.5 (from 2: at 2 three cogs beat five in 9 fights of 30) and reach 8.5
   * (from 8: at 8 three cogs lost to five in only 79% of 300 seeds; 150 seeds at 8.5: 89% cheap wins over three,
   * 92% lost to five, every fight of a galleon and three cogs won).
   */
  armed: { reach: 8.5, lay: 1.5, wait: 6, reload: 6.0 } as FoeArms,
  /** Columns a second: 0.8 of the first boat's top speed. */
  speed: 0.8 * HELM.top,
  /** Open water this many columns all round where one is laid; ships of a band this many columns apart; searched out this far. */
  clear: 1,
  apart: 5,
  search: 40,
  /** At most this many in one band. */
  most: 40,
} as const;

export interface LongshipShip {
  x: number;
  z: number;
  heading: number;
  taken: number;
  sunk: boolean;
}

export interface LongshipBand {
  home: { x: number; z: number; r: number };
  ships: LongshipShip[];
}

export interface LongshipBag {
  bands: Record<string, LongshipBand>;
  /** Asked for before the water was known: laid on the first tick that knows it. */
  waiting: Record<string, { x: number; z: number; r: number; n: number }>;
}

export interface Longships {
  /** Places band `id` of n longships on the open water nearest `home`, its home water a circle of `radius`; nothing if already placed. */
  place(id: string, n: number, home: { x: number; z: number }, radius: number): void;
  /** Lays band `id` at these points now (a prepared scene), its home water the circle `home`. */
  lay(id: string, at: readonly { x: number; z: number; heading: number }[], home: { x: number; z: number; r: number }): void;
  /** Every longship of band `id` is sunk (false: no such band). */
  beaten(id: string): boolean;
  /** Longships of band `id` still afloat. */
  afloat(id: string): number;
  readonly bands: Readonly<Record<string, Readonly<LongshipBand>>>;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const circle = (x: unknown): { x: number; z: number; r: number } | null => {
  const o = rec(x);
  return Number.isFinite(o.x) && Number.isFinite(o.z) && num(o.r, 0) > 0 ? { x: o.x as number, z: o.z as number, r: o.r as number } : null;
};
/** Foe ids: `longship-<band>-<i>`. */
export const longshipId = (id: string, i: number): string => `longship-${id}-${i}`;
const ofId = (fid: string): [string, number] | null => {
  const m = /^longship-(.+)-(\d+)$/.exec(fid);
  return m ? [m[1]!, Number(m[2])] : null;
};

/** Each empire's longships, by its context (so other content asks through `placeLongships` and `beaten`). */
const byCtx = new WeakMap<Ctx, Longships>();

/** Places band `id` of n longships on the open water nearest `home` (once), its home water a circle of `radius`. */
export function placeLongships(ctx: Ctx, id: string, n: number, home: { x: number; z: number }, radius: number): void {
  byCtx.get(ctx)?.place(id, n, home, radius);
}

/**
 * (Lighthouses 08) Lays band `id` at these points now, its home water the circle `home`: a lighthouse's own harbour
 * (the Red Fort's berths by their jetty), not the open water `placeLongships` looks for. Replaces any band of that id.
 */
export function layLongships(ctx: Ctx, id: string, at: readonly { x: number; z: number; heading: number }[], home: { x: number; z: number; r: number }): void {
  byCtx.get(ctx)?.lay(id, at, home);
}

/** Every longship of band `id` is sunk. */
export function beaten(ctx: Ctx, id: string): boolean {
  return byCtx.get(ctx)?.beaten(id) ?? false;
}

export default defineRules<LongshipBag, Longships>({
  name: 'longship',
  read(saved) {
    const o = rec(saved);
    const bands: Record<string, LongshipBand> = {};
    for (const [id, raw] of Object.entries(rec(o.bands))) {
      const b = rec(raw), home = circle(b.home);
      if (!home || !Array.isArray(b.ships)) continue;
      const ships: LongshipShip[] = [];
      for (const r of b.ships.slice(0, LONGSHIP.most)) {
        const s = rec(r);
        if (!Number.isFinite(s.x) || !Number.isFinite(s.z)) continue;
        const sunk = s.sunk === true;
        ships.push({ x: s.x as number, z: s.z as number, heading: num(s.heading, 0), taken: sunk ? LONGSHIP.hits : Math.max(0, Math.min(LONGSHIP.hits - 1, Math.floor(num(s.taken, 0)))), sunk });
      }
      if (ships.length) bands[id] = { home, ships };
    }
    const waiting: LongshipBag['waiting'] = {};
    for (const [id, raw] of Object.entries(rec(o.waiting))) {
      const c = circle(raw), n = Math.floor(num(rec(raw).n, 0));
      if (c && n > 0 && !bands[id]) waiting[id] = { ...c, n: Math.min(n, LONGSHIP.most) };
    }
    return { bands, waiting };
  },
  install({ ctx, bag }) {
    // (Sea 19b) Laid only on water nothing is built in.
    const open = (x: number, z: number): boolean => {
      const sea = craftSea(ctx.isWater, ctx.world)!;
      for (let dz = -LONGSHIP.clear; dz <= LONGSHIP.clear; dz++) for (let dx = -LONGSHIP.clear; dx <= LONGSHIP.clear; dx++) if (!sea(x + dx, z + dz)) return false;
      return true;
    };
    /** n open-water points nearest (x, z), LONGSHIP.apart apart, ring by ring outward. */
    function spots(x: number, z: number, n: number): { x: number; z: number }[] {
      const out: { x: number; z: number }[] = [];
      const cx = Math.floor(x), cz = Math.floor(z);
      for (let r = 0; r <= LONGSHIP.search && out.length < n; r++)
        for (let dz = -r; dz <= r && out.length < n; dz++)
          for (let dx = -r; dx <= r && out.length < n; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || !open(cx + dx, cz + dz)) continue;
            const p = { x: cx + dx + 0.5, z: cz + dz + 0.5 };
            if (out.every((q) => Math.hypot(q.x - p.x, q.z - p.z) >= LONGSHIP.apart)) out.push(p);
          }
      return out;
    }
    function settle(id: string, c: { x: number; z: number; r: number; n: number }): boolean {
      if (!ctx.isWater) return false;
      const at = spots(c.x, c.z, c.n);
      if (!at.length) return false;
      bag.bands[id] = { home: { x: c.x, z: c.z, r: Math.max(1, c.r) }, ships: at.map((p) => ({ ...p, heading: 0, taken: 0, sunk: false })) };
      delete bag.waiting[id];
      return true;
    }
    const shipOf = (fid: string): LongshipShip | null => {
      const k = ofId(fid);
      return k ? (bag.bands[k[0]]?.ships[k[1]] ?? null) : null;
    };
    ctx.claimFoes(
      'longship',
      () =>
        Object.entries(bag.bands).flatMap(([id, b]) =>
          b.ships.flatMap((s, i) =>
            s.sunk
              ? []
              : [{ id: longshipId(id, i), x: s.x, z: s.z, heading: s.heading, long: LONGSHIP_LONG, beam: LONGSHIP_BEAM, hits: LONGSHIP.hits, taken: s.taken, afloat: true, armed: LONGSHIP.armed, boards: false, moves: 'hunt' as const, home: b.home, speed: LONGSHIP.speed }],
          ),
        ),
      (fid) => {
        const s = shipOf(fid);
        if (!s || s.sunk) return;
        s.taken++;
        if (s.taken >= LONGSHIP.hits) s.sunk = true;
        ctx.emit('changed', null);
      },
      {
        moved(fid, x, z, heading) {
          const s = shipOf(fid);
          if (s && !s.sunk) Object.assign(s, { x, z, heading });
        },
        whole(fid) {
          const s = shipOf(fid);
          if (s && !s.sunk) s.taken = 0;
        },
      },
    );
    const api: Longships = {
      place(id, n, home, radius) {
        const k = Math.min(LONGSHIP.most, Math.floor(n));
        if (bag.bands[id] || bag.waiting[id] || !(k > 0) || !Number.isFinite(home.x) || !Number.isFinite(home.z) || !(radius > 0)) return;
        const c = { x: home.x, z: home.z, r: radius, n: k };
        if (!settle(id, c)) bag.waiting[id] = c;
      },
      lay(id, at, home) {
        const ships = at.filter((p) => [p.x, p.z, p.heading].every(Number.isFinite)).slice(0, LONGSHIP.most);
        if (!ships.length) return;
        bag.bands[id] = { home: { x: home.x, z: home.z, r: Math.max(1, home.r) }, ships: ships.map((p) => ({ x: p.x, z: p.z, heading: p.heading, taken: 0, sunk: false })) };
        delete bag.waiting[id];
      },
      beaten: (id) => !!bag.bands[id] && bag.bands[id]!.ships.every((s) => s.sunk),
      afloat: (id) => bag.bands[id]?.ships.filter((s) => !s.sunk).length ?? 0,
      get bands() {
        return bag.bands;
      },
    };
    byCtx.set(ctx, api);
    return {
      tick() {
        let changed = false;
        for (const [id, c] of Object.entries(bag.waiting)) if (settle(id, c)) changed = true;
        return changed;
      },
      api,
    };
  },
});
