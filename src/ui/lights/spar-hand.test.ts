// The marks over the town's work (spar-hand.ts): a spar keeps the open hand; a tree to fell wears the timber
// mark (Home 10): a small log in the same paper bubble, drawn in the bubble's own ink.

import { describe, expect, test } from 'vitest';
import { HAND_SVG, TIMBER_SVG } from './spar-hand';

const bubble = (svg: string): string => svg.slice(0, svg.indexOf('<g'));

describe('the marks over the work', () => {
  test('the timber mark is a log in the hand\'s own bubble, not the hand', () => {
    expect(bubble(TIMBER_SVG)).toBe(bubble(HAND_SVG));
    expect(bubble(TIMBER_SVG)).toContain('lc-job-hand-paper');
    expect(TIMBER_SVG).toContain('data-mark="log"');
    // A sawn end with a ring of the grain, and the bark behind it.
    expect(TIMBER_SVG.match(/<ellipse/g)?.length).toBe(2);
    expect(HAND_SVG).not.toContain('<ellipse');
    expect(HAND_SVG).not.toContain('data-mark="log"');
  });
  test('the bubble\'s ink only: no colour of its own', () => {
    const colours = TIMBER_SVG.match(/(?:stroke|fill)="[^"]+"/g) ?? [];
    expect(new Set(colours)).toEqual(new Set(['stroke="currentColor"', 'fill="none"', 'fill="currentColor"']));
  });
});
