// The chain on the map (./chart.ts): which lighthouses are ringed and with what beside them, and the ink.

import { describe, expect, test } from 'vitest';
import type { Empire, Lighthouse } from '@/empire/lights-api';
import { addLines } from '@/i18n';
import lines from './chain.lines';
import { CHART, chainMarks, greatSvg, ringPath, ringSvg, SWORDS } from './chart';

addLines(lines.byLang);

const tower = (n: number, id: string, state: Lighthouse['state'] = 'dead', kind: Lighthouse['kind'] = 'rock'): Lighthouse => ({ n, id, x: n * 10, z: n * 7, kind, off: null, state, gold: n * 100 }) as unknown as Lighthouse;
const chain = (lit: number, list: Lighthouse[] = [tower(1, 'beacon'), tower(2, 'beacon-2'), tower(3, 'beacon-3'), tower(4, 'beacon-4'), tower(5, 'beacon-5'), tower(6, 'fort:red-sails', 'dead', 'fort'), tower(11, 'great', 'dead', 'great')]) => {
  const ls = list.map((l) => (l.n <= lit ? { ...l, state: 'lit' as const } : l));
  const dead = ls.filter((l) => l.state !== 'lit' && l.n !== 11);
  return {
    lighthouses: () => ls,
    nextLighthouse: () => dead[0] ?? null,
    farLighthouse: () => (lit >= 3 ? (dead[1] ?? null) : null),
    lighthousePrice: (id: string) => ({ gold: ls.find((l) => l.id === id)!.gold }) as ReturnType<Empire['lighthousePrice']>,
  };
};

describe("the chain's marks on the map", () => {
  test('three lit: the next is ringed with its gold, the far one thinly with its own, and nothing else', () => {
    const marks = chainMarks(chain(3), () => true);
    expect(marks.map((m) => [m.id, m.role, m.gold, m.name])).toEqual([
      ['beacon-4', 'next', 400, "Wreckers' Rock"],
      ['beacon-5', 'far', 500, 'The Mole Light'],
      ['great', null, null, 'The Great Lighthouse'],
    ]);
    expect(marks[2]).toMatchObject({ great: true, lit: false, fort: false });
  });
  test('only what the map already marks: a lighthouse not yet seen has no ring, the Great one no larger tower', () => {
    expect(chainMarks(chain(3), (id) => id === 'beacon-4').map((m) => m.id)).toEqual(['beacon-4']);
    expect(chainMarks(chain(3), () => false)).toEqual([]);
  });
  test('before three are lit there is no far one; a fort the beam points out has crossed swords and no gold, seen or not', () => {
    expect(chainMarks(chain(1), () => true).map((m) => [m.id, m.role])).toEqual([['beacon-2', 'next'], ['great', null]]);
    const far = chainMarks(chain(4), () => false);
    expect(far).toHaveLength(1);
    expect(far[0]).toMatchObject({ id: 'fort:red-sails', role: 'far', fort: true, gold: null, name: 'The Red Fort' });
  });
  test('an old world without the chain, or a broken one, has none and never throws', () => {
    expect(chainMarks({ lighthouses: () => [], nextLighthouse: () => null, farLighthouse: () => null, lighthousePrice: () => ({ gold: 0 }) as ReturnType<Empire['lighthousePrice']> }, () => true)).toEqual([]);
    const broken = { lighthouses: () => { throw new Error('no chain'); }, nextLighthouse: () => null, farLighthouse: () => null, lighthousePrice: () => ({ gold: 0 }) as ReturnType<Empire['lighthousePrice']> };
    expect(chainMarks(broken as never, () => true)).toEqual([]);
  });
  test("the ink: the far one's ring is half as heavy as the next one's and has no wash; the Great one's tower is larger than the map's 30", () => {
    expect(CHART.line.far).toBeLessThanOrEqual(CHART.line.next / 2);
    expect(ringSvg('next')).toContain('lc-chain-wash');
    expect(ringSvg('far')).not.toContain('lc-chain-wash');
    expect(ringPath(19)).toMatch(/^M-?\d/);
    expect(CHART.great.h).toBeGreaterThan(30 * 1.5);
    expect(greatSvg(false)).not.toContain('lc-chain-halo');
    expect(greatSvg(true)).toContain('lc-chain-halo');
    expect(SWORDS).toContain('<svg');
  });
});
