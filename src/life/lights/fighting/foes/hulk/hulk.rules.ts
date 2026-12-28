// The hulk (Fighting, order 02a): a burnt-out longship adrift, the gun's first real foe. She lies 55 to 70
// columns from home's fire on open water, out in the mist (Sea 25; before, 10 to 20 from the boat, in plain sight
// of home), drifts a column a minute, takes 3 hits and never fires. Sunk, her timber
// floats where she went down (order 02c): her ship at the helm within HULK.aboard columns of it takes it aboard,
// and its 4 blocks (salvage) are paid then, once; left alone it sinks after HULK.floats seconds and pays nothing.
// Another hulk comes after 600 s of play. Pure: where the boat is comes from the foes' rule (`herOf`,
// `atHelmOf`, told by the gun's act at the helm). Drawn by 02b.
//
// Its bag (`state.content.hulk`): where she lies (columns), her heading and the way she drifts, the hits she has
// taken, how many have come and been sunk, when the next comes (seconds of play), the last one sunk, her timber
// afloat, and the last timber taken aboard and the last left to sink. A save from before 02c has no timber: its
// hulk was paid at the sinking, and nothing is paid twice.

import { key } from '@/core/grid';
import { rand } from '@/core/rand';
import { atHelmOf, herOf } from '@/empire/lights/fighting/foes';
import { hullsRound, mayLie, shoved } from '@/empire/lights/fighting/hulls';
import { defineRules } from '@/empire/lights/shared/content';
import { craftSea, hullMay, solidOfSea } from '@/empire/voyage/solid';
import { inSight } from '@/empire/lights/shared/births';

/** (Sea 18) Her hull as drawn (columns): the longship's drawing (5.4 by 1.2) at its sea size 0.72 (./hulk.show.ts `SIZE`). */
export const HULK_LONG = 5.4 * 0.72;
export const HULK_BEAM = 1.2 * 0.72;

export const HULK = {
  /** A new hulk lies at least this many columns from the boat. */
  near: 10,
  far: 20,
  /**
   * (Sea 25, Derek 2026-12-16: "Move the burned longship way further away. You shouldn't be able to see it from the
   * start; it's a later thing.") She lies this many columns from home's fire, out in the mist past the lit water
   * (30) and well short of the first boat's lamp's end (75): a find for a voyage, never seen from the home harbour.
   * Further rings are tried where these have no open water.
   */
  out: [[55, 70], [70, 90]] as readonly (readonly [number, number])[],
  /** (Sea 25) Columns she lies from every find and every lighthouse, so she is never by what the first voyages steer for. */
  apart: 25,
  /** Columns a second she drifts (a column a minute). */
  drift: 1 / 60,
  /** (Sea 19d) The ways off her drift tried where it is stopped (radians: straight, then 30 degrees more each side). */
  along: [0, ...[1, 2, 3, 4, 5].flatMap((k) => [(k * Math.PI) / 6, (-k * Math.PI) / 6]), Math.PI],
  /** Hits she takes before she sinks; her hull's radius (columns). */
  hits: 3,
  hull: 0.9,
  /** Her timber, taken aboard: blocks. */
  blocks: 4,
  /** Her ship's middle within this many columns of her timber takes it aboard. */
  aboard: 1.5,
  /** Seconds of play her timber floats, left alone, before it sinks. */
  floats: 120,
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
  /** The last one sunk: where, when (seconds of play), and the blocks her timber is worth. */
  last: { x: number; z: number; at: number; blocks: number } | null;
  /** Her timber afloat where she sank: since when (seconds of play), and its blocks. */
  timber: HulkTimber | null;
  /** The last timber taken aboard (when: seconds of play), and the last left to sink. */
  took: HulkTimber | null;
  lost: HulkTimber | null;
}

/** Her timber: where it floats, since when (or when it was taken or sank: seconds of play), its blocks. */
export interface HulkTimber {
  x: number;
  z: number;
  at: number;
  blocks: number;
}

