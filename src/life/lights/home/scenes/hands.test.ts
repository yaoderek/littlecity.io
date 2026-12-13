// The hands scene (./hands.scene.ts), opened as the shell opens a prepared scene (src/app/lights-ready.test.ts):
// the rules from the boot's snapshot, shown the town and its dressing, a few frames played with the sky.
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
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=hands&seed=${seed}`), NOW, []);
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
  return { boot, e: run.empire, part: skyNow(phase).part };
}

describe('ready=hands', () => {
  test('morning: three people, two houses, a ripe orchard, trees offered, 0 Blocks, no gold yet', () => {
    const { e, part } = open(7);
    const why = JSON.stringify({ people: e.people, homes: e.homes, ripe: e.ripe().map((r) => r.kind), producers: e.producers().map((p) => p.kind) });
    expect(['dawn', 'day']).toContain(part);
    expect(e.chapter, why).toBe(2);
    expect(e.people, why).toBe(3);
    expect(e.homes, why).toBe(3);
    expect(e.blocks).toBe(0);
    expect(e.gold).toBe(0);
    expect(e.knows('gold')).toBe(false);
    expect(e.ripe().some((r) => r.kind === 'orchard'), why).toBe(true);
    const hands = e.hands();
    expect(hands.some((h) => h.kind === 'fell'), JSON.stringify(hands)).toBe(true);
    expect(hands.some((h) => h.kind === 'ripe'), JSON.stringify(hands)).toBe(true);
  });
});
