// (Neighbours 04) Her card: at the side of the screen away from her, still, and closed when a deal is picked.
import { describe, expect, test } from 'vitest';
import { addLines } from '@/i18n';
import { afterDeal, traderCardAt } from './towns';
import works from './works/blockworks.lines';

addLines(works.byLang);

describe('her card at the side', () => {
  const W = 1440, w = 264, h = 220, ceiling = 170, floor = 780;
  test('she on the left half: the card at the right edge; on the right half: at the left edge', () => {
    expect(traderCardAt(500, W, w, h, ceiling, floor)!.left).toBe(W - w - 16);
    expect(traderCardAt(900, W, w, h, ceiling, floor)!.left).toBe(16);
  });
  test('in the band between the top cards and the tray, its middle', () => {
    const at = traderCardAt(500, W, w, h, ceiling, floor)!;
    expect(at.top).toBeGreaterThanOrEqual(ceiling);
    expect(at.top + h).toBeLessThanOrEqual(floor);
    expect(at.top + h / 2).toBeCloseTo((ceiling + floor) / 2);
  });
  test('still: the same place whatever she does after it opened (it hangs on her x at opening only)', () => {
    expect(traderCardAt(500, W, w, h, ceiling, floor)).toEqual(traderCardAt(500, W, w, h, ceiling, floor));
  });
  test('a phone: no room at the side, the small cards\' place', () => {
    expect(traderCardAt(200, 390, w, h, ceiling, floor)).toBeNull();
  });
});

describe('a deal picked closes her card', () => {
  test('bought or sold: closed', () => {
    expect(afterDeal({ ok: true, gathering: null, fish: false })).toEqual({ close: true, line: null });
  });
  test('a load to catch: closed, with the line saying so', () => {
    const r = afterDeal({ ok: true, gathering: null, fish: true });
    expect(r.close).toBe(true);
    expect(r.line).toBeTruthy();
  });
  test('she has gone: closed', () => {
    expect(afterDeal({ ok: false, why: 'gone' }).close).toBe(true);
  });
  test('not enough gold: open, with how much is short', () => {
    expect(afterDeal({ ok: false, why: 'gold' })).toMatchObject({ close: false });
    expect(afterDeal({ ok: false, why: 'gold' }).line).toBeTruthy();
    expect(afterDeal({ ok: false, why: 'gold' }, 120).line).toContain('120');
  });
});
