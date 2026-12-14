// (Home 06d) What answers a wish (./answer.ts, `Empire.wishAnswer`): a piece to build, or a piece nearer (Home 12:
// never hands, as every place works).

import { describe, expect, test } from 'vitest';
import { key } from '@/core/grid';
import type { ProducerKind } from '../../lights-api';
import { answerTo, sellersOf, type AnswerIn } from './answer';
import type { Found } from './gold';
import { played, play } from '../testing';
import { BOAT_EVERY, EATEN } from './tuning';

const at = (x: number, z: number) => key(x, 1, z);
const p = (k: ProducerKind, x: number, z: number): Found => ({ key: `${k}@${x},${z}`, kind: k, anchor: at(x, z), at: at(x, z), base: 1, age: 0, cells: [at(x, z)], structure: null });
const DOOR = at(10, 10);
const ask = (o: Partial<AnswerIn> & Pick<AnswerIn, 'wish'>): ReturnType<typeof answerTo> =>
  answerTo({ found: [], staffed: new Set(), offered: () => true, ...o });

describe('answerTo', () => {
  test('nothing makes the good: build its maker (named, offered or not)', () => {
    expect(ask({ wish: { at: DOOR, good: 'apples', why: 'unmade', build: 'orchard', entry: 'orchard' } })).toEqual({ kind: 'build', good: 'apples', piece: 'orchard', entry: 'orchard', offered: true });
    expect(ask({ wish: { at: DOOR, good: 'fish', why: 'unmade', build: 'pier', entry: 'pier' }, offered: () => false })).toMatchObject({ kind: 'build', piece: 'pier', offered: false });
  });

  test('grain made but held by no seller, no seller at all: its wheat field nearer, within the source reach of the door', () => {
    const field = p('wheat-field', 30, 10);
    const a = ask({ wish: { at: DOOR, good: 'grain', why: 'far', build: null, entry: null }, found: [field, p('windmill', 32, 10)], staffed: new Set([field.key]) });
    expect(sellersOf('grain')).toEqual([]);
    expect(sellersOf('flour')).toEqual([]);
    expect(a).toEqual({ kind: 'nearer', good: 'grain', piece: 'wheat-field', within: { at: DOOR, steps: EATEN.source }, nearest: { key: field.key, at: field.at, steps: 20, onFoot: false }, from: null });
  });

  test('apples made far, a Stall far: a Stall within the seller reach of the door, the nearest Stall and its steps, fed from the orchard', () => {
    const orchard = p('orchard', 40, 10), stall = p('stall', 38, 10);
    const a = ask({ wish: { at: DOOR, good: 'apples', why: 'far', build: null, entry: null }, found: [orchard, stall], staffed: new Set([orchard.key, stall.key]) });
    expect(sellersOf('apples')[0]).toBe('stall');
    expect(a).toEqual({
      kind: 'nearer',
      good: 'apples',
      piece: 'stall',
      within: { at: DOOR, steps: EATEN.seller },
      nearest: { key: stall.key, at: stall.at, steps: 28, onFoot: false },
      from: { key: orchard.key, kind: 'orchard', at: orchard.at, steps: 60 },
    });
    // Counted on foot where the walk is known: a Stall walked to beats one along the grid only.
    const far = p('stall', 12, 12);
    expect(ask({ wish: { at: DOOR, good: 'apples', why: 'far', build: null, entry: null }, found: [orchard, stall, far], staffed: new Set([orchard.key, stall.key, far.key]), walked: new Map([[stall.key, 31]]) })).toMatchObject({ nearest: { key: stall.key, steps: 31, onFoot: true } });
    // No seller at all: the nearest is null.
    expect(ask({ wish: { at: DOOR, good: 'apples', why: 'far', build: null, entry: null }, found: [orchard], staffed: new Set([orchard.key]) })).toMatchObject({ kind: 'nearer', piece: 'stall', nearest: null });
  });

  test('never hands (Home 12): a maker or a seller the rules would once have left shut answers as at work', () => {
    const orchard = p('orchard', 40, 10), field = p('wheat-field', 12, 10), stall = p('stall', 14, 10);
    const found = [orchard, field, stall, p('windmill', 50, 10), p('bakery', 52, 10)];
    // Nothing given as staffed: the field is the grain's maker all the same, nearer than EATEN.source or not.
    expect(ask({ wish: { at: DOOR, good: 'grain', why: 'far', build: null, entry: null }, found })).toMatchObject({ kind: 'nearer', piece: 'wheat-field' });
    // The Stall by the door, once shut: the answer is a seller nearer, fed from the orchard.
    expect(ask({ wish: { at: DOOR, good: 'apples', why: 'far', build: null, entry: null }, found, staffed: new Set([orchard.key]) })).toMatchObject({ kind: 'nearer', piece: 'stall', from: { key: orchard.key } });
  });
});

describe('Empire.wishAnswer', () => {
  test('every wish of a town of homes has an answer; a home that wishes for nothing has none', () => {
    const { e } = played((b) => {
      b.house(10, 10, { w: 2, d: 2 }).house(20, 10, { w: 2, d: 2 }).house(30, 10, { w: 2, d: 2 });
    });
    play(e, BOAT_EVERY * 4);
    const w = e.wishes();
    expect(w.length).toBeGreaterThan(0);
    for (const x of w) expect(e.wishAnswer(x)).toMatchObject({ kind: 'build', good: 'apples', piece: 'orchard', entry: 'orchard', offered: true });
    expect(e.wishAnswer({ home: -1, good: 'apples' })).toBeNull();
  });
});
