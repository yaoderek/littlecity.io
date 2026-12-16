// (Sea 23) The two scenes open as the shell opens them (src/app/lights-ready.ts `readyScene`), seed 7: `moor-dock`
// with her pier standing and her boat saved at the landing's berth (so the voyage lays her alongside it, clear of its
// docks); `skiff-harbour` the same, with a home standing empty and no boat yet sent for (the page's turns send her).
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { readyScene } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { loadContentRules } from '@/empire/lights/shared/content';
import { builtOnWater, depthIn } from '@/empire/voyage/solid';
import { hullOf } from '@/empire/voyage/sailing';
import { createVoyage } from '@/empire/voyage/voyage';
import { layBeach } from '@/life/lights/beach';
import moorDock from './moor-dock.scene';
import skiffHarbour from './skiff-harbour.scene';

const NOW = 1_700_000_000_000;
beforeAll(async () => void (await loadContentRules()));
afterAll(() => setMapSize(48));

function open(scene: typeof moorDock) {
  const r = readyScene(scene.from, 7, NOW, [], scene);
  const { plan, terrain, world, state } = r.boot;
  // (The shell's Empire, told the world as the shell tells it.)
  const e = createEmpire(7, JSON.parse(JSON.stringify(state.empire)), NOW);
  e.setFire(plan.landing.fire.x, plan.landing.fire.z);
  e.setFinds(plan.finds);
  e.setWater((x, z) => x >= 0 && z >= 0 && x < plan.size && z < plan.size && terrain.height[x + z * plan.size] === 0);
  const shape = resolveShape(world, terrain);
  e.see(world, shape, resolveDressing(shape), null);
  return { r, e, plan, terrain, world, state };
}

describe('Sea 23 scenes', () => {
  test('moor-dock: her pier stands; the voyage opens with her alongside it, clear of its docks, and she lies still', () => {
    const { r, e, plan, terrain, world, state } = open(moorDock);
    expect(r.look).toBeTruthy();
    expect(e.boat.repaired).toBe(true);
    const pb = e.pierBerth();
    expect(pb).toBeTruthy();
    const field = { look: () => false, seen: () => true, version: 0 };
    const v = createVoyage({ plan, height: terrain.height, material: terrain.material, atSea: builtOnWater(world.blocks.keys(), terrain.height, plan.size, world.blocks), field, rules: e, saved: state.voyage ?? null, wreck: layBeach(terrain, plan.landing, 7).wreck });
    const [long, beam] = hullOf('first');
    v.step(1 / 30, { dirX: 1, dirZ: 0, strength: 0.8 });
    expect(Math.hypot(v.first.x - pb!.x, v.first.z - pb!.z)).toBeLessThan(0.01);
    expect(depthIn(v.solid, { x: v.first.x, z: v.first.z, heading: v.first.heading, long, beam })).toBeLessThanOrEqual(0.02);
    const at = { ...v.first };
    for (let t = 0; t < 20; t += 1 / 30) v.step(1 / 30, { dirX: 1, dirZ: 0, strength: 0.8 });
    expect(v.first).toMatchObject({ x: at.x, z: at.z, heading: at.heading });
  });

  test('skiff-harbour: a home stands empty, her pier stands, and no boat is yet on her way', () => {
    const { e, state } = open(skiffHarbour);
    expect((state.empire as { sail: unknown }).sail).toBeNull();
    expect(e.pierBerth()).toBeTruthy();
  });
});
