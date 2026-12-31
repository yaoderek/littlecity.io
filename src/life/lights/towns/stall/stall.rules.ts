// A trader's stall (Sea 54): what she lays out at each call, what she buys, and the gold. Pure. Owner: Towns.
//
//   lays out   four things, drawn once a call (`draw`; three when there is no more to offer) and kept in the bag, so a save
//              opened again finds the same stall. Nothing the player has already:
//                1  one of the traders' own (./goods.ts OWN), while any is left for this port's level
//                2  (now and then, till she has them) the plans of a building; else a Shop item she has none of, that fits a ship of hers, at a price her voyages pay
//                3  a treasure map while there is a next one, by turns with another item (at a port, one call in three)
//                4  a thing she sold before, or a second of the traders' own on a rare call, or three rockets or spears
//   asks       the plain price (`plain`), the same for everyone. The trader of a town the player fired on asks SORE.asks times
//              it, till they have made it up (../../../../empire/lights/neighbours/memory.ts): nothing else moves a price
//   sells      `buy`: the gold is taken only once the thing is hers; a Shop item goes straight on a ship with room for it
//   buys       `finds`: whatever is not on a ship. What pays under STALL.row is one row together (`rest`); what pays
//              STALL.asks or more waits for a second click (the card's). What there is only one of is remembered (`sold`):
//              no wreck gives it again, and a trader brings it back for more than she paid
//
// A port's level is the water whose goods are sold there: at home, one under the stage of the player's ships; at a port she
// won (../rounds), the water it lies in, so the further out, the rarer. And each port has its taste (./goods.ts `tasteOf`).

import { key } from '@/core/grid';
import { rand } from '@/core/rand';
import { isPlanned } from '@/core/whole';
import { atHelmOf, burnFoe, enemy, foesOf, onFell, strikeFoe } from '@/empire/lights/fighting/foes';
import { COUNTED, fitGear, fitsKind, GEAR_FX, GEAR_IDS, giveGear, hasRare, LOOKS, openIn, OWN_DYES, PATCHED, purseOf, STOCKED, type GearBag, type GearId, type GearKind, type RareId } from '@/empire/lights/sea/gear';
import { hasItem, hasPlans, isItem, isSold, ITEM_IDS, ITEMS_BAG, type ItemId } from '@/empire/lights/sea/items';
import { isSore, shelfSays } from '@/empire/lights/neighbours/memory';
import { SORE } from '@/empire/lights/neighbours/tuning';
import { at as rowAt, stageWith, TRIP, type Stage } from '@/empire/lights/sea/pay';
import { craftUpKey, shipKey } from '@/empire/lights/sea/upgrades';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { treasureOf } from '../../sea/treasure/treasure.rules';
import { roundsOf } from '../rounds/rounds.rules';
import { askFor, backFor, FINDS, ITEMS_PAY, mapFor, OWN, OWN_IDS, ownPay, payFor, PLAN_KINDS, PLANS, soldAt, STALL, tasteOf, type OwnId, type PlanKind } from './goods';

/** The player's own shore, as a port. */
export const HOME = 'home';

export type Good =
  | { kind: 'own'; id: OwnId; got?: true }
  | { kind: 'gear'; id: GearId; got?: true }
  | { kind: 'lot'; id: 'firework' | 'spear'; got?: true }
  | { kind: 'back'; id: RareId | ItemId | OwnId; got?: true }
  | { kind: 'plan'; id: PlanKind; got?: true }
  | { kind: 'map'; got?: true };
/** Something of hers a trader buys. `n`: how many she has (one is sold a click). `asks`: a second click is wanted. */
export interface Find {
  kind: 'gear' | 'rare' | 'item' | 'own';
  id: GearId | RareId | ItemId | OwnId;
  gold: number;
  n: number;
  asks: boolean;
}
export interface Rest {
  ids: readonly GearId[];
  gold: number;
}
export type BuyWhy = 'gone' | 'gold' | 'got';
export interface Bought {
  why: BuyWhy | null;
  /** The ship it went on ('first' or her id); left out: it is in the store. */
  on?: 'first' | number;
}

interface Laid {
  call: number;
  goods: Good[];
  /** The first thing bought or sold this call is done: her town's thanks were had. */
  dealt?: true;
}
export interface StallBag {
  at: Record<string, Laid>;
  sold: { id: string; paid: number }[];
  /** The buildings whose plans she bought (`hasPlans` reads them). */
  plans: PlanKind[];
}

