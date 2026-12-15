// The squads' lines (09a): every kind's name and price, the ground's orders and news, in all nine languages.
import { afterEach, describe, expect, test } from 'vitest';
import { addLines, setLanguage, t } from '@/i18n';
import archers from './archers/archers.lines';
import ground from './ground.lines';
import ladders from './ladders/ladders.lines';
import spears from './spears/spears.lines';
import { SQUADS } from './squads';

const ALL = [spears, ladders, archers, ground];
for (const l of ALL) addLines(l.byLang);
afterEach(() => setLanguage('en'));

describe("the squads' lines", () => {
  test('nine languages each; every kind has a lines file', () => {
    for (const l of ALL) expect(Object.keys(l.byLang)).toHaveLength(9);
    expect(SQUADS.map((q) => q.name).sort()).toEqual(['archers', 'ladders', 'spears']);
  });

  test('read through t()', () => {
    expect(t('ladders.price', { name: t('ladders.name'), n: 1200 })).toBe('Ladders · 1,200 gold');
    expect(t('ground.gate')).toBe('The gate is down.');
    expect(t('ground.won')).toBe('The fort is yours.');
    setLanguage('de');
    expect(t('ground.back')).toBe('Sie ziehen sich zu den Booten zurück.');
  });
});
