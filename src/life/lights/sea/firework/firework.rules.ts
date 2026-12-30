// The firework rocket (Fighting 41): what early she may fly by hand herself, long before the submersible's missile. Pure.
//
//   hers     bought in the Shop beside the other shots, a piece at a time (GEAR.firework), never fitted: any ship of hers
//            with a cannon lights one from the store (V). None is hers until she buys it
//   burst    what it ran into is struck: a ship FIREWORK.hits and its sails holed (`slowFoe`); a lookout's gun FIREWORK.gun
//            strikes, a near one's armour; blocks break (`breaks`: ./firework.show.ts sets the blast off); a boss
//            FIREWORK.boss. A lookout loses its top to one and all of it to the next (`at`: where the blast goes off).
//            Every other enemy within FIREWORK.singe columns is singed, and frightened a while (`dazeFoe`)
//   never    her own ships, home and the towns that joined her: a burst over them is only pretty. Run into a survivor town, it
//            is a shot at it (`shotLanded`); burst in the air over one it is a present
//
// Its bag (`state.content.firework`): how many she has flown (the colours go by it).
// Owner: Fighting.

import { CELL_H, key, SEA_Y, SIZE_Y } from '@/core/grid';
import { atHelmOf, blowFoe, dazeFoe, enemy, foesOf, goneOf, slowFoe, type Foe } from '@/empire/lights/fighting/foes';
import { domeParts, onDome } from '../../fighting/blast/shield';
import { shotLanded } from '@/empire/lights/neighbours/memory';
import { GEAR } from '@/empire/lights/sea/gear';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { TOWERS } from '@/world/big/towers';
import { ruinStage } from '@/world/damage';
import { isBoss } from '../missile/missile.rules';
import shop from '../shop/shop.rules';

export const FIREWORK = {
  /** A ship it runs into: seven cannonballs, and its sails holed: this share of its pace, for so long (seconds). */
  hits: 7,
  torn: { pace: 0.5, seconds: 8 },
  /** (2026-12-29, Derek: "should also do more damage") A boss: three balls. A gun up on a tower: a lookout's armour and more. */
  boss: 3,
  gun: 4,
  /** Round its burst (columns): each enemy singed this much, and frightened from its guns so long (seconds). */
  singe: { r: 9, high: 9, hits: 2, daze: 5 },
  /** How near a hull or a gun is what it ran into (columns past its side). */
  on: 1.4,
  gunOn: 3.4,
  /**
   * (Fighting 44) From the Firecracker's tubes a stronger one: these hits, or this share of what a great ship stands, never
   * over `most`; and one she sends by herself, not flown by hand, does this share of it and frightens nobody.
   */
  tubes: { hits: 10, share: 0.2, most: 24, gun: 5, boss: 4, power: 3, alone: 0.6 },
  /** Its blast on blocks (a cannonball 1.5, a mortar's shell 3.5): a roof, a tower's top. */
  power: 2.6,
  /** A lookout's: this near its tall tower (columns) is on it; the blast that takes its top two storeys, and the one at its foot that brings all of it down. */
  lookout: { on: 4.5, top: 1.7, foot: 2.8 },
} as const;

export interface FireworkBag {
  /** An older save's present of one, taken back while she has not flown it. Left out: none. */
  given?: boolean;
  flown: number;
}
export interface FireworkBurst {
  x: number;
  y: number;
  z: number;
  struck: 'sea' | 'land' | 'block' | 'hull' | null;
}
export interface FireworkDid {
  /** The enemy it ran into. */
  foe: string | null;
  /** Every enemy it touched. */
  near: string[];
  /** The blocks it ran into break. */
  breaks: boolean;
  /** A lookout's blast goes off here, this strong, not where the rocket met it. */
  at?: { x: number; y: number; z: number; power: number };
  /** (Fighting 44) How strong its blast on blocks is (left out: FIREWORK.power). */
  power?: number;
}
/** (Fighting 44) Whose rocket: one from the Shop, one of the Firecracker's flown by hand, or one she sent by herself. */
export type FireworkFrom = 'shop' | 'tube' | 'alone';

export interface Firework {
  /** How many she has. */
  readonly left: number;
  readonly flown: number;
  /** One is lit on the ship she steers. False: none left, or no ship of hers to light it on. */
  light(): boolean;
  /** (Fighting 44) One from a tube of hers goes up: counted, for its colours. */
  tube(): number;
  /** It bursts: everything it does to whom it finds. */
  burst(p: FireworkBurst, from?: FireworkFrom): FireworkDid;
}

