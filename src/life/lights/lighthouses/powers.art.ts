// Each power's picture (Lighthouses 10): one plain inked thing on the light's own round of gold, as the map's marks are
// drawn (src/render/mapmarks.ts INK). Inline SVG in a 64 × 64 box. Pure: strings.

import type { PowerId } from '@/empire/lights/lighthouses/powers';

const INK = '#3a2f2a';
const S = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d: string, fill = 'none', more = ''): string => `<path d="${d}" fill="${fill}" ${S} ${more}/>`;
/** A small ship, bow to the right, her foot at (x, y). */
const ship = (x: number, y: number, sail = '#fff6e4'): string =>
  `<g transform="translate(${x} ${y})">${p('M-11 -5 H11 L7 1.5 H-8 Z', '#b9794a')}${p('M0 -5 V-20')}${p('M1.5 -18.5 Q11 -13 10 -7.5 H1.5 Z', sail)}${p('M-1.5 -16 Q-8 -12 -8 -7.5 H-1.5 Z', sail)}</g>`;
/** Two strokes of water across the round. */
const waves = (y: number): string => `<path d="M15 ${y} q4 -3.2 8.5 0 t8.5 0 t8.5 0 t8.5 0" fill="none" stroke="#4d8fb3" stroke-width="2.4" stroke-linecap="round"/><path d="M21 ${y + 5} q4 -3 7.5 0 t7.5 0 t7.5 0" fill="none" stroke="#7db6cf" stroke-width="2" stroke-linecap="round"/>`;
const cannon = (x: number, y: number, tilt = -14): string =>
  `<g transform="translate(${x} ${y})"><g transform="rotate(${tilt})">${p('M-11 -4.6 Q-14 0 -11 4.6 L12 3 V-3 Z', '#5d6270')}${p('M12 -4 h3.4 v8 h-3.4 Z', '#5d6270')}</g><circle cx="-3" cy="7" r="5.2" fill="#b9794a" ${S}/><circle cx="-3" cy="7" r="1" fill="${INK}"/></g>`;
const spark = (x: number, y: number, r: number, fill = '#ffb53c'): string => {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? r * 0.5 : r;
    pts.push(`${(x + Math.cos(a) * k).toFixed(1)} ${(y + Math.sin(a) * k).toFixed(1)}`);
  }
  return p(`M${pts.join('L')}Z`, fill);
};

