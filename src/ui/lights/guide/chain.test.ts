// Home 06b: the guide from the first Block bought to the Flag (./steps.ts): the chain named one piece at a
// time, a wish, the Flag offered when it can be planted, the quiet after it; the goal card's line; the town's name.
import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import chain from './chain.lines';
import firstSale from './first-sale.lines';
import { tapped } from './answer';
import { flagOffered, flagOfferedTo, flagShort } from './offer';
import type { Empire, FlagOffer, WishAnswer } from '../api';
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
    expect(show(p, bought({ chain: laid, gold: 20, homes: 7 }))).toBe('chain-save');
    expect(step('chain-save').text(factsAt(bought({ chain: laid })))).toContain('90');
    const q = before('chain-mill');
    expect(show(q, bought({ chain: laid, gold: 95 }))).toBe('chain-mill');
    expect(step('chain-mill').point?.(factsAt(bought({ chain: laid, inHand: 'windmill' })))).toEqual([{ world: 'mill' }]);
    for (const id of ['chain-mill', 'chain-save']) expect(step(id).text(factsAt(bought({ chain: laid }))).toLowerCase()).not.toMatch(/plaza|bak/);
  });

  test('then a Plaza square and a House against it; then the loaves carried', () => {
    const up = { gardens: 4, field: true, mill: { ...MILL, built: 1 }, plazas: 0, bakery: false };
    expect(show(before('chain-plaza'), bought({ chain: up }))).toBe('chain-plaza');
    expect(step('chain-plaza').point?.(factsAt(bought({ chain: up, inHand: 'plaza' })))).toEqual([{ world: 'plaza' }]);
    expect(show(before('chain-bakery'), bought({ chain: { ...up, plazas: 1 } }))).toBe('chain-bakery');
    expect(step('chain-bakery').point?.(factsAt(bought({ chain: { ...up, plazas: 1 }, inHand: 'house' })))).toEqual([{ world: 'shop' }]);
    // (06b3) All three up: the card says what the Flag's offer waits for, and a home's wish is pointed at for her tap to say it.
    const all = bought({ chain: { ...up, plazas: 1, bakery: true }, blocks: 3, offer: { people: 6, goods: 1 } });
    expect(show(before('chain-save'), { ...all, homes: 7 })).toBe('people-wait');
    expect(cardLine(factsAt(all))).toBe('6 more people, then the Flag');
    expect(show(before('wish'), { ...all, homes: 7, wish: true })).toBe('wish');
    const p = before('chain-carried');
    expect(show(p, bought({ knows: { ...KNOWS, chain: true }, chain: undefined }))).toBe('chain-carried');
    expect(step('chain-carried').point?.(factsAt())).toEqual([{ world: 'loaves' }]);
  });

  test('the waits: a home when none stands empty and a ripe thing, each time', () => {
    const laid = { gardens: 4, field: false, mill: MILL, plazas: 0, bakery: false };
    const saving = bought({ chain: laid, gold: 20, blocks: 7, offer: { people: 6, goods: 1 } });
    // Saving for the Windmill with the town full: a home is asked for; with one empty, the wait is named.
    const p = before('town-ripe');
    expect(show(p, saving)).toBe('town-homes');
    expect(step('town-homes').text(factsAt(saving))).toBe('No empty homes, so no boat comes. Add House blocks.');
    expect(show(p, saving, 4)).toBe('town-homes');
    expect(show(p, { ...saving, homes: 7 }, 1)).toBe('chain-save');
    // Asked again when the boat has filled it: acting on it never teaches it for good.
    expect(p.taught.has('town-homes')).toBe(false);
    // (Home 06b7) The saving's note on screen holds (a wait of the same rank); the home is asked for when it next opens.
    expect(show(p, { ...saving, people: 7, homes: 7 }, 3)).toBe('chain-save');
    expect(show(before('town-ripe'), { ...saving, people: 7, homes: 7 })).toBe('town-homes');
    // Two Blocks are kept for the plaza and the bakery; a ripe thing is pointed at each time.
    expect(show(before('town-ripe'), { ...saving, blocks: 2 })).toBe('chain-save');
    expect(show(before('town-ripe'), { ...saving, blocks: 2, ripe: true })).toBe('town-ripe');
    expect(step('town-ripe').point?.(factsAt(saving))).toEqual([{ world: 'ripe' }]);
    // The Windmill can be paid for: it comes first.
    expect(show(before('chain-mill'), { ...saving, gold: 95, ripe: true })).toBe('chain-mill');
    // Before the first Block too (the first sale read), and not once the Flag is offered.
    const first = bought({ knows: { ...KNOWS, buying: false }, gold: 3, blockPrice: 14, blocks: 6, offer: { people: 7, goods: 1 } });
    expect(step('town-homes').when(factsAt(first))).toBe(false);
    const q: Progress = { taught: new Set([...before('buy-block').taught, 'stall-earns']), showing: null, shownFor: 0 };
    expect(show(q, first)).toBe('town-homes');
    expect(step('town-homes').when(factsAt({ ...saving, flagOffered: true, offer: null }))).toBe(false);
    // Twelve people and one good short: a wish is pointed at, each time, until one is tapped and answered.
    const short = bought({ chain: { gardens: 4, field: true, mill: { ...MILL, built: 1 }, plazas: 1, bakery: true }, people: 12, homes: 12, blocks: 3, wish: true, offer: { people: 0, goods: 1 } });
    const r: Progress = { taught: new Set([...before('wish-goods').taught, 'wish']), showing: null, shownFor: 0 };
    r.taught.delete('wish-answer');
    expect(show(r, short)).toBe('wish-goods');
    expect(show(r, { ...short, asked: { kind: 'nearer', piece: 'stall' } }, 4)).toBe('wish-answer');
    expect(r.taught.has('wish-goods')).toBe(false);
    // (Home 12b) No step speaks of a shut place: every place works the moment it stands.
    expect(STEPS.some((x) => x.id === 'shut')).toBe(false);
  });

  test('(Home 06b7) the waits hold still: bubbles come and go, and the note on screen stays until its own thing is done', () => {
    const laid = { gardens: 4, field: false, mill: MILL, plazas: 0, bakery: false };
    const saving = bought({ chain: laid, gold: 20, blocks: 7, offer: { people: 6, goods: 1 } });
    // The town full, a crop ripe: the ripe note first (the waits' order), and it holds while a home is wanted too.
    const p = before('town-ripe');
    p.taught.delete('chain-mill');
    expect(show(p, { ...saving, ripe: true })).toBe('town-ripe');
    for (let i = 0; i < 20; i++) expect(show(p, { ...saving, ripe: true }, 1)).toBe('town-ripe');
    // Gathered: the home is asked for; then bubble after bubble ripens and is gathered, and the home's note stays.
    expect(show(p, saving, 0.2)).toBe('town-homes');
    for (let i = 0; i < 30; i++) expect(show(p, { ...saving, ripe: i % 6 < 3 }, 1), `second ${i}`).toBe('town-homes');
    // A home built: its own thing done. The ripe note now, and the saving's when the bubbles are gone.
    expect(show(p, { ...saving, homes: 7, ripe: true }, 1)).toBe('town-ripe');
    for (let i = 0; i < 10; i++) expect(show(p, { ...saving, homes: 7, ripe: true }, 1)).toBe('town-ripe');
    expect(show(p, { ...saving, homes: 7 }, 1)).toBe('chain-save');
    for (let i = 0; i < 30; i++) expect(show(p, { ...saving, homes: 7, ripe: i % 5 < 2 }, 1), `second ${i}`).toBe('chain-save');
    // A note of a higher rank still comes: the Windmill paid for is asked at once, over the saving.
    expect(show(p, { ...saving, homes: 7, gold: 95 }, 1)).toBe('chain-mill');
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

  test('the Flag is offered when the rules offer it, and the note waits for the offer', () => {
    expect(flagOfferedTo({ chapter: 2, knowsFlag: false, offered: false })).toBe(false);
    expect(flagOfferedTo({ chapter: 2, knowsFlag: false, offered: true })).toBe(true);
    // An old save past chapter 2, or one that has raised a Flag, has it always, whatever the rules' offer says.
    expect(flagOfferedTo({ chapter: 3, knowsFlag: false, offered: false })).toBe(true);
    expect(flagOfferedTo({ chapter: 2, knowsFlag: true, offered: false })).toBe(true);
    // The bar and the card read the rules' own offer (Home 06d), never an estimate.
    const offer = (o: Partial<FlagOffer>): FlagOffer => ({ offered: false, people: 12, peopleShort: 0, goods: ['apples'], goodsShort: 1, need: { people: 12, goods: 2 }, ...o });
    const town = (o: Partial<FlagOffer>, chapter = 2, knows = false): Empire => ({ chapter, knows: () => knows, flagOffer: () => offer(o) }) as unknown as Empire;
    expect(flagOffered(town({}))).toBe(false);
    expect(flagOffered(town({ offered: true, goodsShort: 0 }))).toBe(true);
    expect(flagOffered(town({}, 3))).toBe(true);
    expect(flagOffered(town({}, 2, true))).toBe(true);
    expect(flagShort(town({ people: 8, peopleShort: 4 }))).toEqual({ people: 4, goods: 1 });
    expect(flagShort(town({ offered: true, goodsShort: 0 }))).toBeNull();
    // Rules from before the offer was public: nothing is known, the Flag waits off the bar in chapter 2.
    expect(flagOffered({ chapter: 2, knows: () => false } as unknown as Empire)).toBe(false);
    expect(flagShort({ chapter: 2, knows: () => false } as unknown as Empire)).toBeNull();
    // The card says what the rules still wait for: people first, then goods.
    const sold = chained({ people: 14, flag: { held: 1, raised: false }, flagOffered: false });
    expect(cardLine(factsAt({ ...sold, offer: { people: 0, goods: 1 } }))).toBe('More goods to the homes, then the Flag');
    expect(cardLine(factsAt({ ...sold, people: 8, offer: { people: 4, goods: 1 } }))).toBe('4 more people, then the Flag');
    // (Home 06b5) One to come: "1 more person".
    expect(cardLine(factsAt({ ...sold, people: 11, offer: { people: 1, goods: 1 } }))).toBe('1 more person, then the Flag');
    const flag = step('flag');
    expect(flag.when(factsAt(chained({ people: 12, flagOffered: false })))).toBe(false);
    expect(flag.when(factsAt(chained({ people: 12, flagOffered: true })))).toBe(true);
  });

  test('a tapped wish: the rules answer, and the note says the plain thing to do', () => {
    const bar = (piece: string): boolean => piece === 'stall' || piece === 'house';
    // Nothing makes it: the almanac, the maker's entry ringed.
    expect(tapped({ kind: 'build', good: 'fish', piece: 'pier', entry: 'pier', offered: true }, bar)).toEqual({ note: null, entry: 'pier' });
    expect(tapped({ kind: 'build', good: 'fish', piece: 'pier', entry: null, offered: true }, bar)).toEqual({ note: null, entry: 'pier' });
    // Made, but too far: a Stall is a piece of the bar (a note and a square); an orchard is the almanac's.
    const nearer = (piece: 'stall' | 'orchard'): WishAnswer => ({ kind: 'nearer', good: 'apples', piece, within: { at: 1 as never, steps: 16 }, nearest: null, from: null });
    expect(tapped(nearer('stall'), bar)).toEqual({ note: { kind: 'nearer', piece: 'stall' }, entry: '' });
    expect(tapped(nearer('orchard'), bar)).toEqual({ note: null, entry: 'orchard' });
    expect(tapped(null, bar)).toEqual({ note: null, entry: '' });

    const ans = step('wish-answer');
    expect(ans.when(factsAt(chained()))).toBe(false);
    const far = chained({ asked: { kind: 'nearer', piece: 'stall' }, inHand: null });
    expect(show(before('wish-answer'), far)).toBe('wish-answer');
    expect(ans.text(factsAt(far))).toBe('Market stall: too far from this door. Set one nearer.');
    expect(ans.point?.(factsAt(far))?.[0]).toEqual({ ui: '.lc-item[data-item="stall"]' });
    expect(ans.point?.(factsAt({ ...far, inHand: 'stall' }))).toEqual([{ world: 'answer' }]);
    // The guide never asks for it by itself, and it is not a goal of the chapter.
    expect(ans.goal).toBeUndefined();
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
    for (const id of ['boat-pier', 'boat-mend']) {
      const gold = 40;
      at3.boat = { repaired: false, cost: 20, oil: false, pier: id === 'boat-mend' };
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
    // (Home 06b4) Before the first sale: one thing, the sale, not "7 more people, and raise the flag".
    const unsold = { knows: { ...KNOWS, buying: false }, goldShown: false, gold: 0 };
    expect(cardLine(factsAt(bought(unsold)))).toBe('Next: the Stall\'s first sale');
    expect(cardLine(factsAt(bought({ ...unsold, stall: { ...STALL, earning: 0 } })))).toBeNull();
    expect(cardLine(factsAt(bought({ knows: { ...KNOWS, buying: false } })))).toBe('Next: buy a Block');
    expect(cardLine(factsAt(bought()))).toBe('Next: a wheat field');
    expect(cardLine(factsAt(bought({ chain: laid })))).toBe('Next: a Windmill');
    expect(cardLine(factsAt(bought({ chain: up })))).toBe('Next: a bakery');
    expect(cardLine(factsAt(bought({ chain: { ...up, bakery: true } })))).toBe('6 more people, then the Flag');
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

describe('the fire behind the Flag (Home 06b5)', () => {
  const morning = (over: Partial<Facts> = {}): Partial<Facts> => bought({ gold: 200, fire: { level: 0, price: 60 }, chain: { gardens: 4, field: true, mill: { ...MILL, built: 1 }, plazas: 1, bakery: true }, knows: { ...KNOWS, chain: true }, ...over });
  test('the fire\'s step is never asked while the Flag is hers to plant, offered or (an old save) not said', () => {
    expect(step('fire').when(factsAt(morning({ flagOffered: false })))).toBe(true);
    for (const flagOffered of [true, undefined]) {
      const f = factsAt(morning({ flagOffered, flag: { held: 1, raised: false } }));
      expect(step('fire').when(f)).toBe(false);
      for (const id of STEPS.map((s) => s.id)) {
        const p = before(id);
        expect(show(p, morning({ flagOffered, flag: { held: 1, raised: false } }))).not.toBe('fire');
      }
    }
    // Once the Flag stands, the fire may be asked again.
    expect(step('fire').when(factsAt(morning({ flagOffered: true, flag: { held: 0, raised: true } })))).toBe(true);
  });
});

