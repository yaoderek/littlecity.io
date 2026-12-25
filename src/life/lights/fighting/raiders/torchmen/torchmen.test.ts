// The torchmen, moved into the raiders' slot unchanged: with them installed raids come as they did without any
// raider (the same sizes at the same times), every one of them is theirs, and they take the gold as before.

import { describe, expect, test } from 'vitest';
import { contentOf } from '@/empire/lights/shared/content';
import { raidSize } from '@/empire/lights/fighting/raids';
import { RAID as RAIDS } from '@/empire/lights/fighting/tuning';
import { RAID_SHAPE } from '@/empire/lights/fighting/raid-plan';
import { allRaiders } from '../index';
import { raiding, raidsOf, untilRaid } from '../testing';
import torchmen from './torchmen.rules';

describe('torchmen', () => {
  test('found by file name, today\'s shape and sizes', () => {
    expect(allRaiders().map((r) => r.name)).toContain('torchmen');
    expect(torchmen.kind.shape).toEqual(RAID_SHAPE);
    expect(torchmen.kind.call).toBe('bell');
    for (const people of [8, 40, 96, 200]) for (const first of [true, false]) expect(torchmen.kind.size(people, first)).toEqual(raidSize(people, first));
  });

  test('with them installed, raids set out as without a raider: the same sizes at the same times; every one is theirs', () => {
    const bare = raidsOf([], 4);
    const mine = raidsOf([torchmen], 4);
    expect(mine.raids.length).toBe(4);
    expect(mine.raids).toEqual(bare.raids);
    const api = contentOf(mine.e, torchmen)!;
    expect(mine.raids.every((r) => api.of(r.id))).toBe(true);
    expect(api.of(999)).toBe(false);
  });

  test('the first raid ever is gentle: 15 gold at most', () => {
    const { e, t } = raiding([torchmen], 1000);
    untilRaid(e, t);
    const before = e.gold;
    const loss = e.raidOver(e.raiding!, { repelled: false, burnt: 0, stolen: true })!;
    expect(loss.stolen).toBe(Math.min(RAIDS.firstStealMax, Math.floor(before * RAIDS.theft.small)));
  });
});
