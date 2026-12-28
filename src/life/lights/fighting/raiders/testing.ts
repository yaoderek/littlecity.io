// Helpers for the raiders' tests (not a test file): an empire in chapter 4 with the given raiders installed,
// played touched, raid after raid, each seen off at once. Owner: Fighting.

import { createEmpire, type Empire, type EmpireEvents } from '@/empire/lights-api';
import type { ContentRules } from '@/empire/lights/shared/content';
import { orchardTown, play, town, TOWNS } from '@/empire/lights/testing';
import { TRADE } from '@/empire/lights/tuning';

export type At = { play: number; now: number };

/** As `inChapter4` (src/empire/lights/testing.ts), her trader come in (what starts the first raid's clock), with `content` installed (none: as the rules are without a raider). */
export function raiding(content: readonly ContentRules[], gold = 1000, seed = 1): { e: Empire; t: At; raids: EmpireEvents['raid'][] } {
  const base = createEmpire(seed, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(seed, { ...base, chapter: 4, gold, baseSeq: 1, boatRepaired: true }, 0, content);
  e.setTowns(TOWNS);
  e.setLighthouses([]);
  const w = town(orchardTown);
  e.see(w.world, w.shape, w.dressing, null);
  let t = play(e, 1);
  t = play(e, TRADE.firstCall + 1, t);
  t = play(e, 1, t);
  const raids: EmpireEvents['raid'][] = [];
  e.on('raid', (p) => raids.push(p));
  return { e, t, raids };
}

/** Plays touched until a raid sets out (at most two hours of play). */
export function untilRaid(e: Empire, from: At): At {
  let t = from;
  for (let i = 0; e.raiding === null && i < 1440; i++) {
    e.touched(t.play);
    t = play(e, 5, t);
  }
  return t;
}

/** `n` raids, each seen off with nothing lost as soon as it sets out: their events. */
export function raidsOf(content: readonly ContentRules[], n: number, seed = 1): { e: Empire; raids: EmpireEvents['raid'][] } {
  const r = raiding(content, 1000, seed);
  let t = r.t;
  for (let i = 0; i < n; i++) {
    t = untilRaid(r.e, t);
    const id = r.e.raiding;
    if (id === null) break;
    r.e.raidOver(id, { repelled: true, burnt: 0, stolen: false });
  }
  return { e: r.e, raids: r.raids };
}
