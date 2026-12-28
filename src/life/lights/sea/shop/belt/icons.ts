// The Shop's new things drawn small (Sea 43), in the game's ink as the others are (src/ui/lights/gear-icons.ts): brown
// outlines, flat warm colours, 24 × 24. On the ship's card, and on her belt at the helm (./belt.tag.ts). Owner: Sea.

import type { NewGear } from '@/empire/lights/sea/gear';
import type { PlaneKind } from '@/parts/lights/planes/planes';

const INK = 'stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"';
const IRON = '#45434a', WOOD = '#b8783e', RED = '#c8463a', CREAM = '#f7ecd2', SEA = '#5a8fc0', GOLD = '#e8b440';
const WAVE = (y: number): string => `<path d="M2 ${y}c2 0 2-1.3 4-1.3s2 1.3 4 1.3 2-1.3 4-1.3 2 1.3 4 1.3 2-1.3 4-1.3" fill="none" stroke="${SEA}" stroke-width="1.4" stroke-linecap="round"/>`;

export const BELT_ART: Readonly<Record<NewGear | 'firework' | PlaneKind, string>> = {
  // (Fighting 41) A firework rocket on its stick: a striped paper body, a red cap, sparks at its tail, a burst behind it.
  firework:
    `<path d="M17.6 12.4v3M22 17l-2.6-1.4M13.2 17l2.6-1.4M17.6 22.400v-3M21.400 13.600l-1.700 1.700M13.800 21.200l1.700-1.700M21.400 21.200l-1.700-1.700" fill="none" stroke="#e06a9a" stroke-width="1.6" stroke-linecap="round"/><circle cx="17.600" cy="17.400" r="1.100" fill="#ffc845"/>` +
    `<path d="M11.400 11.800L3 21.400" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M11.400 11.800L3 21.400" fill="none" stroke="#c99255" stroke-width="1.100" stroke-linecap="round"/>` +
    `<g transform="translate(12.400 9.200) rotate(41)"><path d="M-2.700-5h5.400v9.600h-5.400z" fill="#f7ecd2" ${INK}/><path d="M-2.700-2.400l5.400-2v2.600l-5.400 2zM-2.700 2l5.400-2v2.600l-5.400 2z" fill="#d8503f"/><path d="M-2.700-5h5.400v9.600h-5.400z" fill="none" ${INK}/><path d="M-3.600-5L0-9.800 3.600-5z" fill="#4f8fd0" ${INK}/></g>`,
  // (Fighting 48) Her planes: a glider from above, a biplane from ahead, a blimp from its side.
  glider:
    `<path d="M12 6.400c4 .2 7.600 1.600 10.600 4.200v2.200c-3.400-1.200-6.800-1.500-10.600-1.500s-7.200.3-10.600 1.500v-2.200C4.400 8 8 6.600 12 6.400z" fill="${CREAM}" ${INK}/><path d="M17.200 7.500l1.200 4.200 2.200.5V9.200zM6.800 7.500l-1.200 4.200-2.200.5V9.200z" fill="${RED}"/><path d="M12 6.400c4 .2 7.600 1.600 10.600 4.200v2.200c-3.400-1.200-6.800-1.500-10.600-1.500s-7.200.3-10.600 1.500v-2.200C4.400 8 8 6.600 12 6.400z" fill="none" ${INK}/>` +
    `<path d="M10.900 4.200c.4-1.600 1.800-1.600 2.200 0l-.3 14.400h-1.600z" fill="${WOOD}" ${INK}/><path d="M8.200 18.400h7.600v2.200H8.200z" fill="${RED}" ${INK}/>`,
  biplane:
    `<path d="M5.600 7v9M18.400 7v9M9 7l1.200 3M15 7l-1.200 3" fill="none" ${INK}/><path d="M1.400 5h21.200v2.400H1.400z" fill="${RED}" ${INK}/><path d="M2.400 14.600h19.200v2.200H2.400z" fill="${RED}" ${INK}/>` +
    `<path d="M9.400 17l-1 2.600M14.600 17l1 2.600" fill="none" ${INK}/><circle cx="8.200" cy="20.200" r="1.500" fill="${IRON}" ${INK}/><circle cx="15.800" cy="20.200" r="1.500" fill="${IRON}" ${INK}/><circle cx="12" cy="12.600" r="3.700" fill="${CREAM}" ${INK}/><path d="M7.200 9.600l9.600 6" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><circle cx="12" cy="12.600" r="1.100" fill="${GOLD}" ${INK}/>`,
  blimp:
    `<path d="M3.600 5.400L1.600 3.800v10l2-1.600z" fill="${RED}" ${INK}/><path d="M2.600 8.800C6 4.800 10 3.600 14.400 3.800c4.600.2 7.800 2.400 8 5s-3.400 4.800-8 5C10 14 6 12.800 2.600 8.800z" fill="${CREAM}" ${INK}/><path d="M3.600 8.800h18.700" fill="none" stroke="${RED}" stroke-width="1.500"/>` +
    `<path d="M10 13.800l.6 3M16 13.700l-.6 3" fill="none" ${INK}/><path d="M9 16.800h8l-1.200 3.600h-5.600z" fill="${WOOD}" ${INK}/>`,
  // Two oars crossed.
  oars:
    `<path d="M6.5 17.5L18.6 4.4M17.5 17.5L5.4 4.4" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="M6.5 17.5L18.6 4.4M17.5 17.5L5.4 4.4" fill="none" stroke="${WOOD}" stroke-width="1.3" stroke-linecap="round"/>` +
    `<path d="M7.8 14.2l2 1.9-4 4.6c-.9.9-3-1.1-2.2-2.1z" fill="${RED}" ${INK}/><path d="M16.2 14.2l-2 1.9 4 4.6c.9.9 3-1.1 2.2-2.1z" fill="${RED}" ${INK}/>`,
  // A kite sail bellied out ahead, striped, its lines down to the bow.
  kitesail:
    `<path d="M4 9.5C5.5 4 12 1.6 20.5 4.2c.8 5.2-1.6 9.6-6.6 11.2C12 11.6 8.4 9.4 4 9.5z" fill="${CREAM}" ${INK}/>` +
    `<path d="M8.8 4.8c4 1.4 6.8 4.6 8 8.6 2-1.4 3.2-3.4 3.7-5.8C18.2 5 13.2 3.2 8.8 4.8z" fill="${RED}" stroke="none"/><path d="M4 9.5C5.5 4 12 1.6 20.5 4.2c.8 5.2-1.6 9.6-6.6 11.2C12 11.6 8.4 9.4 4 9.5z" fill="none" ${INK}/>` +
    `<path d="M4 9.5L3.5 21M13.9 15.4L3.5 21M9.8 10.9L3.5 21" fill="none" stroke="currentColor" stroke-width="1"/>`,
  // An anchor, its cable curling off.
  anchor:
    `<path d="M12 7v12.6M8 9.8h8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/><path d="M4.6 13.2c.4 4 3.4 6.6 7.4 6.6s7-2.6 7.4-6.6" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>` +
    `<path d="M12 7v12.6M8 9.8h8M4.6 13.2c.4 4 3.4 6.6 7.4 6.6s7-2.6 7.4-6.6" fill="none" stroke="#7d8290" stroke-width="1.4" stroke-linecap="round"/>` +
    `<circle cx="12" cy="4.6" r="2.2" fill="none" ${INK}/><path d="M14 4c3-.6 4.4 1 6.6-.8" fill="none" stroke="${WOOD}" stroke-width="1.7" stroke-linecap="round"/>`,
  // A hull from ahead, upright on a deep heavy keel among steep seas.
  keel:
    `<path d="M5.5 6.5h13c0 4.6-2.4 7.8-5.2 8.6h-2.6c-2.8-.8-5.2-4-5.2-8.6z" fill="${RED}" ${INK}/><path d="M11 15h2v3.4h2.4c.8 0 .8 2.6 0 2.6H8.6c-.8 0-.8-2.6 0-2.6H11z" fill="${IRON}" ${INK}/>` +
    `<path d="M12 6.5V2.4l3.4 1.5L12 5.2" fill="${GOLD}" ${INK}/><path d="M1.6 12.4c1.8-.4 2.4-2.4 1.8-4M22.4 12.4c-1.8-.4-2.4-2.4-1.8-4" fill="none" stroke="${SEA}" stroke-width="1.6" stroke-linecap="round"/>`,
  // A copper diving bell on its rope, its window lit, bubbles.
  bell:
    `<path d="M12 1.6v3.6" fill="none" stroke="${WOOD}" stroke-width="1.8" stroke-linecap="round"/><path d="M6.4 17.6c0-7 1.6-12.2 5.6-12.2s5.6 5.2 5.6 12.2z" fill="#d98a58" ${INK}/>` +
    `<path d="M5.4 17.6h13.2v2.4H5.4z" fill="${GOLD}" ${INK}/><circle cx="12" cy="12" r="2.5" fill="#ffe08a" ${INK}/><circle cx="20.4" cy="9.4" r="1.2" fill="none" stroke="${SEA}" stroke-width="1.2"/><circle cx="21" cy="5" r=".8" fill="none" stroke="${SEA}" stroke-width="1.2"/>`,
  // A bow with an iron beak at the water.
  ram:
    `<path d="M2.5 5.5h11.4c.4 3.8 1.2 6.4 2.4 8.4H2.5z" fill="${RED}" ${INK}/><path d="M9.4 11.2l12.4 4.6-12.4 2.6z" fill="#7d8290" ${INK}/><path d="M12.4 12.4v5.2" fill="none" stroke="currentColor" stroke-width="1.2"/>${WAVE(21)}`,
  // A round horned mine afloat.
  mines:
    `<path d="M12 5V2.4M5.6 7.6L3.8 5.8M18.4 7.6l1.8-1.8M4 13.4H1.8M20 13.4h2.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12.8" r="7.2" fill="${IRON}" ${INK}/>` +
    `<path d="M5 11.2h14v3.2H5z" fill="${RED}" ${INK}/><path d="M8.2 8.8a5 5 0 0 1 2.4-1.6" fill="none" stroke="#d8d2c8" stroke-width="1.1" stroke-linecap="round"/>${WAVE(21.6)}`,
  // A three-pronged iron hook flying up to the right, its rope snaking after it.
  grapnel:
    `<path d="M10.4 13.6c-2.2 2.2-.4 3.6-2.6 5.2s-3.4-.4-5 1.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M10.4 13.6c-2.2 2.2-.4 3.6-2.6 5.2s-3.4-.4-5 1.6" fill="none" stroke="${WOOD}" stroke-width="1.2" stroke-linecap="round"/>` +
    `<g transform="translate(10.2 13.8) rotate(45)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0v-10.4M0-10.4c-3.4-2-7.2.6-6 5.2M0-10.4c3.4-2 7.2.6 6 5.2M0-10.4v-2.4" stroke="currentColor" stroke-width="3.6"/><path d="M0 0v-10.4M0-10.4c-3.4-2-7.2.6-6 5.2M0-10.4c3.4-2 7.2.6 6 5.2M0-10.4v-2.4" stroke="#8a90a0" stroke-width="1.5"/></g>`,
  // A round cloud of smoke, a masthead over it.
  smoke:
    `<path d="M13.2 9.6V2.4l4 1.6-4 1.7" fill="${RED}" ${INK}/><path d="M5.6 20.4a4 4 0 0 1-.8-7.8 4.4 4.4 0 0 1 6.6-3.2 4.6 4.6 0 0 1 7.4 2.8 4.1 4.1 0 0 1-.4 8.2z" fill="#d9d3cb" ${INK}/>` +
    `<path d="M8 15.4a2.4 2.4 0 0 1 3.6-1.6M13.6 17.2a2.2 2.2 0 0 1 3-1.4" fill="none" stroke="currentColor" stroke-width="1" opacity=".6" stroke-linecap="round"/>`,
  // A raft of logs under a false sail.
  decoy:
    `<path d="M12 2.4v13" fill="none" ${INK}/><path d="M6 4.4h12c-.8 3.4-.8 5.800 0 8.600H6c.8-2.800.8-5.200 0-8.600z" fill="${CREAM}" ${INK}/><path d="M9.700 6.400l4.600 4.600M14.300 6.400L9.700 11" fill="none" stroke="${RED}" stroke-width="1.700" stroke-linecap="round"/>` +
    `<path d="M3 15.400h18v3.200H3z" fill="${WOOD}" ${INK}/><path d="M7.500 15.400v3.200M16.500 15.400v3.200" fill="none" ${INK}/>${WAVE(21.6)}`,
  // A carved woman at a bow, a star over her.
  maiden:
    `<path d="M3 21.400C8 20.600 11 17 12 12l4 1.400c-.6 4.600-3.600 8-8 8z" fill="${WOOD}" ${INK}/><path d="M10.600 13.400c-.4-3 1.200-5.400 3.600-5.400s4 2 3.400 5c-1.800 1.600-5 1.800-7 .4z" fill="${SEA}" ${INK}/>` +
    `<path d="M11.600 6.600c0-2.600 1.600-4 3.400-4s3.400 1.600 3 4.200c-.2 1.200-1.400 1.800-3 1.800-2 0-3.400-.6-3.400-2z" fill="${GOLD}" ${INK}/><circle cx="16" cy="5.900" r="1.900" fill="#f4cfa8" stroke="none"/>` +
    `<path d="M21 9.400l.6 1.500 1.500.6-1.500.6-.6 1.500-.6-1.500-1.500-.6 1.500-.6z" fill="${GOLD}" stroke="none"/>`,
  // A rocket going up, its trail of sparks.
  rocket:
    `<path d="M15.200 3.200c2.400-.8 4.600-.8 5.600-.4.400 1 .4 3.200-.4 5.600l-6 6-5.200-5.200z" fill="${RED}" ${INK}/><path d="M9.200 9.200l-3.400.8 1.800 3M14.400 14.400l-.8 3.400-3-1.800" fill="${GOLD}" ${INK}/>` +
    `<path d="M9.400 14.200l-6 6.400" fill="none" stroke="${WOOD}" stroke-width="1.700" stroke-linecap="round"/><path d="M5.400 13.400l.4 1M10.200 18.800l1 .4M4 17l-.6-.6M8 21l-.6-.6" fill="none" stroke="#e0963a" stroke-width="1.700" stroke-linecap="round"/>`,
  // A pot of dye, a cloth coming out of it.
  dye:
    `<path d="M9 12.500C7.600 8 9.400 4 13.600 2.600c1 2.600 3.800 2.200 5.600 3.600-1.600 1.600-2.600 4-2.200 6.300z" fill="#3f9d94" ${INK}/><path d="M4.600 12.400h14.800l-1.400 8.400H6z" fill="#8a6148" ${INK}/><path d="M4 11.200h16v2.400H4z" fill="${GOLD}" ${INK}/><path d="M7.600 13.600v2.400M10.800 13.600v3.600" fill="none" stroke="#3f9d94" stroke-width="1.800" stroke-linecap="round"/>`,
  // Three paper lights on a cord.
  lanterns:
    `<path d="M2 4.600c5 3.600 15 3.600 20 0" fill="none" ${INK}/><path d="M6 6.600v1.800M12 7.300v2.300M18 6.600v1.800" fill="none" ${INK}/>` +
    `<ellipse cx="6" cy="11.400" rx="2.800" ry="3.200" fill="#f0846a" ${INK}/><ellipse cx="12" cy="13" rx="2.900" ry="3.400" fill="#ffd96e" ${INK}/><ellipse cx="18" cy="11.400" rx="2.800" ry="3.200" fill="#6cc4b4" ${INK}/><path d="M6 14.600v2M12 16.400v2M18 14.600v2" fill="none" stroke="currentColor" stroke-width="1"/>`,
};
export const beltIcon = (id: NewGear | 'firework' | PlaneKind): string => `<svg class="lc-gear-ico" viewBox="0 0 24 24" aria-hidden="true">${BELT_ART[id]}</svg>`;
