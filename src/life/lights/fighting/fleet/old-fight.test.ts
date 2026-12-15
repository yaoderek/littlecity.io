// Old saves from the old fight (order 06d deleted its folder): a save taken mid-expedition (sailing, in
// the sea fight, or in the landing with the squads ashore) loads with her ships at home, whole, the squads aboard
// again and the fight forgotten, and never throws; a save in which the old fight beat the Red Sails keeps them
// beaten and their fort lit. The saves are written from the old fight's fields as the rules kept them before 06d.

import '@/life/lights/towns/grow';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createEmpire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { generateEmpireWorld } from '@/world/big/empire-world';
import longship from '../foes/longship/longship.rules';
import redFort, { NATION } from '../../lighthouses/red-fort/red-fort.rules';
import oldFight from './old-fight.rules';

afterAll(() => setMapSize(48));

const cog = (id: number) => ({ id, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null, inFleet: true });
const squad = (id: number, ship: number, state: string) => ({ id, barracks: 'b', town: 'landing', state, ship, startedAt: 0 });

/** A chapter 6 save with three cogs sent and two squads, taken in `phase` of the old fight's expedition. */
function midFight(phase: 'sailing' | 'battle' | 'landing'): Record<string, unknown> {
  const base = createEmpire(1, null, 0, []).snapshot() as Record<string, unknown>;
  const ashore = phase === 'landing' ? 'ashore' : 'aboard';
  return JSON.parse(
    JSON.stringify({
      ...base,
      chapter: 6,
      gold: 800,
      ships: [cog(1), cog(2), cog(3)],
      nextShip: 4,
      squads: [squad(1, 2, ashore), squad(2, 3, ashore)],
      nextSquad: 3,
      flagship: 1,
      nations: { [NATION]: { noticed: true, nextAt: 9999, count: 1, under: null, weakUntil: 9999, lost: phase === 'landing' ? 3 : 0, rebuiltAt: 0, beaten: false } },
      forts: [{ id: NATION, x: 200, z: 60 }],
      expedition: { nation: NATION, ships: [1, 2, 3], squads: [1, 2], phase },
    }),
  ) as Record<string, unknown>;
}

describe('old saves from the old fight', () => {
  test.each(['sailing', 'battle', 'landing'] as const)('taken mid-expedition (%s): her ships at home and whole, the squads aboard, the fight forgotten', (phase) => {
    const e = createEmpire(1, midFight(phase), 1000, [oldFight]);
    expect(e.expedition()).toBeNull();
    expect(e.ships().map((s) => [s.id, s.state])).toEqual([
      [1, 'idle'],
      [2, 'idle'],
      [3, 'idle'],
    ]);
    expect(e.squads().map((q) => [q.id, q.state, q.ship])).toEqual([
      [1, 'aboard', 2],
      [2, 'aboard', 3],
    ]);
    expect(e.flagship).toBe(1);
    // Not beaten, nothing lost; free to be ordered again.
    expect(e.nations().find((n) => n.id === NATION)?.beaten).toBe(false);
    expect(e.setFleet(2, true)).toBe(true);
    expect(e.board(1, 1)).toBe(true);
    // Saved and loaded again: still forgotten.
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 2000, [oldFight]);
    expect(back.expedition()).toBeNull();
  });

  test('never throws on a broken expedition, and a save with none is untouched', () => {
    for (const ex of [{ nation: NATION, ships: 'x', squads: null, phase: 'landing' }, { phase: 'nowhere' }, 7, null]) {
      expect(() => createEmpire(1, { ...midFight('sailing'), expedition: ex }, 1000, [oldFight]).expedition()).not.toThrow();
    }
    const none = { ...midFight('sailing'), expedition: null };
    const a = createEmpire(1, structuredClone(none), 1000, []).snapshot() as Record<string, unknown>;
    const b = createEmpire(1, structuredClone(none), 1000, [oldFight]).snapshot() as Record<string, unknown>;
    delete a.content;
    delete b.content;
    expect(b).toEqual(a);
  });

  test('the Red Sails beaten by the old fight stay beaten, their fort lit, with the old fight gone', () => {
    const { plan } = generateEmpireWorld(7);
    const saved = JSON.parse(readFileSync(new URL('../../../../empire/lights/lighthouses/fixtures/save-red-sails-beaten.json', import.meta.url), 'utf8')) as Record<string, unknown>;
    const e = createEmpire(7, saved, 1000, [longship, oldFight, redFort]);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses);
    e.setNations(plan.nations.map((n) => ({ id: n.id, x: n.x, z: n.z })));
    const fort = plan.nations.find((n) => n.id === NATION);
    if (fort) contentOf(e, redFort)!.settle(fort);
    for (let t = 1; t <= 4; t++) e.tick(1000 + t * 250, t * 0.25);
    expect(e.expedition()).toBeNull();
    expect(e.nations().find((n) => n.id === NATION)?.beaten).toBe(true);
    expect(contentOf(e, redFort)!.beaten()).toBe(true);
    expect(contentOf(e, redFort)!.afloat()).toBe(0);
    expect(e.lighthouses().find((l) => l.id === 'fort:red-sails')?.state).toBe('lit');
  });
});
