// Neighbours' rules: other towns, traders, standing, nations and their forts. Owner: Neighbours.
// installNeighbours() puts the rules other areas call onto the context; neighboursApi() is Neighbours' part of the Empire.

import type { CellKey } from '@/core/grid';
import type { Empire, NationId, TownState } from '../../lights-api';
import { fortNow } from '../fighting/war';
import type { Ctx } from '../shared/context';
import { NATION_IDS } from '../shared/state';
import { ASSAULT, BLOCK_PRICE, GATHER_TIMEOUT, JOIN, RAID, STANDING, TOWN_DAY, TRADE } from '../tuning';
import { drawDeals, giftStanding, stanceOf } from './towns';

export function installNeighbours(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  function townOf(id: string) {
    let t = s.towns[id];
    if (!t) s.towns[id] = t = { met: false, standing: STANDING.start, giftDay: 0, given: 0 };
    return t;
  }
  function addStanding(id: string, n: number): void {
    const t = townOf(id);
    const was = stanceOf(t.standing);
    t.standing = Math.max(0, Math.min(100, t.standing + n));
    if (stanceOf(t.standing) === 'friendly') t.friendlySince ??= s.played;
    if (stanceOf(t.standing) !== was) ctx.restaff();
  }
  /** Where trade lands on the player's shore: a pier's head, else the first producer's spot, else the first home's. */
  function landingAt(): CellKey | null {
    const pier = ctx.found.find((p) => p.kind === 'pier');
    return pier?.at ?? ctx.found[0]?.at ?? ctx.firstHome;
  }
  function traderTick(): boolean {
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
    if (s.played < tr.nextAt) return false;
    // Her blocks are priced off the first block's price, not the player's climb: always the cheapest blocks.
    const deals = drawDeals(t.seed, tr.calls, t.wants, ctx.list, (n) => BLOCK_PRICE.first * n);
    tr.calls++;
    tr.here = { town: t.id, deals, leavesAt: s.played + TRADE.waits };
    tr.nextAt = s.played + TRADE.every;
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
  /** A town may be asked to join: standing 80, friendly (its route running) for ten minutes of play. */
  function canJoin(id: string): boolean {
    const t = townOf(id);
    return !t.joined && t.standing >= JOIN.standing && t.friendlySince !== undefined && s.played - t.friendlySince >= JOIN.routeFor;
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
}

export function neighboursApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  const emit = ctx.emit;
  return {
    askToJoin(id) {
      const t = ctx.townList.find((x) => x.id === id);
      if (!t || !ctx.canJoin(id)) return false;
      ctx.townOf(id).joined = true;
      emit('joined', { town: id });
      ctx.owner = null; // its buildings are the player's at the next look
      emit('changed', null);
      return true;
    },
    setTowns(list_) {
      ctx.townList = [...list_];
      for (const t of ctx.townList) ctx.townOf(t.id);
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
    meet(id) {
      if (!ctx.townList.some((t) => t.id === id)) return false;
      const t = ctx.townOf(id);
      if (t.met) return false;
      t.met = true;
      emit('met', { town: id });
      ctx.addStanding(id, STANDING.met);
      emit('changed', null);
      return true;
    },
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
    gift(id, gold) {
      if (!ctx.townList.some((t) => t.id === id) || !(gold > 0)) return 0;
      const t = ctx.townOf(id);
      const day = Math.floor(s.played / TOWN_DAY);
      if (t.giftDay !== day) {
        t.giftDay = day;
        t.given = 0;
      }
      const n = giftStanding(Math.min(gold, s.gold), t.given);
      if (n <= 0) return 0;
      s.gold -= n * STANDING.giftGold;
      t.given += n;
      ctx.addStanding(id, n);
      emit('changed', null);
      return n;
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
