// (World 12) The start's prepared scenes on the harbour home (landing 6), opened as the shell opens them (as
// src/app/ready/every-scene/check.ts does) on seeds 7, 1 and 12: none throws, each is on the new Empire's landing.
// What each scene promises is held by its own test.
import '@/life/lights/towns/grow';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { setBuildGate } from '@/world/world';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { loadContentRules } from '@/empire/lights/shared/content';
import { generateLanding, LANDING, landingOnChart } from '@/world/big/empire-world';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';

const NOW = 1_800_000_000_000;
const START = ['stall-empty', 'dock-guide', 'yard-guide', 'yard-grow', 'bread-field', 'bread-mill', 'bread-sold', 'set-sail', 'helm-entry', 'harbour-full'];

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

test.each([7, 1, 12])('seed %i: the start’s scenes open on the harbour home', (seed) => {
  const land = landingOnChart(generateLanding(seed, { landing: LANDING }).landing);
  const bad: string[] = [];
  for (const id of START) {
    try {
      const boot = readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=${seed}`), NOW, []);
      let clock = NOW + 300;
      const shape = resolveShape(boot.world, boot.terrain);
      const run = runLights(boot, boot.world, shape, () => {}, () => clock);
      run.dressed(boot.world, shape, resolveDressing(shape));
      let phase = (boot.state.sky as { phase: number } | undefined)?.phase ?? 0.3;
      for (let i = 0; i < 2; i++) {
        clock += 250;
        phase = (phase + 0.25 / 480) % 1;
        const k = skyNow(phase);
        run.empire.sky(k.part, k.progress);
        run.frame(0.25);
      }
      if (boot.state.landing !== LANDING) bad.push(`${id}: landing ${String(boot.state.landing)}`);
      if (JSON.stringify(boot.plan.landing) !== JSON.stringify(land)) bad.push(`${id}: not the new Empire's landing`);
    } catch (e) {
      bad.push(`${id} throws: ${(e as Error).stack?.split('\n').slice(0, 3).join(' ')}`);
    }
  }
  expect(bad).toEqual([]);
}, 600_000);
