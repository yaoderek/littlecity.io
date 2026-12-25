// Wreckage (Slice 02, item 3): what goes down floats a minute; her ship sailing through it takes its gold and
// blocks into her store at once.

import { PAY } from '@/empire/lights/sea/pay';
import { describe, expect, test } from 'vitest';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { gunSea, HER } from '../guns/sea';
import wreckage, { WRECK } from './wreckage.rules';

const store = (e: { snapshot(): unknown }): { gold: number; blocks: number } => {
  const s = e.snapshot() as { gold: number; blocksIn: number };
  return { gold: s.gold, blocks: s.blocksIn };
};

describe('wreckage', () => {
  test('sailing through wreckage adds its gold and blocks to her store at once', () => {
    const sea = gunSea({ more: [wreckage] });
    sea.run(0.2);
    const w = contentOf(sea.e, wreckage)!;
    w.leave(HER.x + 10, HER.z, 'gun');
    sea.run(1);
    expect(w.afloat.length).toBe(1);
    const before = store(sea.e);
    // She sails through it.
    sea.her.x = HER.x + 10 - WRECK.pick + 0.5;
    sea.run(0.1);
    expect(w.afloat).toEqual([]);
    expect(w.taken.map((t) => t.wreck.from)).toEqual(['gun']);
    const after = store(sea.e);
    expect(after.gold - before.gold).toBe(PAY.gun.gold[0]);
    expect(after.blocks - before.blocks).toBe(PAY.gun.blocks);
  });

  test('left alone it goes under after a minute and pays nothing', () => {
    const sea = gunSea({ more: [wreckage] });
    sea.run(0.2);
    const w = contentOf(sea.e, wreckage)!;
    w.leave(HER.x + 20, HER.z, 'foe');
    const before = store(sea.e);
    sea.run(WRECK.floats + 0.5);
    expect(w.afloat).toEqual([]);
    expect(w.taken).toEqual([]);
    expect(store(sea.e)).toEqual(before);
  });

  test("a foe's ship gone down after a hit leaves wreckage where it sank; one that sails off unhurt leaves none", () => {
    const ships = [
      { id: 'raider-1', x: HER.x + 12, z: HER.z, taken: 0, hits: 3 },
      { id: 'raider-2', x: HER.x - 12, z: HER.z, taken: 0, hits: 3 },
    ];
    const foe = defineRules({
      name: 'raiders-test',
      read: () => ({}),
      install({ ctx }) {
        ctx.claimFoes('raiders-test', () => ships.map((f) => ({ ...f, afloat: true, heading: 0 })), () => {});
        return {};
      },
    });
    const sea = gunSea({ more: [wreckage, foe] });
    sea.run(0.5);
    ships[0]!.taken = 1;
    sea.run(0.5);
    ships.splice(0, 2);
    sea.run(0.2);
    const w = contentOf(sea.e, wreckage)!;
    expect(w.afloat.map((x) => [x.from, x.x, x.z])).toEqual([['foe', HER.x + 12, HER.z]]);
  });
});
