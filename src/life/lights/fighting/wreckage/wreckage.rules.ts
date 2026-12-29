// Wreckage (Slice 02, item 3). Pure.
//
// What goes down leaves wreckage on the water: a foe's ship sunk (any owner's but the hulk's, whose timber is its
// own: ../foes/hulk), a ship of hers sunk (the duel's told `sunk` and `fleet-sunk`), and a gun tower of a wonder
// fallen (../wonder-guns `lost`). It floats where it went down for WRECK.floats seconds, then goes under. Any ship
// of hers (`shipsSeen`: hers at the helm and her fleet's) that comes within WRECK.pick of it sails through it and
// takes it at once: its gold and its blocks go to her store there and then (`payGold` / `addBlocks`, why
// 'salvage': the coin rises from where it floated), and the drawing says "+N gold" as it passes
// (./wreckage.show.ts). There is no boat to put out, no heaving to and nothing to tow.
//
// A foe is sunk, here, when it leaves the foes' list (or stops being afloat) with its last hit fresh (within
// WRECK.fresh seconds) or with no more than one hit left; a foe that strikes its flag (a prize) is not.
//
// Its bag (`state.content.wreckage`): the wreckage afloat (where, since when, what it is worth) and a counter for
// its ids. What was taken is kept a few seconds for the drawing, not saved.

import { at, PAY, stageOf, type Pay, type Stage } from '@/empire/lights/sea/pay';
import { boatOf } from '@/empire/lights/sea/boats';
import { key } from '@/core/grid';
import { foesOf, onFell, prizesOf, shipsSeen } from '@/empire/lights/fighting/foes';
import type { Ctx } from '@/empire/lights/shared/context';
import { raiderSunk } from '@/empire/lights/neighbours/memory';
import { SLOTS } from '@/world/big/chart';
import { defineRules } from '@/empire/lights/shared/content';
import { duelTold } from '../duel/duel.rules';
import { isLastBox, LAST } from '../last-battle/last-guns';
import { gunsFound, gunsLostOf } from '../wonder-guns/wonder-guns.rules';
import { mayGo, SIGHT } from '@/empire/lights/shared/births';

export const WRECK = {
  /** Seconds it floats. */
  floats: 60,
  /** Columns from a ship's middle at which she sails through it. */
  pick: 2.4,
  /** Seconds after a foe's last hit within which its going is a sinking. */
  fresh: 4,
  /** Seconds a taking is kept for the drawing. */
  told: 5,
  /** Columns looked round for water when something goes down on land (a gun tower). */
  shore: 10,
  /**
   * (Platform 37) A gun's gold floats on the nearest open water a big ship has room in (`room` columns clear all round it, within `off`
   * columns): four of the Sea Wall's seven lay where no frigate could come, four of Babel's six on dry land.
   */
  room: 4,
  off: 40,
  /** At most this many afloat at once (the oldest goes under first). */
  most: 12,
} as const;

/** Owners whose foes leave no wreckage here (they have their own, or are not ships: the kraken's arms leave its hoard, ../kraken; the Grey Court's
 * warships their own, more: ../foes/grey-navy). */
const NOT = new Set(['last-battle', 'town-guns', 'hulk', 'wonder-guns', 'kraken', 'serpent', 'angler', 'sirens', 'harpooners', 'warships', 'grey-navy', 'red-pair', 'iron-fleet', 'fight-colossus', 'fight-floating-isles', 'fight-cathedral']);

export type WreckFrom = 'foe' | 'ship' | 'gun';
/** (Sea 50) What sort of ship a wreck was: it tells what is in her (src/life/lights/sea/wrecks). */
export const WRECK_SHIPS = ['fisher', 'trader', 'warship', 'whaler', 'explorer'] as const;
export type WreckShip = (typeof WRECK_SHIPS)[number];

