// A small drawn picture of each of the Boatyard's boats, 32 × 24, for the cards (Sea 43). Owner: Sea.
import type { BoatKind } from '@/empire/lights/sea/boats';

const INK = 'stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"';
const CLOTH = '#efe7d6', BLUE = '#3f6fa8', WHITE = '#fdf9ef', SEA = '#3fa9a0', CORAL = '#ee7f62', SUN = '#f3c14b', TAN = '#d9a066', GREEN = '#4f7f5b', LAMPLIT = '#ffd36e';
const water = `<path d="M2 21.6c5 1.2 23 1.2 28 0" fill="none" ${INK} opacity=".45"/>`;

export const BOAT_ART: Record<BoatKind, string> = {
  // Heeled hard over, a tall white sail and a jib, her blue side low in the water.
  sloop:
    water + `<g transform="rotate(14 16 18)"><path d="M4 17h23l-4.4 3.2H8.5z" fill="${BLUE}" ${INK}/><path d="M15 17V1" fill="none" ${INK}/>` +
    `<path d="M14.2 2.2v13.4H5.6C7 10 10 5 14.2 2.2z" fill="${WHITE}" ${INK}/><path d="M16 4.4c4 3 7 7 8.8 11.2H16z" fill="${CLOTH}" ${INK}/></g>`,
  // Two hulls apart, a striped sail over them.
  catamaran:
    water + `<path d="M3 16h12l-1.6 3.6H5z" fill="${SEA}" ${INK}/><path d="M17 16h12l-2 3.6h-8.4z" fill="${SEA}" ${INK}/><path d="M5 14.6h22" fill="none" ${INK}/>` +
    `<path d="M16 14.6V1.4" fill="none" ${INK}/><path d="M16.8 2c5.6 3 8.4 7 9 11.4h-9z" fill="${CORAL}" ${INK}/><path d="M16.8 6.2h7M16.8 9.8h8.4" fill="none" stroke="${SUN}" stroke-width="1.6"/><path d="M15.2 4.4v9H8c1.4-3.8 3.6-6.8 7.2-9z" fill="${CLOTH}" ${INK}/>`,
  // Round and sturdy, green, two tan sails, her chart house and the lamp in her crow's nest.
  explorer:
    water + `<path d="M3 15h26l-3 5.6H7.4z" fill="${GREEN}" ${INK}/><path d="M23 15v-3.4h4.6V15z" fill="${CLOTH}" ${INK}/><path d="M22 11.6l3.4-2.2 3.4 2.2z" fill="${CORAL}" ${INK}/>` +
    `<path d="M11 15V1.6M20 15V4.4" fill="none" ${INK}/><path d="M7.4 5.6h7.2c1.2 2.6 1.2 5 .2 7.6H6.4c1.3-2.6 1.4-5 1-7.6z" fill="${TAN}" ${INK}/><path d="M8.6 2.4h4.8c.4 1 .5 1.8.5 2.8H8.1c.2-1 .4-1.8.5-2.8z" fill="${TAN}" ${INK}/><path d="M19.2 5.6v7.4h-3.6c.4-3 1.6-5.6 3.6-7.4z" fill="${CLOTH}" ${INK}/><path d="M3.2 14.4L9 4.6" fill="none" ${INK}/><circle cx="11" cy="1.9" r="1.4" fill="${LAMPLIT}" ${INK}/>`,
};
