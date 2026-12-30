// The traders' own goods, a building's plans and a treasure map, drawn for the stall (Sea 54): 48 × 48, the game's ink. Owner: Towns.
import type { OwnId } from './goods';

const INK = 'stroke="#3a2f2a" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';
const svg = (art: string, cls: string): string => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${art}</svg>`;

const OWN_ART: Readonly<Record<OwnId, string>> = {
  // A long swallow-tailed racing pennant streaming from its staff.
  pennant:
    `<path d="M8 45V4" fill="none" stroke="#3a2f2a" stroke-width="4.600" stroke-linecap="round"/><path d="M8 45V4" fill="none" stroke="#a8713f" stroke-width="1.800" stroke-linecap="round"/><circle cx="8" cy="4.500" r="2.800" fill="#f2c04a" ${INK}/>` +
    `<path d="M9 9c9-5 15 5 24 1 4-1.700 7-3 12-2l-6 7 5 7c-6-1.500-8 .5-12 2-9 3.500-14-5-23 0z" fill="#e2553f" ${INK}/>` +
    `<path d="M9.900 14.700c8.600-4.200 14 4.600 22.600 1.200 2.300-.9 4.400-1.800 6.700-2.100l.9 4c-2.600-.3-4.600.9-7 1.800-8.700 3.200-14-5.100-23.200-.6z" fill="#fdf3df"/>`,
  // A glass on a brass stand, a small storm turning in it.
  stormglass:
    `<path d="M15 39h18l3 6H12z" fill="#a8713f" ${INK}/><rect x="16" y="34.500" width="16" height="5" rx="1.500" fill="#dba947" ${INK}/>` +
    `<path d="M24 4c8.500 0 13 6 13 14.500S31 35 24 35s-13-8-13-16.500S15.500 4 24 4z" fill="#d9eef6" ${INK}/>` +
    `<path d="M12 22c4-2.500 8 1.500 12 0s8-2.500 12.300-.5C35.500 29.500 30 34 24 34S12.800 29.500 12 22z" fill="#5f9dc9"/>` +
    `<path d="M15.500 17.500c-1-3.500 3-5 4.500-3 1.200-3.800 7.500-3.300 7.800.6 3-1 5 2.900 2 4.100-3 .9-11 .9-14.300-1.700z" fill="#7d8794" ${INK}/><path d="M24.500 19l-3 5h3.500l-2.500 5" fill="none" stroke="#f6c945" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="M15 12c1.200-2.500 2.800-3.900 5-4.600" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
  // An open tool chest: a saw, a mallet, a roll of planks.
  carpenter:
    `<path d="M9 23L16 5l6 2.500-5 16z" fill="#cdd3d8" ${INK}/><path d="M22 7.500l-1.500 2 1.200 1-1.500 2 1.200 1-1.500 2 1.200 1-1.500 2 1 1" fill="none" stroke="#3a2f2a" stroke-width="1.200"/>` +
    `<path d="M29 24V12" fill="none" stroke="#3a2f2a" stroke-width="5"/><path d="M29 24V12" fill="none" stroke="#dcae74" stroke-width="2.200"/><rect x="22.500" y="5" width="14" height="8" rx="2" fill="#a8713f" ${INK}/>` +
    `<path d="M36 24l3-11 5 1.500L41 25z" fill="#e8c58e" ${INK}/>` +
    `<path d="M4 22h40v20q0 2-2 2H6q-2 0-2-2z" fill="#c46a45" ${INK}/><path d="M4 28h40" fill="none" ${INK}/><rect x="20" y="25" width="8" height="8" rx="1.500" fill="#f2c04a" ${INK}/><path d="M10 28v16M38 28v16" fill="none" stroke="#3a2f2a" stroke-width="1.400"/>`,
  // A red sail, a gold dragon coiled on it.
  dragonsails:
    `<path d="M5 6h38" fill="none" stroke="#3a2f2a" stroke-width="5" stroke-linecap="round"/><path d="M5 6h38" fill="none" stroke="#a8713f" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M8 7h32c2.500 12 2 24-1 35-10-3.500-20-3.500-30 0-3-11-3.500-23-1-35z" fill="#c23b33" ${INK}/>` +
    `<path d="M16 33c-4-6 2-9 7-8.500 6 .5 9-1.500 7.500-4.500-1.200-2.300-6-1.500-9-1" fill="none" stroke="#3a2f2a" stroke-width="6" stroke-linecap="round"/><path d="M16 33c-4-6 2-9 7-8.500 6 .5 9-1.500 7.500-4.500-1.200-2.300-6-1.500-9-1" fill="none" stroke="#f2c04a" stroke-width="3.400" stroke-linecap="round"/>` +
    `<path d="M23 15l-6.500-2.500-1 3-3.500 2 3 3.500 8-1z" fill="#f2c04a" ${INK}/><path d="M16 33l-3 3 6-.5z" fill="#f2c04a" ${INK}/><circle cx="17.300" cy="16.300" r="1" fill="#3a2f2a"/>`,
  // Two kegs, one stove in, black powder heaped before them.
  powder:
    `<path d="M25 14h15q4 9 0 19H25q-4-10 0-19z" fill="#a8713f" ${INK}/><path d="M24 19h17.700M24 28h17.700" stroke="#3a2f2a" stroke-width="2.400"/>` +
    `<path d="M8 18h17q4.500 11 0 23H8q-4.500-12 0-23z" fill="#c98a52" ${INK}/><path d="M6 23.500h21M6 35h21" stroke="#3a2f2a" stroke-width="2.600"/>` +
    `<path d="M16.500 24.500c1.800 2.700 4.200 3.700 4.200 6.300 0 2.200-1.800 3.500-4.200 3.500s-4.200-1.300-4.200-3.500c0-2.600 2.700-3.600 4.200-6.300z" fill="#e2553f" ${INK}/>` +
    `<path d="M22 44c2-5 6-5.500 8.500-8.500 3 2.800 8 3.500 11.500 8.500z" fill="#3b3942" ${INK}/><path d="M33 13c-1-3 2-4 1-7" fill="none" ${INK}/><path d="M34 2l1 2.300 2.500.7-2.500.8L34 8l-1-2.200-2.500-.8 2.500-.7z" fill="#ffd257" stroke="#e2553f" stroke-width="1"/>`,
  // A dragon's head for her bow, gilt horns, fire at its jaws.
  dragonhead:
    `<path d="M12 46c-3-10 0-17 5-22l13 6c-5 4-6 9-5 16z" fill="#3f8f72" ${INK}/><path d="M12.500 41c4 1.500 8 1.500 12.500 0M12 35c4.500 2 9 2 13.700.3" fill="none" stroke="#f2c04a" stroke-width="2.200" stroke-linecap="round"/>` +
    `<path d="M15 19C10 17 6 12 6 5c4 4.500 8 6 13 7.500zM22 12c-3-2.500-4-6-3.500-9.500 2.500 3 5.500 4.700 9 6z" fill="#f2c04a" ${INK}/>` +
    `<path d="M14 27c-2.500-9 2-17 11-17 5 0 8 2.500 11 5l6 2.500-1 4.500-12 1.500 9.500 3-2 4.500C28 32 21 33 14 27z" fill="#4fae86" ${INK}/>` +
    `<path d="M29 23.500l1.500 2.700 1.700-2.900 1.600 2.300 1.500-2.600" fill="#fff" stroke="#3a2f2a" stroke-width="1.100" stroke-linejoin="round"/><circle cx="26" cy="16.500" r="2.600" fill="#ffe28a" ${INK}/><path d="M26 15.300v2.600" stroke="#3a2f2a" stroke-width="1.500"/><circle cx="38" cy="17.700" r=".9" fill="#3a2f2a"/>` +
    `<path d="M39 25c3-.5 4 1.500 7 .5-1 2.300-.5 3.500 0 5-2.300-.4-3 1.500-5.500 1.500 1 1.500 0 3 0 4.500-3-1.500-5.500-5.500-1.500-11.500z" fill="#f28a35" ${INK}/><path d="M40.500 27.500c1.500 0 2 .8 3 .8-.8 1-2.300 1.600-3.700 2.200z" fill="#ffe28a"/>`,
  // A little sack, open, golden grain heaped in it and an ear of wheat over it.
  goldenseed:
    `<path d="M12 22c-6 8-6 21 1 23h22c7-2 7-15 1-23z" fill="#d9b98a" ${INK}/><path d="M11 22c4-9 22-9 26 0-4 4-22 4-26 0z" fill="#f4bf3a" ${INK}/><path d="M14 27c6 3 14 3 20 0" fill="none" stroke="#a8713f" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M25 18V4" fill="none" stroke="#3a2f2a" stroke-width="3.600" stroke-linecap="round"/><path d="M25 18V4" fill="none" stroke="#c98a2a" stroke-width="1.500" stroke-linecap="round"/><path d="M25 7c-5 0-6-3-6-5 4 0 6 2 6 5zM25 7c5 0 6-3 6-5-4 0-6 2-6 5zM25 13c-5 0-6-3-6-5 4 0 6 2 6 5zM25 13c5 0 6-3 6-5-4 0-6 2-6 5z" fill="#ffd75e" stroke="#3a2f2a" stroke-width="1.500" stroke-linejoin="round"/>` +
    `<circle cx="24" cy="35" r="4.200" fill="#f4bf3a" stroke="#a8713f" stroke-width="1.600"/>`,
  // A gold pennant with a laurel wreath on it.
  champion:
    `<path d="M8 45V4" fill="none" stroke="#3a2f2a" stroke-width="4.600" stroke-linecap="round"/><path d="M8 45V4" fill="none" stroke="#a8713f" stroke-width="1.800" stroke-linecap="round"/><circle cx="8" cy="4.500" r="2.800" fill="#f2c04a" ${INK}/>` +
    `<path d="M9 8h35l-8 11 8 11H9z" fill="#f4bf3a" ${INK}/><path d="M9.900 11h29l-1.500 2H9.900zM9.900 25h27.500l1.500 2h-29z" fill="#e2553f"/>` +
    `<path d="M19 14c-3 3-2 9 4 10M29 14c3 3 2 9-4 10" fill="none" stroke="#3f8f72" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 1.800"/>`,
  // A fire in an iron basket on a stone tower, a second one small and far off.
  signalfires:
    `<path d="M11 46l2-20h18l2 20z" fill="#d9d2c2" ${INK}/><path d="M12 38h20M12.700 32h18.600M19 32v6M26 26v6M24 38v8M16 38v0" fill="none" stroke="#a39a88" stroke-width="1.500"/><path d="M10 26v-5h4v2.500h3.500V21h9v2.500H30V21h4v5z" fill="#eae3d3" ${INK}/>` +
    `<path d="M22 3c1 5 8 7 6.500 13.500C27.500 20 25 21 22 21s-6-1.500-6.500-5C15 12 18 11.500 18 8c2 .5 2.500 2 2.700 3.500C22 9 22.500 6 22 3z" fill="#f28a35" ${INK}/><path d="M22 12c.5 2.500 3 3.500 2.500 6-.4 1.700-4.600 1.700-5 0-.4-2 2-3 2.500-6z" fill="#ffe28a"/>` +
    `<path d="M39 46l1-12h5l1 12z" fill="#d9d2c2" ${INK}/><path d="M42.500 25c.4 2.500 3 3.500 2.500 6-.4 2-4.600 2-5 0-.4-2.300 2-3.500 2.500-6z" fill="#f28a35" ${INK}/>`,
  // A lantern on a pilgrim's crook, a scallop shell hung by it.
  pilgrim:
    `<path d="M10 46V12c0-9 15-9 15 0" fill="none" stroke="#3a2f2a" stroke-width="4.800" stroke-linecap="round"/><path d="M10 46V12c0-9 15-9 15 0" fill="none" stroke="#a8713f" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M20 20l5-6 5 6z" fill="#5b6b86" ${INK}/><path d="M18.500 20h13l2 15h-17z" fill="#ffd975" ${INK}/><path d="M25 23c.5 2.500 3 4 2.500 6.500-.4 2-4.600 2-5 0-.4-2.500 2-4 2.500-6.500z" fill="#f28a35"/><path d="M16 35h18v4H16z" fill="#5b6b86" ${INK}/>` +
    `<path d="M40 24c4 0 6 3.500 5.500 7L42 35h-4l-3.500-4c-.5-3.500 1.500-7 5.500-7z" fill="#fdf3df" ${INK}/><path d="M40 25.500V34M37.300 27l1.500 7M42.700 27l-1.500 7" fill="none" stroke="#a39a88" stroke-width="1.300"/>`,
  // A red drum on its stand, gold studs round its skin, two sticks over it.
  wardrum:
    `<path d="M13 45l5-9M35 45l-5-9" fill="none" stroke="#3a2f2a" stroke-width="4.600" stroke-linecap="round"/><path d="M13 45l5-9M35 45l-5-9" fill="none" stroke="#a8713f" stroke-width="1.800" stroke-linecap="round"/>` +
    `<path d="M8 20c-2 6-2 12 1 17 8 5 22 5 30 0 3-5 3-11 1-17z" fill="#d94a3d" ${INK}/><ellipse cx="24" cy="19.500" rx="16.500" ry="6.500" fill="#fdf0d2" ${INK}/><path d="M8.500 26c9 5.500 22 5.500 31 0" fill="none" stroke="#f2c04a" stroke-width="2.200" stroke-dasharray=".1 4.200" stroke-linecap="round"/>` +
    `<path d="M20 18L9 5M29 18L40 5" fill="none" stroke="#3a2f2a" stroke-width="4.200" stroke-linecap="round"/><path d="M20 18L9 5M29 18L40 5" fill="none" stroke="#c98a4a" stroke-width="1.700" stroke-linecap="round"/><circle cx="20" cy="18" r="2.300" fill="#f2c04a" ${INK}/><circle cx="29" cy="18" r="2.300" fill="#f2c04a" ${INK}/>`,
  // A blue sail, white seams, the wind in it.
  bluesails:
    `<path d="M9 45V4" fill="none" stroke="#3a2f2a" stroke-width="4.600" stroke-linecap="round"/><path d="M9 45V4" fill="none" stroke="#a8713f" stroke-width="1.800" stroke-linecap="round"/>` +
    `<path d="M11 6c18 3 29 13 31 31-10-4-20-4-31 0z" fill="#2f62c9" ${INK}/><path d="M11 16c10 .5 18 2.500 25 7M11 26c11-1 20 0 29 4" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/>` +
    `<path d="M11 37c11-4 21-4 31 0" fill="none" stroke="#3a2f2a" stroke-width="4.400" stroke-linecap="round"/><path d="M11 37c11-4 21-4 31 0" fill="none" stroke="#a8713f" stroke-width="1.800" stroke-linecap="round"/><circle cx="22" cy="21.500" r="3.200" fill="#fff"/>`,
  // A deep blue flag with a gold anchor and fringe.
  admiral:
    `<path d="M7 45V4" fill="none" stroke="#3a2f2a" stroke-width="4.600" stroke-linecap="round"/><path d="M7 45V4" fill="none" stroke="#a8713f" stroke-width="1.800" stroke-linecap="round"/><circle cx="7" cy="4.500" r="2.800" fill="#f2c04a" ${INK}/>` +
    `<path d="M8.500 8c11-4 20 4.500 35 0v26c-15 4.500-24-4-35 0z" fill="#f2c04a" ${INK}/><path d="M9.500 11c10-3 19 4.500 31-.2v20.500c-12 3.700-21-3.500-31-.8z" fill="#34559c"/>` +
    `<circle cx="25" cy="13.800" r="2.100" fill="none" stroke="#f6d56e" stroke-width="1.800"/><path d="M25 16v13M20.500 19.500h9M17.500 24c.5 3.500 3.500 5.500 7.500 5.500s7-2 7.500-5" fill="none" stroke="#f6d56e" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>`,
};
export const ownPicture = (id: OwnId, cls = 'lc-stall-pic'): string => svg(OWN_ART[id], cls);

