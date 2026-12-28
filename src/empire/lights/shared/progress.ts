// The chapters' progress (design 4): the goal now, and the chapter turned when it is met. Owner: Platform.

import type { Empire, Goal, SpecialPiece } from '../../lights-api';
import { GIFTS, goalOf, LAST_RULED } from './chapters';
import type { Ctx } from './context';

export function installProgress(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  function goal(): Goal {
    return goalOf(s.chapter, {
      houseBuilt: ctx.homes > 0 || s.houseAt !== null,
      nightPassed: nightPassed(),
      people: ctx.awake(),
      stallEarning: ctx.list.some((p) => p.kind === 'stall' && p.staffed && p.rate > 0),
      boatRepaired: s.boatRepaired,
      bridge: s.bridgeBuilt,
      redSails: !!s.nations['red-sails']?.beaten,
      shipyard: ctx.yardList.length + ctx.boatyards.length > 0,
      launched: s.launchedEver,
      beaconsRelit: s.relit.length,
      visited: s.traded || s.trader.calls > 0 || s.raid.count > 0,
      raidAnswered: s.raid.answered,
    });
  }
  function nightPassed(): boolean {
    return s.night.first === 'done';
  }
  function checkChapter(): void {
    for (;;) {
      const g = goal();
      if (s.chapter > LAST_RULED || g.done < g.of) return;
      s.chapter++;
      // (Slice 04) The roof ends chapter 1: no first night is waited for (it led nowhere near the ship).
      if (s.chapter === 2 && s.night.first !== 'done') s.night = { ...s.night, first: 'done', progress: 1 };
      for (const [p, n] of Object.entries(GIFTS[s.chapter] ?? {}) as [SpecialPiece, number][]) s.owned[p] = (s.owned[p] ?? 0) + n;
      emit('chapter', { n: s.chapter });
      emit('changed', null);
    }
  }
  Object.assign(ctx, { goal, nightPassed, checkChapter });
}

export function progressApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  return {
    get chapter() {
      return s.chapter;
    },
    get goal() {
      return ctx.goal();
    },
  };
}
