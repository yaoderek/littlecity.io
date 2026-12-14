import { describe, expect, it } from 'vitest';
import { GLASS_LIT, paneOf, paneShown } from './firstwindow.system';

describe("the first roof's lit window", () => {
  it('lays a pane for every home window look, inside its frame', () => {
    for (const v of [undefined, 'square', 'tall', 'shuttered', 'arched', 'round']) {
      const pts = paneOf(v);
      expect(pts, String(v)).not.toBeNull();
      for (const [x, y] of pts!) {
        expect(Math.abs(x)).toBeLessThan(0.17);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(0.46);
      }
    }
    expect(paneOf('lancet')).toBeNull();
  });

  it('is lit by day once its people are home, and leaves the night to the glass', () => {
    expect(paneShown(false, 0, 1)).toBe(false);
    expect(paneShown(true, 0, 1)).toBe(true); // noon
    expect(paneShown(true, 0.5, 1)).toBe(true); // dusk
    expect(paneShown(true, GLASS_LIT, 1)).toBe(false); // night: the glass's own lamp
    expect(paneShown(true, 1, 0.4)).toBe(true); // a dimmed house keeps its pane
  });
});
