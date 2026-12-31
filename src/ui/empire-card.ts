// The invitation to the Empire beta (littlecity.io/empire/, a page of its own): a card like "What's new", once, to everyone on a
// computer, new players too (Derek, 2026-12-30; it does not run on phones or tablets); and from then on a row in the menu. Owner: Interface.

import { t } from '@/i18n';
import type { WhatsNewItem } from './whats-new';

export const EMPIRE_URL = '/empire/';
/** The card has been shown: the menu has the row. */
export const INVITED_KEY = 'lc:empire-invited';

export const empireItem = (): WhatsNewItem => ({
  id: 'empire',
  ready: true,
  title: () => t('Build a fleet. Relight the world.'),
  line: () => t('A whole new campaign is in the works, and you can play it early: storms, sea battles, far islands. Your towns stay just as they are.'),
  picture: 'empire',
  clip: 'empire',
});

let sent = false;
/**
 * The card is up, or the hand is on the menu's row: the beta's first files (3.7 MB, listed by its own build) come meanwhile, after
 * everything this page wants for itself, so that Try opens it at once (2026-12-31: on slow lines people left before it had come).
 * They are kept by the browser, not run. None on a connection that asks to be spared.
 */
export function sendForEmpire(): void {
  if (sent || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  sent = true;
  fetch(`${EMPIRE_URL}first.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((parts: { files: string[]; langs: Record<string, string[]> } | null) => {
      const lang = document.documentElement.lang.slice(0, 2);
      for (const href of new Set([...(parts?.files ?? []), ...(parts?.langs[lang] ?? parts?.langs['en'] ?? [])]))
        document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', crossOrigin: '', href }));
    })
    .catch(() => undefined); // The beta's own page fetches them.
}

/** Not a phone or a tablet (an iPad says it is a Mac, but no Mac has a touch screen): as the beta's own page asks. */
export function onComputer(nav: { userAgent: string; maxTouchPoints?: number }): boolean {
  return !/Android|iPhone|iPad|iPod|Mobile/.test(nav.userAgent) && !(/Macintosh/.test(nav.userAgent) && (nav.maxTouchPoints ?? 0) > 1);
}

/** What this browser is offered: 'card' (now, once), 'row' (it had the card), or nothing. */
export function empireOffer(store: Pick<Storage, 'getItem'> | null, computer: boolean): 'card' | 'row' | 'none' {
  try {
    if (!store || !computer) return 'none';
    return store.getItem(INVITED_KEY) ? 'row' : 'card';
  } catch {
    return 'none'; // It could not be remembered that it was shown.
  }
}
