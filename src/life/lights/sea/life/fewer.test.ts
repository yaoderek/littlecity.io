// (Sea 31, Derek 2026-12-16: "decrease their frequency by one half") Every animal of the sea's life is about half as
// many as Life 01 and Look 03 had: the settled drawn round her (sampled over the whole chart's water, seed 7), and the
// pods, whales and flying fish (how long between them, how many in each). The floes are ice and stay as they were.
import '@/life/lights/towns/grow';
import { expect, test } from 'vitest';
import { readyBoot } from '@/app/lights-ready';
import { Residents } from './residents';
import { FLYERS, POD, POD_N, WHALE } from './sealife.show';
import { BEFORE, KINDS, type KindName } from './settled';
import { watersOf } from './waters';

const mean = (r: readonly [number, number]): number => (r[0] + r[1]) / 2;

test('half as many of every animal, half as often; the floes as they were', () => {
  const b = readyBoot(new URLSearchParams('empire=new&ready=dolphins&seed=7'), 1_800_000_000_000, []);
  const w = watersOf(b.terrain);
  const kinds = Object.keys(KINDS) as KindName[];
  const drawn = (name: KindName, chance: number, cap: number) => {
    const k = KINDS[name];
    const res = new Residents({ name, cell: k.cell, chance, tries: k.tries, suits: k.suits }, 7);
    let sum = 0, n = 0;
    for (let z = 8; z < w.size; z += 24)
      for (let x = 8; x < w.size; x += 24) {
        if (!w.water(x, z)) continue;
        sum += res.near(w, x, z, k.reach, cap).length;
        n++;
      }
    return sum / n;
  };
  const rows: string[] = [];
  for (const name of kinds) {
    const before = drawn(name, BEFORE[name].chance, BEFORE[name].cap);
    const after = drawn(name, KINDS[name].chance, KINDS[name].cap[0]);
    rows.push(`${name.padEnd(7)} drawn round her on average ${before.toFixed(3)} -> ${after.toFixed(3)} (x${(after / before).toFixed(2)}); share of cells ${BEFORE[name].chance} -> ${KINDS[name].chance}, cap ${BEFORE[name].cap} -> ${KINDS[name].cap[0]}`);
    if (name === 'floe') expect(after).toBeCloseTo(before, 6);
    else expect(after / before).toBeLessThan(0.6);
  }
  // Pods, whales and flights: the wait between them twice Life 01's; a pod and a flight half as many.
  rows.push(`pod     every ${mean([50, 100])} s -> ${mean(POD.again)} s of good water; ${mean([3, 5])} -> ${mean(POD_N)} dolphins`);
  rows.push(`whale   every ${mean([45, 90])} s -> ${mean(WHALE.again)} s of deep water`);
  rows.push(`flyers  every ${mean([14, 32])} s -> ${mean(FLYERS.again)} s under way; ${mean([4, 6])} -> ${mean(FLYERS.n)} fish`);
  expect(mean(POD.again)).toBe(2 * 75);
  // (2026-12-24: whales rarer again, and none in her first minute: they came up beside her every time the town was opened.)
  expect(mean(WHALE.again)).toBeGreaterThanOrEqual(4 * 67.5);
  expect(WHALE.first[0]).toBeGreaterThanOrEqual(45);
  expect(mean(FLYERS.again)).toBe(2 * 23);
  expect(mean(POD_N) / 4).toBeLessThan(0.65);
  expect(mean(FLYERS.n)).toBe(5 / 2);
  console.log(rows.join('\n'));
}, 240_000);
