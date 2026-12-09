// The words Empire's interface says (design 6.3, 6.5): requests, the away line, the ranks.

import { describe, expect, test } from 'vitest';
import { HOME, type OpenRequest } from '@/empire/api';
import { drawerItems, trayItem } from '../pieces';
import { howOf, requestWords } from './asks';
import { stockName } from './counts';
import { awayLine } from './hud';
import { needWords, rankName } from './ranks';

const ask = (want: OpenRequest['want']): OpenRequest => ({ n: 1, region: HOME, want, reward: {}, done: false });

describe('the away line', () => {
  test('minutes under an hour, hours after, and the coins waiting', () => {
    expect(awayLine(20 * 60_000, 31)).toBe('Away 20 minutes: 31 coins waiting');
    expect(awayLine(6 * 3_600_000, 412)).toBe('Away 6 hours: 412 coins waiting');
    expect(awayLine(3_600_000, 1)).toBe('Away 1 hour: 1 coin waiting');
    expect(awayLine(2 * 3_600_000, 0)).toBe('Away 2 hours');
    expect(awayLine(47 * 3_600_000, 0)).toBe('Away 47 hours');
    expect(awayLine(40 * 86_400_000, 4)).toBe('Away 40 days: 4 coins waiting');
  });
});

describe('requests in words', () => {
  test('every kind says what is wanted, and how much is left', () => {
    expect(requestWords(ask({ type: 'lesson', id: 'homes' }))).toBe('Homes for three families');
    expect(requestWords(ask({ type: 'build', entry: 'chapel' }))).toBe('Build this: Chapel');
    expect(requestWords(ask({ type: 'job', job: 'fishing', count: 3, done: 1 }))).toBe('Land 2 more fish');
    expect(requestWords(ask({ type: 'collect', from: 'stall', coins: 50, done: 20 }))).toContain('30 coins');
  });
});

describe('the ranks', () => {
  test('six names, and each of the ledger’s needs in words', () => {
    expect([0, 1, 2, 3, 4, 5].map((r) => rankName(r as 0))).toEqual(['Landing', 'Hamlet', 'Village', 'Town', 'City', 'Capital']);
    expect(needWords({ id: 'people', have: 23, want: 35 })).toBe('35 people (now 23)');
    expect(needWords({ id: 'chapel', have: 0, want: 1 })).toBe('Chapel');
    expect(needWords({ id: 'keep-or-temple', have: 0, want: 1 })).toBe('Keep or Temple');
    expect(needWords({ id: 'colonies-village', have: 1, want: 3 })).toContain('(now 1 of 3)');
    expect(needWords({ id: 'galleon', have: 0, want: 1 })).toBe('A galleon launched');
    for (const id of ['staffed-stall', 'shop', 'wheat-field', 'inn', 'quay', 'town-hall', 'ship', 'market-cross', 'islands', 'port', 'people-all']) {
      expect(needWords({ id, have: 0, want: 1 })).not.toBe(id);
    }
  });
});

describe('a wheat field, in the tray\'s own words', () => {
  test('the how-to line names the Garden and the Mill buttons, as the tray labels them', () => {
    const how = howOf('wheat-field')!;
    const garden = trayItem('garden', true).label;
    const mill = trayItem('windmill', true).label;
    expect(how).toContain(garden);
    expect(how).toContain(mill);
  });

  test("Empire's playing-field button is not called Field (it makes a sports ground, never wheat); Free build's is unchanged", () => {
    const ground = (empire: boolean) => drawerItems('ground', empire).find((i) => i.id === 'field')!.label;
    expect(ground(false)).toBe('Field');
    expect(ground(true)).toBe('Pitch');
    expect(stockName('field')).toBe('Pitch');
  });
});
