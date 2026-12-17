// (Fighting 18) The kraken's card at the helm, as the Grey Court patrol's (../foes/grey-navy/grey-navy.show.ts, its own
// look: the paper card, the Missions' small italic title, one line a part with its bar in the foe's red): its head
// first, then each arm; a severed arm struck out. Built again only when a part is hit; nothing moves but the bars
// easing down.

import '../foes/grey-navy/grey-navy.css';
import lines from './kraken.lines';
import type { KrakenNow } from './kraken.rules';

export interface CardState {
  card: HTMLElement | null;
  /** What the card shows now, as one number (built again only when it changes). */
  sig: number;
}

export const cardState = (): CardState => ({ card: null, sig: -1 });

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

/** The card while the kraken fights her at the helm (`show`), else hidden. */
export function drawCard(st: CardState, k: Readonly<KrakenNow> | null, show: boolean): void {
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
    layer.appendChild(el);
    st.card = el;
    st.sig = -1;
  }
  st.card.hidden = false;
  let sig = k.head.taken * 4099 + k.arms.length * 7;
  for (const a of k.arms) sig = sig * 31 + a.taken * 3 + (a.phase === 'beaten' || a.phase === 'gone' ? 1 : 0);
  if (sig === st.sig) return;
  st.sig = sig;
  const title = document.createElement('h3');
  title.textContent = lines.line('kraken.card');
  const rows = [row(lines.line('kraken.part.head'), k.head.of - k.head.taken, k.head.of, false)];
  for (const a of k.arms) rows.push(row(lines.line('kraken.part.arm'), k.armOf - a.taken, k.armOf, a.phase === 'beaten' || a.phase === 'gone'));
  st.card.replaceChildren(title, ...rows);
}

export function dropCard(st: CardState): void {
  st.card?.remove();
  st.card = null;
}
