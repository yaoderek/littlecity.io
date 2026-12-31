// The hunts' small pictures (Home 44), in the building bar's hand (../../icons.ts): the beasts drawn here, the rest what the
// game has a picture of already. Owner: Home.

import { paint } from '@/life/lights/frame/places';
import { icon } from '../../icons';
import { gearIcon } from '../gear-icons';

const INK = '#3a2f2a', SEA = '#8fc7d6', PALE = '#fbf1dc', BLUE = '#5d83a6', GREY = '#8d97a3', GREEN = '#7fa05a', RED = '#d8694a', WOOD = '#b98352';
const svg = (body: string): string => `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const water = (y: number): string => `<path stroke="${SEA}" stroke-width="3" d="M4 ${y} q5 -4 10 0 t10 0 t10 0 t10 0"/>`;
const eye = (x: number, y: number): string => `<circle cx="${x}" cy="${y}" r="1.3" fill="${INK}" stroke="none"/>`;
const ship = (kind: string): string => `<img src="${import.meta.env.BASE_URL}ships/${kind}.webp" alt="" width="96" height="96" decoding="async" draggable="false">`;

const DRAWN: Readonly<Record<string, () => string>> = {
  whale: () => svg(`<path d="M5 30 Q6 17 20 17 Q32 17 36 27 Q38 30 41 26 L38 20 Q43 19 44 23 Q48 21 47 26 Q45 38 32 39 L14 39 Q5 39 5 30 Z" fill="${BLUE}"/><path d="M6 33 Q16 37 27 34 Q24 39 14 39 Q7 39 6 33 Z" fill="${PALE}" stroke-width="1.6"/><path stroke="${SEA}" stroke-width="2.6" d="M17 13 L17 7 M17 8 Q12 3 9 8 M17 8 Q22 3 25 8"/>${eye(12, 28)}`),
  dolphins: () => svg(`<path d="M4 25 Q8 22 12 22 Q18 11 30 14 L34 8 L36 16 Q43 22 42 33 L46 39 L39 38 L33 41 L36 33 Q33 25 24 26 Q16 29 11 27 Z" fill="${GREY}"/><path d="M12 26.500 Q20 25 25 22" stroke-width="1.6"/>${eye(15, 22.5)}${water(43)}`),
  turtle: () => svg(`<path d="M32 28 Q36 19 42 21 Q46 24 43 28 Q39 31 33 32 Z M12 32 L5 39 L16 37 Z M28 33 L35 41 L23 37 Z" fill="${GREEN}"/><path d="M6 32 Q8 15 21 15 Q33 16 35 31 Q20 37 6 32 Z" fill="${WOOD}"/><path stroke-width="1.6" d="M14 20 L18 27 L26 27 L29 20 M18 27 L15 33 M26 27 L28 33"/>${eye(41, 24.5)}`),
  manta: () => svg(`<path d="M20 11 L18 6 M28 11 L30 6"/><path d="M24 9 Q30 9 32 15 Q40 17 45 27 Q34 25 28 33 Q24 36 20 33 Q14 25 3 27 Q8 17 16 15 Q18 9 24 9 Z" fill="${BLUE}"/><path d="M24 35 Q23 41 27 45"/>${eye(19.5, 15)}${eye(28.5, 15)}`),
  seals: () => svg(`<path d="M4 41 Q12 34 24 36 Q38 34 45 41 Z" fill="#b9b2a6"/><path d="M12 36 Q14 26 14 18 Q14 9 21 9 Q28 9 28 17 Q34 24 41 30 L45 27 L45 35 Q30 38 12 36 Z" fill="${GREY}"/><path stroke-width="1.6" d="M17 18 L11 17 M17 20 L11 21"/>${eye(20, 15)}`),
  sharks: () => svg(`<path d="M15 34 Q20 14 33 9 Q30 22 37 34 Z" fill="${GREY}"/>${water(36)}${water(43)}`),
  swordfish: () => svg(`<path d="M2 37 L15 27 Q20 15 33 13 L40 6 L41 15 L46 19 L38 21 Q32 32 18 31 Z" fill="${BLUE}"/><path d="M22 19 L23 9 L31 14" fill="${BLUE}"/>${eye(18.5, 26.5)}${water(43)}`),
  crab: () => svg(`<path d="M13 32 L6 36 M14 36 L9 41 M35 32 L42 36 M34 36 L39 41 M14 26 L10 20 M34 26 L38 20 M20 23 L19 17 M28 23 L29 17"/><path d="M10 20 Q3 18 5 9 L10 13 L14 8 Q17 17 10 20 Z M38 20 Q45 18 43 9 L38 13 L34 8 Q31 17 38 20 Z" fill="${RED}"/><path d="M11 30 Q13 22 24 22 Q35 22 37 30 Q34 39 24 39 Q14 39 11 30 Z" fill="${RED}"/>${eye(19, 16)}${eye(29, 16)}`),
  float: () => svg(`<path d="M13 14 Q24 9 35 14 Q38 25 35 36 L13 36 Q10 25 13 14 Z" fill="${WOOD}"/><path d="M11.500 20 Q24 16 36.500 20 M11.500 29 Q24 26 36.500 29"/>${water(39)}`),
  whirlpool: () => svg(`<path d="M5 25 Q6 11 24 11 Q43 11 43 25 Q42 38 24 38 Q8 38 5 25 Z" fill="${SEA}"/><path d="M12 25 Q13 17 24 17 Q36 17 36 25 Q35 32 25 32 Q18 32 18 26 Q19 22 25 22 Q30 22 29 26"/>`),
  ships: () => ship('frigate'),
  unhurt: () => ship('sloop'),
  mortar: () => gearIcon('mortar'),
  missile: () => ship('submersible'),
  plane: () => ship('plane-biplane'),
  towers: () => icon('tower'),
  fish: () => gearIcon('net'),
  wrecks: () => paint('cargo'),
  chest: () => paint('chest'),
  castaways: () => paint('people'),
  storm: () => icon('weather-storm'),
  race: () => icon('flag'),
};
export const huntPicture = (kind: string): string | null => DRAWN[kind]?.() ?? null;
