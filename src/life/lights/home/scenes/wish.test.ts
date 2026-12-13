// Home 06b's scene `ready=wish` (./wish.scene.ts), opened as the shell opens a prepared scene: the first chain
// stands and carries, the idea `chain` is known, and a home shows a wish the almanac can answer.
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
  const taught = ((boot.state as { guide?: { taught?: string[] } }).guide?.taught ?? []) as string[];
  return { e: run.empire, play, taught };
}

describe.each([7, 12])('ready=wish, seed %i', (seed) => {
  test('the first chain stands and carries, and a home wishes for something the almanac can answer', () => {
    const { e, play, taught } = open('wish', seed);
    play(2);
    const kinds = e.producers().map((p) => `${p.kind}${p.staffed ? '' : '(shut)'}`);
    const why = JSON.stringify({ kinds, links: e.links().map((l) => `${l.good}:${l.share.toFixed(2)}${l.cart ? ':cart' : ''}`), wishes: e.wishes(), people: e.people, homes: e.homes, gold: e.gold, specials: e.specials() });
    expect(e.chapter, why).toBe(2);
    for (const k of ['orchard', 'stall', 'wheat-field', 'windmill', 'bakery']) expect(kinds.join(' '), why).toContain(k);
    expect(e.knows('chain'), why).toBe(true);
    expect(e.wishes().length, why).toBeGreaterThan(0);
    for (const id of ['buy-block', 'chain-bakery', 'chain-carried']) expect(taught).toContain(id);
    expect(taught).not.toContain('wish');
  });
});
