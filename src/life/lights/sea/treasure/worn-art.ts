// The treasures drawn small (24 box), for a ship's card, the Almanac and the card each comes with. Owner: Sea.
import type { Keepsake } from './maps';

/** Each thing's small picture. */
export const WORN_ART: Readonly<Record<Keepsake, string>> = {
  colours: '<path d="M5 3v18"/><path d="M5 4h14l-4 4 4 4H5z" fill="#4a74c9"/><circle cx="10" cy="8" r="2" fill="#f2c04a"/>',
  fireflies: '<path d="M8 6h8v2l1.5 2v8.5q0 2.5-2.5 2.5H9q-2.5 0-2.5-2.5V10L8 8z" fill="#e6f7a8"/><path d="M8.5 3.5h7V6h-7z" fill="#6f6a63"/><path d="M10 12h.1M13.5 14.5h.1M10.5 17h.1" stroke="#cf8f32" stroke-width="2.6"/>',
  stripes: '<path d="M5 4h14v14q-7-4-14 0z" fill="#fbf1dc"/><path d="M8.5 4v12.5M12 4v12M15.5 4v12.5" stroke="#1f9e97" stroke-width="2.2"/><path d="M4 4h16"/>',
  parrot: '<path d="M9 21q-1-6 0-10 1-6 6-6 3.5 0 4 4l-3 1q1 6-4 8z" fill="#dd4436"/><path d="M9.5 12q4 1 3.5 6" stroke="#2f6fc9" stroke-width="2.4"/><path d="M15 8h.1" stroke-width="2.2"/>',
  goldgun: '<path d="M4 13.5l12-6 2.5 4.5-12 6z" fill="#f2c04a"/><circle cx="8" cy="18.5" r="2.5" fill="#b43f35"/><circle cx="14" cy="16.5" r="2.2" fill="#b43f35"/>',
  ghost: '<path d="M5 4h14v13l-3-2-2 3-3-3-3 3-3-2z" fill="#d3f3e6"/><path d="M4 4h16"/><path d="M10 9h.1M14 9h.1" stroke-width="2.2"/>',
  goldhead: '<path d="M4 20q1-13 10-14 5 0 6.5 4-4-1-6 1Q9 14 9 20z" fill="#f2c04a"/><path d="M10 8q-1-3-4-3 .5 3 2 5z" fill="#cf8f32"/><path d="M16 8.5h.1" stroke-width="2"/>',
  fishbowl: '<path d="M8 5h8q4 3 4 7.5 0 5-4.5 7.5h-7Q4 17.5 4 12.5 4 8 8 5z" fill="#dff0f7"/><path d="M5 9.5q7 2 14 0Q18 6.5 16 5H8Q6 6.5 5 9.5z" fill="#6fb9e6"/><path d="M8 14q3 3 6 0l2.5 1.8v-3.6L14 14q-3-3-6 0z" fill="#ff8a2b"/>',
  kite: '<path d="M12 2l2.4 5.5 6 .5-4.6 3.8L17.3 18 12 14.6 6.7 18l1.5-6.2L3.6 8l6-.5z" fill="#ffd045"/><path d="M12 14.6q-3 3 0 4.4t0 3.4" stroke="#ee5f4e"/>',
};
