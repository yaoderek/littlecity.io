// A save from before Home 30 (./old-works.ts): its market post and great works are pieces, where they stood, and hers.
import { expect, test } from 'vitest';
import { key, keyX, keyZ } from '@/core/grid';
import { wholeSize } from '@/core/whole';
import type { World } from '@/core/world';
import { emptyWorld } from '@/world/world';
import { cellsOfKind } from '@/world/standing';
import { setDownOldWorks } from './old-works';

/** Land where z >= 30. */
const ground = (_x: number, z: number): number => (z >= 30 ? 1 : 0);
const site = (x: number, dz = -1) => ({ x: x + 0.5, z: 30, dx: 0, dz });
const saved = (great: object, sites: object, post?: boolean) => ({ v: 1, gold: 5, owned: { stall: 2 }, bought: { x: 1, specials: { stall: 2 } }, content: { '@realm': { settled: [], from: {}, robbed: {}, great, sites }, '@works': { levels: {}, ...(post ? { post } : {}) }, other: 1 } });
type Rec = ReturnType<typeof saved> & { owned: Record<string, number>; bought: { specials: Record<string, number> } };
const post = (): number => key(20, 1, 32);

test('what stood stands, whole, on its own water; half paid for is finished; both are hers and bought', () => {
  const w = emptyWorld(4);
  const r = setDownOldWorks(w, saved({ dock: 4, market: 1, fort: 0 }, { dock: site(10), market: site(30) }, true), ground, post);
  expect(cellsOfKind(r.world, 'drydock')).toHaveLength(wholeSize('drydock'));
  expect(cellsOfKind(r.world, 'greatmarket')).toHaveLength(wholeSize('greatmarket'));
  expect(cellsOfKind(r.world, 'seafort')).toHaveLength(0);
  expect(cellsOfKind(r.world, 'marketpost')).toHaveLength(2);
  for (const c of cellsOfKind(r.world, 'drydock')) expect([keyZ(c) < 30, Math.abs(keyX(c) - 10) <= 2]).toEqual([true, true]);
  const e = r.empire as Rec;
  expect(e.owned).toEqual({ stall: 2, marketpost: 1, greatmarket: 1, drydock: 1 });
  expect(e.bought.specials).toEqual(e.owned);
  expect(e.gold).toBe(5);
  expect(e.content).toEqual({ '@realm': { settled: [], from: {}, traded: false }, '@works': { levels: {} }, other: 1 });
  // Read again, nothing more is given.
  expect(setDownOldWorks(r.world, r.empire, ground, post)).toEqual({ world: r.world, empire: r.empire });
});

test('one with no room, or whose place was lost, waits in her hand; nothing standing is touched', () => {
  const w = emptyWorld(4), at = key(10, 0, 28);
  const built: World = { ...w, blocks: new Map([[at, { kind: 'dock', color: 0, rot: 0, seq: 0 }]]), nextSeq: 1 };
  const r = setDownOldWorks(built, saved({ dock: 4, fort: 2 }, { dock: site(10) }, true), ground, () => null);
  expect(r.world).toBe(built);
  expect((r.empire as Rec).owned).toEqual({ stall: 2, drydock: 1, seafort: 1, marketpost: 1 });
});

test('a save with none of them, or none at all, is as it was', () => {
  const w = emptyWorld(4);
  for (const s of [null, undefined, 3, { v: 1 }, { v: 1, content: { '@works': { levels: {} } } }]) expect(setDownOldWorks(w, s, ground, post)).toEqual({ world: w, empire: s });
});
