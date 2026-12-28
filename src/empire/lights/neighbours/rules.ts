// Neighbours' rules: other towns, traders, standing, nations and their forts. Owner: Neighbours.
// installNeighbours() puts the rules other areas call onto the context; neighboursApi() is Neighbours' part of the
// Empire, and what the Empire's type does not name yet (Neighbours 02: the hail, joining for a price, a gun fired
// by her) is read with `neighboursOf(empire)`.
//
// Standing (Neighbours 02, tuning.ts STANDING): hailed +5 once, a deal +4 (Sea 53: a trader gone home with nothing
// costs nothing); fired on, she turns wary and remembers it (./memory.ts); a town day with none of these drifts her 1 toward 25. Her
// trader's cargo and her kind are the slots' (slots.ts), found by file name under src/life/lights/towns/.

import { keyX, keyZ, type CellKey } from '@/core/grid';
import type { Deal, Empire, Good, NationId, ProducerKind, Town, TownState } from '../../lights-api';
import { ruinUninhabitable } from '@/world/damage';
import { fortNow } from '../fighting/war';
import type { Ctx } from '../shared/context';
import { NATION_IDS } from '../shared/state';
import { ASSAULT, BLOCK_PRICE, GATHER_TIMEOUT, JOIN, RAID, STANDING, TOWN_DAY, TRADE } from '../tuning';
import { neighboursBag, townBag } from './bag';
import { dealCounted, deedsOf, isHostile, isSore, saySorry, shotLanded, sorryPrice, type Deed } from './memory';
import { nationsOf, unseenIn, warnsAt } from './nations';
import { cargoOf, kindFor, type KindDef } from './slots';
import { drawDeals, GOOD_OF, stanceOf } from './towns';
import { voiceKey } from './voices';

/** One line of a town's hail, by key (its voice's: ./voices.ts, src/life/lights/towns/voices/voices.lines.ts): the shell fills `{town}`, `{good}` (the good's name) and `{gold}`. */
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
  /** What it says when first talked to, in order: a greeting by stance; what its trader pays for (the town whose trader calls on her); its terms (not wary, not joined); a warning of each nation installed (placed, not yet noticed; friendly or neutral towns only). */
  hailWords(id: string): readonly HailWord[];
  /** Her kind (a kind folder's), or null (none installed). */
  kindOf(id: string): KindDef | null;
  /** What asking her to join costs now (800 for the first town asked, 1,200 after), or null (joined, or unknown). */
  joinPrice(id: string): number | null;
  /** Why she cannot be asked to join now, or null (she can): wary of her ('unfriendly'), the gold short, joined already. */
  joinWhy(id: string): 'unknown' | 'joined' | 'unfriendly' | 'gold' | null;
  /** (10) A shot of hers came down at (x, z), on something that stands or not (./memory.ts). Answers the town it wronged, or null. */
  shotLanded(x: number, z: number, block?: boolean): string | null;
  /** (10) How it stands between them: 'hostile' fired on, 'sore' its ships beaten for it since; null: nothing of the kind. */
  grudge(id: string): 'sore' | 'hostile' | null;
  /** (10) What sorry costs now, or null: nothing to be sorry for. */
  sorryPrice(id: string): number | null;
  /** (10) She says sorry with that gold: all is forgotten. False: nothing to be sorry for, or not the gold. */
  saySorry(id: string): boolean;
  /**
   * (Sea 53) Her trader's ship is drawn and sails (the shell's word, once): a call is then no clock's. When it is due she
   * is on her way, and she is here from `traderFast` on. Without it (the rules alone) she is here the moment it is due.
   */
  traderSails(): void;
  /** (Sea 53) None may come in now: a raid is under way, or her town is hostile. */
  traderBarred(): boolean;
  /** (Sea 53) Her ship is made fast at the player's shore: she is here, her deals drawn, her stay's clock begun. False: she may not. */
  traderFast(): boolean;
  /** (Sea 53) She stays this many seconds more at least (her card is open, crates are being carried). */
  traderStays(seconds: number): void;
  /** (Sea 53) The save has her here, but there is no place for her ship: her call is due still, nothing lost. */
  traderNotIn(): void;
  /** (Sea 53) What her next call would sell and buy (on her deck as she comes in), or null: no first town. */
  nextDeals(): readonly Deal[] | null;
  /** (10) What passed between her and the towns in the last seconds (each the same object while it is kept). */
  deeds(): readonly Deed[];
}

/** The Neighbours part of an empire made by createEmpire. */
export function neighboursOf(e: Empire): Neighbours {
  return e as unknown as Neighbours;
}

