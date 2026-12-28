// The Drowned Cathedral's bell (Wonders 01): three rings light it; what a save holds of it is read, an old one, a half done one and a broken one alike.
import { describe, expect, test } from 'vitest';
import { blowFoe, strikeFoe } from '@/empire/lights/fighting/foes';
import { fightSea, type FightSea } from '../fight.sea';
import cathedral, { BELL_ID, CHOIR_FIGHT, type Choir } from './cathedral.rules';
import { BELL } from './place';

const LIGHT = 'wonder-cathedral';
const sea = (content: Record<string, unknown> = {}, saved: Record<string, unknown> = {}): FightSea<Choir> => fightSea<Choir>(cathedral, { slot: 'cathedral', at: { x: BELL.x + 19, z: BELL.z, heading: 0 }, content, saved });
const lit = (s: FightSea<Choir>): boolean => s.ctx().lighthouseLit(LIGHT);
const gold = (s: FightSea<Choir>): number => ((JSON.parse(JSON.stringify(s.e.snapshot())) as { content: { wreckage?: { afloat?: unknown[] } } }).content.wreckage?.afloat ?? []).length;

describe('the Drowned Cathedral', () => {
  test('three rings light it, one great blow is one ring, and a ring is kept in a save', () => {
    const s = sea();
    s.run(1);
    strikeFoe(s.ctx(), BELL_ID);
    // (It swings: what strikes it now only sounds.)
    strikeFoe(s.ctx(), BELL_ID);
    expect(s.api.now.rings).toBe(1);
    s.run(CHOIR_FIGHT.settles + 0.5);
    blowFoe(s.ctx(), BELL_ID, 99);
    expect(s.api.now.rings).toBe(2);
    const again = sea((JSON.parse(JSON.stringify(s.e.snapshot())) as { content: Record<string, unknown> }).content);
    again.run(1);
    expect(again.api.now.rings).toBe(2);
    strikeFoe(again.ctx(), BELL_ID);
    again.run(3);
    expect([again.api.won, lit(again)]).toEqual([true, true]);
    expect(gold(again)).toBeGreaterThan(0);
  });

  test('older saves: lit stays lit, sung verses are rings, won and never lit is one ring from it, a broken bag is a fresh one', () => {
    const old = sea({}, { relit: [{ id: LIGHT, x: BELL.x, z: BELL.z }] });
    old.run(1);
    expect([old.api.won, gold(old)]).toEqual([true, 0]);
    const half = sea({ 'cathedral-fight': { won: false, verse: 1, rung: true, singers: [1, 0, 0, 0, 0], known: [] } });
    half.run(1);
    expect(half.api.now.rings).toBe(1);
    const dark = sea({ 'cathedral-fight': { won: true, verse: 2, rung: false, singers: [], known: [] }, conquest: { won: ['cathedral'] } });
    dark.run(1);
    expect([dark.api.won, dark.api.now.rings]).toEqual([false, 2]);
    strikeFoe(dark.ctx(), BELL_ID);
    dark.run(3);
    // (Its gold was given then: not twice.)
    expect([lit(dark), gold(dark)]).toEqual([true, 0]);
    for (const bag of [null, 7, [], { won: 'yes', verse: 9.5, rings: NaN, known: 3 }, { verse: -2 }]) {
      const s = sea({ 'cathedral-fight': bag });
      s.run(1);
      expect([s.api.won, s.api.now.rings]).toEqual([false, 0]);
    }
  });
});