const known = new WeakMap<Ctx, Firework>();
/** (Fighting 44) On a context, for the fleet's rules. */
export const fireworkOf = (ctx: Ctx): Firework | null => known.get(ctx) ?? null;

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export default defineRules<FireworkBag, Firework>({
  name: 'firework',
  read(saved) {
    const o = rec(saved);
    return { ...(o.given === true ? { given: true } : {}), flown: typeof o.flown === 'number' && Number.isFinite(o.flown) ? Math.max(0, Math.floor(o.flown)) : 0 };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    /** The Shop's own bag, made anew if a save has none that will do. */
    const store = (): Partial<Record<'firework', number>> => {
      const all = s.content as Record<string, unknown>;
      const b = (all[shop.name] ??= shop.read(undefined)) as Record<string, unknown>;
      return (b.store && typeof b.store === 'object' ? b.store : (b.store = {})) as Partial<Record<'firework', number>>;
    };
    const left = (): number => {
      const n = store().firework;
      return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
    };
    /** Columns from the burst to the side of a foe. */
    const away = (f: Foe, x: number, z: number): number => {
      const dx = x - f.x, dz = z - f.z;
      if (!f.long || !f.beam || f.heading === null) return Math.max(0, Math.hypot(dx, dz) - f.r);
      const a = (f.heading * Math.PI) / 180, fx = -Math.sin(a), fz = -Math.cos(a);
      return Math.hypot(Math.max(0, Math.abs(dx * fx + dz * fz) - f.long / 2), Math.max(0, Math.abs(dz * fx - dx * fz) - f.beam / 2));
    };
    /** What of a lookout goes: its top while it has one, then all of it from its foot. Null: no lookout here. */
    const lookoutAt = (x: number, z: number): FireworkDid['at'] | null => {
      const t = TOWERS.find((o) => Math.hypot(o.x + 0.5 - x, o.z + 0.5 - z) <= FIREWORK.lookout.on), blocks = ctx.world?.blocks;
      if (!t || !blocks) return null;
      const cells: { y: number; stands: boolean }[] = [];
      for (let y = 0; y < SIZE_Y; y++) {
        const b = blocks.get(key(t.x, y, t.z));
        if (b?.kind === 'tower') cells.push({ y, stands: ruinStage(b.ruin) < 3 });
      }
      const foot = cells.find((c) => c.stands), top = cells.at(-1);
      if (!foot || !top) return null;
      return top.stands
        ? { x: t.x + 0.5, y: top.y * CELL_H, z: t.z + 0.5, power: FIREWORK.lookout.top }
        : { x: t.x + 0.5, y: (foot.y + 0.5) * CELL_H, z: t.z + 0.5, power: FIREWORK.lookout.foot };
    };
    // (2026-12-29, Derek: "firework shouldnt be a default on the ship") The one an older save was given and never flew.
    if (bag.given && bag.flown === 0 && left() === 1) delete store().firework;
    delete bag.given;
    const api: Firework = {
      get left() {
        return left();
      },
      get flown() {
        return bag.flown;
      },
      light() {
        const h = atHelmOf(ctx), n = left();
        if (n <= 0 || !h?.craft || h.craft.kind === 'dinghy' || goneOf(ctx, h.craft)) return false;
        if (n > 1) store().firework = n - 1;
        else delete store().firework;
        bag.flown++;
        ctx.emit('changed', null);
        return true;
      },
      tube() {
        ctx.emit('changed', null);
        return ++bag.flown;
      },
      burst(p, from = 'shop') {
        const T = FIREWORK.tubes, tube = from !== 'shop', part = from === 'alone' ? T.alone : 1;
        const list = (foesOf(ctx) as Foe[]).filter((f) => enemy(f) && !domeParts(p, { x: f.x, y: f.muzzle ?? 0, z: f.z })).map((f) => ({ f, d: f.bulk && f.muzzle !== undefined ? Math.max(0, Math.hypot(f.x - p.x, f.z - p.z, f.muzzle - p.y) - f.bulk) : f.afloat ? Math.hypot(away(f, p.x, p.z), Math.max(0, p.y - SEA_Y - 2)) : Math.hypot(f.x - p.x, f.z - p.z, (f.muzzle ?? p.y) - p.y) })).sort((a, b) => a.d - b.d);
        // (A foe it ran into is what it touched: afloat its hull, ashore the gun on the tower whose wall it met.)
        const hit = list.find(({ f, d }) => (f.afloat ? p.struck === 'hull' || p.struck === 'block' || p.struck === 'sea' ? d <= FIREWORK.on : false : p.struck === 'block' && d <= FIREWORK.gunOn))?.f ?? null;
        const near: string[] = [], now = s.played;
        /** A great foe of many parts is singed once. */
        const once = new Set<string>();
        for (const { f } of list) {
          const boss = isBoss(f) || f.owner.startsWith('fight-');
          if (f === hit) {
            blowFoe(ctx, f.id, !tube ? (boss ? FIREWORK.boss : f.afloat ? FIREWORK.hits : FIREWORK.gun) : boss ? T.boss * part : Math.round(part * (f.afloat ? Math.min(T.most, Math.max(T.hits, f.hits * T.share)) : T.gun)));
            if (f.afloat && !boss) slowFoe(ctx, f.id, FIREWORK.torn.pace, now + FIREWORK.torn.seconds);
            if (boss) once.add(f.owner);
          } else {
            // (What stands on a tower is out of a burst's reach: only ships and beasts are singed by one.)
            if (!f.afloat || Math.hypot(f.x - p.x, f.z - p.z) > FIREWORK.singe.r + (f.long ?? 0) / 2 || p.y - SEA_Y > FIREWORK.singe.high) continue;
            if (boss && once.has(f.owner)) continue;
            if (boss) once.add(f.owner);
            blowFoe(ctx, f.id, FIREWORK.singe.hits);
          }
          if (!boss && from !== 'alone') dazeFoe(ctx, f.id, now + FIREWORK.singe.daze);
          near.push(f.id);
        }
        // Hers, and what joined her, is never broken by it.
        const hers = [...ctx.homeTownsAt, ...ctx.townList.filter((t) => ctx.townOf(t.id).joined)].some((t) => Math.hypot(t.x - p.x, t.z - p.z) <= OWN);
        const breaks = p.struck === 'block' && !hers && !onDome(p.x, p.y, p.z, 2);
        if (breaks) shotLanded(ctx, p.x, p.z, { block: true, meant: hit !== null });
        ctx.emit('changed', null);
        const at = breaks ? lookoutAt(p.x, p.z) : null;
        return { foe: hit?.id ?? null, near, breaks, ...(at ? { at } : {}), ...(tube ? { power: T.power } : {}) };
      },
    };
    known.set(ctx, api);
    return { api };
  },
});
/** Columns round a town of hers within which nothing breaks. */
const OWN = 40;
/** Gold for another. */
export const PRICE = GEAR.firework.price;