/** A town joins the empire (`askToJoin`, its gold paid; or taken by force: its cannon lost). False: unknown or joined already. */
export function joinTown(ctx: Ctx, id: string): boolean {
  if (!ctx.townList.some((t) => t.id === id) || ctx.townOf(id).joined) return false;
  ctx.townOf(id).joined = true;
  ctx.emit('joined', { town: id });
  ctx.owner = null; // its buildings are the player's at the next look
  ctx.emit('changed', null);
  return true;
}

/** A town's character (the world plan's town carries it; a town handed over without one has none). */
/** (Fighting 30) A pier of hers lies broken (a dock's square a ruin nobody can use). */
export function pierBroken(ctx: Pick<Ctx, 'spent' | 'world'>): boolean {
  for (const c of ctx.spent?.ruins.keys() ?? []) {
    const b = ctx.world?.blocks.get(c);
    if (b?.kind === 'dock' && ruinUninhabitable(b.ruin)) return true;
  }
  return false;
}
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
      if (!t.met || t.joined || b.mem?.due != null) {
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
    // (Home 18: not the pier of a settlement over the water, which stands nearer it than the landing's fire.)
    const off = (c: CellKey, x: number, z: number): number => Math.hypot(keyX(c) - x, keyZ(c) - z);
    const theirs = (c: CellKey): boolean => ctx.s.fire.x !== null && ctx.s.fire.z !== null && ctx.realm.settlements().some((t) => off(c, t.x, t.z) < off(c, ctx.s.fire.x!, ctx.s.fire.z!));
    const pier = ctx.found.find((p) => p.kind === 'pier' && !theirs(p.at));
    return pier?.at ?? ctx.found[0]?.at ?? ctx.firstHome;
  }
  /** The deals of her trader's `call`-th call: her cargo's, else today's two. */
  function dealsOf(t: Town, call: number) {
    const wants = t.wants;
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
      tr.here = null;
      tr.fish = null;
      emit('traderLeft', { town });
      return true;
    }
    if (tr.nextAt === null) tr.nextAt = s.played + TRADE.firstCall;
    // (Sea 53) The first raid waits on no trader for ever: her first visit long due and she has not come in.
    if (s.played >= tr.nextAt + TRADE.missed) firstRaid();
    if (s.played < tr.nextAt || sailing.has(ctx)) return false;
    // (Fighting 30) Not to a broken pier: she comes once it is mended. (Sea 53: a ship that is drawn takes another berth.)
    return !pierBroken(ctx) && callNow();
  }
  /** (Sea 53) The first raid's clock, begun by the trader's first visit (or `TRADE.missed` after it was due); once. */
  function firstRaid(): void {
    if (s.raid.nextAt === null && s.raid.count === 0) s.raid.nextAt = s.played + RAID.afterFirstDeal;
  }
  function barred(): boolean {
    const t = ctx.townList[0];
    // (Fighting 30) None sails into a fight. (Neighbours 10) Nor from a town she has fired on.
    return !t || s.chapter < 4 || !!s.raid.under || isHostile(ctx, t.id);
  }
  /** She is here: her deals drawn, her stay's clock begun, the next call set. False: barred, or here already. */
  function callNow(): boolean {
    const t = ctx.townList[0], tr = s.trader;
    if (!t || tr.here || barred()) return false;
    const deals = dealsOf(t, tr.calls);
    tr.calls++;
    tr.here = { town: t.id, deals, leavesAt: s.played + TRADE.waits };
    // (Neighbours 04) Her kind's pier life by her stance: a wary town's trader comes seldom (twice the wait).
    const seldom = kindFor(ctx, characterOf(t))?.pier[stanceOf(townOf(t.id).standing)].trader === 'seldom';
    tr.nextAt = s.played + TRADE.every * (seldom ? SELDOM : 1);
    firstRaid();
    emit('trader', { town: t.id, deals });
    ctx.checkChapter();
    return true;
  }
  function dealDone(town: string, index: number): void {
    addStanding(town, STANDING.deal);
    dealCounted(ctx, town);
    s.traded = true;
    firstRaid();
    emit('traded', { town, index, standing: townOf(town).standing });
    ctx.checkChapter();
    emit('changed', null);
  }
  /** What asking a town to join costs now: 800 for the first town asked, 1,200 after. */
  function joinPrice(id: string): number | null {
    if (!ctx.townList.some((t) => t.id === id) || townOf(id).joined) return null;
    return JOIN.prices[Math.min(neighboursBag(s).joins, JOIN.prices.length - 1)]!;
  }
  function joinWhy(id: string): ReturnType<Neighbours['joinWhy']> {
    if (!ctx.townList.some((t) => t.id === id)) return 'unknown';
    const t = townOf(id);
    if (t.joined) return 'joined';
    // (Neighbours 09) Not wary of her: she may be asked (the act offers it once she is hailed: src/life/lights/towns/join.ts).
    // Friendly only (50) left the Missions' "Ask her to join" out of reach for good: a hail gives 35, a town day drifts
    // her back toward 25, and only the first town has a trader whose deals warm her. Derek: "Your first few are friendly
    // … willing to join your empire for X amount of money".
    if (stanceOf(t.standing) === 'wary') return 'unfriendly';
    return s.gold < joinPrice(id)! ? 'gold' : null;
  }
  /** A town may be asked to join: not wary of her, and her price in hand. */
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
  const nextDeals = (): Deal[] | null => (ctx.townList[0] ? dealsOf(ctx.townList[0], s.trader.calls) : null);
  hooks.set(ctx, { joinPrice, joinWhy, barred, callNow, nextDeals });
}

