// The Empire's almanac (./almanac.ts): what goes on its sheet, a building's Blocks drawn in the game's colours,
// what it brings as a number, and the side of the screen it takes.
import { describe, expect, test } from 'vitest';
import { PAY, SHAPE_ENTRY } from '@/life/lights/home/first-shape/first-shape.rules';
import { recipePieces } from '@/life/lights/shore/pencil';
import { PALETTE, RAMPS } from '@/style/palette';
import { PENCIL } from '@/empire/lights/home/tuning';
import { almanacPages, drawBlocks, drawingUrl, kindsOf, paysOf, plotPays, plotPaysOf, sideFor, townHeading } from './almanac';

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
    expect(almanacPages(thrower, null)).toEqual({ next: [], found: [], offered: [], made: 0 });
  });
  test('(Home 08c2) a building the storyteller told of and not found yet leads the page, ribboned; once found it is on the facing page', () => {
    const told = almanacPages(empire([], ['park', 'lookout-cottage', 'plinth', 'orchard']), null, ['orchard']);
    expect(told.next).toEqual(['orchard', 'park', 'lookout-cottage']);
    expect(told.offered.filter((x) => x === 'orchard')).toHaveLength(1);
    const found = almanacPages(empire(['orchard'], ['park', 'plinth']), null, ['orchard']);
    expect(found.next).toEqual(['park', 'plinth']);
    expect(found.found).toContain('orchard');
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

describe('a recipe reads as what it is made of', () => {
  test('a House is plaster under a red roof, a Tower stone under blue, a garden its green, a tree a tree', () => {
    const house = drawBlocks([{ x: 0, y: 0, z: 0, kind: 'house', flat: false }], true);
    expect(house).toContain(`fill="${RAMPS.wall[0]}"`);
    expect(house).toContain(`fill="${RAMPS.roof[0]}"`);
    const tower = drawBlocks([{ x: 0, y: 0, z: 0, kind: 'tower', flat: false }], true);
    expect(tower).toContain(`fill="${PALETTE.stone}"`);
    expect(tower).toContain(`fill="${RAMPS.roof[1]}"`);
    expect(tower).not.toContain(`fill="${RAMPS.roof[0]}"`);
    const park = drawBlocks(recipePieces('park'), true);
    expect(park).toContain(`fill="${PALETTE.garden}"`);
    expect(park).toContain('<circle data-kind="tree"');
  });
  test('how many of each kind, by the kind’s own name (a ground tile keeps its kind)', () => {
    expect(kindsOf(recipePieces('park'))).toEqual([{ kind: 'garden', n: 16 }, { kind: 'tree', n: 2 }]);
    expect(kindsOf(recipePieces('lookout-cottage'))).toEqual([{ kind: 'house', n: 1 }]);
  });
  test('the drawing is the game’s own picture of the building; the first shapes have theirs', () => {
    expect(drawingUrl('park')).toMatch(/guide\/park\.webp$/);
    expect(drawingUrl(SHAPE_ENTRY.beside)).toMatch(/guide\/first\/beside\.webp$/);
    expect(drawingUrl(SHAPE_ENTRY.top)).toMatch(/guide\/first\/top\.webp$/);
  });
});

describe('what a Discovery brings, as a number', () => {
  const e = (gold: boolean) => ({ ...empire([], []), knows: (x: string) => gold && x === 'gold' }) as unknown as Parameters<typeof paysOf>[0];
  test('the first shape 3, the other 2', () => {
    expect(paysOf(e(false), SHAPE_ENTRY.beside, [], 0)).toBe(PAY.first);
    expect(paysOf(e(false), SHAPE_ENTRY.top, ['beside'], 0)).toBe(PAY.next);
  });
  test('any other: never less than 2; before gold the first few are 2 to 4', () => {
    for (const id of ['park', 'lookout-cottage', 'plinth', 'orchard', 'pier', 'castle-turret']) {
      const early = paysOf(e(false), id, ['beside', 'top'], 0), later = paysOf(e(true), id, ['beside', 'top'], 9);
      expect(early, id).toBeGreaterThanOrEqual(2);
      expect(early, id).toBeLessThanOrEqual(4);
      expect(later, id).toBeGreaterThanOrEqual(early);
    }
    expect(paysOf(e(false), 'no-such-thing', null, 0)).toBe(2);
  });
});

describe('what the pencilled plot’s chip says it pays (Home 05d)', () => {
  test('the sheet’s number with the plot’s half as much again, from the rules’ own bonus: 2 on the sheet is 3 on the chip', () => {
    expect(plotPays(2)).toBe(Math.ceil(2 * PENCIL.bonus));
    expect(plotPays(2)).toBe(3);
    const e = { ...empire([], ['park']), knows: () => false } as unknown as Parameters<typeof plotPaysOf>[0];
    const sheet = paysOf(e, 'park', null, 0);
    expect(sheet).toBe(2);
    expect(plotPaysOf(e, 'park')).toBe(plotPays(sheet));
  });
  test('rules that cannot be asked: nothing is said, nothing thrown', () => {
    const broken = { suggestions: () => { throw new Error('x'); }, snapshot: () => { throw new Error('x'); }, knows: () => { throw new Error('x'); } } as unknown as Parameters<typeof plotPaysOf>[0];
    expect(plotPaysOf(broken, 'park')).toBeNull();
  });
});

describe('beside the town', () => {
  test('the sheet takes the side the fire is not on', () => {
    expect(sideFor(300, 1440)).toBe('right');
    expect(sideFor(900, 1440)).toBe('left');
    expect(sideFor(null, 1440)).toBe('right');
    expect(sideFor(Number.NaN, 1024)).toBe('right');
  });
});

describe('the sheet’s heading (Home 06b2)', () => {
  test('is the town’s name once the Flag is up, and nothing before', () => {
    const name = (): string => 'Tidewell';
    expect(townHeading({ flag: false, chapter: 2, name })).toBeNull();
    expect(townHeading({ flag: true, chapter: 2, name })).toBe('Tidewell');
    // A town come upon past the Flag (an old save in chapter 3) has its name too.
    expect(townHeading({ flag: false, chapter: 3, name })).toBe('Tidewell');
  });
});
