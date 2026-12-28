// The raiders' longship (Fighting, order 06a): an armed foe the duel's rules run (../../duel/duel.rules.ts), the
// one the fleet is sized against. 3 hits, one gun of reach 10.6 (hers is 19), it hunts the nearest of her ships
// inside its home water at 0.8 of the first boat's speed, never boards, and sinks when beaten. Drawn by 06b.
//
// Any content places a band by its own name: `placeLongships(ctx, id, n, home, radius)` lays n longships on the
// open water nearest `home` (once the water is known), LONGSHIP.apart columns apart, each inside a home circle of
// `radius`; `beaten(ctx, id)` answers when every one of them is sunk. Lighthouse 6 (the Red Fort) asks it of
// five, Lighthouse 8 (the Anchorage) of fourteen beside two sloops. Pure.
//
// Its bag (`state.content.longship`): each band by its id: each ship's place, bow, hits taken and sunk; and each
// band asked for before the water was known.

import { directionOf, HELM, hullGap } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import type { FoeArms, FoeMoves } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { mayBeLaid, nowAndThen, pageOpens } from '../unseen';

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
  armed: { reach: 10.6, lay: 1.5, wait: 6, reload: 6.0 } as FoeArms,
  /** Columns a second: 0.8 of the first boat's top speed. */
  speed: 0.8 * HELM.top,
  /** Open water this many columns all round where one is laid; ships of a band this many columns apart; searched out this far. */
  clear: 1,
  apart: 5,
  search: 40,
  /** At most this many in one band. */
  most: 40,
} as const;

/**
 * (Lighthouses 08b) Longships laid at berths (a harbour's own, `layLongships`) lie apart: each a little off its berth
 * if it must, its bow kept, with BERTH.apart columns of water between hulls as drawn, and its hull and its oars
 * (BERTH.oars past its beam each side) on water nothing is built in (off the pier's planks). Searched BERTH.reach
 * columns round its berth, sideways first; a berth with no such water nearby keeps its point.
 */
export const BERTH = { apart: 2, oars: 0.9, step: 0.5, reach: 8 } as const;

/** Moved apart off the berths, and off these columns besides (`layLongships`). */
export interface Apart {
  off(x: number, z: number): boolean;
}

/** Berths moved apart on this water (`sea`: whole columns a craft may lie in). Pure. */
export function berthsApart(at: readonly { x: number; z: number; heading: number }[], sea: (x: number, z: number) => boolean): { x: number; z: number; heading: number }[] {
  const half = LONGSHIP_LONG / 2, wide = LONGSHIP_BEAM / 2 + BERTH.oars;
  const fits = (x: number, z: number, heading: number): boolean => {
    const [fx, fz] = directionOf(heading);
    for (let u = -half; u <= half + 1e-9; u += 0.25)
      for (let v = -wide; v <= wide + 1e-9; v += 0.25) if (!sea(Math.floor(x + u * fx - v * fz), Math.floor(z + u * fz + v * fx))) return false;
    return true;
  };
  const offs: { s: number; a: number; c: number }[] = [];
  const n = Math.round(BERTH.reach / BERTH.step);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) offs.push({ s: i * BERTH.step, a: j * BERTH.step, c: Math.hypot(i * BERTH.step, 1.5 * j * BERTH.step) });
  offs.sort((p, q) => p.c - q.c || Math.abs(p.a) - Math.abs(q.a) || p.s - q.s || p.a - q.a);
  const out: { x: number; z: number; heading: number }[] = [];
  for (const b of at) {
    const [fx, fz] = directionOf(b.heading);
    let got: { x: number; z: number; heading: number } | null = null;
    for (const o of offs) {
      const p = { x: b.x + o.a * fx - o.s * fz, z: b.z + o.a * fz + o.s * fx, heading: b.heading };
      if (!fits(p.x, p.z, p.heading)) continue;
      const box = { ...p, long: LONGSHIP_LONG, beam: LONGSHIP_BEAM };
      if (out.every((q) => hullGap(box, { ...q, long: LONGSHIP_LONG, beam: LONGSHIP_BEAM }) >= BERTH.apart - 1e-9)) {
        got = p;
        break;
      }
    }
    out.push(got ?? { x: b.x, z: b.z, heading: b.heading });
  }
  return out;
}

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

/**
 * (Home 34) A band that fights another way than LONGSHIP's, told by the content that laid it: the lesson's one longship,
 * which lies by the boat it robs and fires on nobody (`armed` null) till it is told to. Never saved.
 */
export interface BandWay {
  hits?: number;
  armed?: FoeArms | null;
  moves?: FoeMoves;
  /** The ship of hers it goes for (its craft key). */
  prefer?: string;
}

/** (Home 34) The lesson's band (../../fleet-lesson): its fight begins again after a load, so it is let go in the save. */
export const LESSON_BAND = 'fleet-lesson';

