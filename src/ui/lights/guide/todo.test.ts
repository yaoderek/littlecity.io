// Home 09: the logbook's To do (./todo.ts): the goal card's line first, then the story's next stops in order;
// (Slice 04) the first half hour's stops.
import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import logbook from '../logbook.lines';
import half from './half-hour.lines';
import { factsAt, type Facts } from './steps';
import { storyOf, todoDone, todoRows, type TodoStop } from './todo';

for (const l of [half, logbook]) addLines(l.byLang);

const STALL = { price: 170, blocks: null, held: 0, built: 1, earning: 1 };
const KNOWS = { people: true, orchard: true, gold: true, buying: true };
const bought = (over: Partial<Facts> = {}): Facts =>
  factsAt({ chapter: 2, goldShown: true, stall: STALL, knows: KNOWS, people: 6, homes: 6, gold: 20, ...over });

describe("the logbook's To do", () => {
  test("(Slice 04) the first line is the guide's step now, then the story's next stops: the boat mended, then her first sail", () => {
    const f = bought({ chapter: 3, boat: { repaired: false, cost: 150, pier: false } });
    const rows = todoRows(f);
    expect(rows[0]!.id).toBe('mend');
    // (Home 32) Nothing between the mend and the sea; the dock and the shipyard are not listed yet.
    expect(rows.map((r) => r.id)).toEqual(['mend', 'set-sail']);
    expect(rows[0]!.cost).toEqual({ gold: 150 });
  });

  test('(Home 32) the mended boat: "Set sail and get exploring!", then something to bring home, then her dock and the shipyard', async () => {
    const mended = { repaired: true, cost: 150, pier: false };
    const { addTodos } = await import('@/life/lights/todo');
    const off = addTodos({} as Parameters<typeof addTodos>[0], () => [{ id: 'shop-net', text: 'Buy a fishing net', picture: 'dock' }]);
    // A show's errand waits for the first sail.
    expect(todoRows(bought({ chapter: 3, boat: mended })).map((r) => r.id)).toEqual(['set-sail']);
    const out = bought({ chapter: 3, boat: mended, seen: new Set(['sailed'] as const), sailTo: 'wreck' });
    expect(todoRows(out).map((r) => r.id)).toEqual(['bring-home', 'show-shop-net']);
    off();
    const home = bought({ chapter: 3, boat: mended, seen: new Set(['sailed', 'brought'] as const), sailTo: 'wreck' });
    expect(todoRows(home, { n: 9 }).map((r) => r.id)).toEqual(expect.arrayContaining(['dock', 'yard', 'ship']));
    const f = bought({ chapter: 3, boat: { repaired: true, cost: 150, pier: true }, taught: new Set(['set-sail', 'bring-home', 'fell', 'dock']), yard: { part: 'slip', short: 0 } });
    expect(todoRows(f)[0]!.id).toBe('yard');
    const docked = todoRows(bought({ chapter: 3, boat: { repaired: true, cost: 150, pier: true } }));
    expect(docked[0]!.id).toBe('set-sail');
    expect(docked[0]!.text).toMatch(/Set sail|setsail\.log/);
  });

  test('a stop done leaves; the next moves up', () => {
    const f = bought({ chapter: 3, boat: { repaired: true, cost: 150, pier: true }, seen: new Set(['sailed', 'brought', 'felled'] as const), yard: { part: 'slip', short: 0 } });
    expect(todoDone(f, 'mend')).toBe(true);
    expect(todoDone(f, 'set-sail')).toBe(true);
    expect(todoRows(f)[0]!.id).toBe('yard');
  });

  test('more stops can be given: a stop with an id, a done and a short order joins where it is put', () => {
    const f = bought();
    const extra: TodoStop = { id: 'extra', steps: [], done: () => false, text: () => 'Extra', picture: () => ({ icon: 'point' }) };
    const story = storyOf(f, [extra]);
    expect(story.map((s) => s.id)).toContain('extra');
    expect(todoDone(f, 'extra', { story })).toBe(false);
  });
});

describe('(Sea 34b) "Take the helm" in Missions', () => {
  test('waits while her first ship is on the slip; listed once she is launched', () => {
    const f = (afloat: number) => bought({ chapter: 3, boat: { repaired: true, cost: 150, pier: true }, seen: new Set(['sailed'] as const), yards: 1, ships: 1, afloat, yard: { part: 'shed', short: 0 } });
    expect(todoRows(f(0)).map((r) => r.id)).not.toContain('helm');
    expect(todoRows(f(1)).map((r) => r.id)).toContain('helm');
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

describe('a fight in sight leads (Fighting 16)', () => {
  test('a show’s row that says `lead` is the first line, the card’s after it; without `lead` it keeps its place', async () => {
    const { addTodos } = await import('@/life/lights/todo');
    const f = bought();
    let lead = true;
    const off = addTodos({} as Parameters<typeof addTodos>[0], () => [{ id: 'pair', text: 'Sink the pair', picture: 'cannon', lead }]);
    const plain = todoRows(f, { n: 3 });
    expect(plain[0]!.id).toBe('show-pair');
    expect(plain).toHaveLength(3);
    expect(plain.filter((r) => r.id === 'show-pair')).toHaveLength(1);
    lead = false;
    expect(todoRows(f, { n: 3 })[0]!.id).not.toBe('show-pair');
    off();
  });
});
