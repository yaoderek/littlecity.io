// The wonders' gifts in the interface (Fighting 31, 33): the Almanac's row, each one still to win a dark shape with where it is won; and
// the giants' items on a ship's card, in a slot of their own beside her gear, one a ship: fitted, taken off or moved from another ship at
// a dock (the Colossus's fist among them: cast again when it lies on the bottom with its ship). Owner: Fighting.
import type { Empire } from '@/empire/lights-api';
import { isGift } from '@/empire/lights/sea/gifts';
import { FIRST, ITEM_IDS, itemFits, isItem, ITEMS, type ItemDef } from '@/empire/lights/sea/items';
import { contentOf } from '@/empire/lights/shared/content';
import { FIST, FIST_KINDS } from '@/life/lights/fighting/wonder-gifts/colossus/fist';
import type { Given } from '@/life/lights/fighting/wonder-gifts/gift';
import giftLines from '@/life/lights/fighting/wonder-gifts/gifts.lines';
import itemLines, { itemName, itemWhat } from '@/life/lights/sea/treasure/items.lines';
import { itemPicture } from '@/life/lights/fighting/wonder-gifts/pictures';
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
export const giftPicture = (g: Given): string => (isItem(g) ? itemPicture(g) : g === 'fist' ? FIST_ICON : shipPicture(g));
export const giftName = (g: Given): string => (isItem(g) ? itemName(g) : giftLines.line(`gift.${g}` as 'gift.fist'));
const giftWhat = (g: Given): string => isItem(g) ? itemWhat(g) : giftLines.line((g === 'fist' ? `gift.${g}-what` : `gift.for-${g}`) as 'gift.fist-what');
const placeOf = (wonder: string): string => chainLines.line(`chain.name-${WONDER_N + SLOTS.filter((s) => s.id !== 'great-lighthouse').findIndex((s) => s.id === wonder)}` as 'chain.name-12');

/** The Almanac's row: every gift there is; those not won are dark shapes with where to win them. */
export function giftTiles(e: Empire): { key: string; tiles: HTMLElement[] } {
  const rules = contentOf(e, gifts), all = rules?.all() ?? [];
  /** (Sea 45) The treasures she has hauled up. */
  const found = ITEM_IDS.filter((id) => (ITEMS[id] as ItemDef).map && rules?.has(id));
  return {
    key: all.map((g) => (g.given ? 1 : 0)).join('') + found.length,
    tiles: all.length
      ? [
          el('h3', { text: giftLines.line('gift.almanac') }),
          el('div', { class: 'lc-gift-grid', attrs: { 'data-ui': 'almanac-gifts' } }, all.map((g) =>
            el('div', { class: `lc-gift-tile${g.given ? '' : ' lc-gift-dark'}`, attrs: { 'data-gift': g.gift, 'data-given': String(g.given), title: g.given ? giftWhat(g.gift) : '' } }, [
              el('span', { class: 'lc-gift-pic', html: giftPicture(g.gift), attrs: { 'aria-hidden': 'true' } }),
              el('span', { text: g.given ? giftName(g.gift) : giftLines.line('gift.from', { place: placeOf(g.wonder) }) }),
            ]),
          ).concat(found.map((id) =>
            el('div', { class: 'lc-gift-tile', attrs: { 'data-gift': id, 'data-given': 'true', title: itemWhat(id) } }, [el('span', { class: 'lc-gift-pic', html: itemPicture(id), attrs: { 'aria-hidden': 'true' } }), el('span', { text: itemName(id) })]),
          ))),
        ]
      : [],
  };
}

interface CardSays {
  name(id: number | 'first'): string;
  changed(): void;
  /** The gold is short; or something else will not do, said by the pointer. */
  short(ev: MouseEvent, at: HTMLElement): void;
  no(ev: MouseEvent, at: HTMLElement, words: string): void;
}

/** What a ship's card says of her kind's gift, and the giants' items she can carry: rows under her name (none: nothing to say). */
export function giftRow(e: Empire, ship: number | 'first', kind: string, o: CardSays): { key: string; row: HTMLElement[] } {
  const g = contentOf(e, gifts), f = g?.fist();
  if (isGift(kind)) return { key: kind, row: [el('p', { class: 'lc-deal-line lc-dock-rule lc-gift-what', attrs: { 'data-ui': 'gift-what' }, text: giftWhat(kind) })] };
  if (!g || !f) return { key: '', row: [] };
  const id0 = ship === 'first' ? FIRST : ship;
  const rows: HTMLElement[] = [];
  const pick = (act: string, pic: string, name: string, what: string, word: HTMLElement, here: boolean, dim: boolean, click: (ev: MouseEvent, b: HTMLElement) => void): void => {
    const b = el('button', { class: `lc-dock-pick lc-gift-item${here ? ' lc-gift-here' : ''}`, attrs: { type: 'button', 'data-act': act, 'aria-pressed': String(here), ...(dim ? { 'aria-disabled': 'true' } : {}) } }, [
      el('span', { class: 'lc-dock-slot-pic', html: pic }),
      el('span', { class: 'lc-dock-pick-words' }, [el('span', { class: 'lc-dock-pick-name', text: name }), el('span', { class: 'lc-dock-pick-what', text: what })]),
      word,
    ]);
    b.addEventListener('click', (ev) => click(ev, b));
    if (here) rows.unshift(b);
    else rows.push(b);
  };
  const act = (here: boolean): HTMLElement => el('span', { class: 'lc-dock-store-act', text: giftLines.line(here ? 'gift.off' : 'gift.put') });
  /** What it does, or the ship of hers it is on now. */
  const says = (on: number | 'first' | null, here: boolean, what: string): string => (on !== null && !here ? `${giftLines.line('gift.fist-on', { ship: o.name(on) })} · ${what}` : what);
  let key = '';
  for (const id of ITEM_IDS) {
    if (!itemFits(id, kind) || !g.has(id)) continue;
    const on = g.on(id), here = on === id0, why = g.itemWhy(id, here ? null : id0);
    key += `${id}${on}${why}`;
    pick(`item-${id}`, itemPicture(id), giftName(id), says(on === FIRST ? 'first' : on, here, giftWhat(id)), act(here), here, why !== null, (ev, b) => {
      if (g.fit(id, here ? null : id0)) o.changed();
      else o.no(ev, b, giftLines.line('gift.dock'));
    });
  }
  if (typeof ship === 'number' && f.hers && FIST_KINDS.includes(kind)) {
    const here = f.on === ship, dear = f.lost && e.gold < FIST.price;
    key += `f${f.on}${f.lost}${dear}`;
    const word = f.lost ? el('span', { class: 'lc-dock-cost', attrs: { 'data-cost': 'gold' } }, [el('span', { class: 'lc-dock-ico', html: COIN }), el('span', { text: goldText(FIST.price) })]) : act(here);
    pick('fist', FIST_ICON, giftName('fist'), f.lost ? giftLines.line('gift.fist-cast') : says(f.on, here, giftWhat('fist')), word, here, dear, (ev, b) => {
      if (dear) return o.short(ev, b);
      if (f.lost ? g.castFist(ship) : g.putFist(here ? null : ship)) o.changed();
    });
  }
  if (rows.length) rows.unshift(el('p', { class: 'lc-ship-row lc-dock-gear-row', attrs: { 'data-ui': 'giant-slot' }, text: itemLines.line('titem.slot') }));
  return { key, row: rows };
}
