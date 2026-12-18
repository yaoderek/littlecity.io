import { expect, test } from 'vitest';
import { SLOTS, slotBox } from '@/world/big/chart';
import { SEEABLE_MARGIN, seeableDistricts } from './seeable';

test('(Platform 31) a far district is wanted once land near it is seen, or it holds a wonder; with no mist, always', () => {
  const size = 1024;
  const field = { size, bytes: new Uint8Array(size * size), version: 0 };
  let now = 0;
  const s = seeableDistricts(field, () => now);
  const far: [number, number, number, number] = [700, 700, 740, 740];
  const wonder = slotBox(SLOTS[0]!);
  // A box clear of every wonder (the chart's wonders are few and far apart).
  const clear = SLOTS.every((w) => { const [a, b, c, d] = slotBox(w); return a >= far[2] || c <= far[0] || b >= far[3] || d <= far[1]; });
  s.version();
  if (clear) expect(s.wanted(far)).toBe(false);
  expect(s.wanted(wonder)).toBe(true);
  // A column seen just within the margin of it.
  field.bytes[(700 - SEEABLE_MARGIN + 8) + 720 * size] = 1;
  field.bytes[(700 - SEEABLE_MARGIN + 8) + 1 + 720 * size] = 1;
  field.version++;
  now += 2000;
  const v = s.version();
  expect(v).toBeGreaterThan(0);
  expect(s.wanted(far)).toBe(true);
  expect(seeableDistricts(null, () => 0).wanted(far)).toBe(true);
});
