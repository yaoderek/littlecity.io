import { describe, expect, test } from 'vitest';
import { empireOffer, INVITED_KEY, onComputer } from './empire-card';

const store = (kept: Record<string, string>) => ({ getItem: (k: string) => kept[k] ?? null });

describe('who is invited to the Empire beta', () => {
  test('everyone on a computer, new or not, once: then the menu’s row', () => {
    expect(empireOffer(store({}), true)).toBe('card');
    expect(empireOffer(store({ 'lc:welcomed': '1' }), true)).toBe('card');
    expect(empireOffer(store({ [INVITED_KEY]: '1' }), true)).toBe('row');
  });
  test('never a phone, or a browser that keeps nothing', () => {
    expect(empireOffer(store({}), false)).toBe('none');
    expect(empireOffer(null, true)).toBe('none');
  });
  test('any computer; no phone, and no iPad, which says it is a Mac', () => {
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
    expect(onComputer({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', maxTouchPoints: 10 })).toBe(true);
    expect(onComputer({ userAgent: mac, maxTouchPoints: 0 })).toBe(true);
    expect(onComputer({ userAgent: mac, maxTouchPoints: 5 })).toBe(false);
    expect(onComputer({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)' })).toBe(false);
  });
});
