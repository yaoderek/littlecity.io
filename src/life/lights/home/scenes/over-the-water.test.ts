// The over-the-water scene (./over-the-water.scene.ts), opened as the shell opens a prepared scene
// (src/app/lights-ready.test.ts): the rules from the boot's snapshot, shown the town and its dressing, a few frames played.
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
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=over-the-water&seed=${seed}`), NOW, []);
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
  return { boot, e: run.empire };
}

describe('ready=over-the-water', () => {
  test('four empty houses across the channel, nobody can walk there; eight people wait with no home', () => {
    const { e } = open(7);
    const housed = e.homeTowns().reduce((a, t) => a + t.people, 0);
    const why = JSON.stringify({ people: e.people, homes: e.homes, housed, unreached: e.unreached(), carrying: e.carrying() });
    expect(e.unreached().length, why).toBe(4);
    expect(e.people - housed, why).toBe(8);
    expect(e.carrying(), why).toBe(0);
    // The boat takes them over: all eight aboard, then set down by the island's cottages.
    expect(e.embark(8), why).toBe(8);
    expect(e.land(8, e.unreached()[0]!.at), why).toBe(8);
    expect(e.unreached(), why).toEqual([]);
  });
});
