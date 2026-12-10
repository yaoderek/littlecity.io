import { describe, expect, test } from 'vitest';
import { partPhases } from '@/life/signals';
import { CLOUD, cloudAt } from './cloud';

const at = (part: 'day' | 'dusk' | 'night' | 'dawn', within: number): { part: typeof part; phase: number } => {
  const s = partPhases()[part];
  return { part, phase: s.start + (s.end - s.start) * within };
};
const cast = (c: readonly number[]): number => Math.max(c[0]!, c[1]!, c[2]!) - Math.min(c[0]!, c[1]!, c[2]!);
const light = (c: readonly number[]): number => (c[0]! + c[1]! + c[2]!) / 3;

describe('the cloud\'s colours through the day (Derek: cosy, "MORE cast", never grey)', () => {
  test('by day: warm tops (red above blue), cool undersides (blue above red), both light', () => {
    const c = cloudAt(at('day', 0.4));
    expect(c.lit[0]).toBeGreaterThan(c.lit[2]);
    expect(c.shade[2]).toBeGreaterThan(c.shade[0]);
    expect(light(c.lit)).toBeGreaterThan(0.9);
    expect(light(c.shade)).toBeGreaterThan(0.8);
  });

  test('never a neutral grey at any time of day', () => {
    for (const part of ['day', 'dusk', 'night', 'dawn'] as const) {
      for (const w of [0, 0.3, 0.6, 0.95]) {
        const c = cloudAt(at(part, w));
        expect(cast(c.lit) + cast(c.shade)).toBeGreaterThan(0.08);
      }
    }
  });

  test('night is a blue-violet, dark but not a void; dusk takes gold and pink; dawn rose', () => {
    const n = cloudAt(at('night', 0.5));
    expect(n.lit[2]).toBeGreaterThan(n.lit[0] + 0.15);
    expect(light(n.shade)).toBeGreaterThan(0.2);
    const d = cloudAt(at('dusk', 0.42));
    expect(d.lit[0]).toBeGreaterThan(d.lit[2] + 0.2);
    const r = cloudAt(at('dawn', 0.6));
    expect(r.lit[0]).toBeGreaterThan(r.lit[2]);
  });

  test('it eases between the times of day (no jump at a part\'s edge)', () => {
    const endDay = cloudAt(at('day', 0.9999)), startDusk = cloudAt(at('dusk', 0));
    for (let i = 0; i < 3; i++) expect(Math.abs(endDay.lit[i]! - startDusk.lit[i]!)).toBeLessThan(0.01);
    const endNight = cloudAt(at('night', 0.9999)), startDawn = cloudAt(at('dawn', 0));
    for (let i = 0; i < 3; i++) expect(Math.abs(endNight.lit[i]! - startDawn.lit[i]!)).toBeLessThan(0.01);
  });

  test('snow whitens and cools the day\'s cloud; only a storm greys it', () => {
    const plain = cloudAt(at('day', 0.4)), snow = cloudAt(at('day', 0.4), 1), storm = cloudAt(at('day', 0.4), 0, 1);
    expect(snow.lit[2]).toBeGreaterThan(plain.lit[2]);
    expect(light(storm.lit)).toBeLessThan(light(plain.lit) - 0.12);
    expect(CLOUD.day.lit).not.toEqual(CLOUD.night.lit);
  });

  test('the year: spring rosier, autumn amber, winter cooler, the festival\'s rim warm; rain darker; lightning lights it', () => {
    const t = at('day', 0.4);
    const plain = cloudAt(t, {});
    const spring = cloudAt(t, { spring: 1 }), autumn = cloudAt(t, { autumn: 1 }), winter = cloudAt(t, { winter: 1 }), fest = cloudAt(t, { winter: 1, festival: 1 });
    expect(spring.lit[0] - spring.lit[1]).toBeGreaterThan(plain.lit[0] - plain.lit[1]);
    expect(autumn.lit[0] - autumn.lit[2]).toBeGreaterThan(plain.lit[0] - plain.lit[2] + 0.1);
    expect(winter.lit[2] - winter.lit[0]).toBeGreaterThan(plain.lit[2] - plain.lit[0]);
    expect(fest.rim[0] - fest.rim[2]).toBeGreaterThan(winter.rim[0] - winter.rim[2] + 0.2);
    expect(light(cloudAt(t, { rain: 1 }).lit)).toBeLessThan(light(plain.lit) - 0.03);
    const night = at('night', 0.5);
    expect(light(cloudAt(night, { flash: 1 }).lit)).toBeGreaterThan(light(cloudAt(night, {}).lit) + 0.3);
    // (Still never grey.)
    for (const c of [spring, autumn, winter, fest]) expect(cast(c.lit) + cast(c.shade)).toBeGreaterThan(0.08);
  });

  test('rain keeps the cloud warm and coloured (art-3 fix 7): no flat grey, at most 12% darker; a storm broods in colour', () => {
    const t = at('day', 0.4);
    const clear = cloudAt(t, {});
    // The floor: two thirds of the clear day's colour (the lit tops' and the undersides' spread together).
    const floor = (cast(clear.lit) + cast(clear.shade)) * 0.66;
    for (const rain of [0.3, 0.6, 1]) {
      const c = cloudAt(t, { rain });
      expect(cast(c.lit) + cast(c.shade)).toBeGreaterThanOrEqual(floor);
      expect(light(c.lit)).toBeGreaterThanOrEqual(light(clear.lit) * 0.88);
      // warm tops (red above blue), cool undersides
      expect(c.lit[0]).toBeGreaterThan(c.lit[2]);
      expect(c.shade[2]).toBeGreaterThan(c.shade[0]);
    }
    const storm = cloudAt(t, { rain: 1, storm: 1 });
    expect(cast(storm.lit)).toBeGreaterThan(0.12);
    expect(storm.lit[2]).toBeGreaterThan(storm.lit[0]);
    expect(storm.rim[0]).toBeGreaterThan(storm.rim[2]);
  });

  test('in snow the cloud is a clear step darker and cooler than the snow, its rim warm', () => {
    const c = cloudAt(at('day', 0.4), { snow: 1 });
    const snowWhite = [0xf6 / 255, 0xf4 / 255, 0xf0 / 255];
    expect(light(c.lit)).toBeLessThan(light(snowWhite) - 0.06);
    expect(c.lit[2]).toBeGreaterThan(c.lit[0]);
    expect(c.rim[0]).toBeGreaterThan(c.rim[2] + 0.1);
  });
});
