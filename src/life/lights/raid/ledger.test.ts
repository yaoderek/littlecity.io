import { describe, expect, test } from 'vitest';
import { RaidLedger, reportOf } from './ledger';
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
