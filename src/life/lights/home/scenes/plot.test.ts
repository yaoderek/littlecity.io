// Home 06a2: the Orchard's pencilled plot (src/life/lights/shore/pencil.system.ts `plotFor`) and the squares
// the guide marks in it (src/life/lights/shore/pencil.ts `plotTrees`), on the first morning's town
// (./settlers.scene.ts), worked out as the page works it out. The plot lies on good ground, and when the last
// marked square is planted the Orchard is found.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { columnIndex, key, keyX, keyZ, setMapSize } from '@/core/grid';
import { MAT } from '@/core/world';
import { loadContentRules } from '@/empire/lights/shared/content';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { layBeach } from '@/life/lights/beach';
import { plotTrees } from '@/life/lights/shore/pencil';
import { plotFor } from '@/life/lights/shore/pencil.system';
import { createDistrictResolver } from '@/resolve/districts';
import { applyEdit, setBuildGate } from '@/world/world';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe.each([7, 1, 12])('the Orchard\'s plot, seed %i', (seed) => {
  test('on lit grass, off the strand, clear of the wreck and the fire, on no tree or building; its six marked squares planted, the Orchard is found', () => {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=settlers&seed=${seed}`), NOW, []);
    let clock = NOW + 300;
    const resolver = createDistrictResolver(boot.terrain);
    let world = boot.world, shape = resolver.update(world);
    const run = runLights(boot, world, shape, () => {}, () => clock);
    run.dressed(world, shape, resolver.poll()!.dressing);
    const e = run.empire;
    expect(e.knows('orchard')).toBe(false);

    // Beside her newest house, as the almanac's tap pencils it (pencilEntry).
    let at: number | null = null, newest = -1;
    for (const [c, b] of shape.world.blocks) {
      if (b.kind !== 'house' || b.seq <= newest) continue;
      newest = b.seq;
      at = c;
    }
    expect(at).not.toBeNull();
    const fire = boot.plan.landing.fire, wreck = layBeach(boot.terrain, boot.plan.landing, seed).wreck;
    const plot = plotFor(shape, at!, 'orchard', (x, z) => run.landClear(x, z), { fire, wreck })!;
    expect(plot).not.toBeNull();
    const why = JSON.stringify({ plot, fire, wreck: { x: wreck.x, z: wreck.z }, house: [keyX(at!), keyZ(at!)] });

    const stands = new Set<string>();
    for (const c of world.blocks.keys()) stands.add(`${keyX(c)},${keyZ(c)}`);
    const levels = new Set<number>();
    for (let z = plot.z0; z <= plot.z1; z++)
      for (let x = plot.x0; x <= plot.x1; x++) {
        expect(boot.terrain.material[columnIndex(x, z)], why).toBe(MAT.grass);
        levels.add(boot.terrain.height[columnIndex(x, z)]!);
        expect(stands.has(`${x},${z}`), why).toBe(false);
        expect(Math.hypot(x + 0.5 - wreck.x, z + 0.5 - wreck.z), why).toBeGreaterThanOrEqual(4.5);
        expect(Math.hypot(x - fire.x, z - fire.z), why).toBeGreaterThanOrEqual(3);
      }
    // Her town can reach it: within a few squares of the house.
    expect(Math.max(plot.x0 - keyX(at!), keyX(at!) - plot.x1, plot.z0 - keyZ(at!), keyZ(at!) - plot.z1), why).toBeLessThanOrEqual(8);

    const trees = plotTrees(plot);
    expect(trees).toHaveLength(6);
    trees.forEach((q, i) => {
      expect(q.x >= plot.x0 && q.x <= plot.x1 && q.z >= plot.z0 && q.z <= plot.z1, why).toBe(true);
      // Not before the last one (or the last but one, where a wild tree stands on the plot's own grid: seed 7).
      if (i < 5) expect(e.knows('orchard'), `${why} after ${i} trees`).toBe(false);
      const y = boot.terrain.height[columnIndex(q.x, q.z)]!;
      world = applyEdit(world, boot.terrain, { type: 'placeBlock', cell: key(q.x, y, q.z), kind: 'tree', color: 'auto', from: null });
      shape = resolver.update(world);
      run.update(world, shape);
      run.dressed(world, shape, resolver.poll()!.dressing);
      clock += 250;
      run.frame(0.25);
    });
    for (let i = 0; i < 40 && !e.knows('orchard'); i++) {
      clock += 250;
      run.frame(0.25);
    }
    // NOT DONE on seed 12 (06a2's Result): with one house lit, the only grass within reach has a step in it, and
    // six trees across a step are not an orchard (src/rules/urban/orchards.fact.ts). Where the plot is level, it is found.
    if (levels.size === 1 || seed !== 12) expect(e.knows('orchard'), why).toBe(true);
    else expect(e.knows('orchard'), 'seed 12 now finds its Orchard on the first morning: take this branch out').toBe(false);
  });
});
