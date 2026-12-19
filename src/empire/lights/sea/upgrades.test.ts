// Her ships' upgrades (Slice 05, the dock card): prices in gold and blocks, three levels, saved by ship, what each
// level does in the fight and at the helm, gone with her when she sinks, and a broken or old save.
import { beforeAll, describe, expect, test } from 'vitest';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import duel, { DUEL } from '@/life/lights/fighting/duel/duel.rules';
import { fleetSea } from '@/life/lights/fighting/fleet/fleet.sea';
import gun from '@/life/lights/sea/acts/gun.rules';
import type { Empire } from '@/empire/lights-api';
import { town } from '@/empire/lights/testing';
import type { TerrainBuilder, TownBuilder } from '@/scenario/builder';
import { levelsOf, readUpgrades, tierFor, UPGRADE, UPGRADE_PRICE, UPGRADE_TIER, UPGRADE_TOP, upgradePrice, upgradeWhy } from './upgrades';

beforeAll(async () => {
  await loadContentRules();
});

/**
 * (Sea 24) A shipyard of `tier` seen by the rules: a shore at z = 20 (water beyond), the slip of four Docks out from
 * it, then its timber shed behind, run out to six, its quay, its loft (./yard.ts).
 */
export function withYard(e: Empire, tier: number): void {
  const shore = (t: TerrainBuilder) => t.flat(1).water(0, 20, 63, 63);
  const rect = (b: TownBuilder, kind: 'dock' | 'house', x0: number, z0: number, wd: number, l: number, storeys = 1, y0 = 0) => {
    for (let x = x0; x < x0 + wd; x++) for (let z = z0; z < z0 + l; z++) for (let s = 0; s < storeys; s++) b.block(kind, x, y0 + s, z);
  };
  const empty = town(() => {}, 1, shore);
  e.see(empty.world, empty.shape, empty.dressing, null);
  const t = town((b) => {
    if (tier >= 1) rect(b, 'dock', 10, 20, 2, tier >= 3 ? 6 : 2);
    if (tier >= 2) rect(b, 'house', 10, 18, 2, 2, 1, 1);
    if (tier >= 4) rect(b, 'dock', 12, 20, 4, 2);
    if (tier >= 5) rect(b, 'house', 12, 18, 2, 2, 2, 1);
  }, 1, shore);
  e.setWater((_x, z) => z >= 20, (_x, z) => (z >= 20 ? 0 : 1));
  e.see(t.world, t.shape, t.dressing, null);
  e.tick(0, 0);
}

/** Her mended boat and a cog (id 4) and a skiff (id 5) of hers, with gold and blocks. */
function harbour(gold = 5000, blocks = 400) {
  const content = [duel, gun];
  const base = createEmpire(1, null, 0, content).snapshot() as Record<string, unknown>;
  const ships = [
    { id: 4, kind: 'cog', state: 'idle', startedAt: 0, yard: 'y', route: null },
    { id: 5, kind: 'skiff', state: 'idle', startedAt: 0, yard: 'y', route: null },
  ];
  const e = createEmpire(1, { ...base, chapter: 3, boatRepaired: true, gold, blocksIn: blocks, ships, content: { gun: { fitted: true } } }, 0, content);
  e.tick(0, 0);
  // (Sea 24: a yard big enough for every level; ./yard.ts)
  withYard(e, 3);
  return { e, d: contentOf(e, duel)! };
}

describe('the prices', () => {
  test('three levels, each dearer in gold and in blocks', () => {
    expect(UPGRADE_TOP).toBe(3);
    expect(UPGRADE_PRICE).toHaveLength(3);
    for (let i = 1; i < 3; i++) {
      expect(UPGRADE_PRICE[i]!.gold).toBeGreaterThan(UPGRADE_PRICE[i - 1]!.gold);
      expect(UPGRADE_PRICE[i]!.blocks).toBeGreaterThan(UPGRADE_PRICE[i - 1]!.blocks);
    }
    expect(upgradePrice(0)).toEqual(UPGRADE_PRICE[0]);
    expect(upgradePrice(3)).toBeNull();
  });
});

describe('(Sea 24) levels 2 and 3 need a bigger shipyard', () => {
  test('level 1 needs no yard, level 2 its timber shed, level 3 its long slip', () => {
    expect(UPGRADE_TIER).toEqual([0, 2, 3]);
    expect([0, 1, 2, 3].map(tierFor)).toEqual([0, 2, 3, 0]);
    expect(upgradeWhy(0, 1e6, 1e6, 0)).toBeNull();
    expect(upgradeWhy(1, 1e6, 1e6, 1)).toBe('yard');
    expect(upgradeWhy(1, 1e6, 1e6, 2)).toBeNull();
    expect(upgradeWhy(2, 1e6, 1e6, 2)).toBe('yard');
    expect(upgradeWhy(2, 1e6, 1e6, 3)).toBeNull();
    expect(upgradeWhy(3, 1e6, 1e6, 0)).toBe('top');
  });

  test('the rules ask for the yard: no yard, level 1 only; a shed, level 2; the long slip, level 3', () => {
    for (const [tier, top] of [[0, 1], [1, 1], [2, 2], [3, 3]] as const) {
      const { e } = harbour(100_000, 1000);
      withYard(e, tier);
      expect(e.yards().map((y) => y.slip)).toEqual(tier ? [tier] : []);
      for (let i = 0; i < top; i++) expect(e.upgrade!('first', 'hull')).toBeNull();
      expect(e.upgrade!('first', 'hull')).toBe(top < 3 ? 'yard' : 'top');
      expect(e.upgrades!('first').hull).toBe(top);
    }
  });
});

