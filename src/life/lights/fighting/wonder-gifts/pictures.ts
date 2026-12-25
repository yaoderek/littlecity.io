// The items drawn small, for the card that comes with one, a ship's card and the Almanac (Fighting 33): 48 × 48, the game's ink. Owner: Fighting.
import type { ItemId } from '@/empire/lights/sea/items';
import { WORN_ART } from '@/life/lights/sea/treasure/worn-art';

const INK = 'stroke="#3a2f2a" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';

const ART: Readonly<Partial<Record<ItemId, string>>> = {
  // A golden heart of a seed held in curled roots, two leaves at its stalk, blossom at its foot.
  'living-heart':
    `<path d="M24 45c-2-3-1.500-5 .5-7M10 20c-4 8-1 17 9 20M38 20c4 8 1 17-9 20" fill="none" stroke="#3a2f2a" stroke-width="5.600" stroke-linecap="round"/>` +
    `<path d="M24 45c-2-3-1.500-5 .5-7M10 20c-4 8-1 17 9 20M38 20c4 8 1 17-9 20" fill="none" stroke="#a37a55" stroke-width="2.800" stroke-linecap="round"/>` +
    `<path d="M24 16.500c-3-5-12.500-4-12.500 4.500 0 7.500 7.500 11.500 12.500 17 5-5.500 12.500-9.500 12.500-17 0-8.500-9.500-9.500-12.500-4.500z" fill="#ffd257" ${INK}/>` +
    `<path d="M15.500 20.500c.3-2.300 1.600-3.600 3.600-3.900" fill="none" stroke="#fff6cf" stroke-width="2.200" stroke-linecap="round"/>` +
    `<path d="M24 16.500V10" fill="none" stroke="#6e523c" stroke-width="2.600" stroke-linecap="round"/>` +
    `<path d="M24 11c-2-6-8-7.500-12.500-6 1.500 5 7 8 12.500 6zM24 11c2-6 8-7.500 12.500-6-1.500 5-7 8-12.500 6z" fill="#7fb653" ${INK}/>` +
    `<path d="M13 5.800c4 .4 7.500 2 10 4.600M35 5.800c-4 .4-7.500 2-10 4.600" fill="none" stroke="#4f7f3a" stroke-width="1.100"/>` +
    `<g fill="#f7b2c8" ${INK}><circle cx="9" cy="33.500" r="3.400"/><circle cx="39" cy="33.500" r="3.400"/></g><circle cx="9" cy="33.500" r="1" fill="#ffe28a"/><circle cx="39" cy="33.500" r="1" fill="#ffe28a"/>`,
  // The great bell gone green, weed over its shoulders, coral on its crown, a ghost's light behind it.
  'drowned-bell':
    `<circle cx="24" cy="25" r="20" fill="#baf5e4" opacity=".75"/>` +
    `<path d="M21 9.500V6.500c0-3.500 6-3.500 6 0v3" fill="none" ${INK}/>` +
    `<path d="M17.500 10c-1.500-1.600-1.800-3.700-1-5.500M30.500 10c1.500-1.600 1.800-3.700 1-5.500M15 7.500l2 1.300M33 7.500l-2 1.300" fill="none" stroke="#e8796a" stroke-width="2.200" stroke-linecap="round"/>` +
    `<circle cx="24" cy="40.500" r="3.600" fill="#5b5757" ${INK}/>` +
    `<path d="M24 9c-8.500 0-10 6-10.800 14-.7 7-1.700 10.500-5.200 14h32c-3.500-3.500-4.500-7-5.200-14C34 15 32.500 9 24 9z" fill="#86b79c" ${INK}/>` +
    `<path d="M8 37c1.700-1.700 2.800-3.500 3.600-5.600h24.800C37.200 33.500 38.300 35.300 40 37z" fill="#dba947" ${INK}/><path d="M13.500 21h21" fill="none" stroke="#dba947" stroke-width="2.400"/>` +
    `<path d="M15.500 13c-1.500 4 .5 7-1.200 12M20 10.500c-1.500 4 1.200 6-.4 10.500M31.500 12c2 4-.8 7 1.200 13M27 10c1 3-1 5 .3 8.500" fill="none" stroke="#467a58" stroke-width="2.600" stroke-linecap="round"/>` +
    `<g fill="#fbf7ea" stroke="#3a2f2a" stroke-width="1.100"><circle cx="17" cy="34.300" r="1.700"/><circle cx="21" cy="35" r="1.200"/><circle cx="33" cy="34.200" r="1.700"/></g>`,
};

export const itemPicture = (id: ItemId, cls = 'lc-item-pic'): string => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${(ART[id] ?? `<g transform="scale(2)" fill="none" stroke="#3a2f2a" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">${WORN_ART[id as keyof typeof WORN_ART]}</g>`).replace(/(\.\d+?)0+(?=\D)/g, '$1')}</svg>`;
