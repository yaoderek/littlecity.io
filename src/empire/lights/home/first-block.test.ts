// Home 06a3: the first Blocks' price, sized on the first morning. The first-sale scene
// (src/life/lights/home/scenes/first-sale.scene.ts) opened as the shell opens it: one Stall worked, no gold yet;
// from its first sale, the first Block can be bought within 35 to 80 seconds on seeds 7, 1 and 12 (40 before Home 12).
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=first-sale&seed=${seed}`), NOW, []);
  let clock = NOW + 300;
  const shape = resolveShape(boot.world, boot.terrain);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolveDressing(shape));
  let phase = (boot.state.sky as { phase: number }).phase;
  const play = (seconds: number, until?: () => boolean): number => {
    let t = 0;
    for (; t < seconds && !until?.(); t += 0.25) {
      clock += 250;
      phase = (phase + 0.25 / 480) % 1;
      const k = skyNow(phase);
      run.empire.sky(k.part, k.progress);
      run.frame(0.25);
    }
    return t;
  };
  play(0.5);
  return { e: run.empire, play };
}

describe.each([7, 1, 12])('the first Block after the first sale, seed %i', (seed) => {
  test('one Stall: the first Block can be bought 35 to 80 seconds after the first sale', { timeout: 120_000 }, () => {
    const { e, play } = open(seed);
    expect(e.gold).toBe(0);
    expect(e.producers().filter((p) => p.kind === 'stall').length).toBe(1);
    play(20, () => e.gold > 0);
    expect(e.gold).toBeGreaterThan(0);
    const price = e.blockPrice(1);
    const wait = play(200, () => e.gold >= price);
    const why = JSON.stringify({ seed, price, wait, gold: e.gold, rate: e.producers().find((p) => p.kind === 'stall')?.rate });
    // (Home 12) Every place works now: the orchard and hives feed the Stall from the start, so the first Block
    // comes sooner than the 40 s the price was sized for (52 s before, 37.5 to 39.5 s now on seeds 7, 1, 12;
    // prices are not retuned in Home 12, the director's call).
    expect(wait, why).toBeGreaterThanOrEqual(35);
    expect(wait, why).toBeLessThanOrEqual(80);
    expect(e.buyBlocks(1), why).toBe(true);
  });
});
