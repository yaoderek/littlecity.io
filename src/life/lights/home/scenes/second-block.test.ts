// Home 05's scenes (./second-block.scene.ts, ./almanac.scene.ts), opened as the shell opens a prepared scene
// (src/app/lights-ready.test.ts): the rules from the boot's snapshot, shown the town, a few frames played.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import firstShape from '../first-shape/first-shape.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(id: string, seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=${seed}`), NOW, []);
  let clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  let phase = (boot.state.sky as { phase: number }).phase;
  for (let i = 0; i < 2; i++) {
    clock += 250;
    phase = (phase + 0.25 / 480) % 1;
    const k = skyNow(phase);
    run.empire.sky(k.part, k.progress);
    run.frame(0.25);
  }
  const e = run.empire;
  return { e, part: skyNow(phase).part, shapes: contentOf(e, firstShape)?.found() ?? [], found: ((e.snapshot() as { discovered?: string[] }).discovered ?? []) };
}

describe('ready=second-block', () => {
  // (Seed 23's first plot stands on a height above the strand: a lone roof there is the rules' Lookout cottage.)
  for (const seed of [7, 1, 12, 23]) {
    test(`seed ${seed}: by day, one roof by the fire, five Blocks, nothing found yet, no almanac button`, () => {
      const { e, part, shapes, found } = open('second-block', seed);
      expect(['day', 'dusk']).toContain(part);
      expect(e.chapter).toBe(1);
      expect(e.blocks).toBe(5);
      expect(e.homes).toBeGreaterThanOrEqual(1);
      expect(shapes).toEqual([]);
      expect(found).toEqual([]);
      // (The almanac's button comes with the first Discovery: src/ui/lights/almanac.ts, `refresh`.)
      expect(e.knows('almanac') || e.knows('shape')).toBe(false);
    });
  }
});

describe('ready=almanac', () => {
  test('seed 7: three Discoveries on the first afternoon, Blocks to try the next with', () => {
    const { e, shapes, found } = open('almanac', 7);
    const why = JSON.stringify({ shapes, found, suggestions: e.suggestions().map((s) => s.entry) });
    expect(shapes.length + found.length, why).toBeGreaterThanOrEqual(3);
    expect(shapes, why).toEqual(['beside', 'top']);
    expect(found, why).toContain('orchard');
    // (Nothing written: the count is what the rules gave.)
    expect(e.blocks, why).toBeGreaterThanOrEqual(3);
    expect(e.suggestions().length, why).toBeGreaterThan(0);
  });
});
