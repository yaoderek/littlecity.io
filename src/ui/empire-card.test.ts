import { describe, expect, test } from 'vitest';
import { empireOffer, INVITED_KEY, onComputer, PLACE_KEY } from './empire-card';

const store = (from: Record<string, string>) => {
  const kept = { ...from };
  return { kept, getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => void (kept[k] = v) };
};

describe('who is invited to the Empire beta', () => {
  test('a returning player on a computer whose place is within the share, at the same place every visit', () => {
    const s = store({ 'lc:welcomed': '1' });
    expect(empireOffer(s, true, 0.2, () => 0.3)).toBe('none');
    expect(empireOffer(s, true, 0.2, () => 0)).toBe('none');
    expect(s.kept[PLACE_KEY]).toBe('0.3000');
    expect(empireOffer(s, true, 0.5)).toBe('card');
  });
  test('never a first visit, a phone, or a browser that keeps nothing', () => {
    expect(empireOffer(store({}), true, 1)).toBe('none');
    expect(empireOffer(store({ 'lc:welcomed': '1' }), false, 1)).toBe('none');
    expect(empireOffer(null, true, 1)).toBe('none');
  });
  test('shown once: then the menu’s row, whatever the share is', () => {
    expect(empireOffer(store({ [INVITED_KEY]: '1' }), true, 0)).toBe('row');
  });
  test('any computer; no phone, and no iPad, which says it is a Mac', () => {
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
    expect(onComputer({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', maxTouchPoints: 10 })).toBe(true);
    expect(onComputer({ userAgent: mac, maxTouchPoints: 0 })).toBe(true);
    expect(onComputer({ userAgent: mac, maxTouchPoints: 5 })).toBe(false);
    expect(onComputer({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)' })).toBe(false);
  });
});
