// Home 06a's two scenes (./settlers.scene.ts, ./first-sale.scene.ts), opened as the shell opens a prepared
// scene (src/app/lights-ready.test.ts): the rules from the boot's snapshot, shown the town, frames played.
import { afterAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights, skyNow } from '@/app/lights';
import { firstSale } from '@/life/lights/gold.system';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;

function open(scene: string, seed: number) {
  const boot = readyBoot(new URLSearchParams(`empire=new&ready=${scene}&seed=${seed}`), NOW, []);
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
  return { e: run.empire, play, part: () => skyNow(phase).part };
}

describe.each([7, 1, 12])('ready=settlers, seed %i', (seed) => {
  test('the first morning: homes stand empty, no boat is sighted yet, and within a quarter of a minute she is sighted and lands her people', () => {
    const { e, play, part } = open('settlers', seed);
    const why = JSON.stringify({ people: e.people, homes: e.homes, due: e.boatDue });
    expect(['dawn', 'day']).toContain(part());
    expect(e.chapter, why).toBe(2);
    expect(e.homes - e.people, why).toBeGreaterThanOrEqual(2);
    expect(e.gold).toBe(0);
    expect(e.knows('orchard')).toBe(false);
    const boats: number[] = [];
    let landed = 0;
    e.on('boat', (p) => boats.push(p.n));
    e.on('settlers', (p) => (landed += p.n));
    const before = e.people;
    const t = play(20, () => landed > 0);
    expect(boats.length, why).toBe(1);
    expect(boats[0], why).toBeGreaterThanOrEqual(2);
    expect(landed, why).toBe(boats[0]);
    expect(e.people).toBe(before + landed);
    expect(t).toBeLessThanOrEqual(16);
    // Each has a home (the rules bring no more than the empty homes).
    expect(e.people).toBeLessThanOrEqual(e.homes);
  });
});

describe.each([7, 1, 12])('ready=first-sale, seed %i', (seed) => {
  test('no gold yet, the first Stall worked; a few seconds on the first load is sold: the first sale, once', () => {
    const { e, play } = open('first-sale', seed);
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
