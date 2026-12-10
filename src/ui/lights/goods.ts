// Small inked pictures for the trader's and a town's cards (Stage 3): the goods a town makes and wants, a lot
// of blocks, a town's banner. Drawn like the tray's icons and the count's coin: ink lines, a little flat
// colour, 24 × 24. Owner: Interface.

import { BAND_CLOTH } from '@/parts/lights/towns';
import type { Good, Stance } from './api';

const INK = 'stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';

const ART: Record<Good | 'blocks', string> = {
  grain: `<path d="M12 21V8" fill="none" ${INK}/><path d="M12 9c-2-1-3-3-3-5 2 1 3 3 3 5zM12 9c2-1 3-3 3-5-2 1-3 3-3 5zM12 13c-2-1-3-3-3-5 2 1 3 3 3 5zM12 13c2-1 3-3 3-5-2 1-3 3-3 5zM12 17c-2-1-3-3-3-5 2 1 3 3 3 5zM12 17c2-1 3-3 3-5-2 1-3 3-3 5z" fill="#e2b75a" ${INK}/>`,
  flour: `<path d="M7 8c0-2 2-3 5-3s5 1 5 3l1 11c0 1-2 2-6 2s-6-1-6-2z" fill="#efe7d6" ${INK}/><path d="M8 8c2 1 6 1 8 0" fill="none" ${INK}/><path d="M10 14h4" fill="none" ${INK}/>`,
  loaves: `<path d="M3.5 15c0-4 4-7 8.5-7s8.5 3 8.5 7c0 2-1 3-3 3H6.5c-2 0-3-1-3-3z" fill="#d49a52" ${INK}/><path d="M8 11l1.5 2.5M12 10.5v3M16 11l-1.5 2.5" fill="none" ${INK}/>`,
  fish: `<path d="M3 12c3-4 8-5 12-3l5-3-1 6 1 6-5-3c-4 2-9 1-12-3z" fill="#8fb4c9" ${INK}/><circle cx="7.5" cy="11.2" r="0.9" fill="currentColor"/>`,
  apples: `<circle cx="9" cy="14" r="5" fill="#c8513b" ${INK}/><circle cx="15.5" cy="13" r="4.5" fill="#d9663f" ${INK}/><path d="M15.5 8.5c0-2 1-3 2-3.5M9 9c0-1.5.5-2.5 1.5-3" fill="none" ${INK}/>`,
  wool: `<circle cx="12" cy="13" r="7" fill="#f1ece0" ${INK}/><path d="M6 11c3 1 9 1 12-1M5.5 14.5c4 1.5 9 1.5 13-.5M8 18.5c2-4 5-9 9-11" fill="none" ${INK}/>`,
  herbs: `<path d="M12 21V10M12 14l-4-3M12 12l4-4" fill="none" ${INK}/><path d="M8 11c-3 0-4-2-4-4 3 0 4 2 4 4zM16 8c0-3 2-4 4-4 0 3-2 4-4 4zM12 10c-1.5-1.5-1.5-4 0-6 1.5 2 1.5 4.5 0 6z" fill="#6a9a52" ${INK}/>`,
  honey: `<path d="M6 10h12l-1 9c0 1-2 2-5 2s-5-1-5-2z" fill="#e8b23c" ${INK}/><path d="M5 10c0-2 3-3 7-3s7 1 7 3" fill="#c99a4a" ${INK}/><path d="M9 14c1 1 5 1 6 0" fill="none" ${INK}/>`,
  blocks: `<path d="M8 6.5l4-2.2 4 2.2v4.4l-4 2.2-4-2.2z" fill="#e8c48e" ${INK}/><path d="M3.5 13.5l4-2.2 4 2.2v4.4l-4 2.2-4-2.2zM12.5 13.5l4-2.2 4 2.2v4.4l-4 2.2-4-2.2z" fill="#e8c48e" ${INK}/><path d="M8 6.5l4 2.2 4-2.2M12 8.7v4.4M3.5 13.5l4 2.2 4-2.2M7.5 15.7v4.4M12.5 13.5l4 2.2 4-2.2M16.5 15.7v4.4" fill="none" ${INK}/>`,
};

/** A good's picture (or a lot of blocks), 24 × 24, for a card's row. */
export function goodPicture(g: Good | 'blocks', cls = 'lc-good'): string {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ART[g]}</svg>`;
}

/** The banner's field for each stance (the Towns owner's cloth, src/parts/lights/towns.ts `BAND_CLOTH`). */
export const STANCE_CLOTH: Readonly<Record<Stance, string>> = { wary: BAND_CLOTH.wary, neutral: BAND_CLOTH.neutral, friendly: BAND_CLOTH.friendly };

/** A town's banner, small: its own colour at the hoist, the field in its stance's colour, swallow-tailed as the one on its pier. */
export function bannerPicture(own: string, stance: Stance): string {
  return (
    `<svg class="lc-town-banner" viewBox="0 0 28 20" aria-hidden="true" focusable="false">` +
    `<path d="M3 2v17" fill="none" ${INK}/>` +
    `<path d="M3.8 3h21l-4 5 4 5h-21z" fill="${STANCE_CLOTH[stance]}" ${INK}/>` +
    `<path d="M3.8 3h5.4v10H3.8z" fill="${own}" stroke="none"/>` +
    `<path d="M3.8 3h21l-4 5 4 5h-21z" fill="none" ${INK}/></svg>`
  );
}
