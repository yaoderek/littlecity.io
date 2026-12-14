// Sea 06b: the trader's cog takes her berth at the player's pier from the same rule as every hull there.
import { describe, expect, it } from 'vitest';
import { berths, boxGap, hullBox, pierBox, type Pier } from '@/empire/lights/sea/berths';
import { traderBerth } from './trader';

const pier: Pier = { x: 60, z: 96.5, dx: -1, dz: 0, n: 6, w: 1 };

describe("the trader's berth (Sea 06b)", () => {
  it('is the berth the rule gives a trader: alongside, off the pier', () => {
    const lie = traderBerth(pier);
    expect(lie).toEqual(berths(pier, [{ id: 'trader', kind: 'trader' }])[0]);
    expect(lie.at).toBe('berth');
    expect(boxGap(hullBox(lie.x, lie.z, lie.yaw, lie.kind), pierBox(pier))).toBeGreaterThan(0);
  });

  it('passes over a place refused (a ship of hers lying there): the other side', () => {
    const first = traderBerth(pier);
    const lie = traderBerth(pier, (l) => l.side !== first.side);
    expect(lie.at).toBe('berth');
    expect(lie.side).toBe(-first.side);
  });
});
