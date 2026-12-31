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
  // Round and red, a rust sail, a net out on a boom either side.
  smack:
    water + `<path d="M8 15.4h16l-2 5H10z" fill="${CORAL}" ${INK}/><path d="M15.6 15.4V2M2 9.4l13.6-1.8 14 1.8" fill="none" ${INK}/><path d="M15 3.4v10.4H9.4c1-4.4 2.8-7.8 5.6-10.4z" fill="${TAN}" ${INK}/>` +
    `<path d="M2 9.4h5.6c.4 3.4-.8 6-2.8 6S1.6 12.8 2 9.400zM24.4 9.400H30c.4 3.4-.8 6-2.8 6s-3.2-2.6-2.8-6z" fill="${CLOTH}" ${INK}/><path d="M4.8 9.6v5.600M27.2 9.600v5.6" fill="none" stroke="currentColor" stroke-width=".8"/>`,
  // Long, low and yellow, oars down her side, a harpoon at her bow.
  whaler:
    water + `<path d="M2 13.400c2 .8 3 1.6 4 1.800h19c1.4-.4 2.8-1.8 4.6-2.6-.6 4-2.4 7-5.2 7H7.400C4.6 19.6 2.4 17 2 13.400z" fill="${SUN}" ${INK}/><path d="M9.6 16.600L7 22.400M14 16.600l-2.6 5.800M18.4 16.600l-2.6 5.800M22.8 16.600l-2.6 5.8" fill="none" ${INK}/>` +
    `<path d="M14 15V2.6" fill="none" ${INK}/><path d="M9.6 4h9.200c.8 2.8.8 5 0 7.600H9.200c.8-2.6 1-4.8.4-7.600z" fill="${WHITE}" ${INK}/><path d="M22.6 11.800l7-4.600M29.6 7.200l-2.8.2M29.6 7.200l-.8 2.6" fill="none" ${INK}/>`,
  // White, a red wheel amidships, a tall red funnel smoking.
  steamer:
    water + `<path d="M2.4 15h27.200l-3 5.200H5.600z" fill="${WHITE}" ${INK}/><path d="M7 11.400h15V15H7z" fill="${CLOTH}" ${INK}/><path d="M16.8 11.400V3.800h3.400v7.600z" fill="${CORAL}" ${INK}/><path d="M9.2 19.800a5 5 0 0 1 10 0z" fill="${CORAL}" ${INK}/><path d="M14.2 19.600v-4.600M14.2 19.600l-3.4-3.200M14.2 19.600l3.4-3.2" fill="none" ${INK}/>` +
    `<path d="M16.8 2.600c-2-1.8-4.4-.8-5 .4-2-1-4 .2-4.2 1.6" fill="none" ${INK}/>`,
  // Short and stout, black tyres along her side, a yellow funnel, her rope out astern.
  towboat:
    water + `<path d="M8 13.600h20.600l-2 6.800H9.600z" fill="${GREEN}" ${INK}/><path d="M17.6 13.600V7h6.600v6.600z" fill="${CLOTH}" ${INK}/><path d="M19.2 8.800h3.400v2h-3.400z" fill="${LAMPLIT}" ${INK}/><path d="M12.4 13.600V4.600h3.600v9z" fill="${SUN}" ${INK}/><path d="M8.6 12.400C6 15 3.6 13.6 1.6 16" fill="none" ${INK}/>` +
    `<circle cx="13" cy="17" r="1.7" fill="currentColor"/><circle cx="18.2" cy="17" r="1.7" fill="currentColor"/><circle cx="23.4" cy="17" r="1.7" fill="currentColor"/>`,
  // Broad and flat, a red crane over her bow with a sunken mast on its hook.
  salvager:
    water + `<path d="M2.4 15.400h21l-1.6 5H4z" fill="${SUN}" ${INK}/><path d="M4.4 15.400v-4.800h6v4.800z" fill="${CLOTH}" ${INK}/><path d="M17.6 15.400L27 3.4 21.4 15.4" fill="none" stroke="${CORAL}" stroke-width="2.2" stroke-linejoin="round"/><path d="M10.4 11L27 3.400v9.800M27 13.200c0 2.2-2.6 2-2.6.4" fill="none" ${INK}/>`,
  // Black with tar, all alight.
  fireship:
    water + `<path d="M4 14.600h23l-3 5.800H7z" fill="#5a4a4e" ${INK}/><path d="M8 14.400c-2.4-3.6.4-5.4.2-8.4 2.6 1.4 3 3.2 3 4.600C13 8.4 12.4 5 14.4 2c1 3 3.8 4.6 3.6 8 1-.8 1.6-2 1.6-3.4 3 2.4 3.6 5 1.8 7.800z" fill="${CORAL}" ${INK}/><path d="M11.6 14.400c-.6-2.2 1.6-3 2.4-5.2 1.8 1.6 3 3.2 1.8 5.200z" fill="${SUN}" ${INK}/>`,
  // A copper fish with a lit eye, under the water.
  submersible:
    `<path d="M2 5.400c5 1.2 23 1.2 28 0" fill="none" ${INK} opacity=".45"/><path d="M16.4 10V3h3" fill="none" ${INK}/><path d="M5.4 14.600L1.8 11v7.400z" fill="${GREEN}" ${INK}/><ellipse cx="16.6" cy="14.8" rx="11.8" ry="5.4" fill="#d98a58" ${INK}/><path d="M13.4 9.800h5.800V8h-5.800z" fill="${SUN}" ${INK}/><circle cx="24" cy="14.4" r="2.9" fill="${LAMPLIT}" ${INK}/><circle cx="11.4" cy="14.6" r="1.3" fill="${LAMPLIT}" ${INK}/><circle cx="16.4" cy="14.6" r="1.3" fill="${LAMPLIT}" ${INK}/>`,
  // Low, broad and red, a gold band, a fan of rocket tubes amidships, one just gone up, lanterns to her short mast aft.
  firecracker:
    water + `<path d="M2.4 15.4h27l-2.8 5H5z" fill="${CORAL}" ${INK}/><path d="M3.4 17h24.8" fill="none" stroke="${SUN}" stroke-width="1.8"/><path d="M8.4 15.4V5M8.8 5.4c-3 2-4.600 5-4.800 8.600h4.800z" fill="${SUN}" ${INK}/>` +
    `<path d="M15 15.400L12.800 8.400M17.600 15.400V7.600M20.200 15.400l2.200-7" fill="none" stroke="currentColor" stroke-width="4.600" stroke-linecap="butt"/><path d="M15 15.200L12.900 8.700M17.600 15.200V8M20.200 15.200l2.100-6.500" fill="none" stroke="${WHITE}" stroke-width="2.200"/>` +
    `<path d="M12.500 7.800l-1-3 3 1.900zM22.700 7.800l1-3-3 1.900z" fill="${BLUE}" ${INK}/><path d="M17.600 5.400V3.600M15.900 3.200l-1.300-1M19.300 3.200l1.300-1M17.600 1.800V.8" fill="none" stroke="${SUN}" stroke-width="1.500" stroke-linecap="round"/><path d="M9 5.600c5 5 14 3.400 19.400 8.600" fill="none" stroke="currentColor" stroke-width=".7" opacity=".6"/><circle cx="25.600" cy="11.800" r="1.500" fill="${LAMPLIT}" ${INK}/>`,
  // Long and deep, stacks of coloured boxes along her, her white bridge aft.
  freighter:
    water + `<path d="M1.6 14.8h28.8l-2.4 5.800H4.200z" fill="${CORAL}" ${INK}/><path d="M3 5.400h5v9.400H3z" fill="${WHITE}" ${INK}/><path d="M4.200 7.600h2.600" fill="none" stroke="${BLUE}" stroke-width="1.500"/>` +
    `<path d="M9.600 11h6v3.800h-6z" fill="${SUN}" ${INK}/><path d="M15.600 11h6v3.800h-6z" fill="${BLUE}" ${INK}/><path d="M21.600 11h6v3.800h-6z" fill="${SEA}" ${INK}/><path d="M9.600 7.200h6V11h-6z" fill="${SEA}" ${INK}/><path d="M15.600 7.200h6V11h-6z" fill="${CORAL}" ${INK}/><path d="M9.600 3.400h6v3.800h-6z" fill="${TAN}" ${INK}/>`,
  // Long, blue and flat-topped, a cream house with a red-banded funnel to one side, a plane just off her bow.
  carrier:
    water + `<path d="M3.600 15.200h24.600l-2.600 5.200H6z" fill="${BLUE}" ${INK}/><path d="M1.600 12.800h28.800v2.400H1.600z" fill="${WHITE}" ${INK}/><path d="M5 14h3M11 14h3M17 14h3M23 14h3" fill="none" stroke="${CORAL}" stroke-width="1"/>` +
    `<path d="M8.200 12.800V8.600h6.400v4.200z" fill="${WHITE}" ${INK}/><path d="M9.600 10.500h3.600" fill="none" stroke="${LAMPLIT}" stroke-width="1.500"/><path d="M9.200 8.600V4.200h2.600v4.400z" fill="${SUN}" ${INK}/><path d="M9.200 6.400h2.600" fill="none" stroke="${CORAL}" stroke-width="1.500"/>` +
    `<path d="M20.200 7.200l8.600-2.400M22.800 8.200l1.200-3.800" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20.200 7.200l8.600-2.400M22.800 8.200l1.200-3.800" fill="none" stroke="${CORAL}" stroke-width="1.500" stroke-linecap="round"/>`,
};
