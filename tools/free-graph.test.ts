// (Platform 18) The Free game's first load carries no Empire code: Derek, 2026-12-15, "even when we go live on
// this, it can't crash the main Little City". Every module the page's entry loads at once (static imports and eager
// globs, tools/free-graph.mjs) is checked; the Empire's code comes in only through src/app/lights-main.ts, which
// main.ts fetches on an Empire address.

import { describe, expect, test } from 'vitest';
import { freeGraph, SEAMS } from './free-graph.mjs';

describe('the Free game loads no Empire code', () => {
  test('nothing reached from src/app/main.ts at once is Empire code (the seams aside)', () => {
    const { files, empire } = freeGraph('src/app/main.ts') as { files: string[]; empire: { file: string; chain: string[] }[] };
    expect(files.length).toBeGreaterThan(100);
    expect(empire.map((e) => e.chain.join(' > '))).toEqual([]);
    // The Empire's door is there, and closed: lights-main is not loaded at once.
    expect(files).not.toContain('src/app/lights-main.ts');
    expect(files).toContain('src/life/discover.ts');
  });

  test('the seams are still small hooks that import nothing but types', async () => {
    const fs = await import('node:fs');
    for (const f of SEAMS as string[]) {
      const text = fs.readFileSync(f, 'utf8');
      const values = [...text.matchAll(/^import\s+(?!type\b)[^;]*from\s+'([^']+)'/gm)].map((m) => m[1]);
      expect(values, f).toEqual([]);
    }
  });
});
