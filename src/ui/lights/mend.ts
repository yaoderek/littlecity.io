// Mend's price at the cursor (CONTRACTS Stage 3; design 11.5). Owner: Interface.
//
// With Mend in hand, over a damaged building: one small pill by the pointer, in the manner of the fire's
// pill and the tray's prices: "3 blocks" (paid with blocks when enough are held) or "90 gold"; in the refusal
// colour when it cannot be paid. Nothing over a building that is whole, or one already paid for (its
// scaffolding up: mending on is free). The price is the Defence owner's `mendQuote` (the rules' `mendPrice`).
//
//      ┌─────────┐
//   ↖  │ ▦ 3 blocks│
//      └─────────┘

import { t } from '@/i18n';
import type { MendQuote } from '@/life/lights/raid/pay';
import { el } from '../dom';
import { COIN } from './count';
import { goldText } from './words';

/** A block, in ink (the fire pill's). */
const BLOCK = `<svg class="lc-fire-block" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.5 20 8v8.4L12 21l-8-4.6V8z" fill="#e8c48e" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 8l8 4.5L20 8M12 12.5V21" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`;

/** The pill's words for a quote, and whether it cannot be paid; null: no pill (nothing to pay). */
export function mendPill(q: MendQuote | null): { blocks: boolean; text: string; short: boolean } | null {
  if (!q || q.paid) return null;
  if (q.with === 'blocks') return { blocks: true, text: t({ one: '{n} block', other: '{n} blocks' }, { n: q.blocks }), short: false };
  return { blocks: false, text: t('{gold} gold', { gold: goldText(q.gold) }), short: q.with === null };
}

/** The pointer's offset from the pill's corner (px): below and to the right, clear of the cursor. */
const OFFSET = { x: 16, y: 18 };
/** The quote is asked again at most this often while the pointer rests (ms): a payment or a raid changes it. */
const AGAIN_MS = 400;

export interface MendCursor {
  readonly el: HTMLElement;
  /** The pointer is at canvas pixels (x, y), or gone (null). */
  at(x: number | null, y?: number): void;
  /** Once a frame: `on` is whether Mend is in hand. */
  frame(on: boolean): void;
  debug(): { text: string | null; short: boolean };
}

export function createMendCursor(quote: (x: number, y: number) => MendQuote | null): MendCursor {
  const pill = el('div', { class: 'lc-fire-pill lc-mend-pill', attrs: { 'data-ui': 'mend-pill', 'aria-hidden': 'true', hidden: '' } });
  let pointer: { x: number; y: number } | null = null;
  let asked: { x: number; y: number; at: number } | null = null;
  let shown = '';
  const hide = (): void => {
    if (!pill.hidden) pill.hidden = true;
    shown = '';
  };
  return {
    el: pill,
    at(x, y) {
      pointer = x === null ? null : { x, y: y ?? 0 };
    },
    frame(on) {
      if (!on || !pointer) {
        asked = null;
        return hide();
      }
      const now = performance.now();
      const moved = !asked || Math.hypot(pointer.x - asked.x, pointer.y - asked.y) > 4;
      if (moved || now - asked!.at > AGAIN_MS) {
        asked = { x: pointer.x, y: pointer.y, at: now };
        const p = mendPill(quote(pointer.x, pointer.y));
        if (!p) return hide();
        const html = `${p.blocks ? BLOCK : COIN}<span>${p.text}</span>`;
        const k = html + p.short;
        if (k !== shown) {
          shown = k;
          pill.innerHTML = html;
          pill.classList.toggle('lc-price-short', p.short);
        }
        pill.hidden = false;
      }
      if (!pill.hidden) pill.style.transform = `translate(${(pointer.x + OFFSET.x).toFixed(0)}px, ${(pointer.y + OFFSET.y).toFixed(0)}px)`;
    },
    debug: () => ({ text: pill.hidden ? null : (pill.textContent ?? ''), short: pill.classList.contains('lc-price-short') }),
  };
}
