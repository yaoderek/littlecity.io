// The Drowned Cathedral's fight (Fighting 25): what a save holds of it is read, an old conquest and a broken bag alike.
import { describe, expect, test } from 'vitest';
import { foesOf } from '@/empire/lights/fighting/foes';
import { WONDER_MENDS } from '../fights';
import { fightSea, type FightSea, type FightSeaOptions } from '../fight.sea';
import cathedral, { type Choir } from './cathedral.rules';
import { DOOR, MIDDLE, NAVE, SINGERS } from './place';

type Sea = FightSea<Choir>;
const OUTSIDE = { x: DOOR.x + 12, z: DOOR.z, heading: 90 };
const sea = (o: Partial<FightSeaOptions> = {}): Sea => fightSea<Choir>(cathedral, { slot: 'cathedral', at: OUTSIDE, ...o });
const mine = (s: Sea) => foesOf(s.ctx()).filter((f) => f.id.startsWith('fight-'));
describe('the Drowned Cathedral', () => {
  /** Lying in the nave, `off` its west end, her bow west. */
  const inside = (x: number, o: Partial<FightSeaOptions> = {}): Sea => sea({ at: { x: NAVE.x0 + x, z: NAVE.z, heading: 90 }, ...o });
  const to = (s: Sea, phase: string, most = 40): boolean => s.run(most, undefined, () => s.api.now.phase === phase);

  test('out of the nave the verse waits; far off they sleep, and what is sung stays sung, in a save as well', () => {
    const s = inside(12);
    s.api.lay({ verse: 1, rung: true, singers: [1, 0, 0, 0, 0] });
    to(s, 'sing');
    Object.assign(s.boat, { x: OUTSIDE.x, z: OUTSIDE.z });
    s.run(6);
    expect(s.api.now.phase).toBe('call');
    expect(mine(s)).toEqual([]);
    s.boat.x = MIDDLE.x + 75;
    s.run(5);
    expect(s.api.now.phase).toBe('asleep');
    const content = (JSON.parse(JSON.stringify(s.e.snapshot())) as { content: Record<string, unknown> }).content;
    const again = inside(12, { content });
    to(again, 'sign');
    expect(again.api.now.verse).toBe(1);
    expect(again.api.now.singers).toEqual([1, 0, 0, 0, 0]);
    expect(mine(again).length).toBe(4);
    // A minute out of the nave, that verse begins anew; those before it stay sung.
    Object.assign(again.boat, { x: OUTSIDE.x, z: OUTSIDE.z });
    again.run(WONDER_MENDS + 8);
    expect(again.api.now.singers).toEqual([0, 0, 0, 0, 0]);
    expect(again.api.now.verse).toBe(1);
  });

  test('an old save that had won it has it at peace; a broken bag never throws', () => {
    const old = inside(12, { content: { conquest: { won: ['cathedral'] } } });
    old.run(1);
    expect(old.api.won).toBe(true);
    for (const bag of [null, 7, [], { won: 'yes', verse: 9.5, singers: ['x', -4, NaN], known: 3 }, { verse: -2, singers: { 0: 1 } }]) {
      const s = inside(12, { content: { 'cathedral-fight': bag } });
      s.run(2);
      expect(s.api.won).toBe(false);
      expect(s.api.now.singers).toEqual(SINGERS.map(() => 0));
      expect(s.api.now.verse).toBe(0);
    }
  });
});
