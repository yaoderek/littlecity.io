// Whirlpools (Sea 30, "a hostile sea"). Pure.
//
// Derek, 2026-12-16: "We could add some stuff from the Odyssey: whirlpools that might eat your boat."
//
// A few fixed whirlpools, each named, laid by hand on World 10's chart (WHIRLPOOLS): in open deep water far from home
// and in one narrow sound, never on the only way to a place (the test holds each in open water, clear of every place,
// lighthouse and wonder). Each has a reach (`r`, columns): inside it the sea runs round and in toward its eye.
//
//   the current  at `d` columns from the eye, u = 1 - d / r (0 at its rim, 1 at the eye): the water runs round the
//                eye at POOL.swirl × u^0.7 columns a second (anticlockwise seen from above) and in toward it at
//                POOL.pull × u^1.5, and turns a ship's bow round with it at POOL.turn × u^1.3 degrees a second
//                (`flowAt`). Her ship at the helm is carried so by the sea (src/life/lights/sea/start.ts): under full
//                sail straight out she escapes from all but its inner part; a slow ship, or one her hits have
//                crippled (the duel's limp), struggles from further out.
//   the eye      a ship of hers whose middle comes within the eye (POOL.eye, at least, or POOL.eyeOf of its reach) is
//                dragged under and lost for good: the duel sinks it (`hurtShip`, as a fight does: Fighting 12).
//                (Sea 51) Never the first boat: past THROWN of the way in it is thrown out again, a hit the worse, its last never.
//   her fleet    a ship of hers following her that strays within POOL.catch of its reach is caught (the kraken's grip,
//                ../../../fighting/kraken/held.ts: it goes where the current takes it and fires no gun), fighting
//                its way out toward her at POOL.resist columns a second (less as its hull is hurt); out of the catch it
//                is let go, at the eye it is lost.
//
// Its bag (`state.content.whirlpool`): the whirlpools she has seen (first sight: the show names it and warns), and
// her ships each has taken. Nothing else is saved: the current is where the whirlpool is.

import { atHelmOf, goneOf, shipsSeen, type FoeCraft } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { itemOf } from '@/empire/lights/sea/items';
import { hullLeft, hurtShip } from '../../../fighting/duel/duel.rules';
import { gripShip } from '../../../fighting/kraken/held';

/** One whirlpool on the chart: its id (its name's line: `whirlpool.name.<id>`), its eye (columns) and its reach. */
export interface Whirlpool {
  id: string;
  x: number;
  z: number;
  r: number;
}

/**
 * The chart's whirlpools (World 10's chart, seed-free: the chart is the same on every seed). The Maw in the wide deep
 * water east of the Strait's islands; the Kettle off the Old Country's east shore; the Spindle in the open sea between
 * the Red Sails' waters and the Middle; the Throat in a sound of the Drowned Reach's west side, off its long west
 * island (it leaves a passage either side). (World 15: the Throat moved with the Reach to the chart's corner, out of the
 * near sea's lane where it had come to lie a hundred columns from home.)
 */
export const WHIRLPOOLS: readonly Whirlpool[] = [
  { id: 'maw', x: 700, z: 520, r: 18 },
  // (World 26: further west than it was, for the port of Drumhill.)
  { id: 'kettle', x: 154, z: 786, r: 15 },
  { id: 'spindle', x: 560, z: 612, r: 13 },
  { id: 'throat', x: 40, z: 174, r: 10 },
];

export const POOL = {
  /** Columns a second the water runs round the eye, and in toward it, at the eye (less outward: `flowAt`). */
  swirl: 4.4,
  pull: 4.2,
  /** Degrees a second it turns a ship's bow round with it, at the eye. */
  turn: 38,
  /** The eye: columns at least, or this share of the reach. */
  eye: 1.3,
  eyeOf: 0.075,
  /** Her fleet: caught within this share of the reach; fighting out toward her at `resist` columns a second (whole). */
  catch: 0.72,
  resist: 1.55,
  /** A hurt ship of her fleet fights the current this much less at its last hit. */
  hurt: 0.6,
  /** She has seen a whirlpool within this many columns of its rim. */
  sees: 34,
  /** Hits the eye does: whatever is left. */
  lost: 999,
} as const;

/** The current at a point inside a whirlpool's reach. */
export interface Flow {
  /** The whirlpool. */
  id: string;
  /** Columns a second the sea carries a ship here (round and in). */
  vx: number;
  vz: number;
  /** Degrees a second it turns a ship's bow (+ to port, the voyage's way). */
  turn: number;
  /** 0 at its rim, 1 at its eye. */
  u: number;
  /** Within its eye. */
  eye: boolean;
}

