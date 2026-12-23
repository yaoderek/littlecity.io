// (Platform 33) "One thing on screen" looks its elements up by a class each bears (the browser's own lists), then by
// ONE_THING's selectors: every element those name is made with one of the classes.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { ONE_THING, ONE_THING_CLASSES } from './index';

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(path.join(dir, f)).isDirectory() ? files(path.join(dir, f)) : /\.ts$/.test(f) && !/\.test\.ts$/.test(f) ? [path.join(dir, f)] : []));

describe('one thing on screen', () => {
  test('each selector is found by its class', () => {
    const made = ['src/ui', 'src/app', 'src/life'].flatMap(files).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/class: ['`]([^'`]*)['`],\s*(?:text[^{]*)?attrs: \{([^}]*)\}/g)].map((m) => ({ f, cls: m[1]!, attrs: m[2]! })));
    for (const sel of new Set(ONE_THING.flatMap((g) => [g.wants, g.hide]))) {
      const cls = /^\.([\w-]+)$/.exec(sel)?.[1];
      if (cls) {
        expect(ONE_THING_CLASSES, sel).toContain(cls);
        continue;
      }
      const ui = /^\[data-ui="([\w-]+)"\]/.exec(sel)![1]!;
      const at = made.filter((m) => m.attrs.includes(`'data-ui': '${ui}'`));
      expect(at.length, `${sel} is made somewhere`).toBeGreaterThan(0);
      for (const m of at) expect(m.cls.split(' ').some((c) => ONE_THING_CLASSES.includes(c)), `${sel} in ${m.f}`).toBe(true);
    }
  });
});
