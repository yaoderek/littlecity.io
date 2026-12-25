// What would hurt unseen: a save that opens on a broken monument, or a mending that touches what is hers or a fight's.
import { expect, it } from 'vitest';
import { key, type CellKey } from '@/core/grid';
import type { Block, World } from '@/core/world';
import { createMischiefEngine } from '@/life/mischief/engine';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { town } from '@/empire/lights/testing';
import { SLOTS, slotOf } from '@/world/big/chart';
import monuments, { MONUMENT } from './monuments.rules';

it('a broken monument is saved standing, and only its own blocks are mended, three minutes later', () => {
  const at = slotOf('great-lighthouse')!, base = town(() => {});
  const block = (seq: number, ruin = 0): Block => ({ kind: 'house', color: 0, rot: 0, seq, ...(ruin ? { ruin } : {}) });
  const its = key(at.x + 15, 9, at.z), fights = key(at.x + 16, 9, at.z), hers = key(at.x + 17, 9, at.z), far = key(SLOTS[0]!.x === at.x ? 40 : 60, 3, 40);
  const world = (r: Partial<Record<'its' | 'fights' | 'hers' | 'far', number>>): World => ({ ...base.world, nextSeq: 90, blocks: new Map<CellKey, Block>([[its, block(3, r.its)], [fights, block(4, r.fights)], [hers, block(80, r.hers)], [far, block(5, r.far)]]) });
  const e = createEmpire(1, { ...(createEmpire(1, null, 0, [monuments]).snapshot() as object), baseSeq: 50 }, 0, [monuments]), m = contentOf(e, monuments)!;
  const see = (w: World): World => (e.see(w, { ...base.shape, world: w }, base.dressing, null), w);
  see(world({ fights: 2 }));
  m.hit(at.x, at.z, 20);
  const broken = see(world({ its: 3, fights: 3, hers: 3, far: 3 })), stood = m.stood(broken);
  expect([its, fights, hers, far].map((c) => stood.blocks.get(c)!.ruin ?? 0)).toEqual([0, 2, 3, 3]);
  expect(broken.blocks.get(its)!.ruin).toBe(3);
  expect(m.broken()).toEqual([]);
  e.tick(0, 0);
  for (let t = 1; t <= MONUMENT.after + 1; t++) e.tick(t * 1000, t);
  expect(new Map(m.broken())).toEqual(new Map([[its, 0], [fights, 2]]));
  see(world({ fights: 2, hers: 3, far: 3 }));
  m.broken();
  expect(m.down).toEqual([]);
});

it('the world puts its own up again where the player has no light: never as a mend of the player\'s', () => {
  const t = town((b) => void b.block('house', 30, 4, 30)), cell = [...t.world.blocks.keys()][0]!;
  const world: World = { ...t.world, blocks: new Map([...t.world.blocks].map(([c, b]) => [c, { ...b, ruin: 7 }])) };
  const e = createMischiefEngine(1);
  e.sync({ ...t.shape, world });
  expect(e.stand(cell, 0)).toBe(true);
  expect(e.takeEdits()).toEqual([{ type: 'setRuin', cell, ruin: 0 }]);
});
