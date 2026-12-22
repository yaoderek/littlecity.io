// The lights on the map (./chart.ts): which are shown and how, the line of light that joins the lit ones, and the ink.
import { describe, expect, test } from 'vitest';
import type { Lighthouse } from '@/empire/lights-api';
import { addLines } from '@/i18n';
import { stepOf } from '@/empire/lights/lighthouses/goals';
import lines from './chain.lines';
import { CHART, lampSvg, lightLines, lightMarks, linePath, ringPath, ringSvg } from './chart';

addLines(lines.byLang);

const light = (n: number, id: string, state: Lighthouse['state'] = 'dead', kind: Lighthouse['kind'] = 'rock'): Lighthouse => ({ n, id, x: n * 10, z: n * 7, kind, off: { x: 0, z: 0 }, state, step: stepOf({ n, kind }) });
/** A chart: the near three, an old light, the mole, the fort, two wonders, the Great one; those of `lit` lit. */
const sea = (lit: readonly number[], goal: string | null) => {
  const ls = [light(1, 'beacon'), light(2, 'beacon-2'), light(3, 'beacon-3'), light(4, 'beacon-4'), light(5, 'beacon-5'), light(6, 'fort:red-sails', 'dead', 'fort'), light(11, 'great', 'dead', 'great'), light(12, 'wonder-world-tree', 'dead', 'wonder'), light(14, 'wonder-cathedral', 'dead', 'wonder')].map((l) => (lit.includes(l.n) ? { ...l, state: 'lit' as const } : l));
  return { lighthouses: () => ls, nextLighthouse: () => ls.find((l) => l.id === goal) ?? null, lightsLit: () => ({ lit: lit.filter((n) => n > 11).length, need: 2, awake: false }) };
};

describe('the lights on the map', () => {
  test('the goal is ringed, known or not; the lit ones and the known dark ones are shown; the lights that are no goal are not', () => {
    const marks = lightMarks(sea([1], 'beacon-4'), (id) => id === 'beacon-3' || id === 'beacon-2' || id === 'beacon-5');
    expect(marks.map((m) => [m.id, m.lit, m.goal, m.name])).toEqual([
      ['beacon', true, false, 'Firstlight'],
      ['beacon-3', false, false, 'The Fallen Tower'],
      ['beacon-4', false, true, "Wreckers' Rock"],
    ]);
  });
  test('an old save\'s lit light is still shown; the Great one from the first wonder lit', () => {
    const ids = (lit: readonly number[]) => lightMarks(sea(lit, null), () => false).map((m) => m.id);
    expect(ids([1, 2])).toEqual(['beacon', 'beacon-2']);
    expect(ids([1, 12])).toEqual(['beacon', 'great', 'wonder-world-tree']);
  });
  test('a broken empire gives none and never throws', () => {
    expect(lightMarks({ nextLighthouse: () => null, lightsLit: () => ({ lit: 0, need: 0, awake: false }), lighthouses: () => { throw new Error('none'); } }, () => true)).toEqual([]);
  });
});

describe('the line of light', () => {
  const at = (x: number, z: number, lit = true) => ({ x, z, lit });
  test('joins every lit light to the nearest already joined, from home out; dark ones never', () => {
    expect(lightLines({ x: 0, z: 0 }, [at(30, 0), at(10, 0), at(12, 0, false), at(30, 5)])).toEqual([
      { from: { x: 0, z: 0 }, to: at(10, 0) },
      { from: at(10, 0), to: at(30, 0) },
      { from: at(30, 0), to: at(30, 5) },
    ]);
    expect(lightLines({ x: 0, z: 0 }, [at(5, 5, false)])).toEqual([]);
    expect(lightLines(null, [at(5, 5)])).toEqual([]);
    expect(lightLines(null, [at(5, 5), at(9, 5)])).toHaveLength(1);
  });
  test('is drawn lamp to lamp', () => {
    expect(linePath([0, 100], [100, 100], 20)).toBe('M0.0 80.0Q50.0 70.0 100.0 80.0');
  });
});

describe('the ink', () => {
  test('a lit lamp glows, a dark one does not; the Great one wears a ray for each wonder it needs, larger', () => {
    const none = { lit: 0, need: 6 };
    expect(lampSvg({ lit: true, great: false }, none)).toContain('fill="url(#lc-chain-glow)"');
    expect(lampSvg({ lit: false, great: false }, none)).not.toContain('fill="url(#lc-chain-glow)"');
    const great = lampSvg({ lit: false, great: true }, { lit: 2, need: 6 });
    expect(great.match(/rotate\(/g)).toHaveLength(6);
    expect(great.match(/fill="#ffcf4a"/g)).toHaveLength(2);
    expect(CHART.great).toBeGreaterThan(1.4);
    expect(ringPath(19)).toMatch(/^M-?\d/);
    expect(ringSvg()).toContain('lc-chain-ring');
  });
});