const ART: Readonly<Record<PowerId, string>> = {
  chart: `${p('M15 20 L25 16 L39 20 L49 16 V44 L39 48 L25 44 L15 48 Z', '#fff6e4')}<path d="M25 16 V44 M39 20 V48" fill="none" stroke="${INK}" stroke-width="1.3" opacity="0.5"/>${p('M20 36 q3 -6 8 -4 t7 -5', 'none', 'stroke-dasharray="0.1 4.6"')}${p('M39 24 l5 5 M44 24 l-5 5', 'none', 'style="stroke:#d3523c"')}<path d="M18 27 q3 -3 5 0 t-1 4 z" fill="#8fbf6a" stroke="${INK}" stroke-width="1.3"/>`,
  travel: `${p('M13 46 L15.5 28 H22.5 L25 46 Z', '#fff6e4')}${p('M15 28 V22 H23 V28 Z', '#ffd45e')}${p('M13.6 22 L19 16.5 L24.4 22 Z', '#d3523c')}${p('M39 46 L41.5 28 H48.5 L51 46 Z', '#fff6e4')}${p('M41 28 V22 H49 V28 Z', '#ffd45e')}${p('M39.6 22 L45 16.5 L50.4 22 Z', '#d3523c')}${p('M25 21 Q32 12.5 38 19.5', 'none', 'stroke-dasharray="4 4.4"')}${p('M33.6 19.6 L38.6 20.2 L39 15.2')}`,
  watch: `${ship(33, 44, '#d3523c')}${p('M14 33 a18.5 18.5 0 0 1 9 -15.5')}${p('M50 33 a18.5 18.5 0 0 0 -7 -14.5')}<circle cx="46" cy="19" r="6.4" fill="#d3523c" ${S}/><path d="M46 15.6 V19.4 M46 22.1 V22.3" stroke="#fff6e4" stroke-width="2.4" stroke-linecap="round"/>`,
  mend: `${ship(30, 44)}${waves(49)}${p('M42 16 h5 v5 h5 v5 h-5 v5 h-5 v-5 h-5 v-5 h5 Z', '#7cc46a')}`,
  calm: `${ship(32, 36)}${waves(42)}<path d="M14 21 q4.5 -7 9 0 M41 21 q4.5 -7 9 0" fill="none" stroke="#4d8fb3" stroke-width="2.4" stroke-linecap="round" opacity="0"/>`,
  lamp: `<path d="M32 32 L58 20 V44 Z M32 32 L6 20 V44 Z" fill="#fff3c4" opacity="0.95"/>${p('M24 25 H40 V43 H24 Z', '#ffd45e')}${p('M22 25 H42 L37 18 H27 Z', '#5d6270')}${p('M22 43 H42 V47 H22 Z', '#5d6270')}${p('M28 18 a4 4.6 0 0 1 8 0')}${p('M32 39.5 q-5 -3.6 0 -10 q5 6.4 0 10 Z', '#ff9a3c')}`,
  wind: `${ship(39, 45)}${p('M10 24 H25 a4.2 4.2 0 1 0 -4.2 -4.2')}${p('M8 31.5 H28')}${p('M12 39 H22 a3.6 3.6 0 1 1 -3.6 3.6')}`,
  range: `${cannon(23, 38, -28)}${p('M36 25 Q45 17 51 29', 'none', 'stroke-dasharray="0.1 5"')}<circle cx="51" cy="35" r="3.6" fill="${INK}"/><path d="M44 47 h14" stroke="#4d8fb3" stroke-width="2.4" stroke-linecap="round"/>`,
  walls: `${p('M13 49 V31 H18 V35 H23 V31 H28 V35 H33 V31 H38 V49 Z', '#d9cdb8')}${cannon(32, 25, -8)}${spark(53, 22, 6)}`,
  shot: `${cannon(21, 37, -14)}${spark(46, 28, 11)}<circle cx="46" cy="28" r="3.8" fill="${INK}"/>`,
  guard: `${p('M32 14 L48 19 V31 Q47 43 32 50 Q17 43 16 31 V19 Z', '#7fb0cf')}${p('M24 40 V31 L32 24.5 L40 31 V40 Z', '#fff6e4')}${p('M29.4 40 V34.6 H34.6 V40', '#d3523c')}`,
  scout: `${p('M12 37 L40 21 L45 30 L17 45 Z', '#c99a4a')}${p('M38 19.5 L46.5 15 L53 27.5 L44.5 32 Z', '#c99a4a')}${p('M20.5 32.2 L25.4 41')}${p('M10.4 39 L13.6 36 L18.6 44.4 L14 46.4 Z', '#5d6270')}`,
  iron: `${p('M12 28 H52 L46 45 H19 Z', '#8c95a6')}<path d="M14.6 34.4 H49.6 M31 28.5 V34 M22 35 V44.4 M40 35 V44.4" stroke="${INK}" stroke-width="1.6" fill="none"/><g fill="${INK}"><circle cx="19" cy="31.5" r="1.2"/><circle cx="26" cy="31.5" r="1.2"/><circle cx="36" cy="31.5" r="1.2"/><circle cx="45" cy="31.5" r="1.2"/><circle cx="26.5" cy="39.6" r="1.2"/><circle cx="35.6" cy="39.6" r="1.2"/></g>${p('M32 28 V15')}${p('M32 15 L42 18.6 L32 22 Z', '#d3523c')}`,
  dawn: `${p('M18 41 a14 14 0 0 1 28 0 Z', '#ffb53c')}${p('M32 13.5 V20 M14.5 21 L19 25.6 M49.5 21 L45 25.6 M9.5 37 H14.5 M49.5 37 H54.5')}${waves(47)}`,
};

/** The power's picture: its round of gold light and the thing on it, `size` CSS pixels across. */
export function powerSvg(power: PowerId, size = 64): string {
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="29.5" fill="#ffe08a" ${S}/><circle cx="32" cy="32" r="25" fill="#fff0bd"/>${ART[power]}</svg>`;
}
