// The helm's sea note (Sea 20, remade by Sea 33): nothing in the dark however far out, the chart's end near its edge,
// a rough patch she does not ride; and no turn-back words left in any language.

import { describe, expect, it } from 'vitest';
import { addLines } from '@/i18n';
import { seaAt, type RoughPatch } from '@/empire/lights/sea/water';
import { NOTE, noteOf, wordsOf, type Felt } from './turnback';
import lines from './turnback.lines';

addLines(lines.byLang);

/** What she feels as the voyage works it out (Sea 33: the dark is not felt; a patch is), at the chart's `edge`. */
const at = (patches: RoughPatch[] = [], edge = 0, kind: 'first' | 'cog' = 'first'): Felt => ({ ...seaAt(kind, 0, patches, 0, 0), edge });

describe('which note', () => {
  it('none in open water, however far out (the dark is not felt)', () => {
    expect(noteOf(at())).toBeNull();
    expect(noteOf(at([], NOTE.edgeOn - 0.01))).toBeNull();
  });

  it('near the chart\'s edge: the chart ends; it holds a little under its line so it never flickers', () => {
    expect(noteOf(at([], NOTE.edgeOn))).toBe('edge');
    expect(noteOf(at([], 1))).toBe('edge');
    expect(noteOf(at([], (NOTE.edgeOn + NOTE.edgeOff) / 2), 'edge')).toBe('edge');
    expect(noteOf(at([], NOTE.edgeOff - 0.01), 'edge')).toBeNull();
  });

  it('in a rough patch she does not ride: rough here; a cog rides it: nothing', () => {
    const patch: RoughPatch = { x: 0, z: 0, radius: 5, adds: 20 };
    expect(noteOf(at([patch]))).toBe('rough');
    expect(noteOf(at([patch], 0, 'cog'))).toBeNull();
    // (At the edge, the edge is told.)
    expect(noteOf(at([patch], 1))).toBe('edge');
  });
});

describe('the words', () => {
  it('plain, in every language; nothing says turn back', () => {
    expect(wordsOf('edge')).toMatch(/end of the map/);
    expect(wordsOf('rough')).toMatch(/rough/);
    for (const [lang, table] of Object.entries(lines.byLang)) {
      expect(Object.keys(table).sort(), lang).toEqual(['turnback.edge', 'turnback.edge-short', 'turnback.rough', 'turnback.rough-short']);
      if (lang === 'en') for (const w of Object.values(table)) expect(w).not.toMatch(/turn back/i);
    }
  });
});
