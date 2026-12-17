// The mark over a spar on the sand (spar-hand.ts): the open hand in the paper bubble, in the bubble's own ink.
// (Platform 26: the trees' timber mark, unshown since Slice 04d, is gone.)

import { describe, expect, test } from 'vitest';
import { HAND_SVG } from './spar-hand';

describe('the mark over a spar', () => {
  test("an open hand in the paper bubble, the bubble's ink only: no colour of its own", () => {
    expect(HAND_SVG).toContain('lc-job-hand-paper');
    const colours = HAND_SVG.match(/(?:stroke|fill)="[^"]+"/g) ?? [];
    expect(new Set(colours)).toEqual(new Set(['stroke="currentColor"', 'fill="none"']));
  });
});
