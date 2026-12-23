import { expect, it } from 'vitest';
import type { FoeClaim } from '@/empire/lights/fighting/foes';
import { hullGap } from '@/empire/voyage/sailing';
import { boxOfFoe } from '../duel/duel.rules';
import { harpoonSea, SEA, type SeaOptions } from './harpooners.sea';
import { HERS } from './her-harpoon.rules';

/** Enemy hulls lying about, which a rope can draw (`moved`), and what they take. */
const sea = (foes: { id: string; x: number; z: number; fixed?: boolean; hits?: number; beam?: number }[], o: SeaOptions = {}) => {
  const s = harpoonSea({ prep: null, bag: { harpoon: true, met: 1 }, ...o });
  const list = foes.map((f): FoeClaim & { fixed?: boolean } => ({ id: f.id, x: SEA.x + f.x, z: SEA.z + f.z, hits: f.hits ?? 20, taken: 0, afloat: true, heading: 90, long: 4, beam: f.beam ?? 1.4, ...(f.fixed ? { fixed: true } : {}) }));
  s.ctx().claimFoes('dummy', () => list.filter((f) => f.taken < f.hits && !f.fixed), (id) => void list.find((f) => f.id === id)!.taken++, { moved: (id, x, z, heading) => void Object.assign(list.find((f) => f.id === id)!, { x, z, heading }) });
  s.ctx().claimFoes('fort', () => list.filter((f) => f.taken < f.hits && f.fixed), (id) => void list.find((f) => f.id === id)!.taken++);
  s.run(0.2);
  return { s, list };
};

it('hauls an enemy in and boards it: a great blow and gold, never hull in hull', () => {
  const { s, list } = sea([{ id: 'dummy-1', x: 0, z: -12 }]);
  const gold = s.e.gold;
  expect(s.own.can).toBe(true);
  expect(s.own.throwAt(list[0]!)).toBe(true);
  s.run(1);
  expect(s.own.rope?.foe).toBe('dummy-1');
  s.run(12, undefined, () => !s.own.rope);
  expect(s.own.told.map((t) => t.what)).toEqual(['throw', 'bite', 'over', 'aboard']);
  expect(list[0]!.taken).toBeGreaterThanOrEqual(1 + HERS.blow * 20);
  expect(s.e.gold).toBeGreaterThan(gold);
  expect(hullGap(boxOfFoe(list[0] as never), { x: s.boat.x, z: s.boat.z, heading: s.boat.heading, long: 4, beam: 1.4 })).toBeGreaterThan(0);
  expect(s.deep.hulls).toBe(0);
  expect(s.own.can).toBe(false);
  s.run(HERS.load + 0.2);
  expect(s.own.can).toBe(true);
});
it('hauled against another, both are stove in; against the land, it runs aground', () => {
  const { s, list } = sea([{ id: 'dummy-1', x: 0, z: -14 }, { id: 'dummy-2', x: 2.75, z: -8 }]);
  s.own.throwAt(list[0]!);
  s.run(10, undefined, () => s.own.told.some((t) => t.what === 'crash'));
  expect(list.map((f) => f.taken)).toEqual([1 + HERS.crash, HERS.crash]);
  const b = sea([{ id: 'dummy-1', x: 0, z: -13, beam: 2.6 }], { land: (x, z) => x >= SEA.x + 1 && x < SEA.x + 5 && z >= SEA.z - 11 && z < SEA.z - 8 });
  b.s.own.throwAt(b.list[0]!);
  b.s.run(10, undefined, () => !b.s.own.rope && !b.s.own.bolt);
  expect(b.s.own.told.map((t) => t.what)).toContain('aground');
  expect(b.s.deep).toMatchObject({ hulls: 0, land: 0 });
});
it('what no rope can draw takes its hits', () => {
  const { s, list } = sea([{ id: 'fort-1', x: 0, z: -9, fixed: true }]);
  s.own.throwAt(list[0]!);
  s.run(1);
  expect(s.own.rope).toBeNull();
  expect(list[0]!.taken).toBe(HERS.hits);
});
it('not hers before she has beaten them', () => {
  const s = harpoonSea({ prep: null, bag: {} });
  s.run(0.2);
  expect(s.own.has).toBe(false);
  expect(s.own.throwAt({ x: SEA.x, z: SEA.z - 8 })).toBe(false);
});