/** Neighbours' own hooks on a context (not the shared Ctx's: neighboursApi reads them). */
const hooks = new WeakMap<Ctx, { joinPrice(id: string): number | null; joinWhy(id: string): ReturnType<Neighbours['joinWhy']>; barred(): boolean; callNow(): boolean; nextDeals(): Deal[] | null }>();
/** (Sea 53) The empires whose trader is drawn: her ship says when she is here. */
const sailing = new WeakSet<Ctx>();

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
      if (!kind) return out;
      out.push({ key: voiceKey(town.name, stance), town: town.name });
      if (town === ctx.townList[0] && !st.joined && !isHostile(ctx, id)) out.push({ key: voiceKey(town.name, 'wants'), town: town.name, good: town.wants });
      if (stance !== 'wary' && !st.joined && my.joinPrice(id) !== null) out.push({ key: voiceKey(town.name, 'terms'), town: town.name, gold: my.joinPrice(id)! });
      // (Neighbours 06) Each nation installed, placed and not yet noticed: a friendly or neutral town warns of her.
      if (warnsAt(st.standing)) for (const n of nationsOf(ctx)) if (unseenIn(s, n.id)) out.push({ key: voiceKey(town.name, n.warns), town: town.name });
      return out;
    },
    kindOf(id) {
      const town = townAt(id);
      return town ? kindFor(ctx, characterOf(town)) : null;
    },
    joinPrice: (id) => my.joinPrice(id),
    joinWhy: (id) => my.joinWhy(id),
    shotLanded: (x, z, block) => shotLanded(ctx, x, z, { block: block === true }),
    grudge: (id) => (isHostile(ctx, id) ? 'hostile' : isSore(ctx, id) ? 'sore' : null),
    sorryPrice: (id) => sorryPrice(ctx, id),
    saySorry: (id) => saySorry(ctx, id),
    deeds: () => deedsOf(ctx),
    traderSails: () => void sailing.add(ctx),
    traderBarred: () => my.barred(),
    traderFast() {
      if (!my.callNow()) return false;
      emit('changed', null);
      return true;
    },
    traderStays(seconds) {
      const h = s.trader.here;
      if (h) h.leavesAt = Math.max(h.leavesAt, s.played + seconds);
    },
    traderNotIn() {
      if (!s.trader.here) return;
      [s.trader.here, s.trader.fish, s.trader.nextAt] = [null, null, s.played];
      emit('changed', null);
    },
    nextDeals: () => my.nextDeals(),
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
      // (Home 31) The building it was to come from has been built onto or pulled down since she called (its key is another
      // now): another of that good, else any of hers that makes something, else straight from the shore. A load agreed
      // on her card is never refused.
      const kind = d.producer.split('@')[0] as ProducerKind, good = d.good;
      const p = ctx.byKey.get(d.producer) ?? ctx.list.find((q) => q.kind === kind) ?? ctx.list.find((q) => GOOD_OF[q.kind] === good) ?? ctx.list.find((q) => GOOD_OF[q.kind]);
      const shore = ctx.landingAt() ?? p?.at;
      if (shore === undefined) return { ok: false, why: 'gone' };
      d.done = true;
      const stops: CellKey[] = [p?.at ?? shore, shore];
      const id = s.nextGathering++;
      s.carrying.push({ id, gold: d.gold, at: shore, last: stops.length - 1, due: s.played + GATHER_TIMEOUT, deal: { town, index } });
      emit('changed', null);
      return { ok: true, gathering: { id, key: p?.key ?? d.producer, kind: p?.kind ?? kind, gold: d.gold, stops }, fish: false };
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
