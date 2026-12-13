// Content's rules found by file name (content.ts): installed in name order with their bag, ticked by the
// clock, saved; old saves load, and a bag whose content is gone is kept.
import { describe, expect, test } from 'vitest';
import { createEmpire } from '../empire';
import { collectRules, contentOf, defineRules, isContentRules } from './content';

const counter = (name: string, order: string[] = []) =>
  defineRules({
    name,
    read: (saved) => ({ n: typeof (saved as { n?: unknown } | undefined)?.n === 'number' ? (saved as { n: number }).n : 0 }),
    install: ({ bag }) => {
      order.push(name);
      return {
        tick: (dt) => {
          bag.n += dt;
          return true;
        },
        api: { n: () => bag.n },
      };
    },
  });

describe('content rules', () => {
  test('every *.rules.ts found is a well-formed content, one of each name', () => {
    const found = collectRules(import.meta.glob('/src/**/*.rules.ts', { eager: true }));
    for (const r of found) expect(isContentRules(r) && /^[a-z][a-z0-9-]*$/.test(r.name)).toBe(true);
  });

  test('installed sorted by name, whatever order they were found in; two of a name refused', () => {
    const order: string[] = [];
    createEmpire(1, null, 0, [counter('b', order), counter('a', order)]);
    expect(order).toEqual(['a', 'b']);
    expect(collectRules({ '/z.rules.ts': { default: counter('a') }, '/y.rules.ts': { default: counter('c') } }).map((r) => r.name)).toEqual(['a', 'c']);
    expect(() => collectRules({ '/x.rules.ts': { default: counter('a') }, '/y.rules.ts': { default: counter('a') } })).toThrow();
    expect(() => defineRules({ name: 'Not A Name', read: () => ({}), install: () => ({}) })).toThrow();
  });

  test('a tick with play, the bag saved and read back; its api is contentOf(empire)', () => {
    const c = counter('c');
    const e = createEmpire(1, null, 0, [c]);
    e.tick(0, 0);
    e.tick(2000, 2);
    expect(contentOf(e, c)!.n()).toBe(2);
    const snap = e.snapshot() as { content: Record<string, unknown> };
    expect(snap.content.c).toEqual({ n: 2 });
    const back = createEmpire(1, JSON.parse(JSON.stringify(snap)), 2000, [c]);
    expect(contentOf(back, c)!.n()).toBe(2);
    expect(contentOf(createEmpire(1, null, 0, []), c)).toBeNull();
  });

  test('a save from before content (no bag) loads; a bag whose content is gone is kept untouched', () => {
    const c = counter('c');
    const old = createEmpire(1, null, 0, []).snapshot() as Record<string, unknown>;
    delete old.content;
    const e = createEmpire(1, { ...old, gold: 7 }, 0, [c]);
    expect(e.snapshot()).toMatchObject({ gold: 7, content: { c: { n: 0 } } });
    const gone = { kind: 'something', list: [1, { deep: true }] };
    const kept = createEmpire(1, { ...old, content: { gone, c: { n: 3 } } }, 0, [c]).snapshot() as { content: Record<string, unknown> };
    expect(kept.content).toEqual({ gone, c: { n: 3 } });
  });
});
