// The clock (tick()): play and time away, and every area's rules that run with time, in a fixed order.
// Owner: Platform.

import type { Empire } from '../../lights-api';
import { AWAY_MIN, BLOCK_EASE, BLOCK_WORKS, BOAT_MAX, BOAT_SIGHTED, IDLE, MAX_TICK } from '../tuning';
import { awayEarnings, awayHours } from './away';
import type { Ctx } from './context';
import { coinOf } from './ledger';
import { givenOf } from '../home/given';

export function installClock(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  // (An Empire never touched, a model's or a test's, never rests.)
  const resting = (): boolean => s.lastTouch !== null && s.played - s.lastTouch > IDLE.after;
  function tick(clock: number, play: number): void {
    const dt = ctx.lastPlay === null ? 0 : Math.max(0, Math.min(MAX_TICK, play - ctx.lastPlay));
    // Clock time the play did not cover is time away (a hidden tab); a blink of it is only a pause.
    if (ctx.lastNow !== null) {
      const gap = (clock - ctx.lastNow) / 1000 - dt;
      if (gap >= AWAY_MIN) ctx.awaySeconds += gap;
    }
    ctx.lastPlay = play;
    ctx.lastNow = clock;
    s.now = clock;
    if (ctx.awaySeconds >= AWAY_MIN && ctx.seen) payAway();
    if (ctx.seen && s.ships.length > 0 && ctx.shipTick()) emit('changed', null);
    if (dt <= 0) return;
    s.played += dt;
    let changed = false;
    // (Home 33) What the town makes in this tick: resting, a quarter of it.
    const works = resting() ? dt * IDLE.share : dt;
    for (const p of ctx.list) {
      if (!p.staffed || p.rate <= 0) continue;
      const m = (s.made[p.key] ?? 0) + p.rate * works;
      const coin = p.load ?? coinOf(p.rate); // (Home 46) a container ship's load is paid whole, as it comes ashore
      if (m >= coin) {
        const n = Math.floor(m / coin);
        s.gold += n * coin;
        s.made[p.key] = m - n * coin;
        emit('earned', { at: p.at, gold: n * coin, why: p.load ? 'deal' : 'rate' });
        changed = true;
      } else s.made[p.key] = m;
    }
    if (ctx.ripen(works)) changed = true;
    if (ctx.cutTick(works)) changed = true;
    if (ctx.warTick()) changed = true;
    // The bought blocks' price eases back a step each minute of play without buying (mend 5).
    while (s.bought.blocks > 0 && s.played - s.eased >= BLOCK_EASE) {
      s.bought.blocks--;
      s.eased += BLOCK_EASE;
      changed = true;
    }
    if (s.bought.blocks === 0 && s.played - s.eased > BLOCK_EASE) s.eased = s.played;
    // Stumps grow back.
    if (s.stumps.length > 0 && s.stumps.some((t) => t.back <= s.played)) {
      s.stumps = s.stumps.filter((t) => t.back > s.played);
      changed = true;
    }
    if (ctx.traderTick()) changed = true;
    if (ctx.raidTick()) changed = true;
    // (Platform 37) What a content throws is thrown on when the tick is over: the boats and the chapters come all the same.
    let fault: unknown = null;
    try {
      if (ctx.contentTick(dt)) changed = true;
    } catch (e) {
      [fault, changed] = [e, true];
    }
    const due = ctx.boatDue();
    const room = () => Math.min(BOAT_MAX, ctx.homes - ctx.awake());
    if (s.sail) {
      // A boat on her way lands when due; the count goes up as they step ashore (Round A, proposal 7a).
      if (s.played >= s.sail.landsAt) {
        const n = Math.max(0, Math.min(s.sail.n, ctx.homes - ctx.awake()));
        s.sail = null;
        s.lastBoat = s.played;
        if (n > 0) {
          s.people += n;
          ctx.restaff();
          emit('settlers', { n });
        }
        changed = true;
      }
    } else if (due === null) s.emptySince = null;
    else {
      if (s.emptySince === null) s.emptySince = s.played;
      // Her sail shows at the edge of the light BOAT_SIGHTED seconds before she lands.
      if (due <= BOAT_SIGHTED) {
        const n = room();
        if (n > 0) {
          s.sail = { n, landsAt: s.played + due };
          emit('boat', { n, landsIn: due });
          changed = true;
        }
      }
    }
    const before = s.chapter;
    ctx.checkChapter();
    if (s.chapter !== before) changed = true;
    if (changed) emit('changed', null);
    if (fault !== null) throw fault;
  }
  function payAway(): void {
    const hours = awayHours(ctx.halls, ctx.warehouses);
    // (Home 33) What the time away was worth: a quarter of IDLE.most seconds at the most, for the gold, the bubbles and the Blocks.
    const works = Math.min(ctx.awaySeconds, IDLE.most) * IDLE.share;
    for (const k of s.ripe) {
      const w = (s.swell[k] ??= { play: 0, away: 0 });
      w.away = Math.max(w.away, Math.min(IDLE.most * IDLE.share, w.away + works));
    }
    const a = awayEarnings(ctx.list, ctx.awaySeconds, hours);
    ctx.awaySeconds = 0;
    for (const p of ctx.list) {
      if (!p.work || p.work.blocks <= 0) continue;
      const t = (s.cut[p.key] ?? 0) + works * p.work.blocks, n = Math.floor(t / BLOCK_WORKS.every);
      s.cut[p.key] = t - n * BLOCK_WORKS.every;
      if (n > 0) ctx.addBlocks(n, p.at, p.kind as 'sawpit');
    }
    for (const g of givenOf(ctx)) {
      const t = (s.cut[g.key] ?? 0) + works * g.blocks, n = Math.floor(t / 60);
      if (g.blocks > 0) s.cut[g.key] = t - n * 60;
      if (n > 0) ctx.addBlocks(n, g.at, 'ruin');
    }
    if (a.gold <= 0) return;
    s.gold += a.gold;
    emit('away', a);
    emit('changed', null);
  }
  Object.assign(ctx, { tick, payAway, resting });
}

export function clockApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  return {
    tick: ctx.tick,
    touched() {
      s.lastTouch = s.played;
    },
    get resting() {
      return ctx.resting();
    },
  };
}
