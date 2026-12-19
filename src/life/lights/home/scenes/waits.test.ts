// Home 06b7's scene (./waits.scene.ts), opened as the shell opens a prepared scene (as ./ripe.test.ts does): the
// ripe town, with the town's waits still to say.
import { afterAll, beforeAll, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { PAST_RIPE } from './ripe.scene';
import { WAITS } from './waits.scene';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=waits&seed=${seed}`), NOW, []);
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  const phase = (boot.state.sky as { phase: number }).phase;
  const k = skyNow(phase);
  run.empire.sky(k.part, k.progress);
  run.frame(0.25);
  const taught = ((boot.state as { guide?: { taught?: string[] } }).guide?.taught ?? []) as string[];
  return { e: run.empire, taught, part: k.part };
}

test.each([7, 12])('ready=waits, seed %i: a crop ripe, the waits left to say', (seed) => {
  const { e, taught } = open(seed);
  const why = JSON.stringify({ gold: e.gold, ripe: e.ripe().map((r) => r.kind) });
  expect(e.chapter, why).toBe(3); // (049026db) a Stall earning ends chapter 2
  expect(e.ripe().length, why).toBeGreaterThan(0);
  expect(taught).toEqual(expect.arrayContaining(PAST_RIPE.filter((id) => !WAITS.includes(id))));
  for (const id of WAITS) expect(taught).not.toContain(id);
});
