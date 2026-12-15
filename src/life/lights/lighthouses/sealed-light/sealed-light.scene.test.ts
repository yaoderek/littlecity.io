// The Sealed Light's three prepared scenes (order Lighthouses 09), opened as the shell opens them on seed 7: lying
// off number 9 with her cogs astern, sealed (guarded, its card naming the Big One), broken (its price offered), relit (its
// Monument given). (Breaking it by the drawer is ./sealed-light.test.ts; the drop in the game, the order's line 3.)
import { beforeAll, describe, expect, test } from 'vitest';
import { readyScene, Stage } from '@/app/lights-ready';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import fleet from '../../fighting/fleet/fleet.rules';
import powers from '../../fighting/powers/powers.rules';
import sealed, { N } from './sealed-light.rules';
import scene, { GOLD } from './sealed-light.scene';
import brokenScene from './sealed-light-broken.scene';
import won from './sealed-light-won.scene';

const NOW = 1_700_000_000_000;
beforeAll(async () => {
  await loadContentRules();
});

let sea: Stage | null = null;
type Voyage = { x: number; z: number };
function open(s: typeof scene): { e: Empire; voyage: Voyage | null } {
  const r = readyScene(s.from, 7, NOW, [], s);
  const { plan } = r.boot;
  const voyage = ((r.boot.state as { voyage?: Voyage }).voyage ?? null) as Voyage | null;
  const e = createEmpire(7, JSON.parse(JSON.stringify(r.boot.state.empire)), NOW);
  const height = (sea ??= new Stage(7)).g.terrain.height;
  e.setWater((x, z) => x >= 0 && z >= 0 && x < EMPIRE_SIZE && z < EMPIRE_SIZE && height[x + z * EMPIRE_SIZE] === 0);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setFinds(plan.finds);
  e.setLighthouses(plan.lighthouses ?? []);
  let clock = 0;
  for (let i = 0; i < 2; i++) {
    clock += 0.25;
    e.tick(NOW + clock * 1000, clock);
  }
  return { e, voyage };
}
const nine = (e: Empire) => e.lighthouses().find((l) => l.n === N)!;
const monuments = (e: Empire) => e.specials().find((s) => s.piece === 'monument')?.held ?? 0;

describe("the Sealed Light's scenes", () => {
  test('sealed-light: off number 9, her cogs astern, sealed and guarded, gold for the Big One and the price', { timeout: 120_000 }, () => {
    const { e, voyage } = open(scene);
    const me = nine(e);
    expect(me.state).toBe('dead');
    expect(contentOf(e, sealed)!.broken()).toBe(false);
    expect(e.relightBlock(me.id)).toBe('guarded');
    expect(e.gold).toBe(GOLD);
    expect(GOLD).toBeGreaterThanOrEqual(4000 + contentOf(e, powers)!.price('big-one'));
    // Lying off it, her three cogs astern.
    expect(Math.hypot(voyage!.x - (me.x + 0.5), voyage!.z - (me.z + 0.5))).toBeLessThan(7);
    const cogs = contentOf(e, fleet)!.ships().filter((s) => s.kind === 'cog');
    expect(cogs).toHaveLength(3);
    for (const c of cogs) expect(Math.hypot(c.x - voyage!.x, c.z - voyage!.z)).toBeLessThan(12);
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) expect(e.lighthouses().find((l) => l.n === n)?.state).toBe('lit');
  });

  test('sealed-light-broken: broken open, its price offered', { timeout: 120_000 }, () => {
    const { e } = open(brokenScene);
    const me = nine(e);
    expect(contentOf(e, sealed)!.broken()).toBe(true);
    expect(e.relightBlock(me.id)).toBeNull();
    expect(e.lighthousePrice(me.id)?.gold).toBe(4000);
    expect(monuments(e)).toBe(0);
  });

  test('sealed-light-won: relit, the Monument given', { timeout: 120_000 }, () => {
    const { e } = open(won);
    expect(nine(e).state).toBe('lit');
    expect(monuments(e)).toBe(1);
  });
});
