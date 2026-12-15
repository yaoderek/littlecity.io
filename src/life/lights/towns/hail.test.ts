// The hail's scene `ready=hail` (./hail.scene.ts), opened as the shell opens a prepared scene: chapter 4, the
// first survivor town not met and not hailed, her smoke's town, and the boat five columns off her pier.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { neighboursOf } from '@/empire/lights/neighbours/rules';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { HAIL_OFF } from './hail.scene';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe.each([7, 1])('ready=hail, seed %i', (seed) => {
  test('chapter 4, the first town unmet and unhailed, the boat five columns off her pier', () => {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=hail&seed=${seed}`), NOW, []);
    const resolver = createDistrictResolver(boot.terrain);
    const shape = resolver.update(boot.world);
    const clock = NOW + 300;
    const run = runLights(boot, boot.world, shape, () => {}, () => clock);
    run.dressed(boot.world, shape, resolver.poll()!.dressing);
    run.frame(0.25);
    const e = run.empire;
    const town = boot.plan.towns![0]!;
    expect(e.chapter).toBe(4);
    expect(e.towns().find((t) => t.id === town.id)!.met).toBe(false);
    expect(neighboursOf(e).hailed(town.id)).toBe(false);
    const v = boot.state.voyage as { x: number; z: number };
    expect(Math.hypot(v.x - (town.berth.x + 0.5), v.z - (town.berth.z + 0.5))).toBeCloseTo(HAIL_OFF, 3);
  });
});
