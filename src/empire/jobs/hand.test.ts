import { describe, expect, test } from 'vitest';
import type { Person } from '@/life/people/crowd';
import { chooseHands, offersOf, stepAside, type HandsNow, type Offer, type Placed } from './hand';

const fisher = { x: 1, z: 1 } as unknown as Person;
const at = (o: Offer, d: number): Placed => ({ o, x: 500 + d, y: 400, d });
const tree = (cell: number, worth = true): Offer => ({ job: 'felling', person: null, cell, worth, x: 0, y: 0, z: 0 });
const fishing: Offer = { job: 'fishing', person: fisher, x: 0, y: 0, z: 0 };
const rockAlone: Offer = { job: 'fishing', person: null, rock: { x: 3, z: 3, heading: 0 }, x: 0, y: 0, z: 0 };

const now = (over: Partial<HandsNow> = {}): HandsNow => ({
  onScreen: [at(tree(1), 120), at(tree(2), 40), at(tree(3), 300), at(fishing, 200), at(rockAlone, 10)],
  chapter: 2,
  zoom: 1.4,
  mapZoom: 0.5,
  away: false,
  ...over,
});

describe('which hands show (art-1 fix 4)', () => {
  test('at most two: the fisher and the nearest tree worth felling', () => {
    const shown = chooseHands(now());
    expect(shown.map((p) => p.o.job)).toEqual(['fishing', 'felling']);
    expect(shown[1]!.o.cell).toBe(2);
    expect(shown[0]!.o.person).toBe(fisher);
  });

  test('never the rock with nobody on it (open water), never a bush', () => {
    const shown = chooseHands(now({ onScreen: [at(rockAlone, 5), at(tree(9, false), 10), at(tree(4), 90)] }));
    expect(shown.map((p) => p.o.cell ?? 'fisher')).toEqual([4]);
  });

  test('none before chapter 2 (the first morning), at map zoom, or while away', () => {
    expect(chooseHands(now({ chapter: 1 }))).toEqual([]);
    expect(chooseHands(now({ zoom: 0.4 }))).toEqual([]);
    expect(chooseHands(now({ away: true }))).toEqual([]);
    // No chapters at all (the dev page): they show.
    expect(chooseHands(now({ chapter: undefined }))).toHaveLength(2);
  });

  test('the tree shown keeps its hand while it is about as near (no flicker as the view moves)', () => {
    expect(chooseHands(now({ keep: tree(1) }))[1]!.o.cell).toBe(1);
    // Much further than the nearest: it goes to the nearest.
    expect(chooseHands(now({ keep: tree(3) }))[1]!.o.cell).toBe(2);
  });
});

describe('the hands step aside', () => {
  test('up past a card it would cover, and stays where nothing is', () => {
    expect(stepAside(100, 300, 18, 20, [])).toBe(300);
    expect(stepAside(100, 300, 18, 20, [{ left: 60, right: 160, top: 280, bottom: 320 }])).toBe(277);
  });

  test('hides when there is no room above', () => {
    expect(stepAside(100, 30, 18, 20, [{ left: 0, right: 400, top: 0, bottom: 60 }])).toBeNull();
  });
});

describe('mend 2: the settler fishing from the landing rocks has his hand', () => {
  const rock = { x: 3, z: 3, heading: 0 };
  test('offered over him (he is not one of the crowd), once, in place of the bare rock', () => {
    const offers = offersOf({ people: [], shape: null, rock, rockFisher: { x: 3.5, y: 0.4, z: 3.6, fishing: true } });
    expect(offers).toHaveLength(1);
    expect(offers[0]!.settler).toBeDefined();
    expect(offers[0]!.rock).toBe(rock);
    expect([offers[0]!.x, offers[0]!.z]).toEqual([3.5, 3.6]);
  });

  test('a fisher off his rock, or none: only the bare rock, which shows no hand', () => {
    expect(offersOf({ people: [], shape: null, rock, rockFisher: { x: 9, y: 0, z: 9, fishing: true } }).map((o) => o.settler)).toEqual([undefined]);
    expect(offersOf({ people: [], shape: null, rock, rockFisher: null }).map((o) => o.settler)).toEqual([undefined]);
  });

  test('his hand shows from the first morning, as a person fishing does', () => {
    const [o] = offersOf({ people: [], shape: null, rock, rockFisher: { x: 3.5, y: 0.4, z: 3.5, fishing: true } });
    expect(chooseHands(now({ onScreen: [at(o!, 50), at(tree(4), 90)] })).map((p) => p.o.job)).toEqual(['fishing', 'felling']);
    expect(chooseHands(now({ chapter: 1, onScreen: [at(o!, 50)] }))).toEqual([]);
  });
});
