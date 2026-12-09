// The words Empire's interface says (design 6.3, 6.5): requests, the away line, the ranks.

import { describe, expect, test } from 'vitest';
import { HOME, type OpenRequest } from '@/empire/api';
import { requestWords } from './asks';
import { awayLine } from './hud';
import { buttonRank, RANK_TABLE, rankName } from './ranks';

const ask = (want: OpenRequest['want']): OpenRequest => ({ n: 1, region: HOME, want, reward: {}, done: false });

describe('the away line', () => {
  test('minutes under an hour, hours after, and the coins waiting', () => {
    expect(awayLine(20 * 60_000, 31)).toBe('Away 20 minutes: 31 coins waiting');
    expect(awayLine(6 * 3_600_000, 412)).toBe('Away 6 hours: 412 coins waiting');
    expect(awayLine(3_600_000, 1)).toBe('Away 1 hour: 1 coin waiting');
    expect(awayLine(2 * 3_600_000, 0)).toBe('Away 2 hours');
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
  test('six names, needs rising, the Blocks buttons that wait for Village', () => {
    expect([0, 1, 2, 3, 4, 5].map((r) => rankName(r as 0))).toEqual(['Landing', 'Hamlet', 'Village', 'Town', 'City', 'Capital']);
    for (let i = 1; i < RANK_TABLE.length; i++) expect(RANK_TABLE[i]!.people).toBeGreaterThan(RANK_TABLE[i - 1]!.people);
    expect(buttonRank('house')).toBe(0);
    expect(buttonRank('tower')).toBe(2);
    expect(buttonRank('raise')).toBe(3);
  });
});
