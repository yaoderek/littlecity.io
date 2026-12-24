// (Sea 34) The plain shipyard's two scenes, opened as the shell opens them: a first yard of four Docks with gold for a
// skiff and nothing open (`ready=shipyard`), and a yard at level 3 with two ships of hers (`ready=shipyard-built`).
// Their cards' rows, as the card reads them (../../../../ui/lights/shipyard.ts `yardCardOf`).
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { loadContentRules } from '@/empire/lights/shared/content';
import { findPieceYards, growOf } from '@/empire/lights/sea/yard';
import { SHIP_KINDS, SHIPS } from '@/empire/lights/sea/tuning';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { yardCardOf } from '@/ui/lights/shipyard';
import shipyard from './shipyard.scene';
import shipyardBuilt from './shipyard-built.scene';

const NOW = 1_700_000_000_000;

beforeAll(async () => {
  await loadContentRules();
});

const open = (scene: typeof shipyard, seed = 7) => {
  const r = readyScene(scene.from, seed, NOW, [], scene);
  return { r, e: createEmpire(seed, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW) };
};
const yards = (r: ReturnType<typeof readyScene>) => {
  const h = (r.boot.terrain as { height: Uint8Array }).height;
  const water = (x: number, z: number) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && h[x + z * EMPIRE_SIZE] === 0;
  return findPieceYards(r.boot.world, water).map((y) => {
    const grow = growOf(y, water, (x, z) => h[x + z * EMPIRE_SIZE] ?? 0);
    return { tier: y.tier, next: grow?.part ?? null, grow };
  });
};

describe('(Sea 34) the plain shipyard’s scenes', () => {
  test('shipyard: four Docks, gold for a skiff, no card opened, nothing on the slip', { timeout: 120_000 }, () => {
    const { r, e } = open(shipyard);
    expect(yards(r).map(({ tier, next }) => ({ tier, next }))).toEqual([{ tier: 1, next: 'shed' }]);
    expect(r.up).toBeUndefined();
    expect(e.ships()).toEqual([]);
    expect(e.gold).toBeGreaterThanOrEqual(150);
    expect(e.gold).toBeLessThan(400);
  });

  test('shipyard-built: level 3, a skiff and a cog of hers afloat; its card: three to build, the pathfinder short, the frigate next', { timeout: 120_000 }, () => {
    const { r, e } = open(shipyardBuilt);
    expect(yards(r).map(({ tier, next }) => ({ tier, next }))).toEqual([{ tier: 3, next: 'quay' }]);
    expect(e.ships().map((s) => [s.kind, s.state])).toEqual([
      ['skiff', 'idle'],
      ['cog', 'idle'],
    ]);
    expect(r.up).toBeUndefined();
    // Its card's rows as the card reads the yard (the rules' yards come with the page's first look: here from the world).
    const [y] = yards(r);
    const offers = SHIP_KINDS.map((k) => ({ kind: k, price: SHIPS[k].price, minutes: SHIPS[k].minutes, can: true }));
    const c = yardCardOf({ slip: y!.tier, tier: y!.tier, offers, grow: y!.grow, building: null }, e.gold, e.ships(), null);
    expect(c.level).toBe(3);
    expect(c.slip.state).toBe('free');
    expect(c.tiles.filter((x) => x.can).map((x) => x.kind)).toEqual(['skiff', 'cog', 'pathfinder']);
    expect(c.tiles.find((x) => x.kind === 'pathfinder')!.short).toBeGreaterThan(0);
    expect(c.tiles.find((x) => x.kind === 'frigate')).toMatchObject({ can: false, need: 'yard.why-level', show: true });
  });
});
