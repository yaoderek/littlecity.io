// (Look 04) The thumb's buttons at the helm on a phone, drawn: the interface's own hand (src/ui/icons.ts: an ink line,
// flat warm fills, 48 × 48, nothing quite straight). One picture an act (../acts, by its name), the guns, the mortar,
// the spear, the way out. Owner: Look.

const IRON = '#5b5862';
const WOOD = '#e2b27a';
const DARKWOOD = '#a86f45';
const RED = '#d2573e';
const GOLD = '#ffd96e';
const WHITE = '#fffaf0';
const SEA = '#8fc7e8';
const thin = 'stroke-width="1.4"';
const wave = (y: number): string => `<path stroke="#5f8fc4" d="M6 ${y} q3 -2.8 6 0 t6 0 t6 0 t6 0 t6 0 t6 0"/>`;

const ART: Record<string, string> = {
  // (Sea 43) A tug's rope, made fast to a bow; let go.
  tow:
    `<path d="M4 25 L17.4 25 L15.6 33.4 L6 33.4 Z" fill="${RED}"/><path d="M8 25 L8.2 18.6 L13.4 18.6 L13.6 25" fill="${WHITE}"/><path d="M28 20.6 L44.6 20.6 L41.6 33.4 L31.6 33.4 Z" fill="${WOOD}"/><path d="M36 20.6 L36 8.6"/>` +
    `<path stroke="#c79a5b" stroke-width="3" d="M17 25.6 Q23 31.4 29.4 24"/>` + wave(39),
  loose:
    `<path d="M28 20.6 L44.6 20.6 L41.6 33.4 L31.6 33.4 Z" fill="${WOOD}"/><path d="M36 20.6 L36 8.6"/><path stroke="#c79a5b" stroke-width="3" d="M29.4 24 Q22 32.6 15 28.6 T7 33"/>` + wave(39),
  // A hull hanging from a crane's hook.
  lift:
    `<path stroke-width="3.4" stroke="${RED}" d="M7 40 L31 6.6"/><path d="M31 6.6 L31 19.4 Q31 23.6 27 22"/><path d="M19 26 L43.4 23.6 L40 35.6 L23 36.4 Z" fill="${WOOD}"/><path d="M31.6 24.6 L30.8 20"/>` + wave(41.6),
  // A torch.
  light:
    `<path stroke-width="4.2" stroke="${DARKWOOD}" d="M12.6 42 L23.4 26"/><path d="M24.6 28.4 Q15.6 22 23.6 5.6 Q35.6 11.6 33.6 21.6 Q32 28.4 24.6 28.4 Z" fill="#f4803c"/><path d="M25.4 27 Q20.8 22.4 26 14.6 Q31 19.6 29.4 24 Z" fill="${GOLD}" ${thin}/>`,
  // A copper fish going down; coming up.
  dive:
    wave(9) + `<path d="M8.6 30.6 L4.4 24.6 L4.6 37 Z" fill="${SEA}"/><ellipse cx="24" cy="30.4" rx="15.6" ry="7.8" fill="${WOOD}"/><circle cx="32.6" cy="29.8" r="3.6" fill="${GOLD}"/><path stroke-width="2.8" d="M24 13 L24 20 M20.6 16.8 L24 20.4 L27.4 16.8"/>`,
  surface:
    wave(9) + `<path d="M8.6 30.6 L4.4 24.6 L4.6 37 Z" fill="${SEA}"/><ellipse cx="24" cy="30.4" rx="15.6" ry="7.8" fill="${WOOD}"/><circle cx="32.6" cy="29.8" r="3.6" fill="${GOLD}"/><path stroke-width="2.8" d="M24 20.4 L24 13.4 M20.6 16.6 L24 13 L27.4 16.6"/>`,
  // A ship's gun on its red carriage, a ball leaving it.
  guns:
    `<path d="M11.6 31 L27.6 30 L29.4 36.4 L9.8 37 Z" fill="${RED}"/>` +
    `<path d="M8.4 25.4 Q6.6 21.4 9.8 18.8 L33.4 13.2 Q37 12.8 37.8 16.2 Q38.4 19.4 35.4 20.6 L13 29.4 Q9.8 29.2 8.4 25.4 Z" fill="${IRON}"/>` +
    `<path stroke-width="2.6" d="M34.4 11.8 L38.4 21.4"/>` +
    `<circle cx="14.2" cy="38" r="4" fill="${WOOD}"/><circle cx="26" cy="37.6" r="4" fill="${WOOD}"/>` +
    `<circle cx="43" cy="9.4" r="2.7" fill="currentColor" stroke="none"/>`,
  // The mortar: a squat barrel cocked high on its bed of timbers.
  mortar:
    `<path d="M15.6 25.4 L13.4 14.4 L31.8 8.2 L35.4 21.6 Z" fill="${IRON}"/>` +
    `<ellipse cx="22.6" cy="11.4" rx="9.8" ry="3.6" transform="rotate(-18 22.6 11.4)" fill="#2f2c33"/>` +
    `<path d="M13.4 30 Q13 21 24.8 20.4 Q36.4 20.8 36.2 30 Z" fill="${IRON}"/>` +
    `<path d="M7 29.8 L41.4 29.4 L39 40.6 L9.4 40.8 Z" fill="${WOOD}"/><path ${thin} d="M17.6 30 L18 40.4 M29.8 30 L29.6 40.4"/>`,
  // (Look 11) The submersible's missile going up, as it is drawn: a red nose with an eye and a grin, a brass tip, a waist, its bell and its flame.
  missile:
    `<path d="M11.8 32.8 L4.6 43.4 L15.2 36.2 Z" fill="${GOLD}"/>` +
    `<path d="M17.4 23.4 L8.4 25.2 L7.6 29.4 L14 31 Z M24.6 30.6 L22.8 39.6 L18.6 40.4 L17 34 Z" fill="${RED}"/>` +
    `<path d="M13 31 L17 35 L19 33.6 Q24 30.8 33.2 21.6 L26.4 14.8 Q17.2 24 14.4 29 Z" fill="${WHITE}"/>` +
    `<path d="M26.4 14.8 Q31.8 9.4 38.4 7 L41 9.6 Q38.6 16.2 33.2 21.6 Z" fill="${RED}"/><path d="M38.4 7 L43 5 L41 9.6 Z" fill="${GOLD}"/>` +
    `<circle cx="32.4" cy="13" r="1.5" fill="${WHITE}" stroke-width="1"/><path ${thin} d="M33.8 17.6 L37 13.6 M20.4 23 L25 27.6"/>`,
  // (Fighting 44) The Firecracker's rocket: a paper one on its stick, a blue cap, sparks behind.
  firework:
    `<path stroke="${DARKWOOD}" d="M7 41.4 L24.6 23.8"/>` +
    `<path d="M14.4 27.4 L26.6 15.2 L33 21.6 L20.8 33.8 Z" fill="${WHITE}"/><path d="M18.4 23.4 L22.6 19.2 L29 25.6 L24.8 29.8 Z" fill="${RED}"/>` +
    `<path d="M24.4 13 L41.6 6.4 L35.2 23.8 Z" fill="#4f8fd0"/><path ${thin} stroke="${GOLD}" d="M14 35 L10.600 32.400 M16.600 37.600 L18.600 41.400 M12.600 38.200 L7.400 36.800"/>`,
  // A long spear, its iron head up, its line trailing.
  spear:
    `<path stroke-width="3.4" stroke="${DARKWOOD}" d="M10.4 38 L31.6 16.4"/><path ${thin} d="M9 36.8 L30.4 15.2 M11.6 39.4 L32.8 17.6"/>` +
    `<path d="M29 13 L42.4 5.6 L35.2 19.2 L32.8 15.4 Z" fill="${WHITE}"/>` +
    `<path stroke="${DARKWOOD}" d="M12 37 Q20 43.6 26.4 38 T39.6 38.6"/>`,
  // Her harpoon: a broad barbed head, its rope looped behind.
  harpoon:
    `<path stroke-width="3.6" stroke="${DARKWOOD}" d="M11 37 L27.4 20.6"/><path ${thin} d="M9.6 35.6 L26 19.2 M12.4 38.4 L28.8 22"/>` +
    `<path d="M42.6 5.4 L38.4 20.8 L32.2 19.4 L33.6 30.6 L27.2 21.4 L18 15.2 L28.8 16 L27.4 9.8 Z" fill="${IRON}"/>` +
    `<path stroke="#c79a5b" stroke-width="3" d="M11.4 37 Q14 44.4 21.6 41 Q28.6 36.6 33 40.6 Q37 43.6 41.6 39.4"/>`,
  // A lamp lit, its rays.
  relight:
    `<path d="M16 19.4 L16.4 36 L31.8 35.8 L32 19.2 Z" fill="${GOLD}"/><path d="M12.6 19.6 L24 9.4 L35.6 19.2 Z" fill="${RED}"/>` +
    `<path d="M13.4 36 L34.8 35.8 L35.6 40.8 L12.6 41 Z" fill="${IRON}"/>` +
    `<path d="M24 32.6 Q19.4 29.6 24.2 23 Q28.8 29.4 24 32.6 Z" fill="#f4803c" ${thin}/>` +
    `<path d="M9.4 25.4 L4.8 24 M9.6 30.8 L5.4 32.6 M38.8 25.2 L43.4 23.8 M38.6 30.6 L42.8 32.4"/>`,
  // A tower's drum swung up onto its stump (the Fallen Tower).
  raise:
    `<path d="M12.6 41.6 L14 29.4 L33.8 29.2 L35.4 41.4 Z" fill="${WHITE}"/><path ${thin} d="M13.4 35.4 L34.6 35.2 M20.6 35.4 L20.4 41.4 M27.8 29.4 L28 35.2"/>` +
    `<path d="M12.4 19.8 L15.8 6.6 L33.6 11.2 L30.6 24.4 Z" fill="${RED}"/><path d="M14 13.6 L32.2 18.2" stroke="${WHITE}" stroke-width="3.4"/>` +
    `<path d="M40.6 32.6 L40.8 17.6 M36.8 21.8 L40.8 17 L44.6 21.6"/>`,
  // An anchor.
  moor:
    `<circle cx="24.2" cy="9.6" r="3.9" fill="${WHITE}"/><path stroke-width="3" d="M24.2 13.8 L24 39.6 M16.4 19.6 L32 19.4"/>` +
    `<path d="M8.6 28.4 L15.6 28 L13.2 31 Q17 37.2 24 38.2 Q31.2 37.2 34.8 30.8 L32.4 28 L39.6 28 Q37.6 41.6 24 43 Q10.4 41.8 8.6 28.4 Z" fill="${IRON}"/>`,
  // A mooring post, its rope thrown off.
  'cast-off':
    `<path d="M10.8 41 L11.4 18.4 L21.8 18.2 L22.6 40.8 Z" fill="${WOOD}"/><path d="M8.8 18.8 L9.2 13.4 L24.2 13 L24.4 18.2 Z" fill="${DARKWOOD}"/>` +
    `<path stroke="#b98d4f" stroke-width="3.2" d="M26 26.4 Q31 19 36.6 22.8 T39 32.4 T30.4 35 T31.6 27.8"/>` + wave(43.4),
  // A hand hailing: a horn and its call.
  hail:
    `<path d="M8.4 21.4 L16.4 20.6 L33.4 10.8 L35.4 35.4 L17 28.6 L9.2 28.6 Z" fill="${GOLD}"/><path d="M13.4 28.8 L16 38 L21.4 37.4 L19.8 30" fill="${RED}"/>` +
    `<path d="M39.4 16.4 L43.6 13.6 M40.4 23 L45 23 M39.6 29.4 L43.8 32.2"/>`,
  // Two hands of bunting: a town's flag up her pole.
  sorry:
    '<path d="M13 42V7" stroke-width="3"/><path d="M13 8c7-4 12 4 23 0v17c-11 4-16-4-23 0z" fill="#fffdf6"/><path d="M24.5 21c-6-4-3.500-8 0-5.500 3.500-2.500 6 1.500 0 5.500z" fill="#d0573f" stroke-width="1.4"/>',
  join:
    `<path stroke-width="2.8" d="M12.4 42 L12.8 6.4"/><path d="M13 8 L39.4 11.2 L32.6 18.2 L39.8 25.6 L13 26.2 Z" fill="${GOLD}"/>` +
    `<path d="M24 21.6 Q17.2 17 20.2 14.2 Q22.6 12.6 24 15.4 Q25.6 12.6 28 14.4 Q30.6 17.2 24 21.6 Z" fill="${RED}" ${thin}/>`,
  // A chest out of the water.
  salvage:
    `<path d="M9.4 21.6 Q9.8 11.6 18.6 11.4 L30.8 11.2 Q38.8 11.8 39 21.4 Z" fill="${DARKWOOD}"/><path d="M9.2 21.6 L39.2 21.4 L38.4 35.4 L10.2 35.6 Z" fill="${WOOD}"/>` +
    `<path d="M20.8 18.8 L27.6 18.6 L27.8 26.4 L20.6 26.6 Z" fill="${GOLD}"/><path ${thin} d="M24.2 21.4 L24.2 24"/>` + wave(41),
  // A flag struck: a crossed grapnel on a hull.
  take:
    `<path d="M6.6 28.6 L41.8 28 L36.4 38.4 L12 38.8 Z" fill="${WOOD}"/><path stroke-width="2.6" d="M23.8 28 L23.6 7"/>` +
    `<path d="M24 8.4 L40 13.6 L24 19.8 Z" fill="${GOLD}"/><path d="M12.4 18.4 L20.4 24.4 M20.8 18.2 L12.2 24.8" stroke="${RED}" stroke-width="2.8"/>` + wave(43),
  // A life ring.
  castaways:
    `<circle cx="24" cy="24" r="15.8" fill="${WHITE}"/><path d="M19.4 9 L28.6 9 L27 17.4 L21 17.4 Z M39 19.4 L39 28.6 L30.6 27 L30.6 21 Z M28.6 39 L19.4 39 L21 30.6 L27 30.6 Z M9 28.6 L9 19.4 L17.4 21 L17.4 27 Z" fill="${RED}"/><circle cx="24" cy="24" r="6.8" fill="${SEA}"/>`,
  // (Sea 46) Words: a speech bubble.
  talk:
    `<path d="M7 13 Q7 8 12 8 L36 7.6 Q41 8 41 13 L41.2 27 Q41 32 36 32 L22 32.2 L12.4 41 L14 32.2 L12 32 Q7 32 7 27 Z" fill="${WHITE}"/><path ${thin} d="M14.6 16.4 L33.4 16 M14.8 23.6 L28 23.2"/>`,
  // A rolled letter.
  read:
    `<path d="M12 11.6 L34.6 10.8 L35.6 36.6 L13 37.4 Z" fill="${WHITE}"/><path d="M9 11.8 Q9 7.6 13 7.8 L36.6 7.2 Q39.6 8.6 37.6 11.2 L12 12 Z" fill="${WOOD}"/><path d="M12.4 37.2 Q9.6 40.6 13.4 41.6 L37 40.8 Q40 38.4 36.8 36.4 Z" fill="${WOOD}"/>` +
    `<path ${thin} d="M17 18 L30.4 17.6 M17.2 23.6 L30.6 23.2 M17.4 29.4 L26 29.2"/>`,
  mend:
    `<path stroke-width="3.6" stroke="${DARKWOOD}" d="M13 40 L26.6 19.4"/><path ${thin} d="M11.4 39 L25 18.4 M14.6 41 L28.2 20.4"/>` +
    `<path d="M17.6 11 L22.4 6 L38.6 16.6 L41.6 25 L34.4 23.6 L31.4 26.2 Z" fill="${IRON}"/>`,
  // (Sea 42) A torn map, its dashed route and its X.
  treasure:
    `<path d="M7.4 12.4 L18 9.2 L30.4 12.2 L41 8.8 L40.2 22 L41.4 36.2 L30.2 39.4 L18.2 36.4 L7 39.6 L8.2 25 Z" fill="#f1dfae"/><path ${thin} d="M18 9.4 L18.2 36.2 M30.4 12.4 L30.2 39.2" opacity="0.45"/>` +
    `<path stroke="${DARKWOOD}" stroke-width="2.4" stroke-dasharray="4 4.4" d="M11.6 32.6 Q14 22 22.4 25.2"/><path stroke="${RED}" stroke-width="3.8" d="M27 17.4 L36 27.4 M36.2 17.6 L26.8 27.2"/>`,
  // (Sea 43) The start's chequered flag.
  race:
    `<path stroke="${DARKWOOD}" stroke-width="4" d="M11 42 L11 7"/><path d="M12 8.4 Q20 5.4 26 8.6 T40.6 8.4 L40.2 28 Q33 31 26.4 28 T12.2 28.4 Z" fill="${WHITE}"/><path stroke="none" fill="#3c3a44" d="M12.4 8.6 L19.2 7 L19.2 13.4 L12.4 14.6 Z M26.2 8.6 L33.4 9.8 L33.4 16.2 L26.2 15 Z M19.2 13.4 L26.2 15 L26.2 21.6 L19.2 20.2 Z M33.4 16.2 L40.4 15 L40.3 21.4 L33.4 22.8 Z M12.4 21.2 L19.2 20.2 L19.2 27 L12.4 28 Z M26.2 21.6 L33.4 22.8 L33.4 29.4 L26.2 28 Z"/>`,
  // A spyglass: a place looked into, a wonder looked round.
  place:
    `<path d="M6.8 31.4 L10.4 37.8 L21 32.4 L17 25.2 Z" fill="${DARKWOOD}"/><path d="M16.4 25 L21.4 33.6 L32.4 27 L27.6 18.4 Z" fill="${WOOD}"/><path d="M26.6 17.4 L33 28.8 L43 22.4 L36.2 9.8 Z" fill="${GOLD}"/><path ${thin} d="M36.8 10.6 Q42.8 14.6 43 22"/>`,
  // (Home 34) A ship, and an arrow over to the next.
  next:
    `<path d="M4.6 30.4 L20.4 30 L17.8 38 L7.6 38.2 Z" fill="${WOOD}"/><path d="M12.4 30 L12.6 18 L19 27 Z" fill="${WHITE}" ${thin}/>` +
    `<path d="M27.4 30.2 L43.6 29.8 L40.8 38 L30.4 38.2 Z" fill="${RED}"/><path d="M35.4 29.8 L35.6 15.6 L42.8 26.6 Z" fill="${GOLD}" ${thin}/>` +
    `<path stroke-width="2.8" d="M11 12.4 Q21 4.6 30.8 10.4 M31.6 4.8 L31.4 11.2 L25 11.4"/>` + wave(43.4),
  leave: `<path stroke-width="3" d="M14 14.4 L34.2 34 M34 14.2 L14.2 34"/>`,
};

/** A picture by its name (an act with none of its own: the spyglass). */
export function touchPicture(name: string): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ART[name] ?? ART.place!}</svg>`;
}

/** The count's coin (src/ui/lights/count.ts), for a price on the context button. */
export const COIN_PICTURE =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.6" fill="#f2c14e" stroke="currentColor" stroke-width="1.8"/><path d="M9.2 9.6c0-1.3 1.2-2 2.8-2s2.8.7 2.8 1.9M14.8 14.4c0 1.3-1.2 2-2.8 2s-2.8-.7-2.8-1.9M12 6v12" fill="none" stroke="#9a6a12" stroke-width="1.4" stroke-linecap="round"/></svg>';
