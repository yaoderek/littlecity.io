// Home 06b6's scene (./ripe.scene.ts), opened as the shell opens a prepared scene (as ./first-sale.test.ts
// does): a crop ripe, gold on the bar, every note before the ripe one said; by day and with `at=night`.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';
import { PAST_RIPE } from './ripe.scene';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(seed: number, at: string) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=ripe&seed=${seed}${at ? `&at=${at}` : ''}`), NOW, []);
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

describe.each([7, 12])('ready=ripe, seed %i', (seed) => {
  test.each(['', 'night'])('a crop ripe, gold on the bar, the ripe note next (at=%s)', (at) => {
    const { e, taught, part } = open(seed, at);
    const why = JSON.stringify({ gold: e.gold, ripe: e.ripe().map((r) => r.kind), part });
    expect(e.chapter, why).toBe(3); // (049026db) a Stall earning ends chapter 2
    expect(e.gold, why).toBeGreaterThan(0);
    expect(e.ripe().length, why).toBeGreaterThan(0);
    expect(taught).toEqual(expect.arrayContaining([...PAST_RIPE]));
    expect(taught).not.toContain('ripe');
    expect(taught).not.toContain('town-ripe');
    if (at === 'night') expect(part, why).toBe('night');
  });
});
