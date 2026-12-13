// The Empire's almanac (./almanac.ts): what goes on its two pages, and a building drawn as its Blocks.
import { describe, expect, test } from 'vitest';
import { SHAPE_ENTRY } from '@/life/lights/home/first-shape/first-shape.rules';
import { almanacPages, drawBlocks } from './almanac';

const empire = (discovered: unknown, suggestions: string[]) =>
  ({ suggestions: () => suggestions.map((entry) => ({ entry })), snapshot: () => ({ discovered }), knows: () => false, teach: () => {} }) as unknown as Parameters<typeof almanacPages>[0];

describe('the almanac’s pages', () => {
  test('three to try next, the first shapes not yet found before the rules’ own', () => {
    const p = almanacPages(empire([], ['park', 'lookout-cottage', 'plinth']), ['beside']);
    expect(p.next).toEqual([SHAPE_ENTRY.top, 'park', 'lookout-cottage']);
    expect(p.found).toEqual([SHAPE_ENTRY.beside]);
    expect(p.offered).toContain('plinth');
  });
  test('everything found is on the facing page; a broken save shows none and never throws', () => {
    expect(almanacPages(empire(['orchard'], ['park']), ['beside', 'top']).found).toEqual([SHAPE_ENTRY.beside, SHAPE_ENTRY.top, 'orchard']);
    expect(almanacPages(empire('broken', ['park']), null).found).toEqual([]);
    const thrower = { suggestions: () => [], snapshot: () => { throw new Error('x'); } } as unknown as Parameters<typeof almanacPages>[0];
    expect(almanacPages(thrower, null)).toEqual({ next: [], found: [], offered: [] });
  });
});

describe('a building drawn as its Blocks', () => {
  test('one cube for each Block, numbered in the order set down', () => {
    const svg = drawBlocks([{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 0, y: 1, z: 0, kind: 'house', flat: false }], true);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('>2<');
    expect(drawBlocks([], true)).toBe('');
  });
});
