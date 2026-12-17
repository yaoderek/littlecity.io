// (Platform 29) The start's pace on seed 7, played as the start's scenes play it: the first house at night, then homes,
// an orchard and a Stall (`stallTown`); the first sale; on to the mend's 150 gold, tapping each ripe bubble as it
// comes. Once with the orchard alone, once with the bread chain laid too (`breadTown`). And the chapter 2 town's
// rate (`ready=town`). The numbers are logged for the order's Result; the bounds hold the start's pace.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { night, Stage, town } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { setBuildGate } from '@/world/world';
import { stallTown } from '@/life/lights/home/scenes/first-sale.scene';
import { breadTown } from '@/life/lights/home/bread/bread-field.scene';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const MEND = 150;
const LOOK = { x: 72, z: 93, zoom: 2.6 };

/** Plays on a second at a time, tapping every ripe bubble, until the mend's gold is held. Seconds of play then. */
function toMend(st: Stage): number {
  for (let i = 0; i < 3600 && st.e.gold < MEND; i++) {
    for (const r of st.e.ripe()) st.e.gather(r.key, 'tap');
    st.tick(1);
  }
  return st.e.played ?? 0;
}

describe('the start pace on seed 7', () => {
  test('orchard alone: the first sale, the rate, the mend', { timeout: 240_000 }, () => {
    const st = new Stage(7);
    night(st);
    stallTown(st);
    for (let i = 0; i < 1600 && st.e.gold <= 0; i++) st.tick(0.25);
    const sold = st.e.played ?? 0;
    st.tick(2);
    st.look();
    const rate = st.e.rate;
    const kinds = st.e.producers().map((p) => `${p.kind} ${p.rate.toFixed(3)}`).join(', ');
    const mend = toMend(st);
    console.log(`pace seed 7, orchard: first sale ${sold.toFixed(0)} s; rate ${rate.toFixed(3)} g/s (${kinds}); mend gold at ${mend.toFixed(0)} s (${(mend - sold).toFixed(0)} s after the sale)`);
    // Before Platform 29 (happiness 62 on this town): 0.329 g/s, the mend's gold at 517 s.
    expect(rate).toBeCloseTo(0.35, 2);
    expect(mend).toBeLessThan(540);
  });

  test('with the bread chain: the rate, the mend', { timeout: 240_000 }, () => {
    const st = new Stage(7);
    night(st);
    breadTown(st, null, LOOK);
    st.tick(60);
    st.look();
    const rate = st.e.rate;
    const kinds = st.e.producers().map((p) => `${p.kind} ${p.rate.toFixed(3)}`).join(', ');
    const at = st.e.played ?? 0;
    const gold = st.e.gold;
    const mend = toMend(st);
    console.log(`pace seed 7, bread: at ${at.toFixed(0)} s gold ${gold.toFixed(0)}; rate ${rate.toFixed(3)} g/s (${kinds}); mend gold at ${mend.toFixed(0)} s`);
    // Before Platform 29 (happiness 74, loaves carried): 0.745 g/s, the mend's gold at 355 s.
    expect(rate).toBeCloseTo(0.77, 2);
    expect(mend).toBeLessThan(380);
  });

  test('the chapter 2 town (ready=town): its rate by kind', { timeout: 240_000 }, () => {
    const st = new Stage(7);
    town(st);
    st.look();
    st.tick(30);
    st.look();
    const by = new Map<string, { n: number; r: number }>();
    for (const p of st.e.producers()) {
      const k = by.get(p.kind) ?? { n: 0, r: 0 };
      k.n++;
      k.r += p.rate;
      by.set(p.kind, k);
    }
    const kinds = [...by].map(([k, v]) => `${k} ${v.n}×${(v.r / v.n).toFixed(3)}`).join(', ');
    console.log(`pace seed 7, town: rate ${st.e.rate.toFixed(3)} g/s (${kinds})`);
    // Before Platform 29: 2.30 g/s on its market day (stalls ×2), about 1.8 on any other day, at happiness 74.
    expect(st.e.rate).toBeGreaterThan(1.6);
    expect(st.e.rate).toBeLessThan(2);
  });
});