/** Wreckage afloat: its id, where (columns), since when (seconds of play), what went down, and what it is worth. */
export interface Wreck {
  id: number;
  x: number;
  z: number;
  at: number;
  from: WreckFrom;
  gold: number;
  blocks: number;
  /** (Sea 50) A captain's or a big ship's: a thing is in it besides its gold. */
  ship?: WreckShip;
  /** (Platform 37) A wonder's own gold: it floats until she takes it, not WRECK.floats seconds under the guns that still stand. */
  stays?: true;
}

/** Wreckage taken: which, by which of her ships (its key), when (seconds of play). */
export interface WreckTaken {
  wreck: Wreck;
  by: string;
  at: number;
}

interface WreckageBag {
  afloat: Wreck[];
  n: number;
}

export interface Wreckage {
  /** The wreckage afloat now. */
  readonly afloat: readonly Wreck[];
  /** Wreckage taken, the last WRECK.told seconds'. */
  readonly taken: readonly WreckTaken[];
  /** Seconds of play now (the drawing's clock for its float). */
  readonly now: number;
  /** Leaves wreckage at (x, z) now (`from` says what went down; its worth is the table's for that, or `worth`). */
  leave(x: number, z: number, from: WreckFrom, kind?: string, worth?: { gold: number; blocks: number }, mid?: { x: number; z: number } | null): Wreck;
}

/** (World 08) Each empire's wreckage, by its context: other rules leave some through `leaveWreck`. */
const byCtx = new WeakMap<Ctx, Wreckage>();

/** (World 08) Leaves wreckage of `worth` at (x, z) (a raider camp's stash floating out): null without the wreckage rules. */
export const leaveWreck = (ctx: Ctx, x: number, z: number, worth: { gold: number; blocks: number }, from: WreckFrom = 'foe', ship?: WreckShip): Wreck | null => {
  const w = byCtx.get(ctx)?.leave(x, z, from, undefined, worth) ?? null;
  if (w && ship) w.ship = ship;
  return w;
};

/** (Sea 50) What was taken in the last seconds. */
export const wrecksTaken = (ctx: Ctx): readonly WreckTaken[] => byCtx.get(ctx)?.taken ?? [];

/** (Sea 45) What floats now, for another rules to move. */
export const wrecksAfloat = (ctx: Ctx): Wreck[] => (byCtx.get(ctx)?.afloat as Wreck[] | undefined) ?? [];

const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

