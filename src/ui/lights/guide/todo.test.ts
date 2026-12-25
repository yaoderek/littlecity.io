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
