// (Fighting 23) The foes' cards at the helm in one column (Derek, 2026-12-19: "the health bars for kraken and health
// bars of brigs literally overlap on screen when both are present"). Every foe's card (the Grey Court's patrol, the
// Red Sails pair, the Iron Fleet, the kraken) goes into one column top left, under the helm's Leave: two at once stand
// one under the other, never over each other. No layout is read: the column stacks them.

import './grey-navy.css';

/** The column of foes' cards in the helm's layer (made the first time it is asked for). */
export function foeCards(layer: HTMLElement): HTMLElement {
  let col = layer.querySelector<HTMLElement>(':scope > .lc-foe-cards');
  if (!col) {
    col = document.createElement('div');
    col.className = 'lc-foe-cards';
    col.dataset.ui = 'foe-cards';
    layer.appendChild(col);
  }
  return col;
}