function readWreck(v: unknown): Wreck | null {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  if (typeof o.x !== 'number' || typeof o.z !== 'number' || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null;
  const from: WreckFrom = o.from === 'ship' || o.from === 'gun' ? o.from : 'foe';
  return { id: num(o.id, 0), x: o.x, z: o.z, at: num(o.at, 0), from, gold: Math.max(0, Math.floor(num(o.gold, 0))), blocks: Math.max(0, Math.floor(num(o.blocks, 0))), ...(WRECK_SHIPS.includes(o.ship as WreckShip) ? { ship: o.ship as WreckShip } : {}), ...(o.stays === true ? { stays: true as const } : {}) };
}

/** What wreckage of `from` is worth: a foe or a ship of hers by its `kind`, a gun by its water (the one table: @/empire/lights/sea/pay). */
export function worthOf(from: WreckFrom, kind?: string, stage: Stage = 1): Pay {
  if (from === 'gun') return { gold: at(PAY.gun.gold, stage), blocks: PAY.gun.blocks };
  if (from === 'foe') {
    const p = kind === 'longship' || kind === 'sloop' ? PAY.foes[kind] : PAY.foes.other;
    return { gold: p.gold, blocks: p.blocks };
  }
  return (kind ? PAY.hers[kind] : undefined) ?? PAY.hers.other!;
}

export default defineRules<WreckageBag, Wreckage>({
  name: 'wreckage',
  read(v) {
    const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    const afloat = (Array.isArray(o.afloat) ? o.afloat : []).map(readWreck).filter((w): w is Wreck => !!w);
    return { afloat, n: Math.max(num(o.n, 0), ...afloat.map((w) => w.id + 1)) };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let taken: WreckTaken[] = [];
    /** Each foe as last seen: where, its hits, and when it was last hit (seconds of play). */
    let seen = new Map<string, { x: number; z: number; owner: string; hits: number; taken: number; hitAt: number }>();
    /** (Home 43) Foes whose last hit was hers, and when: one great blow (a mortar, a missile, a rocket) sinks a whole ship between two looks, no hit on it ever seen. */
    const fell = new Map<string, number>();
    onFell(ctx, (f) => void fell.set(f.id, s.played));
    /** Told sinkings and lost guns already left as wreckage. */
    const done = new WeakSet<object>();

    /** The water nearest (x, z) within WRECK.shore columns (a gun tower falls on land: its wreckage floats off it). */
    const afloatNear = (x: number, z: number): { x: number; z: number } => {
      const wet = ctx.isWater;
      if (!wet || wet(Math.floor(x), Math.floor(z))) return { x, z };
      for (let r = 1; r <= WRECK.shore; r++)
        for (let a = 0; a < 16; a++) {
          const px = x + Math.cos((a * Math.PI) / 8) * r, pz = z + Math.sin((a * Math.PI) / 8) * r;
          if (wet(Math.floor(px), Math.floor(pz))) return { x: Math.floor(px) + 0.5, z: Math.floor(pz) + 0.5 };
        }
      return { x, z };
    };
    /** (Platform 37) The open water nearest a fallen gun, on the side away from its wonder's middle (never a pond inside its walls). */
    const openNear = (x0: number, z0: number, mid: { x: number; z: number } | null): { x: number; z: number } => {
      const wet = ctx.isWater, w = ctx.world;
      if (!wet) return { x: x0, z: z0 };
      const clear = (x: number, z: number): boolean => wet(x, z) && !w?.blocks.has(key(x, 0, z)) && !w?.blocks.has(key(x, 1, z));
      const roomy = (x: number, z: number): boolean => {
        for (let dz = -WRECK.room; dz <= WRECK.room; dz++) for (let dx = -WRECK.room; dx <= WRECK.room; dx++) if (x + dx < 0 || z + dz < 0 || !clear(x + dx, z + dz)) return false;
        return true;
      };
      if (roomy(Math.floor(x0), Math.floor(z0))) return { x: x0, z: z0 };
      const least = mid ? Math.hypot(x0 - mid.x, z0 - mid.z) : 0;
      for (let r = 1; r <= WRECK.off; r++)
        for (let a = 0; a < 32; a++) {
          const x = Math.floor(x0 + Math.cos((a * Math.PI) / 16) * r), z = Math.floor(z0 + Math.sin((a * Math.PI) / 16) * r);
          if (x < 0 || z < 0 || !clear(x, z) || (mid && Math.hypot(x + 0.5 - mid.x, z + 0.5 - mid.z) < least) || !roomy(x, z)) continue;
          return { x: x + 0.5, z: z + 0.5 };
        }
      return afloatNear(x0, z0);
    };
    const leave = (x0: number, z0: number, from: WreckFrom, kind?: string, worth?: { gold: number; blocks: number }, mid: { x: number; z: number } | null = null): Wreck => {
      const { x, z } = from === 'gun' ? openNear(x0, z0, mid) : afloatNear(x0, z0);
      if (from === 'foe') raiderSunk(ctx, x, z); // (Neighbours 10: a town it lay off is grateful)
      const w: Wreck = { id: bag.n++, x, z, at: s.played, from, ...(worth ?? worthOf(from, kind, stageOf(s, x, z))), ...(mid ? { stays: true as const } : {}) };
      bag.afloat.push(w);
      const brief = bag.afloat.filter((q) => !q.stays);
      // (Fighting 48) The oldest she does not see goes; in her sight, none.
      const old = brief.length > WRECK.most ? brief.find((q) => q !== w && mayGo(ctx, q.x, q.z, SIGHT.low)) : undefined;
      if (old) bag.afloat.splice(bag.afloat.indexOf(old), 1);
      return w;
    };

    /** Foes gone down since the last tick. */
    const foesSunk = (c: Ctx): boolean => {
      let changed = false;
      const now = new Map<string, { x: number; z: number; owner: string; hits: number; taken: number; hitAt: number }>();
      for (const f of foesOf(c)) {
        // (Sea 36) Nor does what swims (a fish, a shark: a ship sails over it) leave timber.
        if (NOT.has(f.owner) || !f.afloat || f.passes) continue;
        const was = seen.get(f.id);
        now.set(f.id, { x: f.x, z: f.z, owner: f.owner, hits: f.hits, taken: f.taken, hitAt: was && f.taken > was.taken ? s.played : (was?.hitAt ?? -Infinity) });
      }
      if (seen.size) {
        const prizes = new Set(prizesOf(c).map((p) => p.id));
        for (const [id, f] of seen) {
          if (now.has(id) || prizes.has(id)) continue;
          if (s.played - f.hitAt <= WRECK.fresh || s.played - (fell.get(id) ?? -Infinity) <= WRECK.fresh || f.taken >= f.hits - 1) {
            leave(f.x, f.z, 'foe', f.owner);
            changed = true;
          }
        }
      }
      seen = now;
      for (const [id, at] of fell) if (s.played - at > WRECK.fresh) fell.delete(id);
      return changed;
    };

    const api: Wreckage = {
      get afloat() {
        return bag.afloat;
      },
      get taken() {
        return taken;
      },
      get now() {
        return s.played;
      },
      leave,
    };
    byCtx.set(ctx, api);

    return {
      tick() {
        let changed = foesSunk(ctx);
        for (const t of duelTold(ctx)) {
          if ((t.what !== 'sunk' && t.what !== 'fleet-sunk') || !t.sunk || done.has(t)) continue;
          done.add(t);
          leave(t.sunk.x, t.sunk.z, 'ship', t.sunk.kind);
          changed = true;
        }
        for (const l of gunsLostOf(ctx)) {
          if (done.has(l)) continue;
          done.add(l);
          // (Home 33) A wonder held by guns alone pays as they fall, each its share of the wonder's gold.
          const all = PAY.gunWonders[l.wonder], n = gunsFound(ctx, l.wonder);
          leave(l.x, l.z, 'gun', undefined, all && n ? { gold: Math.round(all / n), blocks: PAY.gun.blocks } : undefined, SLOTS.find((q) => q.id === (isLastBox(l.wonder) ? LAST : l.wonder)) ?? null);
          changed = true;
        }
        // Her ships sail through it: taken at once.
        if (bag.afloat.length) {
          const ships = shipsSeen(ctx, true); // (hidden from foes or not)
          const left: Wreck[] = [];
          for (const w of bag.afloat) {
            const by = ships.find((o) => Math.hypot(o.x - w.x, o.z - w.z) <= WRECK.pick);
            if (by) {
              const cell = key(Math.max(0, Math.floor(w.x)), 0, Math.max(0, Math.floor(w.z)));
              // (Sea 43) A salvage barge gets more out of it.
              const n = boatOf(by.craft.kind)?.wreckage ?? 1, got = n > 1 ? { ...w, gold: w.gold * n, blocks: w.blocks * n } : w;
              if (got.gold > 0) ctx.payGold(got.gold, cell, 'salvage');
              if (got.blocks > 0) ctx.addBlocks(got.blocks, cell, 'salvage');
              taken.push({ wreck: got, by: by.key, at: s.played });
              changed = true;
            } else if (!w.stays && s.played - w.at >= WRECK.floats && mayGo(ctx, w.x, w.z, SIGHT.low)) changed = true;
            else left.push(w);
          }
          bag.afloat = left;
        }
        if (taken.length && taken[0]!.at < s.played - WRECK.told) taken = taken.filter((t) => t.at >= s.played - WRECK.told);
        if (changed) ctx.emit('changed', null);
        return changed;
      },
      api,
    };
  },
});
