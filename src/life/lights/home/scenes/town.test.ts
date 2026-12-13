// Home 06b: the scene `ready=town` (src/app/lights-ready.ts) is ready for the Flag: chapter 2, twelve people
// and more, three goods made, the Flag held and unplanted; so the bar offers it and the guide says so.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { createDistrictResolver } from '@/resolve/districts';
import { FLAG_GOODS, FLAG_PEOPLE, flagOffered, goodsMade } from '@/ui/lights/guide/offer';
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
  return { e: run.empire, play };
}

describe('ready=town', () => {
  test('seed 7: the town is ready for the Flag: offered on the bar, held, not yet planted', () => {
    const { e, play } = open('town', 7);
    play(2);
    const why = JSON.stringify({ people: e.people, kinds: e.producers().map((p) => `${p.kind}${p.staffed ? '' : '(shut)'}`), specials: e.specials() });
    expect(e.chapter, why).toBe(2);
    expect(e.people, why).toBeGreaterThanOrEqual(FLAG_PEOPLE);
    expect(goodsMade(e.producers(), e.links()), why).toBeGreaterThanOrEqual(FLAG_GOODS);
    expect(e.specials().find((s) => s.piece === 'flag')?.held, why).toBeGreaterThan(0);
    expect(e.knows('flag'), why).toBe(false);
    expect(flagOffered(e), why).toBe(true);
  });

  // Seed 12's landing has no room for the scene's orchard and wheat field where seed 7's stand (the scene is
  // the shell's, src/app/lights-ready.ts): the people are there and the Flag is held, but two goods are made,
  // so the Flag waits off the bar for a third.
  test('seed 12: the people and the Flag are there; the bar offers the Flag only with three goods made', () => {
    const { e, play } = open('town', 12);
    play(2);
    expect(e.chapter).toBe(2);
    expect(e.people).toBeGreaterThanOrEqual(FLAG_PEOPLE);
    expect(e.specials().find((s) => s.piece === 'flag')?.held).toBeGreaterThan(0);
    expect(flagOffered(e)).toBe(goodsMade(e.producers(), e.links()) >= FLAG_GOODS);
  });
});

describe.each([7, 12])('ready=first-sale, seed %i', (seed) => {
  test('the Flag is not on offer at the first sale (the rules hold one from the morning chapter 2 opens)', () => {
    const { e, play } = open('first-sale', seed);
    play(2);
    expect(e.chapter).toBe(2);
    expect(e.specials().find((s) => s.piece === 'flag')?.held).toBeGreaterThan(0);
    expect(flagOffered(e)).toBe(false);
  });
});
