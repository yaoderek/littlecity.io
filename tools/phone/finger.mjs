// A finger for the phone pictures and the phone's browser test (Look 04): real touch events through the browser's own
// input (CDP), so a tap, a held button and a dragged stick arrive as they do from a hand; and the count of the words a
// player can see.

/* global getComputedStyle, NodeFilter, innerWidth, innerHeight */

/** Touches by finger number: down, move, up, tap, drag (points in CSS pixels). */
export async function finger(page) {
  const cdp = await page.context().newCDPSession(page);
  const on = new Map();
  const points = () => [...on].map(([id, p]) => ({ id, x: p.x, y: p.y }));
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points() });
  const f = {
    async down(x, y, id = 1) {
      on.set(id, { x, y });
      await send('touchStart');
    },
    async move(x, y, id = 1) {
      on.set(id, { x, y });
      await send('touchMove');
    },
    async up(id = 1) {
      on.delete(id);
      await send('touchEnd');
    },
    async tap(x, y, id = 1) {
      await f.down(x, y, id);
      await page.waitForTimeout(50);
      await f.up(id);
    },
    async drag(x0, y0, x1, y1, ms = 300, id = 1) {
      await f.down(x0, y0, id);
      const n = Math.max(3, Math.round(ms / 30));
      for (let i = 1; i <= n; i++) {
        await f.move(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, id);
        await page.waitForTimeout(ms / n);
      }
      await f.up(id);
    },
    /** Taps the middle of the first thing on the screen that matches. */
    async on(sel, id = 1) {
      const p = await page.evaluate((s) => {
        for (const n of document.querySelectorAll(s)) {
          const r = n.getBoundingClientRect();
          if (r.width > 1 && r.height > 1 && getComputedStyle(n).visibility !== 'hidden') return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        }
        return null;
      }, sel);
      if (!p) throw new Error(`nothing on the screen to tap: ${sel}`);
      await f.tap(p.x, p.y, id);
      return p;
    },
  };
  return f;
}

/**
 * (Run in the page.) The words a player can see: every text node drawn on the screen (not hidden, not clear, not under
 * the screen's edge, not for a screen reader alone), split at spaces; numbers and marks aside. `lines`: as read.
 */
export function wordsOn() {
  const lines = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.nodeValue.trim();
    if (!text) continue;
    const e = n.parentElement;
    if (!e || /^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(e.tagName) || e.closest('title, defs')) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) continue;
    let seen = true;
    for (let p = e; p && seen; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05 || parseFloat(s.fontSize) < 1) seen = false;
      if (s.clip !== 'auto' && /rect\((0|1)px/.test(s.clip)) seen = false;
      // (Scrolled or cut out of its own box.)
      if (seen && s.overflow !== 'visible' && p !== document.body && p !== document.documentElement) {
        const b = p.getBoundingClientRect();
        if (b.width < 3 || r.right <= b.left + 1 || r.left >= b.right - 1 || r.bottom <= b.top + 1 || r.top >= b.bottom - 1) seen = false;
      }
    }
    if (seen) lines.push(text);
  }
  const words = lines.join(' ').split(/\s+/).filter((w) => /\p{L}/u.test(w));
  return { count: words.length, lines };
}

/**
 * (Run in the page.) What can be tapped and is under 44 px either way: a button's own box, or the box it takes with its
 * ::after (a small picture may have a wide edge). Only what is on the screen and takes a finger where it stands.
 */
export function smallTaps() {
  const out = [];
  for (const n of document.querySelectorAll('button, a[href], [role=button], [role=tab], input, select')) {
    const r = n.getBoundingClientRect();
    const s = getComputedStyle(n);
    if (r.width < 2 || r.height < 2 || s.visibility === 'hidden' || s.pointerEvents === 'none') continue;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight || !n.contains(document.elementFromPoint(x, y))) continue;
    // (What it takes round its middle: the first point each way that is no longer its.)
    const reach = (dx, dy) => {
      let d = 0;
      while (d < 40 && n.contains(document.elementFromPoint(x + dx * (d + 1), y + dy * (d + 1)))) d++;
      return d;
    };
    const w = reach(-1, 0) + reach(1, 0) + 1;
    const h = reach(0, -1) + reach(0, 1) + 1;
    if (w < 43 || h < 43) out.push(`${n.dataset.ui ?? n.getAttribute('aria-label') ?? n.className} ${w}x${h}`);
  }
  return out;
}
