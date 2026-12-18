// (Home 16) A slow device's film: the level it is drawn at (storm.system.ts SLOW, cheapLevel).
import { describe, expect, test } from 'vitest';
import { qualityLevels } from '@/render/quality';
import { cheapLevel } from './storm.system';

describe('the opening on a slow device', () => {
  test('a 1x screen drops its super-sampling, never to a rough level', () => {
    const levels = qualityLevels(1);
    const at = cheapLevel(levels, 0);
    expect(levels[at]).toMatchObject({ pixelRatio: 1, superSample: 1 });
    expect(levels[at]!.rough).toBeUndefined();
  });
  test('a 2x screen goes to one and a half pixels a pixel, not rough', () => {
    const levels = qualityLevels(2);
    const at = cheapLevel(levels, 0);
    expect(at).toBeGreaterThan(0);
    expect(levels[at]!.pixelRatio).toBeLessThanOrEqual(1.5);
    expect(levels[at]!.rough).toBeUndefined();
  });
  test('already low: the next level down that is not rough, or none', () => {
    const levels = qualityLevels(1);
    const last = levels.findLastIndex((l) => !l.rough);
    expect(cheapLevel(levels, last)).toBe(-1);
  });
});
