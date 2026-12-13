// The Red Sails as a kind of raider: their assault is theirs (sized and timed as before), they are never drawn
// for a common raid, a plan of theirs is red longships of four, and asked for as a raid (a scene) they come
// three longships strong and, beaten off, weaken their fort as their assault does.

import { describe, expect, test } from 'vitest';
import { createEmpire, type Empire, type EmpireEvents } from '@/empire/lights-api';
import type { ContentRules } from '@/empire/lights/shared/content';
import { contentOf } from '@/empire/lights/shared/content';
import { planRaid } from '@/empire/lights/fighting/raid-plan';
import { play, town, TOWNS } from '@/empire/lights/testing';
import { ASSAULT } from '@/empire/lights/tuning';
import torchmen from '../torchmen/torchmen.rules';
import { raiding, raidsOf, untilRaid } from '../testing';
import lines from './red-sails.lines';
import redSails from './red-sails.rules';

function assaults(content: readonly ContentRules[]): { e: Empire; got: EmpireEvents['assault'][] } {
  const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
  const e = createEmpire(1, { ...base, chapter: 6, gold: 1000, baseSeq: 1 }, 0, content);
  e.setNations([{ id: 'red-sails', x: 200, z: 60 }]);
  e.setTowns(TOWNS);
  const w = town((b) => b.house(6, 6, { w: 4, d: 2 }));
  e.see(w.world, w.shape, w.dressing, null);
  const got: EmpireEvents['assault'][] = [];
  e.on('assault', (p) => got.push(p));
  e.notice('red-sails');
  let t = { play: 0, now: 0 };
  for (let i = 0; i < ASSAULT.first + 10; i += 5) {
    e.touched(t.play);
    t = play(e, 5, t);
  }
  return { e, got };
}

describe('the Red Sails', () => {
  test('their assault is theirs, at the same time and size as without them; a horn, not a bell', () => {
    const bare = assaults([]);
    const mine = assaults([torchmen, redSails]);
    expect(mine.got.length).toBe(1);
    expect(mine.got).toEqual(bare.got);
    expect(contentOf(mine.e, redSails)!.of(mine.got[0]!.id)).toBe(true);
    expect(contentOf(mine.e, torchmen)!.of(mine.got[0]!.id)).toBe(false);
    expect(redSails.kind.call).toBe('horn');
  });

  test('never drawn for a common raid', () => {
    const { e, raids } = raidsOf([torchmen, redSails], 4);
    expect(raids.length).toBe(4);
    for (const r of raids) expect(contentOf(e, redSails)!.of(r.id)).toBe(false);
  });

  test('a plan of theirs: 3 to 5 red longships of four men, three hits sink one', () => {
    for (const ships of [3, 4, 5]) {
      const plan = planRaid({ seed: 3, id: 1, first: false, raiders: ships * 4, ships, beach: { x: 0, z: 0 }, buildings: [{ id: 'h', kind: 'house', x: 4, z: 0, squares: 4 }], treasury: null, kind: redSails.kind.shape });
      expect(plan.ships.length).toBe(ships);
      for (let k = 0; k < ships; k++) expect(plan.raiders.filter((r) => r.ship === k).length).toBe(4);
      expect(plan.hull).toBe(3);
    }
  });

  test('asked for as a raid: three longships of four; beaten off, their fort is weakened as by their assault', () => {
    const { e, t, raids } = raiding([torchmen, redSails]);
    e.setNations([{ id: 'red-sails', x: 200, z: 60 }]);
    e.notice('red-sails');
    contentOf(e, redSails)!.next();
    untilRaid(e, t);
    expect(raids.at(-1)).toMatchObject({ ships: 3, raiders: 12 });
    expect(contentOf(e, redSails)!.of(e.raiding!)).toBe(true);
    e.raidOver(e.raiding!, { repelled: true, burnt: 0, stolen: false });
    expect(e.nations()[0]!.weakenedFor).toBeGreaterThan(ASSAULT.weakenFor - 5);
  });

  test('the line names the ships and the shore', () => {
    expect(lines.byLang.en['red-sails.coming']).toContain('{n}');
    expect(lines.byLang.en['red-sails.coming']).toContain('{piece}');
  });
});

test('asked for as the very first raid, it is not the gentle first one', () => {
  const { e, t, raids } = raiding([torchmen, redSails]);
  contentOf(e, redSails)!.next();
  untilRaid(e, t);
  expect(raids[0]).toMatchObject({ ships: 3, raiders: 12, first: false });
});
