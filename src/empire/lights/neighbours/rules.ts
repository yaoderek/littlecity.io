// Neighbours' rules: other towns, traders, standing, nations and their forts. Owner: Neighbours.
// installNeighbours() puts the rules other areas call onto the context; neighboursApi() is Neighbours' part of the
// Empire, and what the Empire's type does not name yet (Neighbours 02: the hail, her want carried, joining for a
// price, a gun fired by her) is read with `neighboursOf(empire)`.
//
// Standing (Neighbours 02, tuning.ts STANDING): hailed +5 once, a deal +4, her want carried +8, her trader leaving
// with nothing -3, a gun fired within her reach -10; a town day with none of these drifts her 1 toward 25. Her
// want, her trader's cargo and her kind are the slots' (slots.ts), found by file name under src/life/lights/towns/.

import type { CellKey } from '@/core/grid';
import type { Empire, Good, NationId, Town, TownState } from '../../lights-api';
import { fortNow } from '../fighting/war';
import { HOME_BAG } from '../home/ideas';
import type { Ctx } from '../shared/context';
import { NATION_IDS } from '../shared/state';
import { ASSAULT, BLOCK_PRICE, GATHER_TIMEOUT, JOIN, RAID, STANDING, STOCK, TOWN_DAY, TRADE } from '../tuning';
import { neighboursBag, townBag } from './bag';
import { gunFiredAt } from './guns';
import { nationsOf, unseenIn, warnsAt } from './nations';
import { cargoOf, kindFor, wantsOf, type KindDef, type WantDef } from './slots';
import { drawDeals, stanceOf } from './towns';

/** One line of a town's hail, by key (her kind's or her want's `*.lines.ts`): the shell fills `{town}`, `{good}` (the good's name) and `{gold}`. */
export interface HailWord {
  key: string;
  town: string;
  good?: Good;
  gold?: number;
}

/** Neighbours 02's part of the Empire: `neighboursOf(empire)`. */
export interface Neighbours {
  /**
   * Hail a town at her pier: meets her if unmet; +5 standing the first time only. Answers whether standing was
   * given (false: unknown town, or hailed before).
   */
  hail(id: string): boolean;
  /** Whether she has been hailed. */
  hailed(id: string): boolean;
  /** What she says when hailed, in order: a greeting by stance, her make, her want (if she has one), her terms (friendly, not joined), a warning of each nation installed (placed, not yet noticed; friendly or neutral towns only). */
  hailWords(id: string): readonly HailWord[];
  /** The want she has now (a want folder's), or null (none left, or none installed). */
  wantOf(id: string): WantDef | null;
  /** The wants she has had met, by name. */
  wantsMet(id: string): readonly string[];
  /** Her kind (a kind folder's), or null (none installed). */
  kindOf(id: string): KindDef | null;
  /** What is in the boat's hold for a town: one load of a good, or null. */
  readonly hold: Good | null;
  /** At Home's pier: one load of `good` goes into the hold, spending one of `stock(good)`. Null: aboard; else why not. */
  takeOn(good: Good): 'none' | 'aboard' | null;
  /** At her pier: the load in the hold is landed toward her want (met when its loads are in: +8, the next want hers). Null: landed; else why not. */
  give(id: string): 'unknown' | 'empty' | 'unwanted' | null;
  /** What asking her to join costs now (800 for the first town asked, 1,200 after), or null (joined, or unknown). */
  joinPrice(id: string): number | null;
  /** Why she cannot be asked to join now, or null (she can): not friendly, the gold short, joined already, held by a lighthouse (she joins when it is relit). */
  joinWhy(id: string): 'unknown' | 'joined' | 'unfriendly' | 'gold' | 'lighthouse' | null;
  /** A gun of hers was fired from (x, z): every town within her reach of it -10 (her guns call it: ./guns.ts). Answers the towns so cooled. */
  gunFired(x: number, z: number): readonly string[];
}

/** The Neighbours part of an empire made by createEmpire. */
export function neighboursOf(e: Empire): Neighbours {
  return e as unknown as Neighbours;
}