export interface Hulk {
  /** The foe's id now (`hulk-<n>`), or null with none afloat. */
  readonly id: string | null;
  readonly at: { x: number; z: number } | null;
  readonly heading: number;
  readonly taken: number;
  readonly sunk: number;
  readonly last: HulkBag['last'];
  /** Her timber afloat (`at`: when she sank), the last taken aboard and the last that sank (`at`: when). */
  readonly timber: HulkTimber | null;
  readonly took: HulkTimber | null;
  readonly lost: HulkTimber | null;
  /** Lays a hulk at (x, z) now (a prepared scene), her bow at `heading`. */
  lay(x: number, z: number, heading?: number): void;
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
/** A saved timber read back: null unless it says where it is. */
const timberOf = (x: unknown): HulkTimber | null => {
  const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
  if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null;
  return { x: o.x as number, z: o.z as number, at: num(o.at, 0), blocks: Math.max(0, Math.floor(num(o.blocks, HULK.blocks))) };
};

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
      timber: timberOf(o.timber),
      took: timberOf(o.took),
      lost: timberOf(o.lost),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    // (Sea 19b) Laid only on water nothing is built in; adrift, her whole hull keeps out of it.
    const open = (x: number, z: number): boolean => {
      const sea = craftSea(ctx.isWater, ctx.world)!;
      for (let dz = -HULK.clear; dz <= HULK.clear; dz++) for (let dx = -HULK.clear; dx <= HULK.clear; dx++) if (!sea(Math.floor(x) + dx, Math.floor(z) + dz)) return false;
      return true;
    };
    function lay(x: number, z: number, heading?: number): void {
      bag.n++;
      bag.at = { x, z };
      bag.taken = 0;
      bag.heading = heading ?? Math.floor(rand(seed, 'hulk', bag.n, 'heading') * 360);
      bag.way = rand(seed, 'hulk', bag.n, 'way') * Math.PI * 2;
    }
    /** (Sea 25) Clear of every find and lighthouse by HULK.apart. */
    const apart = (x: number, z: number): boolean => {
      for (const f of ctx.findsById.values()) if (Math.hypot(f.x + 0.5 - x, f.z + 0.5 - z) < HULK.apart) return false;
      for (const l of ctx.lighthouseList()) if (Math.hypot(l.x + 0.5 - x, l.z + 0.5 - z) < HULK.apart) return false;
      return true;
    };
    function come(): boolean {
      const her = herOf(ctx);
      if (!her || s.played - her.at > HULK.stale || !ctx.isWater) return false;
      // (Sea 25) Round home's fire, far out; round her only while home is not known.
      const home = s.fire.x !== null && s.fire.z !== null ? { x: s.fire.x + 0.5, z: s.fire.z + 0.5 } : null;
      const rings = home ? HULK.out : [[HULK.near, HULK.far] as const];
      for (const [k, [near, far]] of rings.entries())
        for (let i = 0; i < HULK.tries; i++) {
          const a = rand(seed, 'hulk', bag.n, k, i, 'a') * Math.PI * 2;
          const r = near + rand(seed, 'hulk', bag.n, k, i, 'r') * (far - near);
          const c = home ?? her;
          const x = Math.floor(c.x + Math.cos(a) * r) + 0.5, z = Math.floor(c.z + Math.sin(a) * r) + 0.5;
          if (Math.hypot(x - her.x, z - her.z) < HULK.near || (home && !apart(x, z)) || !open(x, z) || inSight(ctx, x, z)) continue;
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
      // Her timber floats: nothing is paid until her ship takes it aboard.
      bag.timber = { x: at.x, z: at.z, at: s.played, blocks: HULK.blocks };
    }
    /** Her timber: taken aboard by her ship at the helm alongside it (paid then, once), or sunk when it has floated its time. */
    function timber(): boolean {
      const tb = bag.timber;
      if (!tb) return false;
      const her = atHelmOf(ctx);
      if (her && Math.hypot(her.x - tb.x, her.z - tb.z) <= HULK.aboard) {
        bag.timber = null;
        bag.took = { ...tb, at: s.played };
        ctx.addBlocks(tb.blocks, key(Math.floor(tb.x), 0, Math.floor(tb.z)), 'salvage');
        ctx.emit('changed', null);
        return true;
      }
      if (s.played - tb.at < HULK.floats) return false;
      bag.timber = null;
      bag.lost = { ...tb, at: s.played };
      ctx.emit('changed', null);
      return true;
    }
    const id = (): string | null => (bag.at ? `hulk-${bag.n}` : null);
    ctx.claimFoes(
      'hulk',
      () => (bag.at ? [{ id: id()!, x: bag.at.x, z: bag.at.z, r: HULK.hull, long: HULK_LONG, beam: HULK_BEAM, hits: HULK.hits, taken: bag.taken, afloat: true, heading: bag.heading }] : []),
      (struck) => {
        if (!bag.at || struck !== id()) return;
        bag.taken++;
        if (bag.taken >= HULK.hits) sink();
        ctx.emit('changed', null);
      },
    );
    return {
      tick(dt) {
        const changed = timber();
        if (bag.at) {
          // Adrift: a column a minute. (Sea 19d) Where her drift would touch land or anything built, it is turned along
          // what stops it (the nearer way round first, a little more each side), so she drifts on; held only where no
          // way off fits, as 19c's craft never wait where moving works.
          if (!ctx.isWater || dt <= 0) return changed;
          const ahead = 1.5;
          const sea = craftSea(ctx.isWater, ctx.world)!;
          const solid = solidOfSea(sea);
          const box = (x: number, z: number) => ({ x, z, heading: bag.heading, long: HULK_LONG, beam: HULK_BEAM });
          const at = bag.at;
          // (Sea 37) And off every hull on the water: she turns along one as along a shore.
          const near = hullsRound(ctx, `foe:${id()}`, box(at.x, at.z), 2);
          // (Run against by her: shoved off, slowly dying away.)
          const push = shoved(ctx, `foe:${id()}`, dt);
          if (push) {
            const [x, z] = [at.x + push.x, at.z + push.z];
            if (hullMay(solid, box(x, z), box(at.x, at.z)) && mayLie(box(at.x, at.z), box(x, z), near)) bag.at = { x, z };
            return true;
          }
          for (const off of HULK.along) {
            const way = bag.way + off;
            const x = at.x + Math.cos(way) * HULK.drift * dt, z = at.z + Math.sin(way) * HULK.drift * dt;
            if (!sea(Math.floor(x + Math.cos(way) * ahead), Math.floor(z + Math.sin(way) * ahead)) || !hullMay(solid, box(x, z), box(at.x, at.z)) || !mayLie(box(at.x, at.z), box(x, z), near)) continue;
            [bag.at, bag.way] = [{ x, z }, way];
            break;
          }
          return changed;
        }
        return (s.boatRepaired && s.played >= bag.next ? come() : false) || changed;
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
        get timber() {
          return bag.timber;
        },
        get took() {
          return bag.took;
        },
        get lost() {
          return bag.lost;
        },
        lay,
      },
    };
  },
});
