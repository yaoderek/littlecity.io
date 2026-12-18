// (Sea 33) `ready=hail-lights` opened as the shell opens a prepared scene: the first survivor town friendly and hailed,
// its shore lit; at the shell, land in the ring round it is hers to build on, its own ground theirs, and the boat off its pier.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { TOWN_REACH } from '@/empire/light';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { HAIL_OFF } from '../hail.scene';
import hailLight, { HAIL_LIGHT } from './hail-light.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe('ready=hail-lights, seed 7', () => {
  test('the town hailed and lit: the ring of land round it hers to build on, its own ground theirs; the boat off its pier', () => {
    const boot = readyBoot(new URLSearchParams('empire=new&ready=hail-lights&seed=7'), NOW, []);
    const resolver = createDistrictResolver(boot.terrain);
    const shape = resolver.update(boot.world);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolver.poll()!.dressing);
    run.frame(0.25);
    const e = run.empire;
    const town = boot.plan.towns![0]!;
    expect(neighboursOf(e).hailed(town.id)).toBe(true);
    expect(e.towns().find((t) => t.id === town.id)!.stance).toBe('friendly');
    expect(contentOf(e, hailLight)!.lit(town.id)).toBe(true);
    const size = boot.plan.size;
    const h = boot.terrain.height;
    let ring = 0, theirs = 0;
    for (let dz = -HAIL_LIGHT.land; dz <= HAIL_LIGHT.land; dz++)
      for (let dx = -HAIL_LIGHT.land; dx <= HAIL_LIGHT.land; dx++) {
        const x = Math.round(town.x) + dx, z = Math.round(town.z) + dz, d = Math.hypot(x - town.x, z - town.z);
        if (h[x + z * size]! <= 0) continue;
        if (d < TOWN_REACH - 1) {
          expect(run.landMask.theirs!(x, z)).toBe(true);
          theirs++;
        } else if (d > TOWN_REACH + 1 && d < HAIL_LIGHT.land - 1) {
          expect(run.landClear(x, z)).toBe(true);
          ring++;
        }
      }
    expect(theirs).toBeGreaterThan(20);
    expect(ring).toBeGreaterThan(20);
    const v = boot.state.voyage as { x: number; z: number };
    expect(Math.hypot(v.x - (town.berth.x + 0.5), v.z - (town.berth.z + 0.5))).toBeCloseTo(HAIL_OFF, 3);
  });
});