/** The dragon's head: how near ahead of her bow, how wide, and how often it breathes. */
export const BREATH = { reach: 9, wide: 0.6, every: 12, lasts: 1 } as const;
export interface Breath {
  x: number;
  z: number;
  to: { x: number; z: number };
  at: number;
}

export interface Stall {
  /** What lies on the stall of the trader at this port now (none here: empty). */
  goods(port: string): readonly Good[];
  /** What she asks for it at this port, or null: it cannot be had now. */
  price(g: Good, port: string): number | null;
  /** (Home 45) What it costs where nobody is cross with the player. */
  plain(g: Good): number | null;
  /** (Home 45) The town whose trader this is, while it asks more for having been fired on; or null. */
  sore(port: string): string | null;
  buy(port: string, i: number): Bought;
  finds(): readonly Find[];
  rest(): Rest | null;
  /** Sells one of it; what she is paid, or 0: it is not hers to sell now. */
  sell(port: string, f: Pick<Find, 'kind' | 'id'>): number;
  sellRest(port: string): number;
  /** Her first call ever: what follows traders is said on her card. */
  readonly first: boolean;
  /** The dragon's last breath, for its drawing, and seconds of play now. */
  readonly breath: Readonly<Breath> | null;
  readonly now: number;
}

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const isRareId = (id: unknown): id is RareId => typeof id === 'string' && Object.hasOwn(FINDS, id);
const isOwnId = (id: unknown): id is OwnId => typeof id === 'string' && Object.hasOwn(OWN, id);
const once = (id: unknown): id is RareId | ItemId | OwnId => isRareId(id) || isItem(id) || isOwnId(id);

function readGood(v: unknown): Good | null {
  const o = rec(v), got = o.got === true ? { got: true as const } : {};
  if (o.kind === 'own' && isOwnId(o.id)) return { kind: 'own', id: o.id, ...got };
  if (o.kind === 'gear' && (GEAR_IDS as readonly unknown[]).includes(o.id)) return { kind: 'gear', id: o.id as GearId, ...got };
  if (o.kind === 'lot' && (o.id === 'firework' || o.id === 'spear')) return { kind: 'lot', id: o.id, ...got };
  if (o.kind === 'back' && once(o.id)) return { kind: 'back', id: o.id, ...got };
  if (o.kind === 'plan' && typeof o.id === 'string' && isPlanned(o.id)) return { kind: 'plan', id: o.id, ...got };
  return o.kind === 'map' ? { kind: 'map', ...got } : null;
}

export function readStall(saved: unknown): StallBag {
  const o = rec(saved), at: StallBag['at'] = {}, sold: StallBag['sold'] = [];
  for (const [port, v] of Object.entries(rec(o.at))) {
    const l = rec(v);
    if (typeof l.call !== 'number' || !Array.isArray(l.goods)) continue;
    at[port] = { call: l.call, goods: l.goods.map(readGood).filter((g) => g !== null), ...(l.dealt === true ? { dealt: true as const } : {}) };
  }
  for (const v of Array.isArray(o.sold) ? o.sold : []) {
    const q = rec(v);
    if (once(q.id) && typeof q.paid === 'number' && Number.isFinite(q.paid) && !sold.some((x) => x.id === q.id)) sold.push({ id: q.id, paid: Math.max(0, q.paid) });
  }
  return { at, sold, plans: PLAN_KINDS.filter((k) => Array.isArray(o.plans) && o.plans.includes(k)) };
}

