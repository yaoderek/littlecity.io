// The clock (tick()): play and time away, and every area's rules that run with time, in a fixed order.
// Owner: Platform.

import type { Empire } from '../../lights-api';
import { AWAY_MIN, BLOCK_EASE, BOAT_MAX, BOAT_SIGHTED, FIRST_SETTLERS, HAPPY_TO_ARRIVE, MAX_TICK } from '../tuning';
import { awayEarnings, awayHours } from './away';
import type { Ctx } from './context';
import { coinOf } from './ledger';

export function installClock(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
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
    for (const p of ctx.list) {
      if (!p.staffed || p.rate <= 0) continue;
      const m = (s.made[p.key] ?? 0) + p.rate * dt;
      const coin = coinOf(p.rate);
      if (m >= coin) {
        const n = Math.floor(m / coin);
        s.gold += n * coin;
        s.made[p.key] = m - n * coin;
        emit('earned', { at: p.at, gold: n * coin, why: 'rate' });
        changed = true;
      } else s.made[p.key] = m;
    }
    if (ctx.ripen(dt)) changed = true;
    if (ctx.woodcutter()) changed = true;
    if (ctx.bigTick()) changed = true;
    if (ctx.cutTick(dt)) changed = true;
    if (ctx.warTick()) changed = true;
    if (s.night.survivorOwed && ctx.awake() < ctx.homes) {
      s.night.survivorOwed = false;
      s.people++;
      ctx.restaff();
      emit('settlers', { n: 1 });
      changed = true;
    }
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
    if (ctx.contentTick(dt)) changed = true;
    const due = ctx.boatDue();
    const room = () => Math.min(BOAT_MAX, ctx.homes - ctx.awake(), s.people < FIRST_SETTLERS && ctx.happiness < HAPPY_TO_ARRIVE ? FIRST_SETTLERS - s.people : Infinity);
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
  }
  function payAway(): void {
    const hours = awayHours(ctx.halls, ctx.warehouses);
    // Ripe bubbles go on swelling while away, up to the away limit.
    for (const k of s.ripe) {
      const w = (s.swell[k] ??= { play: 0, away: 0 });
      w.away = Math.min(hours * 3600, w.away + ctx.awaySeconds);
    }
    const a = awayEarnings(ctx.list, ctx.awaySeconds, hours);
    ctx.awaySeconds = 0;
    if (a.gold <= 0) return;
    s.gold += a.gold;
    emit('away', a);
    emit('changed', null);
  }
  Object.assign(ctx, { tick, payAway });
}

export function clockApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  return {
    tick: ctx.tick,
    touched() {
      s.lastTouch = s.played;
    },
  };
}