/**
 * (Neighbours 05) A lighthouse's hold on a town: the Mole Light's on the town of its mole. She asks the want it
 * names first, until it is met; she is never asked to join for gold, and joins when the lighthouse is relit
 * (`joinTown`). The claim's folder says which town and which want (`holdTown`), read each time: none, no hold.
 */
export interface TownHold {
  town: string;
  want: string;
}
const holds = new WeakMap<Ctx, () => TownHold | null>();

/** (Neighbours 05) A lighthouse holds a town (its folder's install calls this once). */
export function holdTown(ctx: Ctx, of: () => TownHold | null): void {
  holds.set(ctx, of);
}

/** The town a lighthouse holds now, and the want it names, or null. */
export function heldTown(ctx: Ctx): TownHold | null {
  return holds.get(ctx)?.() ?? null;
}

/** (Neighbours 05) A town joins the empire without gold (a lighthouse relit): as `askToJoin` does, the price of the next one unchanged. False: unknown or joined already. */
export function joinTown(ctx: Ctx, id: string): boolean {
  if (!ctx.townList.some((t) => t.id === id) || ctx.townOf(id).joined) return false;
  ctx.townOf(id).joined = true;
  ctx.emit('joined', { town: id });
  ctx.owner = null; // its buildings are the player's at the next look
  ctx.emit('changed', null);
  return true;
}

/** A town's character (the world plan's town carries it; a town handed over without one has none). */
/** (Neighbours 04) A wary town's trader waits this many times TRADE.every between calls: 480 s (the kind entry's 'seldom'). */
const SELDOM = 2;

const characterOf = (t: Town): string | undefined => (t as Town & { character?: string }).character;