export default defineRules<StallBag, Stall>({
  name: 'stall',
  read: readStall,
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    // (World 26) The champion's pennant: a purse for every ship of theirs that goes under.
    onFell(ctx, (f) => {
      const gold = f.afloat && !f.passes && enemy(f) ? purseOf(s.content.shop, f.hits) : 0;
      if (gold > 0) ctx.payGold(gold, key(Math.max(0, Math.floor(f.x)), 0, Math.max(0, Math.floor(f.z))), 'salvage');
    });
    /** The Shop's bag (its rules read it before a stall is ever asked). */
    const gear = (): GearBag => s.content.shop as GearBag;
    const kinds = (): { ship: 'first' | number; kind: GearKind }[] => [...s.ships.filter((q) => q.state !== 'building').map((q) => ({ ship: q.id as number, kind: q.kind as GearKind })), ...(s.boatRepaired ? [{ ship: 'first' as const, kind: 'first' as GearKind }] : [])];
    /** The call of the trader at this port, or null: none is here. */
    const callAt = (port: string): number | null => (port === HOME ? (s.trader.here ? s.trader.calls : null) : (roundsOf(ctx)?.call(port) ?? null));
    const levelOf = (port: string): Stage => (port === HOME ? (Math.max(1, stageWith(s.ships) - 1) as Stage) : (roundsOf(ctx)?.water(port) ?? 1));
    const has = (id: GearId): boolean => {
      const b = gear();
      return (b.store[id] ?? 0) > 0 || Object.values(b.on).some((on) => on.includes(id)) || (LOOKS.includes(id) && openIn(b, id)) || (id === 'net' && hasRare(b, 'goldnet'));
    };
    const owned = (id: string): boolean => (isRareId(id) ? hasRare(gear(), id) : isOwnId(id) ? gear().own.includes(id) : isItem(id) && hasItem(s.content, id));

    const draw = (port: string, call: number): Good[] => {
      const goods: Good[] = [], b = gear(), level = levelOf(port), taste = tasteOf(port), stage = stageWith(s.ships);
      const r = (what: string): number => rand(seed, 'stall', port, call, what);
      const pick = <T>(list: readonly T[], what: string): T | undefined => list[Math.floor(r(what) * list.length)];
      const own = (upTo: number): OwnId | undefined => {
        const left = OWN_IDS.filter((id) => soldAt(id) === null && OWN[id].from <= upTo && !owned(id) && !isSold(s.content, id) && !goods.some((g) => g.kind === 'own' && g.id === id));
        // (Far out, not the small things of the first waters while there is better.)
        const far = left.filter((id) => OWN[id].from >= upTo - 1);
        return pick(far.length ? far : left, `own${goods.length}`);
      };
      const fits = kinds().map((q) => q.kind);
      const item = (): void => {
        const all = GEAR_IDS.filter((id) => !STOCKED.includes(id) && !COUNTED.includes(id) && !has(id) && fits.some((k) => fitsKind(id, k)) && !goods.some((g) => g.kind === 'gear' && g.id === id));
        // (What a voyage of hers pays, and not the small things of the ships she had before.)
        const trip = rowAt(TRIP.gold, stage), fair = all.filter((id) => askFor(id, openIn(b, id)) <= trip && askFor(id, openIn(b, id)) >= trip * 0.05);
        // (Two of what the port trades in, while there are.)
        const liked = goods.filter((g) => g.kind === 'gear').length < 2 ? fair.filter((id) => taste.includes(id)) : [];
        const id = pick(liked.length ? liked : fair.length ? fair : all, `gear${goods.length}`);
        if (id) goods.push({ kind: 'gear', id });
      };
      const lot = (): boolean => {
        const id = (['firework', 'spear'] as const).filter((k) => (b.store[k] ?? 0) < STALL.lot && (k === 'firework' || stage >= 2))[Math.floor(r('lot') * 2)] ?? 'firework';
        if ((b.store[id] ?? 0) >= STALL.lot) return false;
        goods.push({ kind: 'lot', id });
        return true;
      };
      // (World 26) A port's own thing first, always, till she has it.
      const first = OWN_IDS.find((id) => soldAt(id) === port && !owned(id)) ?? own(level);
      if (first) goods.push({ kind: 'own', id: first });
      else item();
      const plan = r('plan') < 0.45 ? pick(PLAN_KINDS.filter((k) => PLANS[k].from <= level && !hasPlans(s.content, k)), 'which') : undefined;
      if (plan) goods.push({ kind: 'plan', id: plan });
      else item();
      if (treasureOf(ctx)?.next && (port === HOME ? call % 2 === 1 : r('map') < 0.35)) goods.push({ kind: 'map' });
      else item();
      const back = pick(bag.sold, 'back'), more = r('rare') < (port === HOME ? 0.3 : 0.2 + level * 0.12) ? own(level + 1) : undefined;
      if (more) goods.push({ kind: 'own', id: more });
      else if (back && once(back.id)) goods.push({ kind: 'back', id: back.id });
      else if (call % 2 === 1 || !lot()) item();
      return goods;
    };
    const laid = (port: string): Laid | null => {
      const call = callAt(port);
      if (call === null) return null;
      const l = bag.at[port];
      return l?.call === call ? l : (bag.at[port] = { call, goods: draw(port, call) });
    };

    const plain = (g: Good): number | null => {
      if (g.kind === 'own') return owned(g.id) ? null : OWN[g.id].price;
      if (g.kind === 'plan') return hasPlans(s.content, g.id) ? null : PLANS[g.id].price;
      if (g.kind === 'gear' || g.kind === 'lot') return askFor(g.id, openIn(gear(), g.id));
      if (g.kind === 'map') {
        const t = treasureOf(ctx);
        return t?.next ? mapFor(t.holds) : null;
      }
      const was = bag.sold.find((q) => q.id === g.id);
      return was ? backFor(was.paid) : null;
    };
    const townAt = (port: string): string | null => (port === HOME ? (s.trader.here?.town ?? null) : port.startsWith('town:') ? port.slice(5) : null);
    const sore = (port: string): string | null => {
      const town = townAt(port);
      return town !== null && isSore(ctx, town) && !ctx.townOf(town).joined ? town : null;
    };
    const price = (g: Good, port: string): number | null => {
      const gold = plain(g);
      return gold !== null && sore(port) !== null ? gold * SORE.asks : gold;
    };
    shelfSays(ctx, (town) => {
      if (!s.content.shop) return null;
      const all = [HOME, `town:${town}`].flatMap((port) => (townAt(port) === town ? (laid(port)?.goods ?? []) : [])).flatMap((g) => (g.got ? [] : [(plain(g) ?? 0) * (SORE.asks - 1)]));
      return Math.max(0, ...all) || null;
    });
    /** Hers: true, or the ship it went on. False: it could not be given. */
    const give = (g: Good): boolean | 'first' | number => {
      const b = gear();
      if (g.kind === 'map') return treasureOf(ctx)?.give() != null;
      if (g.kind === 'plan') {
        bag.plans.push(g.id);
        return true;
      }
      if (g.kind === 'lot') {
        giveGear(b, g.id, STALL.lot);
        return true;
      }
      if (g.kind === 'gear') {
        if (LOOKS.includes(g.id)) {
          if (!openIn(b, g.id)) b.open.push(g.id);
          return true;
        }
        giveGear(b, g.id);
        const helm = atHelmOf(ctx)?.craft, first = helm ? craftUpKey(helm) : null;
        const ships = kinds().sort((p, q) => Number(shipKey(q.ship) === first) - Number(shipKey(p.ship) === first) || Number(q.ship === s.flagship) - Number(p.ship === s.flagship));
        return ships.find((q) => fitGear(b, g.id, shipKey(q.ship), q.kind))?.ship ?? true;
      }
      if (isOwnId(g.id)) {
        b.own.push(g.id);
        bag.sold = bag.sold.filter((q) => q.id !== g.id);
        // (What her fields pay is counted anew.)
        if (g.id === 'goldenseed') ctx.restaff();
        // (A port's sails go straight up on the ship she sails.)
        const dye = soldAt(g.id) === null ? undefined : OWN_DYES[g.id], helm = dye ? atHelmOf(ctx)?.craft : null, key = helm ? craftUpKey(helm) : null;
        if (dye && key !== null) b.looks[key] = { ...b.looks[key], dye };
      }
      else if (isRareId(g.id)) b.rare.push(g.id);
      if (g.kind === 'back') bag.sold = bag.sold.filter((q) => q.id !== g.id);
      return true;
    };
    /** The first deal of a call has her town's thanks. */
    const thanked = (port: string): void => {
      const l = laid(port)!, town = s.trader.here?.town;
      if (port === HOME && town && !l.dealt) ctx.dealDone(town);
      l.dealt = true;
      ctx.emit('changed', null);
    };

    const worn = (dye: number): boolean => Object.values(gear().looks).some((l) => l.dye === dye);
    const finds = (): Find[] => {
      const b = gear(), out: Find[] = [];
      const row = (kind: Find['kind'], id: Find['id'], gold: number, n = 1): void => void out.push({ kind, id, gold, n, asks: gold >= STALL.asks });
      const on = rec(rec(s.content[ITEMS_BAG]).on);
      for (const id of ITEM_IDS) if (hasItem(s.content, id) && typeof on[id] !== 'number') row('item', id, ITEMS_PAY[id]);
      for (const id of b.own) if (!OWN_DYES[id] || !worn(OWN_DYES[id])) row('own', id, ownPay(id));
      for (const id of b.rare) if (id !== 'patched' || !worn(PATCHED)) row('rare', id, FINDS[id]);
      for (const id of GEAR_IDS) if ((b.store[id] ?? 0) > 0 && !STOCKED.includes(id) && !COUNTED.includes(id) && payFor(id) >= STALL.row) row('gear', id, payFor(id), b.store[id]);
      return out.sort((p, q) => q.gold - p.gold);
    };
    /** (Rockets and spears are to be used: never sold with the small things.) */
    const rest = (): Rest | null => {
      const b = gear(), ids = GEAR_IDS.filter((id) => (b.store[id] ?? 0) > 0 && !STOCKED.includes(id) && !COUNTED.includes(id) && payFor(id) > 0 && payFor(id) < STALL.row);
      return ids.length ? { ids, gold: ids.reduce((n, id) => n + payFor(id) * b.store[id]!, 0) } : null;
    };
    const paid = (port: string, gold: number): number => {
      // (Home 43) At another port it is paid from the trader lying there.
      const q = port === HOME ? null : roundsOf(ctx)?.lying().find((r) => r.port === port), quay = port === HOME ? ctx.landingAt() : q ? key(Math.floor(q.x), 0, Math.floor(q.z)) : null;
      if (quay !== null) ctx.payGold(gold, quay, 'deal');
      else s.gold += gold;
      thanked(port);
      return gold;
    };
    let breath: Breath | null = null;

    const api: Stall = {
      goods: (port) => laid(port)?.goods ?? [],
      price,
      plain,
      sore,
      buy(port, i) {
        const g = laid(port)?.goods[i];
        if (!g) return { why: 'gone' };
        if (g.got) return { why: 'got' };
        const gold = price(g, port);
        if (gold === null) return { why: 'gone' };
        if (s.gold < gold) return { why: 'gold' };
        const did = give(g);
        if (did === false) return { why: 'gone' };
        s.gold -= gold;
        g.got = true;
        thanked(port);
        return { why: null, ...(did === true ? {} : { on: did }) };
      },
      finds,
      rest,
      sell(port, f) {
        const q = laid(port) && finds().find((x) => x.kind === f.kind && x.id === f.id);
        if (!q) return 0;
        const b = gear();
        if (q.kind === 'gear') {
          const id = q.id as GearId, left = (b.store[id] ?? 0) - 1;
          if (left > 0) b.store[id] = left;
          else delete b.store[id];
        } else {
          b.rare = b.rare.filter((id) => id !== q.id);
          b.own = b.own.filter((id) => id !== q.id);
          bag.sold.push({ id: q.id, paid: q.gold });
        }
        return paid(port, q.gold);
      },
      sellRest(port) {
        const q = laid(port) && rest();
        if (!q) return 0;
        for (const id of q.ids) delete gear().store[id];
        return paid(port, q.gold);
      },
      get first() {
        return s.trader.calls === 1 && s.raid.count === 0;
      },
      get breath() {
        return breath;
      },
      get now() {
        return s.played;
      },
    };
    let since = 0;
    return {
      api,
      tick(dt) {
        if ((since += dt) < 0.25) return false;
        since = 0;
        if (!s.content.shop) return false;
        laid(HOME);
        // The dragon's head on her bow: a ship close ahead of the one she steers is breathed on.
        const her = atHelmOf(ctx);
        if (!her?.craft || !gear().own.includes('dragonhead') || (breath && s.played - breath.at < BREATH.every)) return false;
        const [fx, fz] = directionOf(her.heading);
        let foe: { id: string; x: number; z: number } | null = null, near = Infinity;
        for (const f of foesOf(ctx)) {
          const dx = f.x - her.x, dz = f.z - her.z, d = Math.hypot(dx, dz);
          if (!f.armed || !f.afloat || !enemy(f) || f.taken >= f.hits || d > BREATH.reach + f.r || d >= near) continue;
          if (Math.abs(Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz)) <= BREATH.wide) [foe, near] = [f, d];
        }
        if (!foe) return false;
        breath = { x: her.x, z: her.z, to: { x: foe.x, z: foe.z }, at: s.played };
        strikeFoe(ctx, foe.id);
        burnFoe(ctx, foe.id, GEAR_FX.fire.every, s.played + GEAR_FX.fire.seconds);
        return true;
      },
    };
  },
});