export interface Longships {
  /** Places band `id` of n longships on the open water nearest `home`, its home water a circle of `radius`; nothing if already placed. */
  place(id: string, n: number, home: { x: number; z: number }, radius: number): void;
  /** Lays band `id` at these points now (a prepared scene), its home water the circle `home`. */
  lay(id: string, at: readonly { x: number; z: number; heading: number }[], home: { x: number; z: number; r: number }, apart?: Apart): void;
  /** Every longship of band `id` is sunk (false: no such band). */
  beaten(id: string): boolean;
  /** Longships of band `id` still afloat. */
  afloat(id: string): number;
  readonly bands: Readonly<Record<string, Readonly<LongshipBand>>>;
  /** (Home 34) How band `id` fights from now on (null: as every longship). */
  way(id: string, way: BandWay | null): void;
  /** (Home 34) Hits a longship of band `id` takes. */
  hitsOf(id: string): number;
  /** (Home 34) Leaves ship `i` of band `id` no more than `left` hits. */
  weaken(id: string, i: number, left: number): void;
  /** (Home 34) Band `id` is gone, as if never laid. */
  drop(id: string): void;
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

/** (Home 34) The longships' own rules on a context, for the content that lays a band with a way of its own. */
export const longshipsOf = (ctx: Ctx): Longships | null => byCtx.get(ctx) ?? null;

/** Places band `id` of n longships on the open water nearest `home` (once), its home water a circle of `radius`. */
export function placeLongships(ctx: Ctx, id: string, n: number, home: { x: number; z: number }, radius: number): void {
  byCtx.get(ctx)?.place(id, n, home, radius);
}

/**
 * (Lighthouses 08) Lays band `id` at these points now, its home water the circle `home`: a lighthouse's own harbour
 * (the Red Fort's berths by their jetty), not the open water `placeLongships` looks for. Replaces any band of that id.
 * `apart` (08b): moved apart off the berths as `berthsApart` does, once the water is known, off the columns `off`
 * names besides (a pier drawn by its nation, not built).
 */
export function layLongships(ctx: Ctx, id: string, at: readonly { x: number; z: number; heading: number }[], home: { x: number; z: number; r: number }, apart?: Apart): void {
  byCtx.get(ctx)?.lay(id, at, home, apart);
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
      if (!home || !Array.isArray(b.ships) || id === LESSON_BAND) continue;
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
    pageOpens(ctx);
    const looks = nowAndThen(ctx);
    const byWay = new Map<string, BandWay>();
    const hitsOf = (id: string): number => byWay.get(id)?.hits ?? LONGSHIP.hits;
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
      // (Fighting 48) Never before her eyes: they wait.
      if (!at.every((p) => mayBeLaid(ctx, p.x, p.z))) return false;
      bag.bands[id] = { home: { x: c.x, z: c.z, r: Math.max(1, c.r) }, ships: at.map((p) => ({ ...p, heading: 0, taken: 0, sunk: false })) };
      delete bag.waiting[id];
      return true;
    }
    const shipOf = (fid: string): LongshipShip | null => {
      const k = ofId(fid);
      return k ? (bag.bands[k[0]]?.ships[k[1]] ?? null) : null;
    };
    const armsOf = (id: string): { armed?: FoeArms } => {
      const a = byWay.get(id)?.armed;
      return a === null ? {} : { armed: a ?? LONGSHIP.armed };
    };
    ctx.claimFoes(
      'longship',
      () =>
        Object.entries(bag.bands).flatMap(([id, b]) =>
          b.ships.flatMap((s, i) =>
            s.sunk
              ? []
              : [{ id: longshipId(id, i), x: s.x, z: s.z, heading: s.heading, long: LONGSHIP_LONG, beam: LONGSHIP_BEAM, hits: hitsOf(id), taken: s.taken, afloat: true, ...armsOf(id), boards: false, moves: byWay.get(id)?.moves ?? ('hunt' as const), home: b.home, speed: LONGSHIP.speed, ...(byWay.get(id)?.prefer ? { prefer: byWay.get(id)!.prefer! } : {}) }],
          ),
        ),
      (fid) => {
        const s = shipOf(fid);
        if (!s || s.sunk) return;
        s.taken++;
        if (s.taken >= hitsOf(ofId(fid)![0])) s.sunk = true;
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
      lay(id, at, home, apart) {
        let ships = at.filter((p) => [p.x, p.z, p.heading].every(Number.isFinite)).slice(0, LONGSHIP.most);
        if (!ships.length) return;
        // (Lighthouses 08b) A harbour's berths (`apart`) moved apart on the water as it is now.
        const sea = apart ? craftSea(ctx.isWater, ctx.world) : null;
        if (sea && apart) ships = berthsApart(ships, (x, z) => sea(x, z) && !apart.off(x, z));
        bag.bands[id] = { home: { x: home.x, z: home.z, r: Math.max(1, home.r) }, ships: ships.map((p) => ({ x: p.x, z: p.z, heading: p.heading, taken: 0, sunk: false })) };
        delete bag.waiting[id];
      },
      beaten: (id) => !!bag.bands[id] && bag.bands[id]!.ships.every((s) => s.sunk),
      afloat: (id) => bag.bands[id]?.ships.filter((s) => !s.sunk).length ?? 0,
      get bands() {
        return bag.bands;
      },
      way: (id, way) => void (way ? byWay.set(id, way) : byWay.delete(id)),
      hitsOf,
      weaken(id, i, left) {
        const s = bag.bands[id]?.ships[i];
        if (s && !s.sunk) s.taken = Math.max(s.taken, hitsOf(id) - Math.max(1, left));
      },
      drop(id) {
        delete bag.bands[id];
        byWay.delete(id);
        ctx.emit('changed', null);
      },
    };
    byCtx.set(ctx, api);
    return {
      tick() {
        let changed = false;
        if (looks()) for (const [id, c] of Object.entries(bag.waiting)) if (settle(id, c)) changed = true;
        return changed;
      },
      api,
    };
  },
});
