// The block works, the falling pay and the market post (Home 18, ./works.ts and ./rules.ts).
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key as cellKey, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { BLOCK_PRICE, SPECIAL } from '@/empire/lights/shared/tuning';
import { TRIP } from '@/empire/lights/sea/pay';
import { FACTORY, MARKET, WORKS } from './tuning';
import { applyEdit, setBuildGate } from '@/world/world';
import { blocksAt, buyPrice, makingPrice, newMakes, paidAt, paidWith, readWorks, sellPrice, shareOf } from './works';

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
  test('(Home 33) of a kind that pays gold her first pays in full, each further one about a third; a works always in full', () => {
    expect([0, 1, 2].map((n) => shareOf('stall', n))).toEqual([1, 0.3, 0.3 ** 2]);
    expect(shareOf('stall', 40)).toBe(0.02);
    expect([0, 1, 5].map((n) => shareOf('quarry', n))).toEqual([1, 1, 1]);
    expect(paidAt(0.2, 0.3)).toBe(0.06);
    expect(paidAt(0.04, 0.02)).toBe(0.01);
  });
  test('(Home 33) each further Block a minute is dearer than the one before: 100 gold, then 17% more each, whichever way she takes it', () => {
    // The first works (two Blocks a minute) cost the first price; the third Block a minute 100, the fourth 117 …
    expect(makingPrice(0, newMakes('sawpit'))).toBe(100);
    expect([2, 3, 4, 12].map((n) => makingPrice(n, 1))).toEqual([100, 115, 135, 480]);
    // Two at once cost what one and one do, to the rounding.
    for (const n of [2, 5, 9.5, 20]) expect(Math.abs(makingPrice(n, 2) - makingPrice(n, 1) - makingPrice(n + 1, 1))).toBeLessThanOrEqual(10);
    // The model's eighteen in all.
    let all = 0;
    for (let n = 0; n < 18; n++) all += makingPrice(2 + n, 1);
    expect(all).toBeGreaterThan(9000);
    expect(all).toBeLessThan(9700);
    expect([1, 2].map((l) => blocksAt('factory', l as 1, false))).toEqual([12, 20]);
  });
  test('(Home 33) buying Blocks is never the best way: a works pays for itself against the market in well under the stage it is bought in', () => {
    // Gold for a Block at the market with none bought lately, against a works' whole price over the Blocks of two hours.
    for (const made of [2, 6, 10, 14]) expect(makingPrice(made, 1) / 120, `making ${made}`).toBeLessThan(MARKET.buy);
    expect(WORKS.price.growth).toBe(1.17);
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
    expect(st.e.producers().find((p) => p.key === key)!.work).toMatchObject({ blocks: 12, level: 1 });
    // Taken up: in hand again, no gold back. Laid again: nothing to pay.
    const stands = st.b.world, left = st.e.gold;
    st.b.world = bare;
    st.look();
    expect([st.e.gold - left, offer().held]).toEqual([0, 1]);
    st.b.world = stands;
    st.look();
    expect([st.e.gold - left, offer().held]).toEqual([0, 0]);
    expect(st.e.growWork(key)).toBe(true);
    expect(st.e.producers().find((p) => p.key === key)!.work).toMatchObject({ blocks: 20, level: 2, next: null });
    expect(st.e.growWork(key)).toBe(false);
    const had = st.e.blocks;
    st.tick(120);
    expect(st.e.blocks - had).toBeGreaterThanOrEqual(38);
  }, 60_000);

  test('(Home 19b) a sawpit and a quarry of an older save, a cottage and two squares of path, work on, keep their level and pay', async () => {
    const { default: scene } = await import('@/life/lights/home/scenes/quarry.scene');
    const { town } = await import('@/app/lights-ready');
    const st = new Stage(7);
    town(st);
    scene.make({ st, state: {}, look: { x: 0, z: 0, zoom: 3 } } as unknown as Parameters<typeof scene.make>[0]);
    // Its rock face, bared of its first two Quarries: a cottage at the foot of the rock and its yard beside it.
    const [a, b] = st.e.producers().filter((p) => p.kind === 'quarry').map((p) => Number(p.key.split('@')[1])).filter((c) => st.b.world.blocks.get(c as never)?.kind === 'quarry').sort((p, q) => p - q) as [number, number];
    for (const c of [a, b]) st.b.world = applyEdit(st.b.world, st.g.terrain, { type: 'eraseBlock', cell: c as never });
    const x = keyX(a as never), y = keyY(a as never), z = keyZ(a as never);
    st.b.block('house', x, y, z);
    st.b.path(x + 1, z, x + 2, z);
    // And one by trees: three set by a yard in the open.
    const { lotFor } = await import('@/app/ready/works-lots');
    const open = lotFor(st, 'factory', st.fire.x, st.fire.z, { off: [a, b] as never, apart: 7 })!;
    const f = open.edits.flatMap((e) => (e.type === 'placeBlock' ? [e.cell] : []));
    const at = (i: number): [number, number, number] => [keyX(f[i]!), keyY(f[i]!), keyZ(f[i]!)];
    st.b.block('house', ...at(0));
    st.b.path(at(2)[0], at(2)[2], at(4)[0], at(4)[2]);
    for (const i of [1, 3, 5]) st.b.block('tree', ...at(i));
    st.look();
    const keys = [`quarry@${cellKey(x, y, z)}`, `sawpit@${f[0]}`];
    const old = (k: string) => st.e.producers().find((p) => p.key === k);
    for (const k of keys) {
      expect(old(k)?.work?.blocks, k).toBeGreaterThan(0);
      expect(st.e.growWork(k), k).toBe(true);
    }
    st.e = st.fresh(JSON.parse(JSON.stringify(st.e.snapshot())));
    st.look();
    for (const k of keys) expect(old(k)?.work, k).toMatchObject({ level: 2 });
    const had = st.e.blocks;
    st.tick(300);
    expect(st.e.blocks).toBeGreaterThan(had);
  }, 60_000);

  test('(Home 19) a brickworks of an older save, a house, two squares of path and a tower, works on, keeps its level and pays', async () => {
    const { town } = await import('@/app/lights-ready');
    const { lotFor } = await import('@/app/ready/works-lots');
    const st = new Stage(7);
    town(st);
    st.grant({ gold: 9000, blocks: 100 });
    while (st.feedFire());
    st.look();
    // Four bare squares in a line, with room round them: along a Factory's lot and one beyond.
    const { x, y, z } = (() => {
      for (let r = 0; r < 24; r++)
        for (let dx = -r; dx <= r; dx++)
          for (const dz of [-r, r]) {
            const x = Math.floor(st.fire.x) + dx, z = Math.floor(st.fire.z) + dz, h = st.b.ground(x, z);
            if (h <= 0 || !st.field.clear(x, z)) continue;
            let bare = true;
            for (let i = -1; i <= 4 && bare; i++) for (let k = -1; k <= 1 && bare; k++) bare = st.b.ground(x + i, z + k) === h && st.b.onTerrain(x + i, z + k) === h && !st.b.world.floors.has(cellKey(x + i, h, z + k));
            if (bare) return { x, y: h, z };
          }
      throw new Error('no room');
    })();
    expect(lotFor(st, 'brickworks', x, z)).not.toBeNull();
    st.b.block('house', x, y, z);
    st.b.path(x + 1, z, x + 2, z);
    st.b.block('tower', x + 3, y, z);
    st.look();
    const key = `brickworks@${cellKey(x, y, z)}`;
    const old = () => st.e.producers().find((p) => p.key === key);
    expect(old()?.work?.blocks).toBeGreaterThanOrEqual(1.5);
    expect(st.e.growWork(key)).toBe(true);
    st.e = st.fresh(JSON.parse(JSON.stringify(st.e.snapshot())));
    st.look();
    expect(old()?.work).toMatchObject({ level: 2 });
    const had = st.e.blocks;
    st.tick(120);
    expect(st.e.blocks - had).toBeGreaterThanOrEqual(5);
    // It counts as her working Brickworks: the Factory is on the bar.
    expect(st.e.worksOffered()).toContain('factory');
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