/** What a whirlpool did, told for the show (kept a few seconds). */
export interface WhirlpoolTold {
  what: 'lost' | 'caught' | 'held' | 'thrown';
  pool: string;
  key: string;
  helm: boolean;
  x: number;
  z: number;
  at: number;
}

export interface Whirlpools {
  readonly list: readonly Whirlpool[];
  /** The current at a point, or null: no whirlpool's reach there. */
  flowAt(x: number, z: number): Flow | null;
  /** The whirlpool nearest a point (its rim's distance in `d`, negative inside), or null: none. */
  nearest(x: number, z: number): { pool: Whirlpool; d: number } | null;
  /** Whirlpools she has seen, by id. */
  readonly seen: readonly string[];
  /** Her ships taken, counted. */
  readonly taken: number;
  /** The last few seconds' happenings. */
  readonly told: readonly WhirlpoolTold[];
}

interface Bag {
  seen: string[];
  taken: number;
}

/** The eye's radius of a whirlpool. */
export const eyeOf = (p: Whirlpool): number => Math.max(POOL.eye, p.r * POOL.eyeOf);

/** The current at (x, z) of one whirlpool, or null outside its reach. Pure: the drawing turns its water by the same. */
export function flowOf(p: Whirlpool, x: number, z: number): Flow | null {
  const dx = x - p.x, dz = z - p.z;
  const d = Math.hypot(dx, dz);
  if (d >= p.r) return null;
  const u = 1 - d / p.r;
  const ix = d > 1e-6 ? -dx / d : 0, iz = d > 1e-6 ? -dz / d : 0;
  // (Round: anticlockwise from above, x east and z south: the tangent is the inward way turned a quarter.)
  const tx = -iz, tz = ix;
  const round = POOL.swirl * u ** 0.7, inward = POOL.pull * u ** 1.5;
  return { id: p.id, vx: tx * round + ix * inward, vz: tz * round + iz * inward, turn: POOL.turn * u ** 1.3, u, eye: d < eyeOf(p) };
}

/** (Sea 51) The first boat: past `at` of the way in the water runs out again, at `out` columns a second; `again` seconds before it costs another hit. A ship at the helm within `tells` columns of a rim is told it has her (in time for every ship of hers to come about, whichever way she turns: the test). */
export const THROWN = { at: 0.55, out: 3.4, again: 12, tells: 5 } as const;
export function throwOut(f: Flow, x: number, z: number, p: Whirlpool | undefined): void {
  const d = p ? Math.hypot(x - p.x, z - p.z) : 0;
  if (!p || f.u < THROWN.at || d < 1e-6) return;
  // (Its pull taken off, and that much the other way.)
  const by = THROWN.out + POOL.pull * f.u ** 1.5;
  f.vx += ((x - p.x) / d) * by;
  f.vz += ((z - p.z) / d) * by;
}

const flowFrom = (list: readonly Whirlpool[], x: number, z: number): Flow | null => {
  for (const p of list) {
    if (Math.abs(x - p.x) > p.r || Math.abs(z - p.z) > p.r) continue;
    const f = flowOf(p, x, z);
    if (f) return f;
  }
  return null;
};

/** (For another rules) The current at a point in this empire's sea, or null. */
const flows = new WeakMap<Ctx, (x: number, z: number) => Flow | null>();
export const whirlpoolAt = (ctx: Ctx, x: number, z: number): Flow | null => flows.get(ctx)?.(x, z) ?? null;

