// The block half's prepared scene opened as the shell opens it (`readyScene`, seed 7): what order 05b says is set up.
import { describe, expect, test } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights-api';
import { CARGO, CHAIN } from '@/empire/lights/lighthouses/tuning';
import { resolveDressing, resolveShape } from '@/resolve/index';
import dryLamp from './dry-lamp/dry-lamp.rules';
import fallenTower from './fallen-tower/fallen-tower.rules';
import firstlight from './firstlight/firstlight.rules';
import { footLay, pierLoads } from './price';
import scene, { BLOCKS, GOLD, N, UP } from './price-blocks.scene';

describe("The block half's scene", () => {
  test('numbers 1 and 2 lit, 20 of number 3\'s 40 blocks up, 2,000 gold, 30 blocks, the boat at her berth with nothing aboard: a boatload of ten loads and is carried up', () => {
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
    const three = chain.find((l) => l.n === N)!;
    expect(e.finds().relit).toEqual([chain.find((l) => l.n === 1)!.id, chain.find((l) => l.n === 2)!.id]);
    expect(e.gold).toBe(GOLD);
    expect(e.blocks).toBe(BLOCKS);
    // Part paid: two boatloads set down, two owed, the gold not yet asked; it is the one pointed out.
    const wants = CHAIN.carried[N]!.find((c) => c.what === 'blocks')!.count;
    expect(e.owed(three.id)).toEqual({ blocks: wants - UP });
    expect(three.state).toBe('contested');
    expect(e.relightBlock(three.id)).toBe('owed');
    expect(e.nextLighthouse()?.id).toBe(three.id);
    expect(e.finds().seen).toContain(three.id);
    // She lies at her berth (no pose kept), nothing aboard; the pier holds one boatload of blocks and no oil.
    expect(state.voyage).toBeUndefined();
    expect(e.aboard()).toEqual({ oil: 0, blocks: 0, craft: 'first' });
    expect(r.look.on).toBe('boat');
    expect(pierLoads(e)).toEqual([{ what: 'blocks', left: wants - UP, n: CARGO.blocks.trip.first, gold: 0 }]);
    // Two courses stand at its foot, a third once this boatload is up.
    expect(footLay(0, 0, 0, { blocks: UP }).courses).toHaveLength(2);
    expect(e.load('blocks')).toBe(CARGO.blocks.trip.first);
    expect(e.blocks).toBe(BLOCKS - CARGO.blocks.trip.first);
    expect(e.aboard()).toEqual({ oil: 0, blocks: 10, craft: 'first' });
    expect(e.carryUp(three.id)).toEqual({ oil: 0, blocks: 10 });
    expect(e.owed(three.id)).toEqual({ blocks: wants - UP - 10 });
  });
});