/** A treasure map: a torn parchment, a dotted way, the red X. */
export const mapPicture = (cls = 'lc-stall-pic'): string =>
  svg(
    `<path d="M5 11l11-4 15 4 12-4 1 11-1.500 6 1.500 13-12 4-15-4-12 4-1-12 1.500-5z" fill="#f3e3b8" ${INK}/><path d="M16 7.500l.5 29M31 11l.5 29" fill="none" stroke="#b99a63" stroke-width="1.300"/>` +
      `<path d="M8 27c1-5 6-7 10-5s4 6 1 8-10 3-11-3z" fill="#a9c47f" stroke="#6d7f4d" stroke-width="1.200"/><path d="M20 21c3-5 7-5 9-1s4 4 6 1" fill="none" stroke="#6e523c" stroke-width="2.200" stroke-dasharray=".1 4" stroke-linecap="round"/>` +
      `<path d="M33.500 21.500l7 7.500M40.500 21.500l-7 7.500" fill="none" stroke="#c8412f" stroke-width="3.600" stroke-linecap="round"/>`,
    cls,
  );

/** The plans of a building: a blue sheet half unrolled, the building (`of`, a 24 box picture's inside) in white ink. */
export const planPicture = (kind: 'rocketworks' | 'charthouse', cls = 'lc-stall-pic'): string =>
  svg(
    `<path d="M7 8h34v30H7z" fill="#3f70a8" ${INK}/><path d="M7 15.500h34M7 23h34M7 30.500h34M15.500 8v30M24 8v30M32.500 8v30" stroke="#6b98c9" stroke-width=".9"/>` +
      (kind === 'rocketworks'
        ? `<path d="M12 34V22l8-6 8 6v12zM28 34v-8h8v8zM17 34v-6h5v6" fill="none" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/><path d="M32 26V14M32 10.500l-2.500 4.500h5zM32 20l3 3M32 20l-3 3" fill="none" stroke="#fff" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round"/>`
        : `<path d="M12 34V21h16v13zM10 21l10-7 10 7M28 34V25h8v9M17 34v-6h5v6" fill="none" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/><path d="M27 15.500l8-3.500M31 14l2.500 7M31 14l-1 7" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round"/>`) +
      `<rect x="4" y="36" width="40" height="7" rx="3.500" fill="#5b8cc4" ${INK}/><circle cx="7.600" cy="39.500" r="1.500" fill="none" stroke="#3a2f2a" stroke-width="1.200"/>`,
    cls,
  );
