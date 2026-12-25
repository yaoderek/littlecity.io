// The raid (design section 13b): grown towns raided from the first sight of
// the sail to the last of it, with the app's own wiring and no renderer
// (tests/helpers/turmoil.ts). Waits on the raid's state, never on the clock.

import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { encodeTown } from '@/world/save';
import { setStyle } from '@/core/style';
import { buildScenario } from '@/scenario';
import { findScenario } from '@/scenario/discover';
import { RAID } from '@/style/raid';
import { createTurmoil, type Turmoil } from '../../../tests/helpers/turmoil';
import { FULL } from '../../../tests/helpers/tier';
import { crowdOf } from '../doors/table';
import { raidsOf } from './raids';

// Generous: the gate runs files side by side on a loaded machine (timed out at 200 s with nothing wrong).
const LONG = FULL ? 600_000 : 400_000;

function town(name: string): Turmoil {
  const built = buildScenario(findScenario(name)!);
  const t = createTurmoil({ world: built.world, terrain: built.terrain });
  t.run(3);
  return t;
}

/** Runs until `done` or `most` life seconds, a second at a time. */
function until(t: Turmoil, done: () => boolean, most: number): void {
  for (let s = 0; s < most && !done(); s++) t.run(1);
}

/** Nothing of the raid is left: no raider in the crowd, nobody on its plans, nothing it drew. */
function putAway(t: Turmoil): void {
  const raids = raidsOf(t.stage);
  expect(raids.current).toBeNull();
  const crowd = crowdOf(t.stage)!;
  expect(crowd.people.filter((p) => p.raider && p.mode !== 'gone').map((p) => p.id)).toEqual([]);
  const board = raids.board!;
  expect([...board.plans.values()].filter((p) => p.chain.id === 'raid').length).toBe(0);
  expect(t.mischief.threats.length).toBe(0);
}

describe('the raid', () => {
  // A shorter stay ashore than a raid's own 95 s (the horn sooner): every beat is still gone through, in less
  // time (this file was over five minutes on its own).
  const ashore = RAID.ashore;
  beforeAll(() => {
    setStyle('raid', 'ashore', 50);
    // The raid itself: the harbour town's castle garrison kept in (sally.test.ts has it turn out).
    setStyle('raid', 'sally', 0);
  });
  afterAll(() => {
    setStyle('raid', 'ashore', ashore);
    setStyle('raid', 'sally', 1);
  });

  test('a boats raid: a boat sunk while its crew are ashore, they go home in another; the last sunk, the band is stranded and swims for it', () => {
    const t = town('grown-market');
    const raids = raidsOf(t.stage);
    raids.summon({ at: null, kind: 'boats' });
    const raid = raids.current!;
    until(t, () => raid.beat === 'ashore' && raid.t > 12 && raid.boatState.every((s) => s === 'wait'), 150);
    expect(raid.boatState.every((s) => s === 'wait')).toBe(true);
    const first = raid.boats[0]!;
    raid.hit(first.x, first.z, 0.5, 1, 1.5);
    t.run(1);
    expect(raid.boatState[0]).toBe('sunk');
    expect(raid.stranded, 'other boats still there').toBe(false);
    // Nobody ashore still belongs to the sunk boat: they will go home in another.
    expect(raid.raiders.filter((r) => r.vessel === 1 && (r.where === 'ashore' || r.where === 'wade-in' || r.where === 'jump')).length).toBe(0);
    // Now all the rest.
    raid.boats.forEach((b, i) => {
      if (i > 0) raid.hit(b.x, b.z, 0.5, 1, 1.5);
    });
    t.run(1);
    expect(raid.boatState.every((s) => s === 'sunk')).toBe(true);
    expect(raid.stranded).toBe(true);
    until(t, () => raids.current === null, 300);
    expect(raids.current).toBeNull();
    expect(raid.raiders.every((r) => r.where === 'lost')).toBe(true);
    putAway(t);
  }, LONG);

  test('undo in the middle of a raid ends it at once, and the town is as it was', () => {
    const t = town('grown-harbour');
    const before = encodeTown(t.game.world);
    const raids = raidsOf(t.stage);
    raids.summon({ at: null, kind: 'landing' });
    const raid = raids.current!;
    until(t, () => raid.burnt >= 1, 150);
    expect(t.mischief.active).toBe(true);
    t.mischief.cancel();
    t.run(1);
    putAway(t);
    expect(encodeTown(t.game.world)).toBe(before);
  }, LONG);
});