export default defineRules<Bag, Whirlpools>({
  name: 'whirlpool',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const seen = Array.isArray(o.seen) ? o.seen.filter((s): s is string => typeof s === 'string' && WHIRLPOOLS.some((p) => p.id === s)) : [];
    const taken = typeof o.taken === 'number' && Number.isFinite(o.taken) ? Math.max(0, Math.floor(o.taken)) : 0;
    return { seen: [...new Set(seen)], taken };
  },
  install({ ctx, bag }) {
    const list = WHIRLPOOLS;
    const flowAt = (x: number, z: number): Flow | null => flowFrom(list, x, z);
    flows.set(ctx, flowAt);
    /** Her ships the current holds (their keys), let go when out of the catch. */
    const caught = new Set<string>();
    /** Her ships sent under (never twice). */
    const under = new Set<string>();
    const told: WhirlpoolTold[] = [];
    /** The whirlpool that holds her now, and when one last threw the first boat out (seconds of play). */
    let holds: string | null = null, thrown = -Infinity;
    const tell = (t: Omit<WhirlpoolTold, 'at'>): void => {
      told.push({ ...t, at: ctx.s.played });
    };
    const lose = (craft: FoeCraft, key: string, pool: string, helm: boolean, x: number, z: number): void => {
      if (under.has(key) || goneOf(ctx, craft)) return;
      under.add(key);
      if (caught.delete(key)) gripShip(ctx, key, null);
      hurtShip(ctx, craft, POOL.lost);
      bag.taken++;
      tell({ what: 'lost', pool, key, helm, x, z });
    };
    const nearest = (x: number, z: number): { pool: Whirlpool; d: number } | null => {
      let best: { pool: Whirlpool; d: number } | null = null;
      for (const p of list) {
        const d = Math.hypot(x - p.x, z - p.z) - p.r;
        if (!best || d < best.d) best = { pool: p, d };
      }
      return best;
    };

    return {
      tick(dt) {
        const now = ctx.s.played;
        while (told.length && now - told[0]!.at > 8) told.shift();
        const her = atHelmOf(ctx);
        let changed = false;
        if (her) {
          const n = nearest(her.x, her.z);
          if (n && n.d <= POOL.sees && !bag.seen.includes(n.pool.id)) {
            bag.seen.push(n.pool.id);
            changed = true;
          }
        }
        // (Sunk ships may come again: a new ship of one key, once the duel has let the old one go.)
        for (const k of under) if (!shipsSeen(ctx).some((s) => s.key === k)) under.delete(k);
        const seenKeys = new Set<string>();
        for (const s of shipsSeen(ctx)) {
          if (itemOf(ctx.s.content, s.craft) === 'kite') continue; // (Sea 45: it holds her up)
          seenKeys.add(s.key);
          const f = flowAt(s.x, s.z);
          if (s.helm) {
            // Her own ship: the sea carries her (the shell); here only the eye.
            const by = nearest(s.x, s.z);
            if (!by || by.d > THROWN.tells + 3) holds = null;
            else if (by.d <= THROWN.tells && holds !== by.pool.id) {
              holds = by.pool.id;
              tell({ what: 'held', pool: by.pool.id, key: s.key, helm: true, x: s.x, z: s.z });
            }
            if (s.craft.kind === 'first') {
              if (f && f.u >= THROWN.at && now - thrown > THROWN.again) {
                thrown = now;
                const h = hullLeft(ctx, s.craft);
                if (h && h.of - h.hits > 1) hurtShip(ctx, s.craft, 1);
                tell({ what: 'thrown', pool: f.id, key: s.key, helm: true, x: s.x, z: s.z });
                changed = true;
              }
              continue;
            }
            if (f?.eye) {
              lose(s.craft, s.key, f.id, true, s.x, s.z);
              changed = true;
            }
            continue;
          }
          if (goneOf(ctx, s.craft) || under.has(s.key)) continue;
          if (f?.eye) {
            lose(s.craft, s.key, f.id, false, s.x, s.z);
            changed = true;
            continue;
          }
          if (!f || f.u < 1 - POOL.catch) {
            if (caught.delete(s.key)) gripShip(ctx, s.key, null);
            continue;
          }
          if (!caught.has(s.key)) {
            caught.add(s.key);
            tell({ what: 'caught', pool: f.id, key: s.key, helm: false, x: s.x, z: s.z });
          }
          // Caught: carried round and in, fighting toward her (less as she is hurt). The fleet eases her to the grip
          // at three times a second's share (fleet.rules.ts), so a grip a third of a second ahead carries her at `v`.
          const hl = hullLeft(ctx, s.craft);
          const whole = hl && hl.of > 0 ? 1 - POOL.hurt * Math.min(1, hl.hits / hl.of) : 1;
          let rx = 0, rz = 0;
          if (her) {
            const d = Math.hypot(her.x - s.x, her.z - s.z);
            if (d > 1e-3) [rx, rz] = [((her.x - s.x) / d) * POOL.resist * whole, ((her.z - s.z) / d) * POOL.resist * whole];
          }
          gripShip(ctx, s.key, { x: s.x + (f.vx + rx) / 3, z: s.z + (f.vz + rz) / 3, spin: f.turn });
        }
        for (const k of caught) if (!seenKeys.has(k)) {
          caught.delete(k);
          gripShip(ctx, k, null);
        }
        void dt;
        return changed;
      },
      api: {
        list,
        flowAt,
        nearest,
        get seen() {
          return bag.seen;
        },
        get taken() {
          return bag.taken;
        },
        get told() {
          return told;
        },
      },
    };
  },
});
