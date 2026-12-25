// Old saves with the raiders' and defences' slots in (Fighting 07a): a save made before them, with a raid under
// way or one due and held, loads with every raider installed and means the same: the same raid, the same gold
// taken, the same next raid; and a save made with them loads again to the same raid of the same kind.

import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire } from '@/empire/lights-api';
import type { ContentRules } from '@/empire/lights/shared/content';
import { contentOf } from '@/empire/lights/shared/content';
import { RAID } from '@/empire/lights/fighting/tuning';
import { orchardTown, play, town, TOWNS } from '@/empire/lights/testing';
import { allDefences } from '../defences/index';
import { allRaiders } from './index';
import { raiding, untilRaid, type At } from './testing';

const ALL: readonly ContentRules[] = [...allRaiders(), ...allDefences()];

/** A save loaded with `content`, shown its town and played `seconds`, touched: what the rules hold, the content's bags aside. */
function loaded(snap: Record<string, unknown>, content: readonly ContentRules[], t: At, seconds: number): { e: Empire; s: Record<string, unknown> } {
  const e = createEmpire(1, structuredClone(snap), t.now, content);
  e.setTowns(TOWNS);
  e.setLighthouses([]);
  const w = town(orchardTown);
  e.see(w.world, w.shape, w.dressing, null);
  let at = t;
  for (let i = 0; i < seconds; i += 5) {
    e.touched(at.play);
    at = play(e, 5, at);
  }
  const s = structuredClone(e.snapshot()) as Record<string, unknown>;
  delete s.content;
  return { e, s };
}

describe('old saves', () => {
  test('a raid under way, saved before the slots: loads with them and means the same', () => {
    const { e, t } = raiding([]);
    const at = untilRaid(e, t);
    const id = e.raiding!;
    expect(id).not.toBeNull();
    const snap = e.snapshot() as Record<string, unknown>;
    const bare = loaded(snap, [], at, 30);
    const now = loaded(snap, ALL, at, 30);
    expect(now.s).toEqual(bare.s);
    expect(now.e.raiding).toBe(bare.e.raiding);
    // No kind is written into it: it is the raid it was.
    for (const r of allRaiders()) expect(contentOf(now.e, r)!.of(id)).toBe(false);
  });

  test('a raid due and held, saved before the slots: loads with them and the next raid comes as it would have', () => {
    const { e, t } = raiding([]);
    let at = t;
    for (let i = 0; i < 1440 && (e.raidDue === null || e.raidDue > 20); i++) {
      e.touched(at.play);
      at = play(e, 5, at);
    }
    e.holdRaids('test', true);
    at = play(e, 40, at);
    expect(e.raiding).toBeNull();
    const snap = e.snapshot() as Record<string, unknown>;
    const bare = loaded(snap, [], at, 120);
    const now = loaded(snap, ALL, at, 120);
    expect(now.e.raiding).not.toBeNull();
    expect(now.e.raiding).toBe(bare.e.raiding);
    expect(now.s).toEqual(bare.s);
  });

  test('a save made with the slots in, a gold thieves raid under way: loads again to the same raid of the same kind', () => {
    const { e, t } = raiding(ALL);
    const thieves = allRaiders().find((r) => r.name === 'gold-thieves')!;
    contentOf(e, thieves)!.next();
    const at = untilRaid(e, t);
    const id = e.raiding!;
    const snap = e.snapshot() as Record<string, unknown>;
    const again = createEmpire(1, structuredClone(snap), at.now, ALL);
    expect(again.raiding).toBe(id);
    expect(contentOf(again, thieves)!.of(id)).toBe(true);
    const before = again.gold;
    again.raidOver(id, { repelled: false, burnt: 0, stolen: true });
    // Once, and never more than the largest share a raid may take.
    expect(before - again.gold).toBeGreaterThan(0);
    expect(before - again.gold).toBeLessThanOrEqual(Math.ceil(before * RAID.theft.siege));
  });
});
