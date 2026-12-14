// Lend a hand (Home 02): the work a tap may start, the nearest free person by the walk, paid once.

import { describe, expect, test } from 'vitest';
import { key, keyX, keyZ } from '@/core/grid';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { createEmpire, type Empire } from '../../lights-api';
import { FIRST_DARK } from '../sky';
import { knowingGold, play, played, town } from '../testing';
import { HANDS, RIPEN, TOWN_DAY } from '../tuning';

/** An empire that sees `build` on `terrain`, then plays until its homes have filled. */
function settled(build: (b: TownBuilder) => void, terrain: 'flat' | ((t: TerrainBuilder) => void) = 'flat', e: Empire = createEmpire(1, null, 0), seconds = 240) {
  const empty = town(() => {}, 1, terrain);
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = town(build, 1, terrain);
  e.see(t.world, t.shape, t.dressing, null);
  const at = play(e, seconds);
  return { e, t, at };
}
const fells = (e: Empire) => e.hands().filter((h) => h.kind === 'fell');
const near = (c: number, x: number, z: number, r = 2) => Math.abs(keyX(c) - x) <= r && Math.abs(keyZ(c) - z) <= r;

describe('lend a hand', () => {
  test('a tree in the light is a hand; lending it sends a free person from home; it pays 1 Block once and leaves a sapling', () => {
    const { e } = settled((b) => {
      b.house(10, 10, { w: 2, d: 1 });
      b.put('tree', 20, 10);
    });
    expect(e.people).toBeGreaterThan(0);
    const h = fells(e).find((x) => near(x.at, 20, 10, 0))!;
    expect(h).toBeDefined();
    expect(h.pays).toEqual({ gold: 0, blocks: HANDS.fellBlocks });
    const go = e.lend(h.key)!;
    expect(go).not.toBeNull();
    expect(go.home).not.toBeNull();
    expect(near(go.walk[0]!, 10, 10, 3)).toBe(true);
    expect(near(go.walk[go.walk.length - 1]!, 20, 10, 1)).toBe(true);
    expect(go.steps).toBe(go.walk.length - 1);
    // Lent: no longer offered; a second lend of it sends nobody.
    expect(e.hands().some((x) => x.key === h.key)).toBe(false);
    expect(e.lend(h.key)).toBeNull();
    const blocks = e.blocks;
    expect(e.lent(h.key)).toEqual({ gold: 0, blocks: 1 });
    expect(e.blocks).toBe(blocks + 1);
    expect(e.lent(h.key)).toBeNull();
    expect(e.blocks).toBe(blocks + 1);
    // A sapling where it stood: a tree again after two town days.
    const sap = e.saplings().find((s) => s.at === h.at)!;
    expect(sap.back).toBe(2 * TOWN_DAY);
    expect(e.hands().some((x) => x.at === h.at)).toBe(false);
  });

  test('the sapling is a tree again after two town days, and is offered again', () => {
    const { e, at } = settled((b) => {
      b.house(10, 10, { w: 2, d: 1 });
      b.put('tree', 20, 10);
    });
    const h = fells(e)[0]!;
    e.lend(h.key);
    e.lent(h.key);
    const t = play(e, 2 * TOWN_DAY - 5, at);
    expect(e.saplings().some((s) => s.at === h.at)).toBe(true);
    play(e, 10, t);
    expect(e.saplings().some((s) => s.at === h.at)).toBe(false);
    expect(e.hands().some((x) => x.key === h.key)).toBe(true);
  });

  test('the nearest free person is found by the walk, not the straight line', () => {
    // Water between the near home and the tree: its people would have to walk round; the far home is on the tree's side.
    const terrain = (t: TerrainBuilder) => {
      t.flat();
      t.water(15, 0, 16, 47);
    };
    const { e } = settled(
      (b) => {
        b.house(10, 10, { w: 2, d: 1 }); // 8 columns from the tree, across the water
        b.house(30, 10, { w: 2, d: 1 }); // 12 columns from it, on its side
        b.put('tree', 18, 10);
      },
      terrain,
      createEmpire(1, null, 0),
      400,
    );
    // The far home is across the water from the first town: its people come by boat (Home 03b).
    const n = e.embark(10);
    expect(n).toBeGreaterThan(0);
    expect(e.land(n, key(30, 1, 12))).toBe(n);
    const h = fells(e).find((x) => near(x.at, 18, 10, 0))!;
    expect(h).toBeDefined();
    const go = e.lend(h.key)!;
    expect(near(go.home!, 30, 10, 3)).toBe(true);
    for (const c of go.walk) expect(keyX(c)).toBeGreaterThanOrEqual(17);
  });

  test('several hands may be lent at once, one per free person; unlending frees the person', () => {
    const { e } = settled((b) => {
      b.house(10, 10, { w: 2, d: 2 });
      for (let x = 14; x <= 26; x += 3) b.put('tree', x, 16);
    });
    const free = e.people; // no producers: nobody is a worker
    expect(free).toBeGreaterThan(1);
    const hs = fells(e);
    expect(hs.length).toBeGreaterThan(free);
    const sent = hs.slice(0, free).map((h) => e.lend(h.key));
    expect(sent.every((s) => s !== null)).toBe(true);
    expect(e.hands()).toEqual([]); // nobody left to send
    expect(e.lend(hs[free]!.key)).toBeNull();
    e.unlend(hs[0]!.key);
    expect(e.lend(hs[free]!.key)).not.toBeNull();
  });

  test('a hand is offered only within 40 steps of a free person by the walk', () => {
    const { e } = settled((b) => {
      b.house(4, 4, { w: 2, d: 1 });
      b.put('tree', 12, 5);
      b.put('tree', 40, 40);
    });
    expect(fells(e).some((h) => near(h.at, 12, 5, 0))).toBe(true);
    expect(fells(e).some((h) => near(h.at, 40, 40, 0))).toBe(false);
    for (const h of fells(e)) expect(e.lend(h.key)!.steps).toBeLessThanOrEqual(HANDS.reach);
  });

  test('before two are awake in homes, two castaways at the fire are free', () => {
    const e = createEmpire(1, null, 0);
    e.setFire(10, 10);
    const t = town((b) => b.put('tree', 14, 10));
    e.see(t.world, t.shape, t.dressing, null);
    expect(e.people).toBe(0);
    const hs = fells(e);
    expect(hs.length).toBe(1);
    const go = e.lend(hs[0]!.key)!;
    expect(go.home).toBeNull();
    expect(near(go.from, 10, 10, 2)).toBe(true);
  });

  test('a ripe crop is a hand: lending it gathers it, paid on the spot; an orchard eaten is known', () => {
    const e = knowingGold();
    const orchard = (b: TownBuilder) => {
      for (let x = 10; x <= 14; x += 2) for (let z = 10; z <= 12; z += 2) b.put('tree', x, z);
      b.house(20, 20, { w: 2, d: 2 });
    };
    played(orchard, e);
    play(e, RIPEN + 30);
    // (Home 12) The orchard's hives work too, and ripen beside it.
    expect(e.ripe().filter((r) => r.kind === 'orchard').length).toBe(1);
    const h = e.hands().find((x) => x.kind === 'ripe' && x.key.startsWith('ripe:orchard@'))!;
    expect(h).toBeDefined();
    expect(h.pays.gold).toBeGreaterThan(0);
    expect(e.knows('orchard')).toBe(false);
    expect(e.lend(h.key)).not.toBeNull();
    const gold = e.gold;
    const paid = e.lent(h.key)!;
    expect(paid.gold).toBeGreaterThan(0);
    expect(e.gold).toBe(gold + paid.gold);
    expect(e.ripe().filter((r) => r.kind === 'orchard').length).toBe(0);
    expect(e.knows('orchard')).toBe(true);
  });

  test('in the first night the spars are hands; a spar lent feeds the fire, as feedSpar does', () => {
    const e = createEmpire(1, null, 0);
    e.setFire(24, 24);
    played((b) => b.house(10, 10, { w: 2, d: 1 }), e);
    expect(e.sparsAt().length).toBe(5);
    expect(e.hands().some((h) => h.kind === 'spar')).toBe(false); // not dark yet
    play(e, FIRST_DARK + 1);
    const spars = e.hands().filter((h) => h.kind === 'spar');
    expect(spars.length).toBe(5);
    // Before gold, the barrel is a Block.
    expect(spars[0]!.pays).toEqual({ gold: 0, blocks: 1 });
    const blocks = e.blocks;
    expect(e.lend(spars[0]!.key)).not.toBeNull();
    expect(e.lent(spars[0]!.key)).toEqual({ gold: 0, blocks: 1 });
    expect(e.blocks).toBe(blocks + 1);
    expect(e.spars).toBe(4);
    expect(e.sparsAt().some((s) => s.key === spars[0]!.key)).toBe(false);
    expect(e.feedSpar()).toBe('survivor');
    expect(e.spars).toBe(3);
    expect(e.sparsAt().length).toBe(3);
  });
});
