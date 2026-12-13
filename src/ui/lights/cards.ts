// The two small cards the count opens (design 7.2, 7.4, 13), the welcome card's size and type, under the
// count at the top right. One at a time. Owner: Interface.
//
//   The gold card                              The town asks
//   ┌──────────────────────────┐               ┌──────────────────────────┐
//   │ Where the gold comes from│               │ The town asks          ✕ │
//   │ Fisher's pier     +2.0/s │               │ 7 more people, and raise │
//   │ Market stall ×2   +1.6/s │               │ ▓▓▓▓▓▓░░░░░  1 of 3      │
//   │ Inn: no one to work it   │               │ [pic] [pic] [pic]        │
//   └──────────────────────────┘               │ Chapel: how to make it   │  (the one hovered or tapped)
//                                              │ Your people want green…  │
//                                              └──────────────────────────┘

import { t } from '@/i18n';
import { el, iconButton } from '../dom';
import type { Empire } from './api';
import { goldRows, kindName, rateText } from './words';
import './lights.css';

export interface Card {
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  close(): boolean;
  /** Writes it again from the Empire (only while open). */
  refresh(): void;
}

/** A card with a title and a close button; `fill` writes its body. */
function card(name: string, title: string, fill: (body: HTMLElement) => void, closed?: () => void): Card {
  const body = el('div', { class: 'lc-lights-card-body' });
  let key = '';
  const api: Card = {
    el: el('div', { class: `lc-card lc-welcome lc-lights-card lc-${name}`, attrs: { 'data-ui': name, role: 'dialog', 'aria-label': title, hidden: '' } }, [
      el('strong', { text: title }),
      body,
      iconButton('close', t('Close'), { class: 'lc-welcome-close', on: { click: () => api.close() } }),
    ]),
    get isOpen() {
      return !api.el.hidden;
    },
    open() {
      key = '';
      api.el.hidden = false;
      api.refresh();
    },
    close() {
      if (api.el.hidden) return false;
      api.el.hidden = true;
      closed?.();
      return true;
    },
    refresh() {
      if (api.el.hidden) return;
      // Written only when what it says changed (it is asked every few frames).
      const next = el('div');
      fill(next);
      if (next.innerHTML === key) return;
      key = next.innerHTML;
      body.replaceChildren(...next.childNodes);
    },
  };
  return api;
}

/** Where the rate comes from, biggest first. */
export function createGoldCard(empire: () => Empire): Card {
  return card('gold-card', t('Where the gold comes from'), (body) => {
    const rows = goldRows(empire().producers());
    if (rows.length === 0) {
      body.append(el('p', { class: 'lc-lights-none', text: t('Nothing earns yet. A market stall brings gold by itself.') }));
      return;
    }
    const list = el('ul', { class: 'lc-gold-rows' });
    for (const r of rows) {
      const name = r.n > 1 ? t('{name} ×{n}', { name: kindName(r.kind), n: r.n }) : kindName(r.kind);
      if (r.n > 0) list.append(el('li', { attrs: { 'data-kind': r.kind } }, [el('span', { text: name }), el('span', { class: 'lc-rate', text: rateText(r.rate) })]));
      if (r.idle > 0) list.append(el('li', { class: 'lc-gold-idle', attrs: { 'data-kind': r.kind } }, [el('span', { text: t('{name}: no one to work it', { name: kindName(r.kind) }) })]));
    }
    body.append(list);
  });
}

// (Home 05: The town asks is gone. Its three suggestions are the left page of the Empire's almanac, ./almanac.ts.)
