import { describe, expect, test } from 'vitest';
import { empireOffer, INVITED_KEY, onWindows, PLACE_KEY } from './empire-card';

const store = (from: Record<string, string>) => {
  const kept = { ...from };
  return { kept, getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => void (kept[k] = v) };
};

describe('who is invited to the Empire beta', () => {
  test('a returning player on Windows whose place is within the share, at the same place every visit', () => {
    const s = store({ 'lc:welcomed': '1' });
    expect(empireOffer(s, true, 0.2, () => 0.3)).toBe('none');
    expect(empireOffer(s, true, 0.2, () => 0)).toBe('none');
    expect(s.kept[PLACE_KEY]).toBe('0.3000');
    expect(empireOffer(s, true, 0.5)).toBe('card');
  });
  test('never a first visit, another computer, or a browser that keeps nothing', () => {
    expect(empireOffer(store({}), true, 1)).toBe('none');
    expect(empireOffer(store({ 'lc:welcomed': '1' }), false, 1)).toBe('none');
    expect(empireOffer(null, true, 1)).toBe('none');
  });
  test('shown once: then the menu’s row, whatever the share is', () => {
    expect(empireOffer(store({ [INVITED_KEY]: '1' }), true, 0)).toBe('row');
  });
  test('Windows by either thing a browser says of itself', () => {
    expect(onWindows({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/140.0' })).toBe(true);
    expect(onWindows({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' })).toBe(false);
    expect(onWindows({ userAgent: 'Windows NT', userAgentData: { platform: 'macOS' } })).toBe(false);
  });
});