describe('buying an upgrade', () => {
  test('takes its gold and its blocks, and the level rises', () => {
    const { e } = harbour();
    const [g, b] = [e.gold, e.blocks];
    expect(e.upgrade!('first', 'hull')).toBeNull();
    expect(e.gold).toBe(g - UPGRADE_PRICE[0]!.gold);
    expect(e.blocks).toBe(b - UPGRADE_PRICE[0]!.blocks);
    expect(e.upgrades!('first')).toEqual({ hull: 1, guns: 0, sails: 0 });
    expect(e.upgrades!(4)).toEqual({ hull: 0, guns: 0, sails: 0 });
  });

  test('needs both: short of gold or of blocks, nothing is taken', () => {
    const poor = harbour(UPGRADE_PRICE[0]!.gold - 1, 400).e;
    expect(poor.upgrade!('first', 'guns')).toBe('gold');
    const fewBlocks = harbour(5000, 0).e;
    const [g, b] = [fewBlocks.gold, fewBlocks.blocks];
    expect(b).toBeLessThan(UPGRADE_PRICE[0]!.blocks);
    expect(fewBlocks.upgrade!('first', 'guns')).toBe('blocks');
    expect([fewBlocks.gold, fewBlocks.blocks]).toEqual([g, b]);
  });

  test('stops at level 3; a ship she does not have cannot be upgraded', () => {
    const { e } = harbour(100_000, 1000);
    for (let i = 0; i < 3; i++) expect(e.upgrade!(4, 'sails')).toBeNull();
    expect(e.upgrade!(4, 'sails')).toBe('top');
    expect(e.upgrades!(4).sails).toBe(3);
    expect(e.upgrade!(99, 'hull')).toBe('ship');
  });

  test('is kept in the save, by ship', () => {
    const { e } = harbour();
    e.upgrade!(4, 'guns');
    e.upgrade!('first', 'sails');
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [duel, gun]);
    expect(back.upgrades!(4)).toEqual({ hull: 0, guns: 1, sails: 0 });
    expect(back.upgrades!('first')).toEqual({ hull: 0, guns: 0, sails: 1 });
  });
});

describe('what it does', () => {
  test('hull: more hits before she sinks', () => {
    const { e, d } = harbour();
    const before = d.hull({ kind: 'first', ship: null }).of;
    expect(before).toBe(DUEL.hulls.first);
    e.upgrade!('first', 'hull');
    e.upgrade!('first', 'hull');
    expect(d.hull({ kind: 'first', ship: null }).of).toBe(before + 2 * UPGRADE.hull);
    expect(d.hull({ kind: 'cog', ship: 4 }).of).toBe(DUEL.hulls.cog);
  });

  test('sails: a share more of her pace, at the helm and following', () => {
    const { e, d } = harbour();
    expect(d.craftPace({ kind: 'cog', ship: 4 })).toBe(1);
    e.upgrade!(4, 'sails');
    expect(d.craftPace({ kind: 'cog', ship: 4 })).toBeCloseTo(1 + UPGRADE.sails);
    expect(d.craftPace({ kind: 'first', ship: null })).toBe(1);
  });

  test('guns: one more a side a level, on the fleet that follows her (a skiff too)', () => {
    const w = fleetSea({ ships: [{ id: 1, kind: 'cog' }, { id: 2, kind: 'skiff' }], saved: { gold: 50_000, blocksIn: 1000 } });
    const guns = () => Object.fromEntries(w.f.ships().map((s) => [String(s.ship), s.guns]));
    const was = guns();
    expect(was['2']).toBe(0);
    // (A level 2 needs a yard with its timber shed: Sea 24.)
    expect(w.e.upgrade!(2, 'guns')).toBeNull();
    expect(w.e.upgrade!(2, 'guns')).toBe('yard');
    withYard(w.e, 2);
    w.e.upgrade!(1, 'guns');
    w.e.upgrade!(2, 'guns');
    w.e.upgrade!('first', 'guns');
    const now = guns();
    expect(now['1']).toBe(was['1']! + 1);
    expect(now['2']).toBe(2);
    expect(now['first']).toBe(was['first']! + 1);
  });
});

describe('sunk, and old or broken saves', () => {
  test('her upgrades go down with her', () => {
    const { e, d } = harbour();
    e.upgrade!(4, 'hull');
    d.wounded({ kind: 'cog', ship: 4 }, 99);
    // (Fighting 17, f823b258) She settles over DUEL.down seconds before she is gone.
    for (let t = 1; t <= DUEL.down + 1; t++) e.tick(t * 1000, t);
    expect(e.ships().some((s) => s.id === 4)).toBe(false);
    expect(levelsOf((e.snapshot() as { sea?: { up?: never } }).sea?.up, '4')).toEqual({ hull: 0, guns: 0, sails: 0 });
  });

  test('a save from before the dock card, or with junk in it, opens at level 0', () => {
    const { e } = harbour();
    const old = JSON.parse(JSON.stringify(e.snapshot()));
    delete old.sea.up;
    expect(() => createEmpire(1, old, 0, [duel, gun]).tick(0, 0)).not.toThrow();
    expect(createEmpire(1, old, 0, [duel, gun]).upgrades!('first')).toEqual({ hull: 0, guns: 0, sails: 0 });
    for (const junk of [null, 3, 'x', [], { first: 'y' }, { first: { hull: 99, guns: -2, sails: NaN } }, { nope: { hull: 1 } }]) {
      const s = { ...old, sea: { ...old.sea, up: junk } };
      expect(() => createEmpire(1, s, 0, [duel, gun]).tick(0, 0)).not.toThrow();
    }
    expect(readUpgrades({ first: { hull: 99, guns: -2, sails: NaN } })).toEqual({ first: { hull: 3, guns: 0, sails: 0 } });
    expect(readUpgrades({ nope: { hull: 1 } })).toEqual({});
  });
});
