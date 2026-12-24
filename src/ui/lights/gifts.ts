// The wonders' gifts in the interface (Fighting 31): the Almanac's row, each one still to win a dark shape with where it is won; and the
// Colossus's fist on a ship's card: put on, taken off, or cast again when it lies on the bottom with its ship. Owner: Fighting.
import type { Empire } from '@/empire/lights-api';
import { isGift } from '@/empire/lights/sea/gifts';
import { contentOf } from '@/empire/lights/shared/content';
import { FIST, FIST_KINDS } from '@/life/lights/fighting/wonder-gifts/colossus/fist';
import type { Given } from '@/life/lights/fighting/wonder-gifts/gift';
import giftLines from '@/life/lights/fighting/wonder-gifts/gifts.lines';
import gifts from '@/life/lights/fighting/wonder-gifts/wonder-gifts.rules';
import chainLines from '@/life/lights/lighthouses/chain.lines';
import { SLOTS } from '@/world/big/chart';
import { WONDER_N } from '@/world/big/lighthouses';
import { el } from '../dom';
import { COIN } from './count';
import { goldText } from './words';
import { shipPicture } from './shipyard';
import './gifts.css';

/** The bronze fist, its knuckles to the right. */
const FIST_ICON = `<svg class="lc-ship-pic" viewBox="0 0 32 24" aria-hidden="true" focusable="false"><g stroke="#3b332d" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M3 7.5l5 .8v8l-5 .9z" fill="#6fa394"/><path d="M8 8.6c4-3 8.600-3.600 13-3.300 4.200.2 6 2.700 6 6.200 0 4.300-2 7.300-6.600 7.500-5 .2-9-.6-12.400-3z" fill="#c98f45"/><path d="M20.500 8.800h6M20.800 12h6.200M20.500 15.200h5.600M20.500 5.600v11.800" fill="none"/><path d="M11 14.600c3 2.300 6 2.700 9.700 1.400" fill="none"/></g></svg>`;
export const giftPicture = (g: Given): string => (g === 'fist' ? FIST_ICON : shipPicture(g));
export const giftName = (g: Given): string => giftLines.line(`gift.${g}` as 'gift.fist');
const placeOf = (wonder: string): string => chainLines.line(`chain.name-${WONDER_N + SLOTS.filter((s) => s.id !== 'great-lighthouse').findIndex((s) => s.id === wonder)}` as 'chain.name-12');

/** The Almanac's row: every gift there is; those not won are dark shapes with where to win them. */
export function giftTiles(e: Empire): { key: string; tiles: HTMLElement[] } {
  const all = contentOf(e, gifts)?.all() ?? [];
  return {
    key: all.map((g) => (g.given ? 1 : 0)).join(''),
    tiles: all.length
      ? [
          el('h3', { text: giftLines.line('gift.almanac') }),
          el('div', { class: 'lc-gift-grid', attrs: { 'data-ui': 'almanac-gifts' } }, all.map((g) =>
            el('div', { class: `lc-gift-tile${g.given ? '' : ' lc-gift-dark'}`, attrs: { 'data-gift': g.gift, 'data-given': String(g.given), title: g.given ? (g.gift === 'fist' ? giftLines.line('gift.fist-what') : giftLines.line(`gift.for-${g.gift}` as 'gift.for-bellship')) : '' } }, [
              el('span', { class: 'lc-gift-pic', html: giftPicture(g.gift), attrs: { 'aria-hidden': 'true' } }),
              el('span', { text: g.given ? giftName(g.gift) : giftLines.line('gift.from', { place: placeOf(g.wonder) }) }),
            ]),
          )),
        ]
      : [],
  };
}

/** What a ship's card says of her kind's gift, or of the fist: a row under her name (none: nothing to say). */
export function giftRow(e: Empire, ship: number | 'first', kind: string, o: { name(id: number): string; changed(): void; short(ev: MouseEvent, at: HTMLElement): void }): { key: string; row: HTMLElement[] } {
  const g = contentOf(e, gifts), f = g?.fist();
  if (isGift(kind)) return { key: kind, row: [el('p', { class: 'lc-deal-line lc-dock-rule lc-gift-what', attrs: { 'data-ui': 'gift-what' }, text: giftLines.line(`gift.for-${kind}` as 'gift.for-bellship') })] };
  if (!g || !f?.hers || typeof ship !== 'number' || !FIST_KINDS.includes(kind)) return { key: '', row: [] };
  const here = f.on === ship, dear = f.lost && e.gold < FIST.price;
  const word = f.lost ? el('span', { class: 'lc-dock-cost', attrs: { 'data-cost': 'gold' } }, [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: goldText(FIST.price) })]) : el('span', { class: 'lc-dock-store-act', text: giftLines.line(here ? 'gift.off' : 'gift.put') });
  const what = f.lost ? giftLines.line('gift.fist-cast') : f.on !== null && !here ? giftLines.line('gift.fist-on', { ship: o.name(f.on) }) : giftLines.line('gift.fist-what');
  const b = el('button', { class: `lc-dock-pick lc-gift-fist${here ? ' lc-gift-here' : ''}`, attrs: { type: 'button', 'data-act': 'fist', ...(dear ? { 'aria-disabled': 'true' } : {}) } }, [
    el('span', { class: 'lc-dock-slot-pic', html: FIST_ICON }),
    el('span', { class: 'lc-dock-pick-words' }, [el('span', { class: 'lc-dock-pick-name', text: giftName('fist') }), el('span', { class: 'lc-dock-pick-what', text: what })]),
    word,
  ]);
  b.addEventListener('click', (ev) => {
    if (dear) return o.short(ev, b);
    if (f.lost ? g.castFist(ship) : g.putFist(here ? null : ship)) o.changed();
  });
  return { key: `${f.on}${f.lost}${dear}`, row: [b] };
}
