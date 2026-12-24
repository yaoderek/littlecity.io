// (Sea 29) The Shop's items drawn small for the ship's card (./dock.ts), in the game's ink: brown outlines, flat warm
// colours, 24 × 24. Owner: Sea.

import type { GearId } from '@/empire/lights/sea/gear';
import { BELT_ART } from '@/life/lights/sea/shop/belt/icons';

const INK = 'stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"';
const IRON = '#45434a';
const WOOD = '#b8583e';

const ART: Record<GearId, string> = {
  ...BELT_ART, // (Sea 43)
  // A net hung from a pole: its mesh, a row of cork floats along its head.
  net:
    `<path d="M4 6.5h16" fill="none" ${INK}/>` +
    `<path d="M5 6.5c.4 5 1.6 9.5 4 12.5h6c2.4-3 3.6-7.5 4-12.5z" fill="#efe7d6" ${INK}/>` +
    `<path d="M8.5 6.8l2 12M12 6.8v12.2M15.5 6.8l-2 12M5.8 10.5h12.4M6.8 14.5h10.4" fill="none" stroke="currentColor" stroke-width=".9" opacity=".7"/>` +
    `<circle cx="7" cy="6.5" r="1.6" fill="#e0842f" ${INK}/><circle cx="12" cy="6.5" r="1.6" fill="#e0842f" ${INK}/><circle cx="17" cy="6.5" r="1.6" fill="#e0842f" ${INK}/>`,
  // A ship's lantern: its ring, its cap, a glass of warm light, its foot.
  lamp:
    `<circle cx="12" cy="3.6" r="1.5" fill="none" ${INK}/>` +
    `<path d="M8.2 7.2l1.3-2h5l1.3 2z" fill="${IRON}" ${INK}/>` +
    `<rect x="8" y="7.2" width="8" height="9.6" rx="1" fill="#ffd96e" ${INK}/>` +
    `<path d="M12 7.4v9.2" fill="none" stroke="currentColor" stroke-width="1" opacity=".6"/>` +
    `<path d="M7.4 16.8h9.2l-.8 2.6H8.2z" fill="${IRON}" ${INK}/>` +
    `<path d="M4.5 11.5l-1.5-.6M19.5 11.5l1.5-.6M5 8l-1.3-1M19 8l1.3-1" fill="none" stroke="#e0a040" stroke-width="1.3" stroke-linecap="round"/>`,
  // A long gun: a long iron barrel on a low red carriage.
  long:
    `<path d="M2.5 10.8l17.5-1.6c.9-.1 1.5.5 1.5 1.3v.9c0 .8-.6 1.4-1.5 1.3L2.5 13.2z" fill="${IRON}" ${INK}/>` +
    `<path d="M5 13.4h8l-1 3.4H6z" fill="${WOOD}" ${INK}/>` +
    `<circle cx="7" cy="18" r="1.6" fill="#7a5236" ${INK}/><circle cx="11" cy="18" r="1.6" fill="#7a5236" ${INK}/>`,
  // Heavy shot: three great iron balls stacked.
  heavy:
    `<circle cx="8" cy="16" r="4" fill="${IRON}" ${INK}/><circle cx="16" cy="16" r="4" fill="${IRON}" ${INK}/><circle cx="12" cy="9.2" r="4" fill="${IRON}" ${INK}/>` +
    `<path d="M10.6 7.6a1.6 1.6 0 0 1 1.6-1M6.6 14.4a1.6 1.6 0 0 1 1.6-1M14.6 14.4a1.6 1.6 0 0 1 1.6-1" fill="none" stroke="#d8d2c8" stroke-width="1" stroke-linecap="round"/>`,
  // Chain shot: two half-balls joined by a short chain.
  chain:
    `<circle cx="5.6" cy="12" r="3.4" fill="${IRON}" ${INK}/><circle cx="18.4" cy="12" r="3.4" fill="${IRON}" ${INK}/>` +
    `<ellipse cx="10" cy="12" rx="1.8" ry="1.1" fill="none" ${INK}/><ellipse cx="14" cy="12" rx="1.8" ry="1.1" fill="none" ${INK}/>` +
    `<path d="M11.4 11.2v1.6M12.6 11.2v1.6" fill="none" stroke="currentColor" stroke-width="1.1"/>`,
  // Fire shot: a ball with its flames streaming up.
  fire:
    `<path d="M12 2.5c1.2 3 4.8 4.5 4.8 8.8 0 1-.2 1.8-.6 2.6l-8.4.2C7.4 13.3 7.2 12.4 7.2 11.5 7.2 8.6 9 7.4 10 5.4c.6 1.2.4 2.6 1.2 3.4.7-2 .9-4.2.8-6.3z" fill="#f06a32" ${INK}/>` +
    `<path d="M12 8.6c.8 1.6 2.4 2.4 2.4 4.4l-4.8.2c0-1.8 1.4-2.6 2.4-4.6z" fill="#ffd96e" stroke="none"/>` +
    `<circle cx="12" cy="16.2" r="4.4" fill="${IRON}" ${INK}/>`,
  // (Fighting 23 §5) Copper sheathing: a hull's side with a bright copper band at its waterline over a wave.
  copper:
    `<path d="M2.5 8h19l-2.2 8.5H4.7z" fill="#b8583e" ${INK}/>` +
    `<path d="M3.6 12.2h16.8l-1.1 4.3H4.7z" fill="#c47a48" ${INK}/>` +
    `<path d="M7 12.4v4M11 12.4v4M15 12.4v4" fill="none" stroke="currentColor" stroke-width=".8" opacity=".55"/>` +
    `<path d="M2 19.5c2 0 2-1.3 4-1.3s2 1.3 4 1.3 2-1.3 4-1.3 2 1.3 4 1.3 2-1.3 4-1.3" fill="none" stroke="#5a8fc0" stroke-width="1.4" stroke-linecap="round"/>`,
  // A big rudder: a broad blade hung on its pintles, its tiller over the top.
  rudder:
    `<path d="M9 3.5h3.2v2.2H9z" fill="${IRON}" ${INK}/>` +
    `<path d="M8.2 5.7h6.4c1.8 4.8 2.4 9.8 1.6 14.8H9.4C8.4 15.5 8 10.6 8.2 5.7z" fill="#7a4a30" ${INK}/>` +
    `<path d="M8.4 9.5h6.7M8.6 13.5h7.4M9 17.5h7.4" fill="none" stroke="${IRON}" stroke-width="1.6"/>` +
    `<path d="M12.2 4.6L21 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  // The pumps: a wooden well and barrel, the long handle, water from its spout.
  pumps:
    `<rect x="6" y="13" width="9" height="7.5" fill="#b8583e" ${INK}/>` +
    `<rect x="7.3" y="6.5" width="6.4" height="6.5" rx="1.2" fill="#a0703f" ${INK}/>` +
    `<path d="M10.5 6.5V4M3 3.5l15 1.2" fill="none" stroke="${IRON}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M15 15.5h3.5v1.6" fill="none" ${INK}/><path d="M18.8 18.4c.8 1.1.8 1.9 0 2.6-.8-.7-.8-1.5 0-2.6z" fill="#5a8fc0" stroke="none"/>`,
  // A spyglass: a long brass glass, drawn out, aslant.
  spyglass:
    `<path d="M3.2 17.6l5.6-3.4 1.4 2.3-5.6 3.4z" fill="#d8a640" ${INK}/>` +
    `<path d="M8.4 13.9l6.2-3.8 1.6 2.6-6.2 3.8z" fill="#d8a640" ${INK}/>` +
    `<path d="M14.2 9.8l5.4-3.3 2 3.2-5.4 3.3z" fill="#c08a2e" ${INK}/>` +
    `<path d="M19.7 6.5l1 1.6" fill="none" stroke="#ffe9a8" stroke-width="1.2" stroke-linecap="round"/>`,
  // Iron plating: a riveted dark plate.
  plating:
    `<path d="M4 5.5h16v13H4z" fill="#5d5a63" ${INK}/>` +
    `<path d="M12 5.5v13" fill="none" stroke="currentColor" stroke-width="1"/>` +
    `<circle cx="6.3" cy="7.8" r=".9" fill="#d8d2c8"/><circle cx="9.7" cy="7.8" r=".9" fill="#d8d2c8"/><circle cx="14.3" cy="7.8" r=".9" fill="#d8d2c8"/><circle cx="17.7" cy="7.8" r=".9" fill="#d8d2c8"/>` +
    `<circle cx="6.3" cy="16.2" r=".9" fill="#d8d2c8"/><circle cx="9.7" cy="16.2" r=".9" fill="#d8d2c8"/><circle cx="14.3" cy="16.2" r=".9" fill="#d8d2c8"/><circle cx="17.7" cy="16.2" r=".9" fill="#d8d2c8"/>`,
  // A big hold: crates stacked and roped, a barrel beside them.
  hold:
    `<rect x="3" y="11" width="8" height="8" fill="#c99a5e" ${INK}/><rect x="5" y="4.5" width="7" height="6.5" fill="#c99a5e" ${INK}/>` +
    `<path d="M3 15h8M8.5 4.5v6.5" fill="none" stroke="#b39563" stroke-width="1.4"/>` +
    `<path d="M14 9.5c2.8-.8 4.6-.8 6.4 0 .8 3.2.8 6.4 0 9.6-1.8.8-3.6.8-6.4 0-.8-3.2-.8-6.4 0-9.6z" fill="#a0703f" ${INK}/>` +
    `<path d="M13.6 12.5h7.2M13.6 16h7.2" fill="none" stroke="currentColor" stroke-width=".9"/>`,
  // Topsails: a second square of canvas above the first, on a tall mast.
  topsails:
    `<path d="M12 2v20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M7.5 4.5h9c.6 1.8.6 3.6 0 5.4h-9c-.6-1.8-.6-3.6 0-5.4z" fill="#f4ecd8" ${INK}/>` +
    `<path d="M5.5 11.5h13c.8 2.4.8 4.8 0 7.2h-13c-.8-2.4-.8-4.8 0-7.2z" fill="#f4ecd8" ${INK}/>` +
    `<path d="M10 2.6l2 1.4" fill="none" stroke="#c8362f" stroke-width="1.3" stroke-linecap="round"/>`,
  // Swivel guns: a little gun on a yoke atop a post.
  swivel:
    `<path d="M11 13h2v8h-2z" fill="#a0703f" ${INK}/>` +
    `<path d="M8 11.5c0 1.6 1.8 2.6 4 2.6s4-1 4-2.6" fill="none" ${INK}/>` +
    `<path d="M4 10.4l13.6-2.2c.9-.1 1.6.5 1.6 1.4v.6c0 .8-.6 1.4-1.4 1.4L4 12.6z" fill="${IRON}" ${INK}/>` +
    `<path d="M19.2 9.4l2-.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`,
  // (Fighting 23) The kraken spear: a long ash shaft aslant, a barbed iron head, its rope coiled at the foot.
  spear:
    `<path d="M4.2 19.8L16.4 7.6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>` +
    `<path d="M4.2 19.8L16.4 7.6" fill="none" stroke="#d9b37a" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M15.4 6.6l5.6-3.6-3.6 5.6zM15.6 9.8l-2.6.4.4-2.6zM19 6.2l1.2-2.4" fill="${IRON}" ${INK}/>` +
    `<path d="M3 15.6c-1.6 1.2-.8 3.4 1.2 3.1M6.2 21.2c-1.6 1.4-4.2.6-4-1.6" fill="none" stroke="#b39563" stroke-width="1.3" stroke-linecap="round"/>`,
  // The mortar: a squat barrel cocked high on its round bed of timbers.
  mortar:
    `<path d="M9 7.2l6.4-3.6 3.2 5.6-6.4 3.6z" fill="${IRON}" ${INK}/>` +
    `<ellipse cx="17" cy="6.4" rx="1.5" ry="3.2" transform="rotate(-30 17 6.4)" fill="#2a2830" ${INK}/>` +
    `<path d="M7.5 13c0-2.8 2.2-4.6 4.8-4.6s4.6 1.9 4.6 4.6z" fill="${IRON}" ${INK}/>` +
    `<path d="M4 13h16.5l-1.2 6H5.2z" fill="${WOOD}" ${INK}/>` +
    `<path d="M8.5 13v6M12.2 13v6M15.9 13v6" fill="none" stroke="currentColor" stroke-width=".9" opacity=".6"/>`,
};

/** An item's picture (`cls`: its size and place in the row). */
export function gearIcon(id: GearId, cls = 'lc-gear-ico'): string {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ART[id]}</svg>`;
}

/** A small padlock over a locked item's picture. */
export const LOCK = `<svg class="lc-gear-lock" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M3.6 5.4V4a2.4 2.4 0 0 1 4.8 0v1.4" fill="none" ${INK}/><rect x="2.4" y="5.4" width="7.2" height="5.4" rx="1" fill="#e8c56a" ${INK}/></svg>`;
