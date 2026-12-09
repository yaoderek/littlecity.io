import { describe, expect, test } from 'vitest';
import { LESSON_ORDER, makeRequest, type DeckContext } from './requests';

const ctx = (over: Partial<DeckContext> = {}): DeckContext => ({ rank: 1, region: 312, buildable: [], jobs: [], earners: [], rates: {}, ...over });

describe('the request deck', () => {
  test('the first request after the lessons asks for a boathouse while the island has none', () => {
    const r = makeRequest(5, LESSON_ORDER.length, ctx({ buildable: ['smithy', 'boathouse'] }));
    expect(r?.want).toEqual({ type: 'build', entry: 'boathouse' });
    // With one already standing, the deck picks as ever.
    const other = makeRequest(5, LESSON_ORDER.length, ctx({ buildable: ['smithy'] }));
    expect(other?.want).toEqual({ type: 'build', entry: 'smithy' });
  });

  test('never asks to collect from an earner too slow to make it in about half an hour', () => {
    for (let n = 6; n < 40; n++) {
      const r = makeRequest(n, n, ctx({ earners: ['pier', 'stall'], rates: { pier: 8, stall: 30 } }));
      if (r?.want.type === 'collect') expect(r.want.from).toBe('stall');
    }
    expect(makeRequest(9, 9, ctx({ earners: ['pier'], rates: { pier: 8 } }))).toBeNull();
  });
});

describe('no twins', () => {
  test('a new request is not the same as one already open, while there is something else to ask', () => {
    const want = { type: 'job', job: 'fishing', count: 3, done: 0 } as const;
    for (let n = 6; n < 30; n++) {
      const r = makeRequest(n, n, ctx({ jobs: ['fishing'], buildable: ['smithy'], earners: ['stall'], rates: { stall: 30 }, open: [want] }));
      expect(r?.want.type === 'job' && r.want.job === 'fishing').toBe(false);
    }
  });
});
