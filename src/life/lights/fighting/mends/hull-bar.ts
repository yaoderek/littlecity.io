// A hurt ship's bar (Sea 48), the same on the tag at the helm, the maps and the Fleet list; hidden while she is whole. Owner: Sea.
import type { FoeCraft } from '@/empire/lights/fighting/foes';
import { contentOf } from '@/empire/lights/shared/content';
import duel from '../duel/duel.rules';
import mends, { type How } from './mends.rules';
import './hull-bar.css';

/** A small hammer. */
export const HAMMER = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.200 5.200 6.600 1.800l3.200 2-2.600 3.400z" fill="currentColor"/><path d="m6.600 5.800 5 6.200"/></svg>'.replace(/(\.\d)00/g, '$1');

/** How whole a ship of hers is (0 to 1), what is mended of her next hit counted, and how she mends now. */
export function wholeOf(e: Parameters<typeof contentOf>[0], ship: 'first' | number, kind: string): { left: number; of: number; share: number; how: How | null } {
  const craft: FoeCraft = { kind, ship: ship === 'first' ? null : ship }, h = contentOf(e, duel)?.hull(craft), m = contentOf(e, mends);
  if (!h || h.hits <= 0) return { left: h?.of ?? 1, of: h?.of ?? 1, share: 1, how: null };
  return { left: h.of - h.hits, of: h.of, share: Math.min(1, (h.of - h.hits + (m?.part(ship) ?? 0)) / h.of), how: m?.how(ship) ?? null };
}

export function hullBar(): { el: HTMLElement; set(w: { share: number; how: How | null } | null): void } {
  const el = document.createElement('span');
  el.className = 'lc-hurt';
  el.hidden = true;
  el.innerHTML = `<span class="lc-hurt-track"><span class="lc-hurt-fill"></span></span>${HAMMER}`;
  const fill = el.querySelector<HTMLElement>('.lc-hurt-fill')!;
  let was = '';
  return {
    el,
    set(w) {
      const k = !w || w.share >= 1 ? '' : `${Math.round(w.share * 100)}|${w.how ? 1 : 0}`;
      if (k === was) return;
      was = k;
      el.hidden = !k;
      if (!w || !k) return;
      fill.style.width = `${Math.round(w.share * 100)}%`;
      el.classList.toggle('lc-hurt-low', w.share < 0.35);
      el.classList.toggle('lc-hurt-mends', !!w.how);
    },
  };
}
