// Home 06a's scenes (./settlers.scene.ts, ./first-sale.scene.ts; 06a2's ./first-block.scene.ts), opened as the shell opens a prepared
// scene (src/app/lights-ready.test.ts): the rules from the boot's snapshot, shown the town, frames played.
// (Home 06a2.) The town is worked out as the page works it out, district by district (src/app/game.ts): worked
// out over the whole world, as this test once did, the first roof was a cottage here and a Lookout cottage in
// the page, whose first look then paid a Discovery in gold before the first sale.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import promisedRules from '@/life/lights/shore/promised.rules';
import { contentOf } from '@/empire/lights/shared/content';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { firstSale } from '@/life/lights/gold.system';
import { createDistrictResolver } from '@/resolve/districts';
import { setBuildGate } from '@/world/world';

// As the page: the content's rules are loaded before any empire is made (src/app/lights.ts `bootLights`).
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
  const was = structuredClone(boot.state.empire) as { discovered: string[]; gold: number; blocksIn: number };
  const resolver = createDistrictResolver(boot.terrain);
  const shape = resolver.update(boot.world);
  const run = runLights(boot, boot.world, shape, () => {}, () => clock);
  run.dressed(boot.world, shape, resolver.poll()!.dressing);
  // The page's first look finds nothing the scene had not: no Discovery, no gold, no Blocks.
  const now = run.empire.snapshot() as typeof was;
  expect({ discovered: now.discovered, gold: now.gold, blocksIn: now.blocksIn }).toEqual({ discovered: was.discovered, gold: was.gold, blocksIn: was.blocksIn });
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
  return { e: run.empire, play, part: () => skyNow(phase).part, taught };
}

describe.each([7, 1, 12])('ready=settlers, seed %i', (seed) => {
  test('the first morning, a boat promised: a home empty for her people: she is sent for, and the promise is kept with a roof for each', () => {
    const { e, play, part, taught } = open('settlers', seed);
    const why = JSON.stringify({ people: e.people, homes: e.homes, due: e.boatDue });
    expect(['dawn', 'day']).toContain(part());
    expect(e.chapter, why).toBe(2);
    expect(e.gold).toBe(0);
    expect(e.knows('orchard')).toBe(false);
    // (Home 06a2) Past the chapter's card and the `sail` note: the first thing said is the boat's own.
    expect(taught).toContain('chapter-2');
    expect(taught).toContain('sail');
    expect(taught).not.toContain('homes');
    // The boat that was promised is sent for at the page's first turn (a home stands empty for her people),
    // and the promise is kept: everyone with a roof, nobody roofless.
    const phase = (): unknown => contentOf(e, promisedRules)?.phase();
    play(20, () => phase() === 'kept');
    expect(phase(), why).toBe('kept');
    expect(e.people, why).toBeGreaterThanOrEqual(3);
    expect(e.people).toBeLessThanOrEqual(e.homes);
  });
});

describe.each([7, 1, 12])('ready=first-sale, seed %i', (seed) => {
  test('no gold yet, the first Stall worked; a few seconds on the first load is sold: the first sale, once', () => {
    const { e, play, taught } = open('first-sale', seed);
    expect(taught).toEqual(expect.arrayContaining(['chapter-2', 'sail', 'homes', 'apples']));
    expect(taught).not.toContain('stall-earns');
    const stall = e.producers().find((p) => p.kind === 'stall');
    const why = JSON.stringify({ people: e.people, homes: e.homes, gold: e.gold, stall, producers: e.producers().map((p) => p.kind) });
    expect(e.chapter, why).toBe(2);
    expect(e.gold, why).toBe(0);
    expect(e.knows('orchard'), why).toBe(true);
    expect(e.knows('buying')).toBe(false);
    expect(stall?.staffed, why).toBe(true);
    expect(stall!.rate, why).toBeGreaterThan(0);
    // The first Stall was paid for in Blocks; the next is gold's.
    expect(e.priceInBlocks('stall')).toBeNull();
    const pays: { gold: number; first: boolean }[] = [];
    e.on('earned', (p) => (p as { why?: string }).why === 'rate' && pays.push({ gold: p.gold, first: firstSale(e, p.gold) }));
    const t = play(12, () => pays.length > 0);
    expect(pays.length, why).toBe(1);
    expect(t).toBeGreaterThanOrEqual(2);
    expect(pays[0]!.first).toBe(true);
    expect(e.gold).toBeGreaterThan(0);
    // The next pay is steady income: never a first sale again.
    play(30, () => pays.length > 1);
    expect(pays.length).toBe(2);
    expect(pays[1]!.first).toBe(false);
  });
});

describe.each([7, 1, 12])('ready=first-block, seed %i', (seed) => {
  test('gold on the bar, a few seconds short of one Block; then she can afford it and buys one', () => {
    const { e, play, taught, part } = open('first-block', seed);
    const why = JSON.stringify({ gold: e.gold, rate: e.rate, price: e.blockPrice(1), part: part() });
    expect(e.chapter, why).toBe(2);
    expect(e.gold, why).toBeGreaterThan(0);
    expect(e.gold, why).toBeLessThan(e.blockPrice(1));
    expect(e.knows('gold'), why).toBe(true);
    expect(e.knows('buying'), why).toBe(false);
    expect(['dawn', 'day'], why).toContain(part());
    expect(taught).toEqual(expect.arrayContaining(['chapter-2', 'sail', 'homes', 'stall-earns']));
    expect(taught).not.toContain('buy-block');
    const t = play(14, () => e.gold >= e.blockPrice(1));
    expect(e.gold, why).toBeGreaterThanOrEqual(e.blockPrice(1));
    expect(t, why).toBeGreaterThanOrEqual(2);
    const blocks = e.blocks;
    expect(e.buyBlocks(1)).toBe(true);
    expect(e.blocks).toBe(blocks + 1);
    expect(e.knows('buying')).toBe(true);
  });
});
