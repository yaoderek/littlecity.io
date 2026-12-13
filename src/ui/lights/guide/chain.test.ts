// Home 06b: the guide from the first Block bought to the Flag (./steps.ts): the chain named one piece at a
// time, a wish, the Flag offered when it can be planted, the quiet after it; the goal card's line; the town's name.
import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import chain from './chain.lines';
import firstSale from './first-sale.lines';
import { FLAG_GOODS, FLAG_PEOPLE, flagOfferedTo, goodsMade } from './offer';
import { AFTER_FLAG, advance, cardLine, factsAt, FLAG_HUSH, STEPS, type Facts, type Progress, type Seen } from './steps';
import { HOLD_MS, lettersAt, LETTER_MS, nameAt, NAME_FROM, nameOver, townName } from './town-name';
import { wishEntry, wishesShown } from '../wanted';
import { TOWN_NAMES } from '@/world/big/towns';

for (const l of [chain, firstSale]) addLines(l.byLang);

const before = (id: string): Progress => ({ taught: new Set(STEPS.slice(0, STEPS.findIndex((s) => s.id === id)).map((s) => s.id)), showing: null, shownFor: 0 });
const show = (p: Progress, over: Partial<Facts>, dt = 0.2): string | null => advance(STEPS, factsAt({ taught: p.taught, ...over }), p, dt).step?.id ?? null;
const step = (id: string) => STEPS.find((s) => s.id === id)!;
const seen = (...s: Seen[]): ReadonlySet<Seen> => new Set(s);
const STALL = { price: 170, blocks: null, held: 0, built: 1, earning: 1 };
const KNOWS = { people: true, orchard: true, gold: true, buying: true };
const MILL = { price: 90, held: 0, built: 0 };
/** Chapter 2 just after the first Block was bought. */
const bought = (over: Partial<Facts> = {}): Partial<Facts> => ({ chapter: 2, goldShown: true, stall: STALL, knows: KNOWS, people: 6, homes: 6, gold: 20, flag: { held: 1, raised: false }, flagOffered: false, chain: { gardens: 0, field: false, mill: MILL, plazas: 0, bakery: false }, ...over });

describe('the chain, one piece named at a time', () => {
  test('a wheat field first: Garden picked, then four squares on marked ground', () => {
    const p = before('chain-field');
    expect(show(p, bought())).toBe('chain-field');
    const s = step('chain-field');
    expect(s.text(factsAt(bought()))).toBe('Bread starts as wheat. Pick Garden, in Nature.');
    expect(s.text(factsAt(bought({ inHand: 'garden' })))).toBe('Lay four Garden squares side by side.');
    expect(s.point?.(factsAt(bought({ inHand: 'garden' })))).toEqual([{ world: 'field' }]);
    expect(s.done?.(factsAt(bought({ chain: { gardens: 4, field: false, mill: MILL, plazas: 0, bakery: false } })))).toBe(true);
  });

  test('then the Windmill, saved for while the Stall earns its price, and only it is named', () => {
    const laid = { gardens: 4, field: false, mill: MILL, plazas: 0, bakery: false };
    const p = before('chain-mill');
    expect(show(p, bought({ chain: laid, gold: 20 }))).toBe('chain-save');
    expect(step('chain-save').text(factsAt(bought({ chain: laid })))).toContain('90');
    const q = before('chain-mill');
    expect(show(q, bought({ chain: laid, gold: 95 }))).toBe('chain-mill');
    expect(step('chain-mill').point?.(factsAt(bought({ chain: laid, inHand: 'windmill' })))).toEqual([{ world: 'mill' }]);
    for (const id of ['chain-mill', 'chain-save']) expect(step(id).text(factsAt(bought({ chain: laid }))).toLowerCase()).not.toMatch(/plaza|bak/);
  });

  test('then a Plaza square and a House against it; then hands; then the loaves carried', () => {
    const up = { gardens: 4, field: true, mill: { ...MILL, built: 1 }, plazas: 0, bakery: false };
    expect(show(before('chain-plaza'), bought({ chain: up }))).toBe('chain-plaza');
    expect(step('chain-plaza').point?.(factsAt(bought({ chain: up, inHand: 'plaza' })))).toEqual([{ world: 'plaza' }]);
    expect(show(before('chain-bakery'), bought({ chain: { ...up, plazas: 1 } }))).toBe('chain-bakery');
    expect(step('chain-bakery').point?.(factsAt(bought({ chain: { ...up, plazas: 1 }, inHand: 'house' })))).toEqual([{ world: 'shop' }]);
    expect(show(before('chain-hands'), bought({ chain: { ...up, plazas: 1, bakery: true } }))).toBe('chain-hands');
    const p = before('chain-carried');
    expect(show(p, bought({ knows: { ...KNOWS, chain: true }, chain: undefined }))).toBe('chain-carried');
    expect(step('chain-carried').point?.(factsAt())).toEqual([{ world: 'loaves' }]);
  });

  test('a town that never bought a Block, or already carries loaves, is told nothing of the chain', () => {
    expect(show(before('chain-field'), bought({ knows: { ...KNOWS, buying: false } }))).not.toBe('chain-field');
    for (const s of STEPS.filter((x) => x.id.startsWith('chain-') && x.id !== 'chain-carried')) expect(s.when(factsAt(bought({ knows: { ...KNOWS, chain: true } }))), s.id).toBe(false);
  });
});