export function installNeighbours(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  function townOf(id: string) {
    let t = s.towns[id];
    if (!t) s.towns[id] = t = { met: false, standing: STANDING.start };
    return t;
  }
  function addStanding(id: string, n: number): void {
    const t = townOf(id);
    const was = stanceOf(t.standing);
    t.standing = Math.max(0, Math.min(100, t.standing + n));
    if (stanceOf(t.standing) === 'friendly') t.friendlySince ??= s.played;
    if (stanceOf(t.standing) !== was) ctx.restaff();
    // Anything that moves her standing starts her quiet again (the drift's own step keeps its own count).
    townBag(s, id).quiet = s.played;
  }
  /** A town day with nothing that moved her standing: 1 toward 25 (met, not joined). */
  function driftTick(): boolean {
    let changed = false;
    for (const town of ctx.townList) {
      const t = townOf(town.id);
      const b = townBag(s, town.id);
      if (!t.met || t.joined) {
        b.quiet = null;
        continue;
      }
      if (b.quiet === null) b.quiet = s.played;
      while (s.played - b.quiet >= TOWN_DAY) {
        b.quiet += TOWN_DAY;
        const d = Math.sign(STANDING.home - t.standing) * Math.min(STANDING.drift, Math.abs(STANDING.home - t.standing));
        if (d === 0) continue;
        const was = stanceOf(t.standing);
        t.standing += d;
        if (stanceOf(t.standing) !== was) ctx.restaff();
        changed = true;
      }
    }
    return changed;
  }
  /** Where trade lands on the player's shore: a pier's head, else the first producer's spot, else the first home's. */
  function landingAt(): CellKey | null {
    const pier = ctx.found.find((p) => p.kind === 'pier');
    return pier?.at ?? ctx.found[0]?.at ?? ctx.firstHome;
  }
  /** The want she has now: her kind's list from the one of her own good (else its first), the first not met, never her own make. */
  function wantNow(id: string): WantDef | null {
    const town = ctx.townList.find((t) => t.id === id);
    if (!town) return null;
    const all = wantsOf(ctx);
    const met = townBag(s, id).met;
    // (Neighbours 05) The want a lighthouse's hold names comes first, until it is met.
    const hold = heldTown(ctx);
    const pinned = hold?.town === id ? all.find((w) => w.name === hold.want) : undefined;
    if (pinned && !met.includes(pinned.name)) return pinned;
    const kind = kindFor(ctx, characterOf(town));
    if (!kind) return null;
    const list = kind.wants.map((n) => all.find((w) => w.name === n)).filter((w): w is WantDef => !!w && w.good !== town.makes);
    if (list.length === 0) return null;
    const from = Math.max(0, list.findIndex((w) => w.good === town.wants));
    for (let i = 0; i < list.length; i++) {
      const w = list[(from + i) % list.length]!;
      if (!met.includes(w.name)) return w;
    }
    return null;
  }
  /** The deals of her trader's `call`-th call: her cargo's, else today's two. */
  function dealsOf(t: Town, call: number) {
    const wants = wantNow(t.id)?.good ?? t.wants;
    // Her blocks are priced off the first block's price, not the player's climb: always the cheapest blocks.
    const blockPrice = (n: number) => BLOCK_PRICE.first * n;
    const cargo = cargoOf(ctx);
    if (cargo.length === 0) return drawDeals(t.seed, call, wants, ctx.list, blockPrice);
    return cargo.map((c) => c.deal({ seed: t.seed, call, wants, sellers: ctx.list, blockPrice })).filter((d) => d !== null);
  }
  function traderTick(): boolean {
    const drifted = driftTick();
    return traderCall() || drifted;
  }
  function traderCall(): boolean {
    const t = ctx.townList[0];
    if (!t || s.chapter < 4) return false;
    const tr = s.trader;
    if (tr.here) {
      if (s.played < tr.here.leavesAt) return false;
      const town = tr.here.town;
      const empty = tr.here.deals.every((d) => !d.done);
      tr.here = null;
      tr.fish = null;
      if (empty) addStanding(town, STANDING.leftEmpty);
      emit('traderLeft', { town });
      return true;
    }
    if (tr.nextAt === null) tr.nextAt = s.played + TRADE.firstCall;
    if (s.played < tr.nextAt) return false;
    const deals = dealsOf(t, tr.calls);
    tr.calls++;
    tr.here = { town: t.id, deals, leavesAt: s.played + TRADE.waits };
    // (Neighbours 04) Her kind's pier life by her stance: a wary town's trader comes seldom (twice the wait).
    const seldom = kindFor(ctx, characterOf(t))?.pier[stanceOf(townOf(t.id).standing)].trader === 'seldom';
    tr.nextAt = s.played + TRADE.every * (seldom ? SELDOM : 1);
    emit('trader', { town: t.id, deals });
    return true;
  }
  function dealDone(town: string, index: number): void {
    addStanding(town, STANDING.deal);
    const first = !s.traded;
    s.traded = true;
    if (first && s.raid.nextAt === null && s.raid.count === 0) s.raid.nextAt = s.played + RAID.afterFirstDeal;
    emit('traded', { town, index, standing: townOf(town).standing });
    ctx.checkChapter();
    emit('changed', null);
  }
  /** What asking a town to join costs now: 800 for the first town asked, 1,200 after. */
  function joinPrice(id: string): number | null {
    if (!ctx.townList.some((t) => t.id === id) || townOf(id).joined || heldTown(ctx)?.town === id) return null;
    return JOIN.prices[Math.min(neighboursBag(s).joins, JOIN.prices.length - 1)]!;
  }
  function joinWhy(id: string): ReturnType<Neighbours['joinWhy']> {
    if (!ctx.townList.some((t) => t.id === id)) return 'unknown';
    const t = townOf(id);
    if (t.joined) return 'joined';
    if (heldTown(ctx)?.town === id) return 'lighthouse';
    if (stanceOf(t.standing) !== 'friendly') return 'unfriendly';
    return s.gold < joinPrice(id)! ? 'gold' : null;
  }
  /** A town may be asked to join: friendly, and her price in hand. */
  function canJoin(id: string): boolean {
    return joinWhy(id) === null;
  }
  function nation(id: NationId) {
    let n = s.nations[id];
    if (!n) s.nations[id] = n = { noticed: false, nextAt: null, count: 0, under: null, weakUntil: 0, lost: 0, rebuiltAt: 0, beaten: false };
    return n;
  }
  function fortOf(id: NationId) {
    const n = nation(id);
    return fortNow(id, n.lost, n.weakUntil > s.played);
  }
  Object.assign(ctx, { townOf, addStanding, landingAt, traderTick, dealDone, canJoin, nation, fortOf });
  hooks.set(ctx, { wantNow, joinPrice, joinWhy });
}

