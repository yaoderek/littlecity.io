// (Fighting 18) The kraken's card at the helm, as the Grey Court patrol's (../foes/grey-navy/grey-navy.show.ts, its own
// look: the paper card, the Missions' small italic title, one line a part with its bar in the foe's red): its head
// first, then each arm; a severed arm struck out. Built again only when a part is hit; nothing moves but the bars
// easing down. (Fighting 23) With a kraken spear aboard, its foot says how to throw one: "F Kraken spear (2)", the
// key in the game's key-cap (the tags' E); a tap on it throws one too (a phone has no F).

import '../foes/grey-navy/grey-navy.css';
import './kraken.css';
import lines from './kraken.lines';
import type { KrakenNow } from './kraken.rules';
import { foeCards } from '../foes/grey-navy/cards';

export interface CardState {
  card: HTMLElement | null;
  /** (Fighting 23) Throws a spear (the card's foot, tapped). */
  throw: (() => void) | null;
  /** What the card shows now, as one number (built again only when it changes). */
  sig: number;
}

export const cardState = (): CardState => ({ card: null, sig: -1, throw: null });

/** (Fighting 23) The key a spear is thrown with at the helm. */
export const SPEAR_KEY = 'F';

const row = (name: string, left: number, of: number, severed: boolean): HTMLElement => {
  const r = document.createElement('div');
  r.className = 'lc-grey-row';
  if (severed) r.dataset.sunk = '';
  const n = document.createElement('span');
  n.className = 'lc-grey-name';
  n.textContent = name;
  const bar = document.createElement('span');
  bar.className = 'lc-grey-bar';
  const fill = document.createElement('i');
  fill.style.width = `${Math.round((100 * Math.max(0, left)) / Math.max(1, of))}%`;
  bar.appendChild(fill);
  r.append(n, bar);
  return r;
};

/**
 * The card while the kraken fights her at the helm (`show`), else hidden. `spears`: kraken spears aboard her ship (its
 * foot shows while one may be thrown: `canSpear`).
 */
export function drawCard(st: CardState, k: Readonly<KrakenNow> | null, show: boolean, spears = 0, canSpear = false): void {
  const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
  if (!layer || !show || !k || k.ending) {
    if (st.card) st.card.hidden = true;
    return;
  }
  if (!st.card || !st.card.isConnected) {
    st.card?.remove();
    const el = document.createElement('div');
    el.className = 'lc-card lc-grey-card';
    el.dataset.ui = 'kraken-card';
    foeCards(layer).appendChild(el);
    st.card = el;
    st.sig = -1;
  }
  st.card.hidden = false;
  let sig = k.head.taken * 4099 + k.arms.length * 7;
  for (const a of k.arms) sig = sig * 31 + a.taken * 3 + (a.phase === 'beaten' || a.phase === 'gone' ? 1 : 0);
  sig = (sig % 1e9) * 13 + (canSpear ? 1 + Math.min(9, spears) : 0);
  if (sig === st.sig) return;
  st.sig = sig;
  const title = document.createElement('h3');
  title.textContent = lines.line('kraken.card');
  const rows: HTMLElement[] = [row(lines.line('kraken.part.head'), k.head.of - k.head.taken, k.head.of, false)];
  for (const a of k.arms) rows.push(row(lines.line('kraken.part.arm'), k.armOf - a.taken, k.armOf, a.phase === 'beaten' || a.phase === 'gone'));
  if (canSpear && spears > 0) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lc-kraken-spear';
    b.dataset.ui = 'kraken-spear';
    const key = document.createElement('kbd');
    key.textContent = SPEAR_KEY;
    const word = document.createElement('span');
    word.textContent = lines.line('kraken.spear', { n: spears });
    b.append(key, word);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      st.throw?.();
    });
    rows.push(b);
  }
  st.card.replaceChildren(title, ...rows);
}

export function dropCard(st: CardState): void {
  st.card?.remove();
  st.card = null;
}
