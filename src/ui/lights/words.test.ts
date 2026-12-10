import { describe, expect, test } from 'vitest';
import { faceOf, goalWords, goldRows, goldText, kindName, onTray, rateNumber, wantLine, entryOf } from './words';
import type { Producer } from './api';

const p = (kind: string, rate: number, staffed = true): Producer => ({ key: `${kind}@${rate}`, kind: kind as Producer['kind'], at: 0, rate, staffed });

describe('the count writes gold the way the language does', () => {
  test('grouped under 100,000, short above', () => {
    expect(goldText(0, 'en-GB')).toBe('0');
    expect(goldText(999.9, 'en-GB')).toBe('999');
    expect(goldText(1240, 'en-GB')).toBe('1,240');
    expect(goldText(12480, 'en-GB')).toBe('12,480');
    expect(goldText(248_300, 'en-GB')).toBe('248.3K');
    expect(goldText(3_140_000, 'en-GB')).toBe('3.1M');
  });
  test('in other languages, their own short forms', () => {
    expect(goldText(12480, 'de-DE')).toBe('12.480');
    expect(goldText(3_140_000, 'ja-JP')).toBe('314万');
    expect(goldText(248_300, 'fr-FR')).toMatch(/^248,3\sk$/);
  });
  test('the rate: one decimal under ten, whole above', () => {
    expect(rateNumber(3.24, 'en-GB')).toBe('3.2');
    expect(rateNumber(0, 'en-GB')).toBe('0.0');
    expect(rateNumber(18.4, 'en-GB')).toBe('18');
    expect(rateNumber(3.24, 'de-DE')).toBe('3,2');
  });
});

describe('the gold card', () => {
  test('one row a kind, biggest first, idle ones counted apart', () => {
    const rows = goldRows([p('stall', 0.8), p('pier', 2), p('stall', 0.8), p('inn', 1, false)]);
    expect(rows.map((r) => [r.kind, r.n, Math.round(r.rate * 10) / 10, r.idle])).toEqual([
      ['pier', 1, 2, 0],
      ['stall', 2, 1.6, 0],
      ['inn', 0, 0, 1],
    ]);
  });
  test('every kind of the design has a name; the almanac names the rest', () => {
    for (const k of ['stall', 'shop', 'inn', 'pier', 'windmill', 'wheat-field', 'bakery', 'port', 'sawpit']) expect(kindName(k)).not.toBe(k);
    expect(kindName('chapel')).toBe('Chapel');
  });
});

describe('The town asks', () => {
  test('every want has a line that says what would raise it', () => {
    for (const w of ['food', 'green', 'fun', 'pride', 'safety'] as const) expect(wantLine(w)).toMatch(/: /);
    expect(wantLine('fun')).toBe('Your people want somewhere to play: a playing field near the homes');
  });
  test('a suggestion is the almanac’s entry', () => {
    expect(entryOf('chapel')?.name).toBe('Chapel');
    expect(entryOf('no-such-thing')).toBeNull();
  });
});

describe('the tray', () => {
  test('specials only once their chapter brings them; never the Mischief drawer', () => {
    expect(onTray('house', [])).toBe(true);
    expect(onTray('path', [])).toBe(true);
    expect(onTray('erase', [])).toBe(true);
    expect(onTray('stall', [])).toBe(false);
    expect(onTray('stall', [{ piece: 'stall' }])).toBe(true);
    expect(onTray('torch', [])).toBe(false);
    expect(onTray('hand', [])).toBe(false);
    expect(onTray('hand', [], 4)).toBe(true);
  });
  test('the face', () => {
    expect([faceOf(80), faceOf(50), faceOf(20)]).toEqual(['glad', 'plain', 'sad']);
  });
});

