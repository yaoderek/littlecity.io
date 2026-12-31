// The invitation to the Empire beta (littlecity.io/empire/, a page of its own: the branch yaoderek/empire-beta): a card like "What's
// new", once, to players who have been here before, on a computer (it does not run on phones or tablets); and from then on a row in the menu.
// Opened a share of the players at a time: raise EMPIRE_SHARE and publish. Owner: Interface.

import { t } from '@/i18n';
import { RETURNING_KEYS, type WhatsNewItem } from './whats-new';

export const EMPIRE_URL = '/empire/';
/** The share of returning players on computers who are invited, 0 to 1. (Not published until Derek has seen the card.) */
export const EMPIRE_SHARE = 0.2;
/** This browser's place in the queue, 0 to 1, drawn once: whoever was invited at a fifth still is at a half. */
export const PLACE_KEY = 'lc:empire-place';
/** The card has been shown: the menu has the row. */
export const INVITED_KEY = 'lc:empire-invited';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export const empireItem = (): WhatsNewItem => ({
  id: 'empire',
  ready: true,
  title: () => t('Build a fleet. Relight the world.'),
  line: () => t('A whole new campaign is in the works, and you can play it early: storms, sea battles, far islands. Your towns stay just as they are.'),
  picture: 'empire',
  clip: 'empire',
});

/** Not a phone or a tablet (an iPad says it is a Mac, but no Mac has a touch screen): as the beta's own page asks. */
export function onComputer(nav: { userAgent: string; maxTouchPoints?: number }): boolean {
  return !/Android|iPhone|iPad|iPod|Mobile/.test(nav.userAgent) && !(/Macintosh/.test(nav.userAgent) && (nav.maxTouchPoints ?? 0) > 1);
}

/** What this browser is offered: 'card' (now, once), 'row' (it had the card), or nothing. Ask before this visit writes anything. */
export function empireOffer(store: Store | null, computer: boolean, share = EMPIRE_SHARE, dice: () => number = Math.random): 'card' | 'row' | 'none' {
  try {
    if (!store || !computer) return 'none';
    if (store.getItem(INVITED_KEY)) return 'row';
    if (!RETURNING_KEYS.some((k) => store.getItem(k) !== null)) return 'none';
    let place = store.getItem(PLACE_KEY);
    if (place === null) store.setItem(PLACE_KEY, (place = dice().toFixed(4)));
    return Number(place) < share ? 'card' : 'none';
  } catch {
    return 'none'; // It could not be remembered that it was shown.
  }
}
