// The block works, the falling pay and the market post (Home 18, ./works.ts and ./rules.ts).
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { key as cellKey, keyX, keyY, keyZ, setMapSize } from '@/core/grid';
import { Stage } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { BLOCK_EASE } from '@/empire/lights/shared/tuning';
import { MARKET } from './tuning';
import { SPECIAL } from '@/empire/lights/shared/tuning';
import { applyEdit, setBuildGate } from '@/world/world';
import { blocksAt, buyPrice, levelPrice, paidAt, readWorks, sellPrice, shareOf } from './works';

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
    expect(levelPrice('sawpit', 3)).toBeNull();
    expect(levelPrice('brickworks', 1)).toEqual({ gold: 180, blocks: 6 });
  });
  test('of a kind in a town the first two pay in full, each further one less; a further yard half', () => {
    expect([0, 1, 2, 3].map((n) => shareOf('stall', n))).toEqual([1, 1, 0.65, 0.65 ** 2]);
    expect(shareOf('stall', 40)).toBe(0.05);
    expect([0, 1, 2].map((n) => shareOf('quarry', n))).toEqual([1, 0.5, 0.25]);
    expect(paidAt(0.38, 0.65)).toBe(0.25);
    expect(paidAt(0.04, 0.05)).toBe(0.01);
  });
  test('(Home 19) a Brickworks costs gold and pays for itself in Blocks at the market’s price in about 8 minutes', () => {
    const minutes = SPECIAL.brickworks.price / (blocksAt('brickworks', 1, false) * MARKET.home);
    expect(minutes).toBeGreaterThan(7);
    expect(minutes).toBeLessThan(9);
  });
  test('(Home 19b) the Sawpit is the cheapest, then the Quarry, both under a Brickworks, in gold, and each pays for itself in 7 to 9 minutes', () => {
    expect(SPECIAL.sawpit.price).toBeLessThan(SPECIAL.quarry.price);
    expect(SPECIAL.quarry.price).toBeLessThan(SPECIAL.brickworks.price);
    for (const kind of ['sawpit', 'quarry'] as const) {
      const minutes = SPECIAL[kind].price / (blocksAt(kind, 1, false) * MARKET.home);
      expect(minutes, kind).toBeGreaterThan(7);
      expect(minutes, kind).toBeLessThan(9);
    }
  });
  test('(Home 19) a Factory is dear, has two levels, and makes clearly more than a brickworks at its third for the gold and the ground', () => {
    expect(SPECIAL.factory.price).toBeGreaterThanOrEqual(1200);
    expect(SPECIAL.factory.price).toBeLessThanOrEqual(1800);
    expect([1, 2].map((l) => blocksAt('factory', l as 1, false))).toEqual([12, 20]);
    expect(blocksAt('factory', 1, true)).toBe(12);
    expect(levelPrice('factory', 1)).toEqual({ gold: 1500, blocks: 40 });
    expect(levelPrice('factory', 2)).toBeNull();
    // Beside brickworks: the first at its third level, and what as much gold and ground (six squares) gives in three of them.
    const kiln = (n: number): number => blocksAt('brickworks', 3, false, shareOf('brickworks', n));
    expect(blocksAt('factory', 1, false)).toBeGreaterThan(kiln(0) + kiln(1) + kiln(2));
    // Two pay in full, the third less.
    expect([0, 1, 2, 3].map((n) => shareOf('factory', n))).toEqual([1, 1, 0.65, 0.65 ** 2]);
  });
  test('(Home 19) no gold machine: a Factory whose every Block is sold for four hours does not earn back its price', () => {
    for (const [level, price] of [[1, SPECIAL.factory.price], [2, SPECIAL.factory.price + levelPrice('factory', 1)!.gold]] as const) {
      let sold = 0, gold = 0;
      for (let m = 0; m < 240; m++) {
        const n = blocksAt('factory', level, false);
        gold += sellPrice(n, 0, sold);
        // (The count sold eases back one a step.)
        sold = Math.max(0, sold + n - 60 / BLOCK_EASE);
      }
      expect(gold, `level ${level}`).toBeLessThan(price);
    }
  });
  test('the market makes no gold, whatever is traded, in what order, with whatever waiting between', () => {
    // Every trade up to 14 long of: buy 1, buy 7, sell 1, sell 7, wait three minutes; by a fixed row of chances.
    let seed = 5;
    const roll = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
    let best = -Infinity;
    for (let run = 0; run < 3000; run++) {
      let [bought, sold, blocks, gold] = [0, 0, 0, 0];
      const buy = (n: number): void => {
        gold -= buyPrice(n, bought, sold);
        blocks += n;
        const back = Math.min(sold, n);
        [bought, sold] = [bought + n - back, sold - back];
      };
      const sell = (n: number): void => {
        gold += sellPrice(n, bought, sold);
        blocks -= n;
        const back = Math.min(bought, n);
        [bought, sold] = [bought - back, sold + n - back];
      };
      for (let k = 0; k < 14; k++) {
        const r = roll();
        if (r < 0.25) buy(1);
        else if (r < 0.45) buy(7);
        else if (r < 0.65) sell(1);
        else if (r < 0.85) sell(7);
        else [bought, sold] = [Math.max(0, bought - 3), Math.max(0, sold - 3)];
      }
      // Even again: as many Blocks as she began with.
      if (blocks < 0) buy(-blocks);
      else if (blocks > 0) sell(blocks);
      best = Math.max(best, gold);
    }
    expect(best).toBeLessThanOrEqual(0);
  });
  test('one price: dearer to buy and better to sell once she has bought, cheaper both ways once she has sold', () => {
    expect(buyPrice(1, 20, 0)).toBeGreaterThan(3 * buyPrice(1, 0, 0));
    expect(sellPrice(1, 20, 0)).toBeGreaterThan(sellPrice(1, 0, 0));
    expect(buyPrice(1, 0, 20)).toBeLessThan(buyPrice(1, 0, 0));
    expect(sellPrice(1, 0, 20)).toBeLessThan(sellPrice(1, 0, 0));
    for (const [b, s] of [[0, 0], [20, 0], [0, 20], [3, 0]] as const) for (const n of [1, 10]) expect(sellPrice(n, b, s)).toBeLessThan(buyPrice(n, b, s));
  });
  test('ten at once cost what ten one by one do, near enough (whole gold)', () => {
    let one = 0;
    for (let i = 0; i < 10; i++) one += buyPrice(1, i, 0);
    expect(one - buyPrice(10, 0, 0)).toBeGreaterThanOrEqual(0);
    expect(one - buyPrice(10, 0, 0)).toBeLessThanOrEqual(10);
  });
  test('a broken bag takes new values; an older empire is told apart', () => {
    expect(readWorks({ level: { 'sawpit@5': 9, 'stall@2': 2, 'quarry@7': 3 }, kept: 'x', sold: -4 }, true, 77)).toEqual({ level: { 'quarry@7': 3 }, kept: null, post: false, sold: 0, eased: 0 });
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
      expect(e.market().lean).toBeLessThan(0);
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
    st.grant({ gold: 9000, blocks: 100 });
    while (st.feedFire());
    st.look();
    expect(st.e.worksOffered()).not.toContain('factory');
    layWorks(st, lotFor(st, 'brickworks', st.fire.x, st.fire.z)!);
    expect(st.e.worksOffered()).toContain('factory');
    // Whatever the bar shows has its price: an old town that has a Sawpit and never bought a Block, too (2026-12-22).
    for (const w of st.e.worksOffered()) expect(st.e.specials().map((x) => x.piece)).toContain(w);
    expect(st.e.worksOffered()).toContain('quarry');
    const offer = () => st.e.specials().find((s) => s.piece === 'factory')!;
    expect(offer()).toMatchObject({ price: SPECIAL.factory.price, held: 0 });
    const lot = lotFor(st, 'factory', st.fire.x, st.fire.z, { apart: 4 })!, bare = st.b.world, gold = st.e.gold, blocks = st.e.blocks;
    expect(st.e.allows(lot.edits)).toEqual({ ok: false, why: 'special' });
    const key = layWorks(st, lot);
    expect([gold - st.e.gold, blocks - st.e.blocks, offer().held]).toEqual([SPECIAL.factory.price, 0, 0]);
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

  test('a further Stall says it will make less, and does; an older save keeps what it earned', async () => {
    const { town } = await import('@/app/lights-ready');
    const st = new Stage(7);
    town(st);
    st.grant({ gold: 9000, blocks: 300 });
    const stalls = () => st.e.producers().filter((p) => p.kind === 'stall');
    const spots: [number, number][] = [];
    for (let r = 2; r < 16 && spots.length < 3; r++)
      for (let dx = -r; dx <= r && spots.length < 3; dx++) {
        const x = st.fire.x + dx, z = st.fire.z + r;
        const h = st.b.onTerrain(x, z);
        if (h > 0) {
          try {
            st.b.block('stall', x, h, z);
            spots.push([x, z]);
          } catch {
            // taken
          }
        }
      }
    st.look();
    const rates = stalls().map((p) => p.rate);
    expect(rates.length).toBeGreaterThanOrEqual(3);
    expect(Math.min(...rates)).toBeLessThan(Math.max(...rates));
    const said = st.e.paysNext('stall', { x: st.fire.x, z: st.fire.z });
    expect(said.gold).toBeLessThanOrEqual(Math.min(...rates));
    // The same town saved before Home 18 (no bag): each Stall in full.
    const old = JSON.parse(JSON.stringify(st.e.snapshot())) as { content?: Record<string, unknown> };
    delete old.content?.['@works'];
    st.e = st.fresh(old);
    st.look();
    expect(new Set(stalls().map((p) => p.rate)).size).toBe(1);
    expect(stalls()[0]!.rate).toBe(Math.max(...rates));
  }, 60_000);
});
