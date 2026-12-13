// The price's prepared scene opened as the shell opens it (`readyScene`, seed 7): what order 05 says is set up.
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights-api';
import { CARGO, CHAIN } from '@/empire/lights/lighthouses/tuning';
import { resolveDressing, resolveShape } from '@/resolve/index';
import dryLamp from './dry-lamp/dry-lamp.rules';
import fallenTower from './fallen-tower/fallen-tower.rules';
import firstlight from './firstlight/firstlight.rules';
import scene, { BLOCKS, GOLD, N, UP } from './price.scene';

describe("The price's scene", () => {
  test('number 1 lit, 2 of number 2\'s 4 casks up, 2,000 gold, 30 blocks, the boat at her berth with nothing aboard: one boatload loads', () => {
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const { plan, state, world, terrain } = r.boot;
    const e = createEmpire(7, state.empire, 1_700_000_000_000, [firstlight, dryLamp, fallenTower]);
    e.setFire(plan.landing.fire.x, plan.landing.fire.z);
    e.setFinds(plan.finds);
    e.setLighthouses(plan.lighthouses ?? []);
    // (Her blocks are counted against what stands: the rules must see the town.)
    const shape = resolveShape(world, terrain);
    e.see(world, shape, resolveDressing(shape), null);
    const chain = e.lighthouses();
    const one = chain.find((l) => l.n === 1)!, two = chain.find((l) => l.n === N)!;
    expect(e.finds().relit).toEqual([one.id]);
    expect(e.gold).toBe(GOLD);
    expect(e.blocks).toBe(BLOCKS);
    expect(e.kit).toEqual({ oil: true, glass: true, grapnel: true });
    // Part paid: two casks set down, two owed, the gold not yet asked.
    const casks = CHAIN.carried[N]!.find((c) => c.what === 'oil')!.count;
    expect(e.owed(two.id)).toEqual({ oil: casks - UP });
    expect(e.relightBlock(two.id)).toBe('owed');
    expect(e.nextLighthouse()?.id).toBe(two.id);
    expect(e.finds().seen).toContain(two.id);
    // She lies at her berth (no pose kept), nothing aboard.
    expect(state.voyage).toBeUndefined();
    expect(e.aboard()).toEqual({ oil: 0, blocks: 0, craft: 'first' });
    expect(r.look.on).toBe('boat');
    // One boatload: two casks, 50 gold a cask.
    expect(e.load('oil')).toBe(CARGO.oil.trip.first);
    expect(e.gold).toBe(GOLD - CARGO.oil.gold * CARGO.oil.trip.first);
    expect(e.aboard()).toEqual({ oil: 2, blocks: 0, craft: 'first' });
    expect(e.carryUp(two.id)).toEqual({ oil: 2, blocks: 0 });
    expect(e.relightBlock(two.id)).toBeNull();
  });
});
