// The storm's rain in sheets (Sea 41): the first reaches her as the storm breaks, she is in one and then out of it, over
// and over, none is there before the first, none outside the storm; with the storm over nothing is told.
import { afterEach, describe, expect, test } from 'vitest';
import { rainSheets, SHEET, sheetAt, sheetNear } from '@/render/rain-sheets';
import { STORM, type StormNow } from './rough-sea.rules';
import { clearSheets, noSheets, SHEETS, stepSheets } from './sheets';

const DT = 1 / 30;
const wind = { dirX: 0.6, dirZ: 0.8 };
const storm = (over: Partial<StormNow> = {}): StormNow => ({ n: 1, x: 604, z: 497, r: STORM.r, phase: 'gathering', t: 0, k: 0.01, patch: 2, ...over });

/** A storm from its first moment, she lying still at (600, 500): how thick the rain is on her, by seconds from its start. */
function sail(seconds: number, s = noSheets()): { t: number; on: number }[] {
  const out: { t: number; on: number }[] = [];
  for (let t = 0; t < seconds; t += DT) {
    const raging = t >= STORM.gather;
    stepSheets(s, storm({ phase: raging ? 'raging' : 'gathering', t: raging ? t - STORM.gather : t, k: Math.min(1, 0.01 + t / STORM.gather) }), { x: 600, z: 500 }, wind, 0, 0, t, DT);
    out.push({ t, on: sheetAt(rainSheets()!, 600, 500) });
  }
  return out;
}

describe('rain in sheets', () => {
  afterEach(() => clearSheets(Object.assign(noSheets(), { told: rainSheets() })));

  test('the first comes down the wind and reaches her as the storm breaks', () => {
    const s = noSheets();
    const at = sail(20, s).find((x) => x.on > 0.1)!.t;
    expect(Math.abs(at - (STORM.gather + SHEETS.lead))).toBeLessThan(1.2);
    const o = rainSheets()!;
    // Downwind of its front there is none yet.
    const far = SHEET.speed * (20 - STORM.gather - SHEETS.lead) + 5;
    expect(sheetAt(o, 600 + wind.dirX * far, 500 + wind.dirZ * far)).toBe(0);
  });

  test('she is in one, then out of it, again and again', () => {
    const all = sail(60).filter((x) => x.t > STORM.gather + SHEETS.lead);
    let ins = 0;
    all.forEach((x, i) => i && x.on > 0.3 && all[i - 1]!.on <= 0.3 && ins++);
    expect(ins).toBeGreaterThanOrEqual(5);
    const clear = all.filter((x) => x.on < 0.05).length / all.length;
    expect(clear).toBeGreaterThan(0.3);
    expect(clear).toBeLessThan(0.7);
    for (let i = 1; i < all.length; i++) expect(Math.abs(all[i]!.on - all[i - 1]!.on)).toBeLessThan(0.15);
  });

  test('it is heard to swell before a sheet is on her, and to thin between two, never at a jump', () => {
    const s = noSheets(), on: number[] = [], heard: number[] = [];
    for (let t = 0; t < 45; t += DT) {
      stepSheets(s, storm({ phase: 'raging', t, k: 1 }), { x: 600, z: 500 }, wind, 0, 0, t, DT);
      on.push(sheetAt(rainSheets()!, 600, 500));
      heard.push(sheetNear(rainSheets()!, 600, 500));
    }
    const late = heard.slice(150);
    expect(Math.max(...late)).toBeGreaterThan(0.85);
    expect(Math.min(...late)).toBeLessThan(0.15);
    for (let i = 1; i < heard.length; i++) expect(Math.abs(heard[i]! - heard[i - 1]!)).toBeLessThan(0.08);
    const comes = on.findIndex((v, i) => i > 60 && v > 0.1 && on[i - 1]! <= 0.1);
    expect(heard[comes]!).toBeGreaterThan(0.15);
  });

  test('none past the storm, and none told when it is over', () => {
    const s = noSheets();
    sail(40, s);
    const o = rainSheets()!;
    for (let a = 0; a < 6.3; a += 0.3) expect(sheetAt(o, o.x + Math.cos(a) * (STORM.r + SHEET.past + 1), o.z + Math.sin(a) * (STORM.r + SHEET.past + 1))).toBe(0);
    expect(o.lean).toBeGreaterThan(1);
    expect(o.lean).toBeLessThan(SHEETS.lean + SHEETS.gust * 1.2 + SHEETS.sheet);
    stepSheets(s, null, { x: 600, z: 500 }, wind, 0, 0, 40, DT);
    expect(rainSheets()).toBeNull();
  });
});
