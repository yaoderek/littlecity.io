// The small pictures of a trade route and a great work (Home 18), drawn as the bar's pictures are
// (src/ui/icons.ts: ink, flat colours, the same wobble): her cog going out and back, a hall
// half up with its hoist. For the Missions and the Almanac. Owner: Home.

import { PALETTE, RAMPS } from '@/style/palette';

const wrap = (body: string): string =>
  `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">${body}</g></svg>`;

export const REALM_ICON: Readonly<Record<'route' | 'great', string>> = {
  route: wrap(
    `<path d="M8 29.6 L40 29.4 L35 37.8 L13.4 38 Z" fill="${RAMPS.wood[3]}"/><path d="M24 29.4 L24 8.6"/>` +
      `<path d="M14.6 11.6 Q24 9.4 33.6 11.4 Q35.4 18 33.4 25 Q24 22.8 14.8 25.2 Q16.6 18 14.6 11.6 Z" fill="${PALETTE.white}"/><path stroke="none" d="M15.8 15.6 Q24 13.8 34.2 15.4 L34.4 19.6 Q24 17.8 15.9 19.8 Z" fill="${PALETTE.red}"/>` +
      `<path stroke="#5f8fc4" d="M5 43 L20.4 43 M8.6 40 L5 43 L8.6 46 M43 43 L27.6 43 M39.4 40 L43 43 L39.4 46"/>`,
  ),
  great: wrap(
    `<path d="M4.6 42.8 L43.4 42.6 L43.2 35.4 L4.8 35.6 Z" fill="${PALETTE.stone}"/><path stroke-width="1.4" d="M14.6 35.6 L14.4 42.6 M24 35.6 L24 42.6 M33.6 35.6 L33.8 42.6"/>` +
      `<path d="M8 35.4 L8 24.4 L13 24.4 L13 35.4 M17.6 35.4 L17.6 19.4 L22.6 19.4 L22.6 35.4" fill="${PALETTE.white}"/>` +
      `<path d="M31 35.4 L36 7.4 L41 35.4 M36 7.4 L22 12.6 M36 7.4 L36 5.4" stroke="${RAMPS.wood[3]}" stroke-width="2.8"/><path stroke-width="1.5" d="M26 11.2 L26 20"/><path d="M23 20 L30 20 L30 26 L23 26 Z" fill="${PALETTE.brick}"/>`,
  ),
};