describe('the goal line never goes stale (art-1 fix 10)', () => {
  const stall = p('stall', 1.2);
  const facts = (chapter: number, done: number, people: number, producers: Producer[] = [], line = 'Settle twelve people, get a stall earning and raise the flag') => ({
    chapter,
    goal: { line, done, of: chapter === 1 ? 2 : 3 },
    people,
    producers: () => producers,
  });
  test('chapter 1: the roof and the fire, then the evening and the night as the sky brings them', () => {
    expect(goalWords(facts(1, 0, 0, [], 'Get a roof up and a fire lit before dark'))).toBe('Get a roof up and a fire lit before dark');
    expect(goalWords(facts(1, 1, 4, [], 'Get a roof up and a fire lit before dark'))).toBe('The roof is up. Night is coming: see it through by the fire');
    expect(goalWords({ ...facts(1, 1, 4), night: 0.5, spars: 0 })).toBe('Keep the fire in till morning');
  });
  test('chapter 2: what is left, and only that', () => {
    expect(goalWords(facts(2, 0, 5))).toBe('7 more people, get a stall earning and raise the flag');
    expect(goalWords(facts(2, 1, 5, [stall]))).toBe('7 more people, and raise the flag');
    expect(goalWords(facts(2, 1, 11, [], ''))).toMatch(/^1 more person, and get a stall earning$/);
    expect(goalWords(facts(2, 1, 12))).toBe('Get a stall earning and raise the flag');
    expect(goalWords(facts(2, 2, 12, [stall]))).toBe('Raise the flag');
    expect(goalWords(facts(2, 2, 12, [p('stall', 1, false)]))).toBe('Get a stall earning');
    expect(goalWords(facts(2, 2, 9, [stall]))).toBe('3 more people to settle');
  });
  test('later chapters say the goal as the rules do', () => {
    expect(goalWords(facts(3, 0, 20, [], 'Repair the boat and relight a dead beacon'))).toBe('Repair the boat and relight a dead beacon');
  });
});

describe('Round A (Shore): the first night says what to do; mend 13', () => {
  const night = (over: Record<string, unknown>) =>
    goalWords({ chapter: 1, goal: { line: 'x', done: 1, of: 2 }, people: 3, producers: () => [], night: 0.4, glow: 1, spars: 5, blocks: 0, ...over } as never);
  test('the spars on the sand, then the fire burning low, then a block to throw on', () => {
    expect(night({})).toBe('Keep the fire in: tap a spar on the sand to throw it on');
    expect(night({ glow: 0.6 })).toBe('The fire is burning low: tap a spar on the sand');
    expect(night({ glow: 0.6, spars: 0, blocks: 2 })).toBe('The fire is burning low: tap it to throw a block on');
    expect(night({ glow: 1, spars: 0, blocks: 2 })).toBe('Keep the fire in till morning');
    // Before the night falls: the chapter's own goal; then the roof up, night coming.
    expect(night({ night: 0, goal: { line: 'Get a roof up and a fire lit before dark', done: 0, of: 2 } })).toBe('Get a roof up and a fire lit before dark');
    expect(night({ night: 0 })).toBe('The roof is up. Night is coming: see it through by the fire');
    // Night and no roof yet: the roof first, unless the fire is low.
    expect(night({ goal: { line: 'x', done: 0, of: 2 } })).toBe('Get a roof up by the fire before morning');
    expect(night({ goal: { line: 'x', done: 0, of: 2 }, glow: 0.5 })).toBe('The fire is burning low: tap a spar on the sand');
    // The morning come and still no roof.
    expect(night({ night: 1, goal: { line: 'x', done: 0, of: 2 } })).toBe('Morning: get a roof up');
  });
  test('a chapter goal is shown only once it can be played in this build', async () => {
    const { chapterPlayable } = await import('./words');
    expect(chapterPlayable(2, { finds: false })).toBe(true);
    expect(chapterPlayable(3, { finds: false })).toBe(false);
    expect(chapterPlayable(3, { finds: true })).toBe(true);
    expect(chapterPlayable(4, { finds: true })).toBe(false);
    expect(chapterPlayable(4, { finds: true, ready: 4 })).toBe(true);
  });
});

describe("Stage 3: chapter 4's goal", () => {
  const facts = (done: number) => ({ chapter: 4, goal: { line: 'Trade with a survivor town, and see off a raid or mend after it', done, of: 2 }, people: 30, producers: () => [] });
  test('the rules\' line until the trade is made, then what is left', async () => {
    const { chapterFourParts } = await import('./words');
    expect(goalWords(facts(0))).toBe('Trade with a survivor town, and see off a raid or mend after it');
    expect(goalWords(facts(1))).toBe('See off a raid, or mend after it');
    expect(chapterFourParts(0).map((p) => p.done)).toEqual([false, false]);
    expect(chapterFourParts(1).map((p) => p.done)).toEqual([true, false]);
    expect(chapterFourParts(2).map((p) => p.line)).toEqual(['Trade with a survivor town', 'See off a raid, or mend after it']);
  });
});
