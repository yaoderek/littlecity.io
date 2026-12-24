// The one line at the top while her town is attacked, and how it ended (Fighting 30).
import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import lines from '@/life/lights/fighting/town-attack/town-attack.lines';
import { sayEnd, sayNow } from './attack-alert';
import { payFor } from './mending-ui';

addLines(lines.byLang);
const ship = (kind: string, mode: string) => ({ kind, mode }) as never;

describe('word of an attack', () => {
  test('seen, then under way; a siege’s great ship has a line of its own', () => {
    const said = new Set<string>();
    for (const kind of ['shelling', 'night', 'siege'] as const) {
      said.add(sayNow({ kind, fired: false, ships: [ship('brig', 'waits')] }));
      said.add(sayNow({ kind, fired: true, ships: [ship('brig', 'comes')] }));
    }
    said.add(sayNow({ kind: 'siege', fired: true, ships: [ship('brig', 'sunk'), ship('great', 'comes')] }));
    expect(said.size).toBe(7);
  });
  test('how it ended: beaten with nothing broken, beaten, or over, with how many are to mend', () => {
    const b = [{}, {}] as never;
    const said = [sayEnd({ over: 'beaten', broken: [] }), sayEnd({ over: 'beaten', broken: b }), sayEnd({ over: 'over', broken: b })];
    expect(new Set(said).size).toBe(3);
    expect(said[1]).toContain('2');
    expect(said[2]).toContain('2');
  });
});

test('one building is mended for Blocks while she has them, else for gold', () => {
  const p = { blocks: 2, gold: 20 };
  expect(payFor(p, { blocks: 2, gold: 0 })).toEqual({ price: { blocks: 2, gold: 0 }, short: false });
  expect(payFor(p, { blocks: 1, gold: 20 })).toEqual({ price: { blocks: 0, gold: 20 }, short: false });
  expect(payFor(p, { blocks: 1, gold: 19 })).toEqual({ price: { blocks: 0, gold: 20 }, short: true });
});