describe('a wish, then the Flag, then quiet', () => {
  const chained = (over: Partial<Facts> = {}): Partial<Facts> => bought({ knows: { ...KNOWS, chain: true }, chain: undefined, ...over });

  test('a wish is pointed at over its door, and passes at a tap on it', () => {
    expect(show(before('wish'), chained({ wish: false }))).not.toBe('wish');
    expect(show(before('wish'), chained({ wish: true }))).toBe('wish');
    expect(step('wish').point?.(factsAt())).toEqual([{ over: '[data-ui="wish"]' }]);
    expect(step('wish').done?.(factsAt(chained({ wish: true, seen: seen('wish') })))).toBe(true);
  });

  test('the Flag is offered at twelve people with three goods, and the note waits for the offer', () => {
    expect(flagOfferedTo({ chapter: 2, knowsFlag: false, people: FLAG_PEOPLE - 1, goods: 5 })).toBe(false);
    expect(flagOfferedTo({ chapter: 2, knowsFlag: false, people: FLAG_PEOPLE, goods: FLAG_GOODS - 1 })).toBe(false);
    expect(flagOfferedTo({ chapter: 2, knowsFlag: false, people: FLAG_PEOPLE, goods: FLAG_GOODS })).toBe(true);
    // An old save past chapter 2, or one that has raised a Flag, has it always.
    expect(flagOfferedTo({ chapter: 3, knowsFlag: false, people: 0, goods: 0 })).toBe(true);
    expect(flagOfferedTo({ chapter: 2, knowsFlag: true, people: 0, goods: 0 })).toBe(true);
    const made = [{ kind: 'orchard', staffed: true }, { kind: 'wheat-field', staffed: true }, { kind: 'windmill', staffed: false }, { kind: 'stall', staffed: true }];
    expect(goodsMade(made, [])).toBe(2);
    expect(goodsMade(made, [{ good: 'loaves', share: 0.4 }])).toBe(3);
    const flag = step('flag');
    expect(flag.when(factsAt(chained({ people: 12, flagOffered: false })))).toBe(false);
    expect(flag.when(factsAt(chained({ people: 12, flagOffered: true })))).toBe(true);
  });

  test('after the Flag: nothing for six seconds, one note at the beached boat, then chapter 3 waits', () => {
    const mark = step('chapter-3');
    const at3 = { chapter: 3, knows: { ...KNOWS, chain: true, flag: true }, boat: { repaired: false, cost: 20, oil: false } } as Partial<Facts>;
    expect(mark.when(factsAt({ ...at3, flagFor: 0 }))).toBe(false);
    expect(mark.when(factsAt({ ...at3, flagFor: FLAG_HUSH - 0.5 }))).toBe(false);
    expect(mark.when(factsAt({ ...at3, flagFor: FLAG_HUSH + 0.5 }))).toBe(true);
    expect(mark.text(factsAt({ ...at3, flagFor: 7 }))).toBe('Chapter 3: Into the mist. That boat could sail again.');
    expect(mark.point?.(factsAt({ ...at3, flagFor: 7 }))).toEqual([{ world: 'wreck' }]);
    // A chapter 3 opened from a save, with no moment seen: the chapter's line as it always was.
    expect(mark.text(factsAt({ ...at3, flagFor: null }))).toBe('Chapter 3: Into the mist. Shapes show out there.');
    for (const id of ['repair-save', 'repair']) {
      const gold = id === 'repair' ? 40 : 0;
      expect(step(id).when(factsAt({ ...at3, gold, flagFor: AFTER_FLAG - 1 })), id).toBe(false);
      expect(step(id).when(factsAt({ ...at3, gold, flagFor: AFTER_FLAG + 1 })), id).toBe(true);
      expect(step(id).when(factsAt({ ...at3, gold, flagFor: null })), id).toBe(true);
    }
  });
});

