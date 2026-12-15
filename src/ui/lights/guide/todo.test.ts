// Home 09: the logbook's To do (./todo.ts): the goal card's line first, then the story's next stops in order;
// a stop the guide does not own (the boat's) joins at its place.
import { describe, expect, test } from 'vitest';
import { boatSteps, type BoatFacts } from '@/empire/lights/sea/steps';
import { addLines } from '@/i18n';
import logbook from '../logbook.lines';
import boatsteps from './boatsteps.lines';
import chain from './chain.lines';
import firstSale from './first-sale.lines';
import { cardLine, factsAt, STEPS, taughtBefore, type Facts } from './steps';
import { storyOf, todoDone, todoRows, type TodoStop } from './todo';

for (const l of [chain, firstSale, logbook, boatsteps]) addLines(l.byLang);

const STALL = { price: 170, blocks: null, held: 0, built: 1, earning: 1 };
const KNOWS = { people: true, orchard: true, gold: true, buying: true };
const MILL = { price: 90, held: 0, built: 0 };
const bought = (over: Partial<Facts> = {}): Facts =>
  factsAt({ chapter: 2, goldShown: true, stall: STALL, knows: KNOWS, people: 6, homes: 6, gold: 20, flag: { held: 1, raised: false }, flagOffered: false, chain: { gardens: 0, field: false, mill: MILL, plazas: 0, bakery: false }, ...over });

describe("the logbook's To do", () => {
  test("the first line is the goal card's, then the story's next stops, three in all", () => {
    const f = bought();
    const rows = todoRows(f);
    expect(rows).toHaveLength(3);
    expect(rows[0]!.text).toBe(cardLine(f));
    expect(rows.map((r) => r.id)).toEqual(['field', 'mill', 'plaza']);
    expect(rows[0]!.cost).toEqual({ free: true });
    expect(rows[1]!.cost).toEqual({ gold: MILL.price });
    expect(rows[1]!.pays).toEqual({ good: 'flour' });
  });

  test('a stop done leaves; the next moves up', () => {
    const f = bought({ chain: { gardens: 4, field: true, mill: MILL, plazas: 0, bakery: false } });
    expect(todoDone(f, 'field')).toBe(true);
    expect(todoDone(f, 'mill')).toBe(false);
    const rows = todoRows(f);
    expect(rows[0]!.id).toBe('mill');
    expect(rows.some((r) => r.id === 'field')).toBe(false);
  });

  test("the boat's steps join before the beacon, from the rules' own list", () => {
    const r: BoatFacts = { chapter: 3, gold: 250, repaired: false, pier: false, oil: false, sailed: false, mendGold: 150, oilGold: 60 };
    const f = factsAt({ chapter: 3, gold: 250, boat: { repaired: false, cost: 150, oil: false, pier: false }, boatSteps: boatSteps(r), taught: new Set([...taughtBefore(STEPS, 3), 'chapter-3']) });
    const ids = storyOf(f).map((s) => s.id);
    expect(ids.indexOf('beacon')).toBeGreaterThan(ids.indexOf('flag'));
    const rows = todoRows(f);
    expect(rows[0]!.steps).toEqual(['boat-pier']);
    expect(rows.length).toBeGreaterThan(1);
  });

  test('more stops can be given: a stop with an id, a done and a short order joins where it is put', () => {
    const f = bought();
    const extra: TodoStop = { id: 'extra', steps: [], done: () => false, text: () => 'Extra', picture: () => ({ icon: 'point' }) };
    const story = storyOf(f, [extra]);
    expect(story.map((s) => s.id)).toContain('extra');
    expect(todoDone(f, 'extra', { story })).toBe(false);
  });

  test("the Windmill's line has its price before its step (Home 06b5)", () => {
    const mill = (f: Facts) => storyOf(f).find((x) => x.id === 'mill')!.cost!(f);
    expect(mill(bought({ chain: undefined, chapter: 1 }))).toEqual({ gold: 90 });
    expect(mill(bought({ chain: { gardens: 0, field: false, mill: null, plazas: 0, bakery: false } }))).toEqual({ gold: 90 });
    expect(mill(bought({ chain: { gardens: 0, field: false, mill: { price: 117, held: 0, built: 1 }, plazas: 0, bakery: false } }))).toEqual({ gold: 117 });
  });
});

describe('the town in sight in the first fold (03b)', () => {
  test('with three or more story stops open, the town’s stop still shows', () => {
    const f = bought();
    const stop = (id: string): TodoStop => ({ id, steps: [], done: () => false, text: () => id, picture: () => ({ icon: 'point' }) });
    const story = [stop('a'), stop('b'), stop('c'), stop('d'), stop('town-1')];
    const rows = todoRows(f, { steps: [], story });
    expect(rows.map((r) => r.id)).toEqual(['a', 'b', 'town-1']);
  });
});

describe("a show's to-do (Platform 13, ../../../life/lights/todo.ts)", () => {
  test('a row a show gives joins the story after the town stops, never done, and goes when it is not given', async () => {
    const { addTodos } = await import('@/life/lights/todo');
    const f = bought();
    const off = addTodos({} as Parameters<typeof addTodos>[0], () => [{ id: 'storm', text: 'Storm the gate', picture: 'sword', at: { x: 10, z: 20 } }]);
    const story = storyOf(f);
    expect(story.at(-1)!.id).toBe('show-storm');
    expect(todoDone(f, 'show-storm', { story })).toBe(false);
    expect(story.at(-1)!.text(f)).toBe('Storm the gate');
    off();
    expect(storyOf(f).some((s) => s.id === 'show-storm')).toBe(false);
  });
});
