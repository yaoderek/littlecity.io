// Wreckage (Slice 02, item 3): what goes down floats a minute; her ship sailing through it takes its gold and
// blocks into her store at once.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { describe, expect, test } from 'vitest';
import { blowFoe } from '@/empire/lights/fighting/foes';
import { contentOf, defineRules } from '@/empire/lights/shared/content';
import { gunSea, HER } from '../guns/sea';
import wreckage, { WRECK } from './wreckage.rules';
import shop from '../../sea/shop/shop.rules';
import wrecks from '../../sea/wrecks/wrecks.rules';
import ashore, { type Stop } from '../../sea/ashore/ashore.rules';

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

  test("a wonder's gold lies in open water off its walls, and waits for her past a save (Platform 37)", () => {
    const sea = gunSea({ more: [wreckage] }), mid = { x: HER.x + 60, z: HER.z };
    // Its gun stands on the land's edge, a pond a few columns off inside the walls.
    const wet = (x: number, z: number): boolean => Math.hypot(x + 0.5 - mid.x, z + 0.5 - mid.z) > 20 || Math.hypot(x + 0.5 - mid.x + 10, z + 0.5 - mid.z) < 6;
    sea.e.setWater(wet);
    sea.run(0.2);
    const w = contentOf(sea.e, wreckage)!.leave(mid.x - 18, mid.z, 'gun', undefined, { gold: 1000, blocks: 1 }, mid);
    for (let dz = -WRECK.room; dz <= WRECK.room; dz++) for (let dx = -WRECK.room; dx <= WRECK.room; dx++) expect(wet(Math.floor(w.x) + dx, Math.floor(w.z) + dz)).toBe(true);
    expect(Math.hypot(w.x - mid.x, w.z - mid.z)).toBeGreaterThan(20);
    sea.run(WRECK.floats + 1);
    const again = gunSea({ more: [wreckage], saved: { content: { wreckage: (sea.e.snapshot() as { content: Record<string, unknown> }).content.wreckage } } });
    expect(contentOf(again.e, wreckage)!.afloat).toMatchObject([{ gold: 1000, stays: true }]);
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

  test('a whole ship sunk by one great blow leaves its wreckage too (Home 43)', () => {
    let ships = [{ id: 'raider-1', x: HER.x + 12, z: HER.z, taken: 0, hits: 3 }], blow = (): unknown => null;
    const foe = defineRules({
      name: 'raiders-test',
      read: () => ({}),
      install({ ctx }) {
        ctx.claimFoes('raiders-test', () => ships.map((f) => ({ ...f, afloat: true, heading: 0 })), (id) => {
          ships = ships.map((f) => (f.id === id ? { ...f, taken: f.taken + 1 } : f)).filter((f) => f.taken < f.hits);
        });
        blow = () => blowFoe(ctx, 'raider-1', 12);
        return {};
      },
    });
    const sea = gunSea({ more: [wreckage, foe] });
    sea.run(0.5);
    blow();
    sea.run(0.2);
    expect(contentOf(sea.e, wreckage)!.afloat.map((x) => [x.from, x.x, x.z])).toEqual([['foe', HER.x + 12, HER.z]]);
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

describe('what a wreck gives (Sea 50)', () => {
  const FINDS = [
    { id: 'wreck-1', kind: 'wreck' as const, x: HER.x + 20, z: HER.z, landmass: 0 },
    { id: 'wreck-2', kind: 'wreck' as const, x: HER.x + 60, z: HER.z, landmass: 0 },
  ];
  const more = [wreckage, shop, wrecks];
  type Sea = ReturnType<typeof gunSea>;
  const by = (sea: Sea, x: number): void => {
    sea.her.x = x;
    sea.run(2.5);
  };

  test('the first gives the net, put on her with E; the next never what she has; emptied stays emptied, and nothing found is lost by a save', () => {
    const sea = gunSea({ more });
    sea.e.setFinds(FINDS);
    sea.run(1);
    const w = contentOf(sea.e, wrecks)!, sh = contentOf(sea.e, shop)!, gold = store(sea.e).gold;
    expect(w.standing.length).toBe(2);
    by(sea, HER.x + 17);
    expect(w.asking?.thing).toEqual({ kind: 'gear', id: 'net', n: 1 });
    // (Hers as it comes up: a page closed now loses nothing.)
    expect(sh.stock('net')).toBe(1);
    expect(w.put()).toBe(true);
    expect(sh.on('first')).toEqual(['net']);
    by(sea, HER.x + 57);
    const second = w.raised[w.raised.length - 1]!;
    expect(second.thing).toEqual({ kind: 'gear', id: 'copper', n: 1 });
    // (Her one slot has the net: it is kept in the store, and is open in the Shop.)
    expect(second.how).toBe('full');
    expect([sh.stock('copper'), sh.open('copper')]).toEqual([1, true]);
    expect(store(sea.e).gold).toBe(gold);

    const again = gunSea({ more, saved: JSON.parse(JSON.stringify(sea.e.snapshot())) as Record<string, unknown> });
    again.e.setFinds(FINDS);
    by(again, HER.x + 17);
    expect(contentOf(again.e, wrecks)!.standing).toEqual([]);
    expect(contentOf(again.e, wrecks)!.raised).toEqual([]);
    expect(contentOf(again.e, shop)!.stock('copper')).toBe(1);
  });
});

describe('what stands on the ordinary islands (Sea 51)', () => {
  const ISLES = (['cay', 'pasture', 'burnt', 'heath', 'ruin', 'wood'] as const).map((kind, i) => ({ kind, x: HER.x + 120 * (i + 1), z: HER.z, stop: { x: HER.x + 120 * (i + 1), z: HER.z + 6 } }));
  const more = [wreckage, shop, wrecks, ashore];
  const open = (saved?: Record<string, unknown>) => {
    const sea = gunSea({ more, ...(saved ? { saved } : {}) });
    contentOf(sea.e, ashore)!.begin(ISLES, HER, () => 0);
    return sea;
  };
  const to = (sea: ReturnType<typeof open>, q: Stop): void => {
    [sea.her.x, sea.her.z] = [q.x, q.z + 8];
    sea.run(1);
  };

  test('each gives once, the chest its gold at one press; a save keeps what was given; the same islands always hold the same', () => {
    const sea = open(), a = contentOf(sea.e, ashore)!;
    expect(a.stops.length).toBe(ISLES.length);
    let gold = 0;
    for (const q of a.stops) {
      to(sea, q);
      const before = store(sea.e).gold, asks = a.at?.id === q.id;
      expect(a.visit()).toBe(asks);
      expect(a.visit()).toBe(false);
      const got = store(sea.e).gold - before;
      expect(got > 0).toBe(q.what === 'chest');
      gold += got;
    }
    expect(gold).toBe(a.stops.filter((q) => q.what === 'chest').reduce((n, q) => n + at(PAY.ashore, stageOf(sea.e.snapshot() as unknown as Parameters<typeof stageOf>[0], q.x, q.z)), 0));
    const again = open(JSON.parse(JSON.stringify(sea.e.snapshot())) as Record<string, unknown>), b = contentOf(again.e, ashore)!;
    expect(b.stops).toEqual(a.stops);
    for (const q of b.stops) {
      to(again, q);
      expect(b.at).toBeNull();
    }
  });
});