describe('the goal card names one next thing at a time', () => {
  test('from the first sale to the Flag', () => {
    const laid = { gardens: 4, field: false, mill: MILL, plazas: 0, bakery: false };
    const up = { ...laid, field: true, mill: { ...MILL, built: 1 } };
    expect(cardLine(factsAt({ chapter: 1 }))).toBeNull();
    expect(cardLine(factsAt(bought({ knows: { ...KNOWS, buying: false } })))).toBe('Next: buy a Block');
    expect(cardLine(factsAt(bought()))).toBe('Next: a wheat field');
    expect(cardLine(factsAt(bought({ chain: laid })))).toBe('Next: a Windmill');
    expect(cardLine(factsAt(bought({ chain: up })))).toBe('Next: a bakery');
    expect(cardLine(factsAt(bought({ chain: { ...up, bakery: true } })))).toBe('Next: more hands');
    const chained = { knows: { ...KNOWS, chain: true }, chain: undefined };
    expect(cardLine(factsAt(bought({ ...chained, wish: true })))).toBe('Next: answer a wish');
    expect(cardLine(factsAt(bought({ ...chained, wish: true, seen: seen('wish'), people: 9 })))).toBe('3 more people, then the Flag');
    expect(cardLine(factsAt(bought({ ...chained, people: 12 })))).toBe('More goods to the homes, then the Flag');
    expect(cardLine(factsAt(bought({ ...chained, people: 12, flagOffered: true })))).toBe('Next: raise the Flag');
    expect(cardLine(factsAt(bought({ ...chained, flag: { held: 0, raised: true } })))).toBeNull();
  });

  test('every line of the chain is written in all nine languages', () => {
    const en = Object.keys(chain.byLang.en!);
    expect(en.length).toBeGreaterThan(20);
    for (const lang of ['zh', 'es', 'fr', 'pt', 'ja', 'ko', 'de', 'tr']) expect(Object.keys(chain.byLang[lang as 'zh']!).sort(), lang).toEqual([...en].sort());
  });
});

describe('the wishes shown, and the town\'s name', () => {
  test('the three worst, one to a home; each opens the almanac at what would answer it', () => {
    const w = [1, 1, 2, 3, 4].map((home) => ({ home }));
    expect(wishesShown(w).map((x) => x.home)).toEqual([1, 2, 3]);
    expect(wishEntry({ good: 'apples', entry: 'orchard', build: 'orchard', why: 'unmade' })).toBe('orchard');
    expect(wishEntry({ good: 'fish', entry: null, build: null, why: 'unmade' })).toBe('pier');
    expect(wishEntry({ good: 'loaves', entry: null, build: 'bakery', why: 'unmade' })).toBe('bakery');
    // Made, but sold too far away: no drawing answers it, and the sheet opens plainly.
    expect(wishEntry({ good: 'grain', entry: null, build: null, why: 'far' })).toBe('');
  });

  test('the same world always has the same name, never a neighbour\'s', () => {
    expect(TOWN_NAMES).toContain(townName(7));
    expect(townName(7)).toBe(townName(7));
    expect(townName(7, [townName(7)])).not.toBe(townName(7));
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => townName(s))).size).toBeGreaterThan(6);
  });

  test('the name is written a letter at a time as the banner nears the top', () => {
    expect(lettersAt(0, 6000, 8)).toBe(0);
    expect(lettersAt(6000 * NAME_FROM, 6000, 8)).toBe(1);
    expect(lettersAt(6000 * NAME_FROM + LETTER_MS * 3, 6000, 8)).toBe(4);
    expect(lettersAt(60000, 6000, 8)).toBe(8);
  });

  // (Home 06b2) Under the banner, clear of the cloth and the pole; whole, it holds six seconds and goes.
  test('the name is written under the cloth on the banner\'s side of the pole, holds six seconds and goes', () => {
    // The banner flies to the left of the pole on the screen: the name ends short of the pole, below the lower hem.
    const left = nameAt([700, 340], [620, 352]);
    expect(left.side).toBe('left');
    expect(left.x).toBeLessThan(700);
    expect(left.y).toBeGreaterThan(352);
    const right = nameAt([700, 340], [780, 336]);
    expect(right.side).toBe('right');
    expect(right.x).toBeGreaterThan(700);
    expect(right.y).toBeGreaterThan(340);
    expect(HOLD_MS).toBe(6000);
    const whole = 6000 * NAME_FROM + 7 * LETTER_MS;
    expect(lettersAt(whole, 6000, 8)).toBe(8);
    expect(nameOver(whole + HOLD_MS - 1, 6000, 8)).toBe(false);
    expect(nameOver(whole + HOLD_MS, 6000, 8)).toBe(true);
  });
});