/** Neighbours' own hooks on a context (not the shared Ctx's: neighboursApi reads them). */
const hooks = new WeakMap<Ctx, { wantNow(id: string): WantDef | null; joinPrice(id: string): number | null; joinWhy(id: string): ReturnType<Neighbours['joinWhy']> }>();

/** Spends one load of `good` from Home's sellers' stock (the one with most above what they keep): false if none. */
function spendStock(ctx: Ctx, good: Good): boolean {
  const bag = ctx.s.content[HOME_BAG] as { stock?: Record<string, Partial<Record<Good, number>>> } | undefined;
  let best: Partial<Record<Good, number>> | null = null;
  for (const [k, r] of Object.entries(bag?.stock ?? {})) {
    if (!ctx.byKey.has(k) || Math.floor(r[good] ?? 0) - STOCK.keep < 1) continue;
    if (!best || (r[good] ?? 0) > (best[good] ?? 0)) best = r;
  }
  if (!best) return false;
  best[good] = (best[good] ?? 0) - 1;
  return true;
}

export function neighboursApi(ctx: Ctx): Partial<Empire> & Neighbours {
  const s = ctx.s;
  const emit = ctx.emit;
  const my = hooks.get(ctx)!;
  const townAt = (id: string) => ctx.townList.find((t) => t.id === id);
  function meet(id: string): boolean {
    if (!townAt(id)) return false;
    const t = ctx.townOf(id);
    if (t.met) return false;
    townBag(s, id); // made before she is met: not hailed yet
    t.met = true;
    townBag(s, id).quiet = s.played;
    emit('met', { town: id });
    emit('changed', null);
    return true;
  }
  return {
    hail(id) {
      if (!townAt(id)) return false;
      const b = townBag(s, id);
      meet(id);
      if (b.hailed) return false;
      b.hailed = true;
      ctx.addStanding(id, STANDING.hailed);
      emit('changed', null);
      return true;
    },
    hailed: (id) => !!townAt(id) && townBag(s, id).hailed,
    hailWords(id) {
      const town = townAt(id);
      if (!town) return [];
      const kind = kindFor(ctx, characterOf(town));
      const st = ctx.townOf(id);
      const stance = stanceOf(st.standing);
      const out: HailWord[] = [];
      const want = my.wantNow(id);
      if (kind) out.push({ key: kind.lines.greet[stance], town: town.name }, { key: kind.lines.makes, town: town.name, good: town.makes });
      if (want) out.push({ key: want.lines.asks, town: town.name, good: want.good });
      if (kind && stance === 'friendly' && !st.joined && my.joinPrice(id) !== null) out.push({ key: kind.lines.terms, town: town.name, gold: my.joinPrice(id)! });
      // (Neighbours 06) Each nation installed, placed and not yet noticed: a friendly or neutral town warns of her.
      if (kind && warnsAt(st.standing)) for (const n of nationsOf(ctx)) if (unseenIn(s, n.id)) out.push({ key: kind.lines[n.warns], town: town.name });
      return out;
    },
    wantOf: (id) => my.wantNow(id),
    wantsMet: (id) => (townAt(id) ? [...townBag(s, id).met] : []),
    kindOf(id) {
      const town = townAt(id);
      return town ? kindFor(ctx, characterOf(town)) : null;
    },
    get hold() {
      return neighboursBag(s).hold;
    },
    takeOn(good) {
      const b = neighboursBag(s);
      if (b.hold !== null || s.chain.aboard.oil + s.chain.aboard.blocks > 0) return 'aboard';
      if (!spendStock(ctx, good)) return 'none';
      b.hold = good;
      emit('changed', null);
      return null;
    },
    give(id) {
      if (!townAt(id)) return 'unknown';
      const b = neighboursBag(s);
      if (b.hold === null) return 'empty';
      const want = my.wantNow(id);
      if (!want || want.good !== b.hold) return 'unwanted';
      b.hold = null;
      const t = townBag(s, id);
      t.loads++;
      if (t.loads >= want.loads) {
        t.loads = 0;
        t.met.push(want.name);
        ctx.addStanding(id, want.standing);
      }
      emit('changed', null);
      return null;
    },
    joinPrice: (id) => my.joinPrice(id),
    joinWhy: (id) => my.joinWhy(id),
    gunFired: (x, z) => gunFiredAt(ctx, x, z),
    askToJoin(id) {
      const t = ctx.townList.find((x) => x.id === id);
      if (!t || !ctx.canJoin(id)) return false;
      s.gold -= my.joinPrice(id)!;
      neighboursBag(s).joins++;
      return joinTown(ctx, id);
    },
    setTowns(list_) {
      ctx.townList = [...list_];
      // Each town's bag made now: one already met here was met before the hail (it took its +5 then).
      for (const t of ctx.townList) {
        ctx.townOf(t.id);
        townBag(s, t.id);
      }
      ctx.restaff();
    },
    towns(): TownState[] {
      return ctx.townList.map((t, i) => {
        const st = ctx.townOf(t.id);
        const extra = { canJoin: ctx.canJoin(t.id), joined: !!st.joined };
        const tr = s.trader;
        const due = i === 0 && s.chapter >= 4 && !tr.here ? Math.max(0, (tr.nextAt ?? s.played + TRADE.firstCall) - s.played) : null;
        return { id: t.id, met: st.met, standing: st.standing, stance: stanceOf(st.standing), route: stanceOf(st.standing) === 'friendly', visitDue: due, ...extra };
      });
    },
    meet,
    traderHere() {
      const h = s.trader.here;
      return h ? { town: h.town, deals: h.deals, leaves: Math.max(0, h.leavesAt - s.played) } : null;
    },
    deal(town, index) {
      const h = s.trader.here;
      if (!h || h.town !== town) return { ok: false, why: 'gone' };
      const d = h.deals[index];
      if (!d) return { ok: false, why: 'nothing' };
      if (d.done || (s.trader.fish && s.trader.fish.index === index)) return { ok: false, why: 'done' };
      if (d.kind === 'sell-blocks') {
        if (s.gold < d.price) return { ok: false, why: 'gold' };
        s.gold -= d.price;
        d.done = true;
        ctx.addBlocks(d.blocks, null, 'bought');
        ctx.dealDone(town, index);
        return { ok: true, gathering: null, fish: false };
      }
      if (d.producer === null) {
        s.trader.fish = { town, index };
        emit('changed', null);
        return { ok: true, gathering: null, fish: true };
      }
      const p = ctx.byKey.get(d.producer);
      if (!p || !p.staffed) return { ok: false, why: 'nothing' };
      d.done = true;
      const shore = ctx.landingAt() ?? p.at;
      const stops: CellKey[] = [p.at, shore];
      const id = s.nextGathering++;
      s.carrying.push({ id, gold: d.gold, at: shore, last: stops.length - 1, due: s.played + GATHER_TIMEOUT, deal: { town, index } });
      emit('changed', null);
      return { ok: true, gathering: { id, key: p.key, kind: p.kind, gold: d.gold, stops }, fish: false };
    },
    setNations(list) {
      s.forts = list.map((f) => ({ id: f.id, x: f.x, z: f.z }));
    },
    nations() {
      return NATION_IDS.filter((id) => s.nations[id] || s.forts.some((f) => f.id === id)).map((id) => {
        const n = ctx.nation(id);
        const f = ctx.fortOf(id);
        return { id, noticed: n.noticed, strength: n.beaten ? 0 : f.ships, garrison: n.beaten ? 0 : f.garrison, weakenedFor: Math.max(0, n.weakUntil - s.played), beaten: n.beaten };
      });
    },
    notice(id) {
      const n = ctx.nation(id);
      if (n.noticed || n.beaten) return false;
      n.noticed = true;
      n.nextAt = s.played + ASSAULT.first;
      emit('changed', null);
      return true;
    },
  };
}
