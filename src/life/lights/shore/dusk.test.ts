// `ready=dusk` (./dusk.scene.ts), opened as the shell opens a prepared scene: a minute before the first night
// falls, the dusk at its very start, one roof standing. (Since Slice 04 the roof ends chapter 1, so the rules count the
// first night passed: it holds nothing up.)
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { loadContentRules } from '@/empire/lights/shared/content';
import { FIRST_DARK } from '@/empire/lights/sky';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { BEFORE_DARK } from './dusk.scene';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

describe('ready=dusk', () => {
  test.each([7, 12])('seed %i opens a minute before nightfall, at the dusk\'s start, with its roof', (seed) => {
    const boot = readyBoot(new URLSearchParams(`empire=new&ready=dusk&seed=${seed}`), NOW, []);
    expect(boot.state.play).toBe(FIRST_DARK - BEFORE_DARK);
    const sky = skyNow((boot.state.sky as { phase: number }).phase);
    expect(sky.part).toBe('dusk');
    expect(sky.progress).toBeLessThan(0.05);
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolveDressing(shape));
    expect(run.empire.homes).toBeGreaterThanOrEqual(1);
    expect(run.empire.night).toBe(1);
  }, 120_000);
});
