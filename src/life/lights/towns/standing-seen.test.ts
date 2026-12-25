// (Neighbours 04) Her standing seen: a change of stance told once in a line (./standing-seen.ts), and her trader's
// cadence by stance through the towns' rules (wary: every 480 s; neutral and friendly: every 240 s).
import { describe, expect, test } from 'vitest';
import harbour from '@/life/lights/towns/kinds/harbour/harbour.rules';
import blocks from '@/life/lights/towns/cargo/blocks/blocks.rules';
import aLoad from '@/life/lights/towns/cargo/a-load/a-load.rules';
import { createEmpire } from '@/empire/lights-api';
import { orchardTown, play, town, TOWNS } from '@/empire/lights/testing';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { TRADE } from '@/empire/lights/neighbours/tuning';
import { addLines } from '@/i18n';
import { PIER_LIFE, StanceWatch, stanceLine } from './standing-seen';
import lines from './trade.lines';

addLines(lines.byLang);

const CONTENT = [harbour, blocks, aLoad];

describe('a change of stance, told once', () => {
  test('friend, warmer, cooler, wary; nothing when unchanged or first seen', () => {
    expect(stanceLine('neutral', 'friendly', 'Haverstock')).toBe('Haverstock is your friend now');
    expect(stanceLine('wary', 'neutral', 'Haverstock')).toBe('Haverstock likes you better now');
    expect(stanceLine('friendly', 'neutral', 'Haverstock')).toBe('Haverstock likes you a bit less');
    expect(stanceLine('neutral', 'wary', 'Haverstock')).toBe('Haverstock doesn’t trust you now');
    expect(stanceLine('neutral', 'neutral', 'Haverstock')).toBeNull();
    expect(stanceLine(null, 'friendly', 'Haverstock')).toBeNull();
  });

  test('the watch says each change once; a town not met, or first seen, says nothing', () => {
    const w = new StanceWatch();
    const name = (id: string) => (id === 'hale' ? 'Hale' : 'Far');
    expect(w.step([{ id: 'hale', met: true, stance: 'neutral' }, { id: 'far', met: false, stance: 'wary' }], name)).toEqual([]);
    expect(w.step([{ id: 'hale', met: true, stance: 'friendly' }, { id: 'far', met: false, stance: 'wary' }], name)).toEqual(['Hale is your friend now']);
    expect(w.step([{ id: 'hale', met: true, stance: 'friendly' }, { id: 'far', met: true, stance: 'wary' }], name)).toEqual([]);
    expect(w.step([{ id: 'hale', met: true, stance: 'friendly' }, { id: 'far', met: true, stance: 'neutral' }], name)).toEqual(['Far likes you better now']);
  });

  test('her pier life by stance (the harbour\'s, and with no kind installed): wary seldom with no crew; neutral calls with crew; friendly adds her fishers', () => {
    const e = createEmpire(1, null, 0, CONTENT);
    e.setTowns(TOWNS);
    for (const life of [PIER_LIFE, neighboursOf(e).kindOf('hale')!.pier]) {
      expect(life.wary).toMatchObject({ trader: 'seldom', crew: false, fishers: false });
      expect(life.neutral).toMatchObject({ trader: 'calls', crew: true, fishers: false });
      expect(life.friendly).toMatchObject({ trader: 'calls', crew: true, fishers: true });
    }
  });
});

/** Chapter 4, Hale met at `standing`; the times (played seconds) her trader comes in over `seconds`. */
function arrivals(standing: number, seconds: number): number[] {
  const mk = (extra: Record<string, unknown>) => {
    const base = createEmpire(1, null, 0, CONTENT).snapshot() as Record<string, unknown>;
    const e = createEmpire(1, { ...base, chapter: 4, gold: 0, baseSeq: 1, boatRepaired: true, ...extra }, 0, CONTENT);
    e.setTowns(TOWNS);
    e.setLighthouses([]);
    const t = town(orchardTown);
    e.see(t.world, t.shape, t.dressing, null);
    return e;
  };
  const first = mk({});
  play(first, 1);
  neighboursOf(first).hail('hale');
  const snap = first.snapshot() as { towns: Record<string, { standing: number }> };
  snap.towns.hale!.standing = standing;
  const e = mk(snap as unknown as Record<string, unknown>);
  const out: number[] = [];
  let at = { play: 0, now: 0 };
  let here = false;
  for (let s = 0; s < seconds; s++) {
    at = play(e, 1, at);
    const now = e.traderHere() !== null;
    if (now && !here) out.push(s);
    here = now;
  }
  return out;
}

describe('her trader by stance', () => {
  test('neutral: every 240 s; wary: every 480 s', () => {
    const gaps = (xs: number[]) => xs.slice(1).map((x, i) => x - xs[i]!);
    const neutral = arrivals(45, 1100); // (each call left empty costs her 3: from 45 she stays neutral)
    expect(neutral.length).toBeGreaterThanOrEqual(4);
    for (const g of gaps(neutral)) expect(g).toBe(TRADE.every);
    const wary = arrivals(10, 1100);
    expect(wary.length).toBeGreaterThanOrEqual(2);
    for (const g of gaps(wary)) expect(g).toBe(TRADE.every * 2);
  });
});
