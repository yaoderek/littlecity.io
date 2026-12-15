// Home 06b: the scene `ready=town` (src/app/lights-ready.ts): chapter 2, twelve people and more, three goods
// made. (Slice 03b: the Flag, the wishes and the first chain are cut; none of them is in the town.)
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(scene: string, seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}&seed=${seed}`), NOW, []);
  let clock = NOW + 300;
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  let phase = (boot.state.sky as { phase: number }).phase;
  const play = (seconds: number): void => {
    for (let t = 0; t < seconds; t += 0.25) {
      clock += 250;
      phase = (phase + 0.25 / 480) % 1;
      const k = skyNow(phase);
      run.empire.sky(k.part, k.progress);
      run.frame(0.25);
    }
  };
  play(0.5);
  return { e: run.empire, play, boot };
}

describe('ready=town', () => {
  // (Home 06b4) Seed 12's landing has no room for the wheat field where seed 7's stands: the scene lays it a few
  // columns off, as a player would, so its orchard and field stand there too.
  test.each([7, 12])('seed %i: chapter 2, a town of twelve and more, its orchard and wheat field standing, no Flag', (seed) => {
    const { e, play } = open('town', seed);
    play(2);
    const why = JSON.stringify({ people: e.people, kinds: e.producers().map((p) => p.kind), specials: e.specials() });
    expect(e.chapter, why).toBeGreaterThanOrEqual(2);
    expect(e.people, why).toBeGreaterThanOrEqual(12);
    expect(e.producers().some((p) => p.kind === 'orchard'), why).toBe(true);
    expect(e.producers().some((p) => p.kind === 'wheat-field'), why).toBe(true);
    expect(e.specials().some((s) => (s.piece as string) === 'flag'), why).toBe(false);
  });

  // (Home 06b4) Its past behind it: the first Block bought through the rules, and the guide past chapter 2's
  // first notes, so none is said again when it opens.
  test.each([7, 12])('seed %i: the first sale and the Block are past; the guide holds them taught', (seed) => {
    const { e, boot } = open('town', seed);
    expect(e.knows('buying')).toBe(true);
    const taught = (boot.state as { guide?: { taught?: string[] } }).guide?.taught ?? [];
    expect(taught).toEqual(expect.arrayContaining(['sail', 'stall-earns', 'buy-block', 'ripe']));
    for (const cut of ['flag', 'wish', 'chain-field', 'chain-carried']) expect(taught).not.toContain(cut);
  });
});

describe.each([7, 12])('ready=first-sale, seed %i', (seed) => {
  test('no Flag is held: the rules no longer give one', () => {
    const { e, play } = open('first-sale', seed);
    play(2);
    expect(e.chapter).toBe(2);
    expect(e.specials().some((s) => (s.piece as string) === 'flag')).toBe(false);
  });
});
