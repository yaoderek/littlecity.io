// The block works, the falling pay and the market post (Home 18, ./works.ts and ./rules.ts).
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { columnIndex, key as cellKey, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import type { ProducerKind } from '@/empire/lights-api';
import { loadContentRules } from '@/empire/lights/shared/content';
import { BLOCK_PRICE, SPECIAL } from '@/empire/lights/shared/tuning';
import { TRIP } from '@/empire/lights/sea/pay';
import { FACTORY, MARKET, RATE } from './tuning';
import { setBuildGate } from '@/world/world';
import { blocksAt, buyPrice, isWork, joinedShare, paidAt, paidWith, priceOf, readWorks, sellPrice, shareOf } from './works';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

describe('the sums', () => {
  test('a yard makes 1, 2, then 4 Blocks a minute, one more on its best ground; a brickworks half as much again', () => {
    expect([1, 2, 3].map((l) => blocksAt('sawpit', l as 1, false))).toEqual([1, 2, 4]);
    expect(blocksAt('quarry', 3, true)).toBe(5);
    expect(blocksAt('brickworks', 1, false)).toBe(1.5);
  });
  test('(Home 47) a kind that is bought pays in full however many, its price climbing in even steps by its own number; one built of Blocks pays a little less each', () => {
    expect([0, 1, 2, 40].map((n) => shareOf('shop', n))).toEqual([1, 0.85, 0.7, 0.05]);
    expect([0, 1, 9].map((n) => shareOf('factory', n) + shareOf('mint', n))).toEqual([2, 2, 2]);
    expect([0, 1, 2, 9].map((n) => priceOf('factory', SPECIAL.factory.price, n))).toEqual([2500, 3000, 3500, 7000]);
    expect([0, 1, 2].map((n) => priceOf('stall', 1, n))).toEqual([1, 11, 21]);
    expect(paidAt(0.2, 0.3)).toBe(0.06);
    expect(paidAt(0.04, 0.02)).toBe(0.01);
    // No older town earns less for it: every share is at least what Home 33 paid, and a joined town's is what it was.
    for (const k of Object.keys(RATE) as ProducerKind[]) for (let n = 0; n < 60; n++) {
      const was = isWork(k) ? 1 : Math.max(0.02, 0.3 ** n);
      expect(shareOf(k, n), `${k} ${n}`).toBeGreaterThanOrEqual(was);
      expect(joinedShare(k, n), `${k} ${n}`).toBeCloseTo(was);
    }
  });
  test('(Home 45) one price each way: no gold comes of trading, and a Factory whose every Block is sold is far under sailing', () => {
    expect(sellPrice(1)).toBeLessThan(buyPrice(1));
    // Never more than the cheapest Block bought without the post, however it is carried about.
    expect(MARKET.sell).toBeLessThan(BLOCK_PRICE.first * BLOCK_PRICE.ease.from);
    expect(sellPrice(FACTORY.level[1])).toBeLessThan(TRIP.gold[2]! / TRIP.minutes[2]!);
  });
  test('a broken bag takes new values; an older empire is told apart', () => {
    expect(readWorks({ level: { 'sawpit@5': 9, 'stall@2': 2, 'quarry@7': 3 }, kept: 'x', sold: -4 }, true, 77)).toEqual({ level: { 'quarry@7': 3 }, kept: null });
    expect(readWorks(undefined, true, 77).kept).toBe(77);
    // Saved again before its town was read: still an older empire.
    expect(readWorks(readWorks(undefined, true, -1), true, -1).kept).toBe(-1);
    expect(readWorks(undefined, false, 77).kept).toBeNull();
  });
});

describe('in a town', () => {
  /** The scene's town with its works laid as the build bar lays them. */
  const make = async (): Promise<{ st: Stage; keys: Record<string, string> }> => {
    const { town } = await import('@/app/lights-ready');
    const { lotFor, layWorks } = await import('@/app/ready/works-lots');
    const st = new Stage(7);
    town(st);
    st.grant({ gold: 9000, blocks: 300 });
    while (st.feedFire());
    st.look();
    const keys: Record<string, string> = {};
    const off: number[] = [];
    for (const kind of ['sawpit', 'brickworks'] as const) {
      const lot = lotFor(st, kind, st.fire.x, st.fire.z, { off });
      expect(lot, kind).not.toBeNull();
      keys[kind] = layWorks(st, lot!);
      off.push(lot!.house, ...lot!.yard);
    }
    return { st, keys };
  };

  test('laid by the bar they work at once; a level is bought and makes what its card said; the market swaps at its own price', async () => {
    const { st, keys } = await make();
    const saw = () => st.e.producers().find((p) => p.key === keys.sawpit)!.work!;
    const kiln = st.e.producers().find((p) => p.key === keys.brickworks)!;
    expect(kiln.kind).toBe('brickworks');
    expect(kiln.work!.blocks).toBeGreaterThanOrEqual(1.5);
    const next = saw().next!, gold = st.e.gold, blocks = st.e.blocks;
    expect(st.e.growWork(keys.sawpit!)).toBe(true);
    expect(saw().level).toBe(2);
    expect(saw().blocks).toBe(next.makes);
    expect(gold - st.e.gold).toBe(next.gold);
    expect(blocks - st.e.blocks).toBe(next.blocks);
    // It makes them, by the clock.
    const had = st.e.blocks, rate = st.e.producers().reduce((a, p) => a + (p.work?.blocks ?? 0), 0);
    st.tick(300);
    expect(st.e.blocks - had).toBeGreaterThanOrEqual(Math.floor(rate * 5) - 2);
    // Its level is kept by the save.
    st.e = st.fresh(JSON.parse(JSON.stringify(st.e.snapshot())));
    st.look();
    expect(saw().level).toBe(2);
    // The market post: bought once, then Blocks go both ways and never at a gain.
    const { pier } = await import('@/life/lights/home/scenes/market-post.scene');
    pier(st);
    const e = st.e;
    expect(e.sellBlocks(1)).toBe(false);
    expect(e.worksOffered()).toContain('marketpost');
    {
      const { setDown } = await import('@/app/ready/works-lots');
      expect(setDown(st, 'marketpost', st.fire)).not.toBeNull();
      expect(e.market().stands).toBe(true);
      const g0 = e.gold, b0 = e.blocks;
      expect(e.sellBlocks(10)).toBe(true);
      expect(e.buyBlocks(10)).toBe(true);
      expect(e.blocks).toBe(b0);
      expect(e.gold).toBeLessThan(g0);
    }
  }, 60_000);

  test('(Home 19) the Factory is bought as it is laid, once: taken up it is held, never gold; its Blocks come by the clock', async () => {
    const { town } = await import('@/app/lights-ready');
    const { lotFor, layWorks } = await import('@/app/ready/works-lots');
    const st = new Stage(7);
    town(st);
    st.grant({ gold: 60000, blocks: 100 });
    while (st.feedFire());
    st.look();
    expect(st.e.worksOffered()).not.toContain('factory');
    layWorks(st, lotFor(st, 'brickworks', st.fire.x, st.fire.z)!);
    expect(st.e.worksOffered()).toContain('factory');
    // Whatever the bar shows has its price: an old town that has a Sawpit and never bought a Block, too (2026-12-22).
    for (const w of st.e.worksOffered()) expect(st.e.specials().map((x) => x.piece)).toContain(w);
    expect(st.e.worksOffered()).toContain('quarry');
    const offer = () => st.e.specials().find((s) => s.piece === 'factory')!;
    expect(offer()).toMatchObject({ held: 0 });
    const price = offer().price;
    expect(price).toBeGreaterThanOrEqual(SPECIAL.factory.price);
    const lot = lotFor(st, 'factory', st.fire.x, st.fire.z, { apart: 4 })!, bare = st.b.world, gold = st.e.gold, blocks = st.e.blocks;
    expect(st.e.allows(lot.edits)).toEqual({ ok: false, why: 'special' });
    const key = layWorks(st, lot);
    expect([gold - st.e.gold, blocks - st.e.blocks, offer().held]).toEqual([price, 0, 0]);
    expect(st.e.producers().find((p) => p.key === key)!.work).toMatchObject({ level: 1 });
    expect(st.e.producers().find((p) => p.key === key)!.work!.blocks).toBeGreaterThanOrEqual(12);
    // Taken up: in hand again, no gold back. Laid again: nothing to pay.
    const stands = st.b.world, left = st.e.gold;
    st.b.world = bare;
    st.look();
    expect([st.e.gold - left, offer().held]).toEqual([0, 1]);
    st.b.world = stands;
    st.look();
    expect([st.e.gold - left, offer().held]).toEqual([0, 0]);
    expect(st.e.growWork(key)).toBe(true);
    expect(st.e.producers().find((p) => p.key === key)!.work).toMatchObject({ level: 2, next: null });
    expect(st.e.growWork(key)).toBe(false);
    const had = st.e.blocks;
    st.tick(120);
    expect(st.e.blocks - had).toBeGreaterThanOrEqual(38);
  }, 60_000);

  test('(Home 47) an older save with a works made of a house, two squares of path and a tower: it opens, the house a house, its level dropped, those of real works kept', async () => {
    const { st, keys } = await make();
    expect(st.e.growWork(keys.sawpit!)).toBe(true);
    const { lotFor } = await import('@/app/ready/works-lots');
    const lot = lotFor(st, 'factory', st.fire.x, st.fire.z, { apart: 3 })!, f = lot.edits.flatMap((e) => (e.type === 'placeBlock' ? [e.cell] : []));
    const at = (i: number): [number, number, number] => [keyX(f[i]!), keyY(f[i]!), keyZ(f[i]!)];
    st.b.block('house', ...at(0));
    st.b.path(at(2)[0], at(2)[2], at(4)[0], at(4)[2]);
    for (const i of [1, 3]) st.b.block('tree', ...at(i));
    st.b.block('tower', ...at(5));
    st.look();
    const saved = JSON.parse(JSON.stringify(st.e.snapshot())) as { content: Record<string, { level: Record<string, number> }> };
    for (const kind of ['sawpit', 'brickworks', 'quarry']) saved.content['@works']!.level[`${kind}@${f[0]}`] = 2;
    const { gold, blocks, rate } = st.e;
    st.e = st.fresh(saved);
    st.look();
    expect([st.e.gold, st.e.blocks]).toEqual([gold, blocks]);
    expect(st.e.rate).toBeGreaterThanOrEqual(rate - 1e-9);
    expect(st.b.world.blocks.get(f[0]!)?.kind).toBe('house');
    expect(st.e.producers().filter((p) => p.work).map((p) => p.key).sort()).toEqual(Object.values(keys).sort());
    const kept = (JSON.parse(JSON.stringify(st.e.snapshot())) as typeof saved).content['@works']!.level;
    expect(kept).toEqual({ [keys.sawpit!]: 2 });
  }, 60_000);

  test('(Home 47) one works makes no other dearer, a level costs its share of a new one, and a house near it makes it faster', async () => {
    const { st, keys } = await make();
    const price = (k: string): number => st.e.specials().find((s) => s.piece === k)!.price, work = () => st.e.producers().find((p) => p.key === keys.sawpit)!.work!;
    expect([price('sawpit'), price('quarry'), price('brickworks'), price('factory')]).toEqual([120, 100, 180, 2500]);
    expect(work().next!.gold).toBeLessThanOrEqual(120);
    const c = Number(keys.sawpit!.split('@')[1]), h = st.g.terrain.height, was = work();
    let laid = false;
    for (let dz = -4; dz <= 4 && !laid; dz++) for (let dx = -4; dx <= 4 && !laid; dx++) {
      const x = keyX(c as never) + dx, z = keyZ(c as never) + dz, y = h[columnIndex(x, z)]!;
      if (!y || !st.field.clear(x, z)) continue;
      const said = st.e.wouldEarn!([cellKey(x, y, z)], 'house').blocks;
      if (said <= 0) continue;
      st.b.block('house', x, y, z);
      st.look();
      laid = true;
      expect(work().blocks).toBeGreaterThan(was.blocks);
      expect(work().houses!.n).toBe(was.houses!.n + 1);
      expect(work().next!.gold).toBe(was.next!.gold);
    }
    expect(laid).toBe(true);
  }, 60_000);
});

test('(Home 43) every customer a shop has room for adds at least what it is worth, and none pays less than by the old rounding', () => {
  for (const plain of [0.03, 0.05, 0.07, 0.2, 0.31]) for (const share of [0.02, 0.15, 0.6, 0.85, 1, 1.4]) {
    expect(paidWith(plain, share, 0.05, 0)).toBe(paidAt(plain, share));
    for (let n = 1; n <= 12; n++) {
      const now = paidWith(plain, share, 0.05, n);
      expect(now - paidWith(plain, share, 0.05, n - 1)).toBeGreaterThan(plain * share * 0.05 * 0.999);
      expect(now).toBeGreaterThanOrEqual(paidAt(plain * (1 + 0.05 * n), share) - 1e-9);
    }
  }
});
