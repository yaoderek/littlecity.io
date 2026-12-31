import { describe, expect, test } from 'vitest';
import type { RaidSaid } from '@/empire/lights-api';
import { endLine, outcomeOf, planRaid } from '@/empire/lights/fighting/raid-plan';
import { addLines, LANGS, setLanguage } from '@/i18n';
import { key } from '@/core/grid';
import type { Block } from '@/core/world';
import { packRuin } from '@/world/damage';
import { RaidLedger, reportOf, sayRaidEnd } from './ledger';
import { payForMend, quoteMend } from './pay';
import raidLines from './raid.lines';
import { bandOf, fleetFrom } from './raid.system';

describe('a raid of the rules, reported once', () => {
  test('three ships: told once, when the last is in, and never again', () => {
    const l = new RaidLedger();
    expect(l.begin(7, 3)).toBe(true);
    expect(l.begin(7, 3)).toBe(false);
    expect(l.end(7, 'sunk')).toBeNull();
    expect(l.end(7, 'repelled')).toBeNull();
    expect(l.end(7, 'looted')).toEqual(['sunk', 'repelled', 'looted']);
    // A late ship, a reset cutting it short, a second begin: nothing.
    expect(l.end(7, 'cut')).toBeNull();
    expect(l.begin(7, 1)).toBe(false);
    expect(l.over(7)).toBe(true);
    expect(l.under).toEqual([]);
  });

  test('what the ships say: stolen when one got away with gold; repelled when every ship was sunk or driven off', () => {
    expect(reportOf(['sunk', 'repelled'], 0)).toEqual({ repelled: true, burnt: 0, stolen: false });
    expect(reportOf(['sunk', 'looted'], 2)).toEqual({ repelled: false, burnt: 2, stolen: true });
    expect(reportOf(['cut'], 1.7)).toEqual({ repelled: false, burnt: 1, stolen: false });
  });

  test('the band shared out among the ships, and the fleet side by side out of the mist', () => {
    expect([0, 1, 2].map((k) => bandOf(8, 3, k))).toEqual([3, 3, 2]);
    expect(bandOf(2, 1, 0)).toBe(2);
    const a = fleetFrom({ x: 0, z: 0 }, { x: 10, z: 0 }, 1), b = fleetFrom({ x: 0, z: 0 }, { x: 10, z: 0 }, 2);
    expect(a.x).toBeCloseTo(0);
    expect(b.x).toBeCloseTo(0);
    expect(Math.abs(a.z - b.z)).toBeCloseTo(10);
  });
});

describe('the end line, in words (Fighting 03a)', () => {
  // The raid's lines, added as the game adds them (src/i18n/content.ts finds every *.lines.ts).
  addLines(raidLines.byLang);
  const piece = (k: string) => (k === 'house' ? 'house' : k);

  test('what was saved, then what was lost, then the Mend hint', () => {
    const said: RaidSaid[] = [
      { key: 'raid.beatenOff', vars: { sunk: 1, sea: 3 } },
      { key: 'raid.neverReached', vars: { piece: 'house' } },
      { key: 'raid.lost', vars: { burnt: 1, gold: 12 } },
      { key: 'raid.mendHow', vars: {} },
    ];
    expect(sayRaidEnd(said, piece)).toBe('Beaten off: 1 ship sunk, 3 raiders in the sea. They never reached the house. Burnt: 1 building. Taken: 12 gold. Click the hammer over a ruin to mend it.');
    expect(sayRaidEnd([{ key: 'raid.beatenOff', vars: { sunk: 0, sea: 1 } }, { key: 'raid.nothingLost', vars: {} }], piece)).toBe('Beaten off: 1 raider in the sea. Nothing lost.');
    expect(sayRaidEnd([{ key: 'raid.beatenOff', vars: { sunk: 1, sea: 2, back: 1 } }, { key: 'raid.nothingLost', vars: {} }], piece)).toBe('Beaten off: 1 ship sunk, 2 raiders in the sea, 1 party driven back. Nothing lost.');
    expect(sayRaidEnd([{ key: 'raid.beatenOff', vars: { sunk: 0, sea: 0, back: 2 } }], piece)).toBe('Beaten off: 2 parties driven back.');
    expect(sayRaidEnd([{ key: 'raid.lost', vars: { burnt: 0, gold: 0 } }], piece)).toBe('Nothing lost.');
    expect(sayRaidEnd([], piece)).toBe('');
  });

  test('every line endLine can answer is said, in every language, with no key left showing', () => {
    const o = outcomeOf(planRaid({ seed: 3, id: 2, first: false, raiders: 4, ships: 2, beach: { x: 0, z: 0 }, buildings: [{ id: 'a', kind: 'house', x: 3, z: 0, squares: 4 }, { id: 'b', kind: 'house', x: 6, z: 0, squares: 4 }], treasury: { x: 2, z: 1 } }));
    const all = [...endLine({ ...o, sunk: 1, inSea: 2, back: 1, burnt: [{ id: 'a', kind: 'house', squares: 4 }] }, 9, true), { key: 'raid.neverReached' as const, vars: { piece: 'house' } }];
    expect(new Set(all.map((s) => s.key))).toEqual(new Set(['raid.beatenOff', 'raid.neverReached', 'raid.lost', 'raid.mendHow']));
    try {
      for (const l of LANGS) {
        setLanguage(l);
        const text = sayRaidEnd(all, piece);
        expect(text).not.toMatch(/raid\.|\{/);
        expect(text.length).toBeGreaterThan(10);
      }
    } finally {
      setLanguage('en');
    }
    expect(sayRaidEnd([{ key: 'raid.nothingLost', vars: {} }], piece)).toBe('Nothing lost.');
  });
});

describe('Mend waits while raiders are here (Fighting 03a)', () => {
  addLines(raidLines.byLang);
  const ruin = { ruin: packRuin({ stage: 3, cause: 'fire' }) } as unknown as Block;
  const cells = [key(1, 1, 1), key(2, 1, 1)];
  test('the quote cannot be paid and paying says why, spending nothing', () => {
    let paid = 0;
    const e = { blocks: 99, gold: 999, mendPrice: () => ({ blocks: 1, gold: 10, raid: true as const }), payMend: () => (paid++, true) };
    expect(quoteMend(e, cells, () => ruin)).toMatchObject({ squares: 2, with: null, raid: true });
    expect(payForMend(e, cells, () => ruin)).toBe('Mend once the raiders are gone.');
    expect(paid).toBe(0);
    const calm = { ...e, mendPrice: () => ({ blocks: 1, gold: 10 }) };
    expect(quoteMend(calm, cells, () => ruin)).toMatchObject({ with: 'blocks' });
    expect(payForMend(calm, cells, () => ruin)).toBeNull();
    expect(paid).toBe(1);
  });
});
