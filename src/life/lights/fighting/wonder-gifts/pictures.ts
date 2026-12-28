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
  // A little isle with its windmill, a gilt anchor on its chain, a cloud either side.
  'sky-anchor':
    `<circle cx="24" cy="24" r="21" fill="#bfe2f6"/>` +
    `<path d="M12 18.500h24c-1.500 4.500-6 5-7.500 7.500-1.200 1.800-3 2.500-4.500 4-1.500-1.500-3.300-2.200-4.500-4-1.500-2.500-6-3-7.500-7.500z" fill="#b9b0a6" ${INK}/>` +
    `<path d="M10.500 18.500c0-3.500 5-4.500 13.500-4.500s13.500 1 13.500 4.500c0 1.800-3 2-5 1.500-2 1.500-4.500 1.500-6.500.2-2.200 1.500-5.500 1.300-7-.2-3 1-8.500 1-8.500-1.500z" fill="#8fc45a" ${INK}/>` +
    `<path d="M17 15l1-7.500h4L23 15z" fill="#fdf8ea" ${INK}/><path d="M17.500 7.500L20 4.500l2.500 3z" fill="#d9674e" ${INK}/>` +
    `<path d="M20 8.500L14 3.500M20 8.500l6-5M20 8.500l-5.500 5.500M20 8.500l5.500 5.500" fill="none" ${INK}/>` +
    `<path d="M28 15v-4.500l3-2.500 3 2.500V15z" fill="#fdf8ea" ${INK}/><path d="M26.800 11l4.200-3.800L35.200 11z" fill="#d9674e" ${INK}/>` +
    `<path d="M24 30v14M19 34h10M14 36.500c.5 5 4.500 8 10 8s9.500-3 10-8" fill="none" stroke="#3a2f2a" stroke-width="6.200" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M24 30v14M19 34h10M14 36.500c.5 5 4.500 8 10 8s9.500-3 10-8" fill="none" stroke="#eab84c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M3 31c-1.500-3 1.500-5 3.500-4 1-2.500 5-2 5 .5 2.500 0 2.500 3.500 0 3.500zM36.500 30c-1.500-2.500 1-4.500 3-3.500 1-2 4.300-1.500 4.300.7 2 .3 1.900 2.800 0 2.800z" fill="#fff" ${INK}/>`,
  // An arm of the kraken in a curl, pale suckers inward, its torn root below.
  'krakens-arm':
    `<circle cx="24" cy="24" r="21" fill="#ffd9c9"/>` +
    `<path d="M9 44c-1-9 0-15 2-21C13.500 12.500 20 6 28 6c8 0 13 6 13 13.500 0 7-5 12-11.500 12-5.500 0-9-3.800-9-8.300 0-3.800 2.800-6.500 6.300-6.500 2.800 0 4.700 2 4.700 4.400 0 1.300-.8 2.300-2 2.500 .3-1.800-.8-3-2.400-3-1.500 0-2.600 1.100-2.600 2.800 0 2.500 2 4.400 5 4.400 4 0 7-3.300 7-8 0-5-3.500-8.800-8.700-8.800C22 11 19 16.500 18.500 24c-.4 6 .5 13 2.500 20z" fill="#c9525f" ${INK}/>` +
    `<path d="M13 40c-.4-6 .3-12 1.800-17C16.500 16 20.500 9.500 27 8.700" fill="none" stroke="#7e2f4b" stroke-width="2.200" stroke-linecap="round"/>` +
    `<g fill="#fff4de" stroke="#3a2f2a" stroke-width="1"><circle cx="18.200" cy="39.500" r="2.200"/><circle cx="17" cy="33.500" r="2.100"/><circle cx="16.800" cy="27.500" r="2"/><circle cx="18" cy="21.500" r="1.900"/><circle cx="20.500" cy="16" r="1.700"/><circle cx="25" cy="12.300" r="1.600"/><circle cx="30.500" cy="12.200" r="1.500"/><circle cx="35" cy="15.500" r="1.400"/></g>` +
    `<ellipse cx="15" cy="44" rx="6.200" ry="2.200" fill="#f6c3a2" ${INK}/>`,
  // A fin of five rays webbed in coral, over scales and a gilt band.
  'serpents-crest':
    `<circle cx="24" cy="24" r="21" fill="#c4f1e2"/>` +
    `<path d="M24 34L4.500 23.500c3.500.2 5.500-1 6.500-4L10.500 11c3.500 1.800 6 1 7.500-2L24 3l6 6c1.500 3 4 3.800 7.500 2l-.5 8.500c1 3 3 4.200 6.500 4z" fill="#e8715a" ${INK}/>` +
    `<path d="M24 34L6.500 23.600M24 34L12 12.500M24 34V5M24 34l12-21.500M24 34l17.500-10.400" fill="none" stroke="#3a2f2a" stroke-width="3.400" stroke-linecap="round"/><path d="M24 34L6.500 23.600M24 34L12 12.500M24 34V5M24 34l12-21.500M24 34l17.500-10.400" fill="none" stroke="#ffc596" stroke-width="1.600" stroke-linecap="round"/>` +
    `<path d="M12 33c0 7 5 12 12 13 7-1 12-6 12-13z" fill="#4fae9c" ${INK}/>` +
    `<path d="M15 36.500c1.500 2.500 4.500 2.500 6 0 1.500 2.500 4.500 2.500 6 0 1.500 2.500 4.500 2.500 6 0M18 40.500c1.500 2.300 4.500 2.300 6 0 1.500 2.300 4.500 2.300 6 0" fill="none" stroke="#1f6a68" stroke-width="1.500" stroke-linecap="round"/>` +
    `<path d="M9 31.500c8 3.500 22 3.500 30 0l-1 4c-7.500 3-20.500 3-28 0z" fill="#f2c04a" ${INK}/><circle cx="24" cy="35.300" r="2.500" fill="#fff6cf" stroke="#3a2f2a" stroke-width="1.200"/>`,
  // The little lighthouse on its bit of rock, hung from a bent rod, its light round it.
  'anglers-lamp':
    `<circle cx="24" cy="24" r="21" fill="#ffe9b0"/>` +
    `<path d="M5 42C4 20 12 5 26 5c6 0 9 3 9 7" fill="none" stroke="#3a2f2a" stroke-width="6.4" stroke-linecap="round"/><path d="M5 42C4 20 12 5 26 5c6 0 9 3 9 7" fill="none" stroke="#7a7d5e" stroke-width="3.4" stroke-linecap="round"/>` +
    `<circle cx="33" cy="19" r="9" fill="#ffcf4a" opacity=".55"/>` +
    `<path d="M22 38c1-3 5-4 11-4s10 1 11 4c0 4-4 7-11 7s-11-3-11-7z" fill="#9a9084" ${INK}/><path d="M23 37c2-3 18-3 20 0-3 2-17 2-20 0z" fill="#86a656" ${INK}/>` +
    `<path d="M29.500 22h7l1.500 14.500H28z" fill="#fff6e6" ${INK}/><path d="M29.200 26.500h7.700l.4 4.200h-8.600z" fill="#dc5a40"/>` +
    `<path d="M30.500 16h5v6h-5z" fill="#ffd75a" ${INK}/><path d="M29 16l4-4.500 4 4.500z" fill="#dc5a40" ${INK}/>`,
  // The conch, its rose mouth toward one, a feather behind it.
  'sirens-shell':
    `<circle cx="24" cy="24" r="21" fill="#f9dfe2"/>` +
    `<path d="M7 41C5 29 11 14 25 5c1 10-4 26-14 34z" fill="#8d86bd" ${INK}/><path d="M8 40C11 28 16 17 24 7" fill="none" stroke="#3a2f2a" stroke-width="1.300" stroke-linecap="round"/>` +
    `<path d="M44 9c-3 0-5 1-7 3-6-1-13 1-17 7-6 1-9 6-8 12 1 8 9 13 18 11 9-2 14-9 13-18-1-4-1-6-2-8z" fill="#f3e2cc" ${INK}/>` +
    `<path d="M37 12c1 2 1 4 0 6M41 14c-6 0-11 2-14 5M20 19c4-1 9 0 12 2" fill="none" stroke="#d9a58c" stroke-width="1.800" stroke-linecap="round"/>` +
    `<path d="M15 33c-1-7 5-12 13-11 6 1 9 4 9 8-1 7-6 10-12 10-5 0-9-3-10-7z" fill="#f6b7ae" ${INK}/><path d="M20 33c0-4 3-7 8-6 3 1 4 2 4 4-1 4-4 5-7 5s-5-1-5-3z" fill="#c9606c"/>`,
};

export const itemPicture = (id: ItemId, cls = 'lc-item-pic'): string => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${(ART[id] ?? `<g transform="scale(2)" fill="none" stroke="#3a2f2a" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">${WORN_ART[id as keyof typeof WORN_ART]}</g>`).replace(/(\.\d+?)0+(?=\D)/g, '$1')}</svg>`;
