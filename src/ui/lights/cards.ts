// The two small cards the count opens (design 7.2, 7.4, 13), the welcome card's size and type, under the
// count at the top right. One at a time. Owner: Interface.
//
//   The gold card                              The town asks
//   ┌──────────────────────────┐               ┌──────────────────────────────┐
//   │ Where the gold comes from│               │ The town asks             ✕  │
//   │ Fisher's pier     +2.0/s │               │ 12 people, a stall earning…  │
//   │ Market stall ×2   +1.6/s │               │ ▓▓▓▓▓░░░░░  5 of 12          │
//   │ Inn: no one to work it   │               │ [pic] Chapel: how to make it │ ×3
//   └──────────────────────────┘               │ Your people want somewhere…  │
//                                              └──────────────────────────────┘

import { say, t } from '@/i18n';
import { el, iconButton } from '../dom';
import { pictureUrl } from '../guide';
import type { Empire } from './api';
import { entryOf, goldRows, kindName, rateText, wantLine } from './words';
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

/** The chapter's goal, three things to discover, the lowest want (design 4, 7.4, 7.5). */
export function createAsks(empire: () => Empire): Card {
  return card('town-asks', t('The town asks'), (body) => {
    const e = empire();
    const goal = el('div', { class: 'lc-asks-goal', attrs: { 'data-ui': 'asks-goal' } }, [el('p', { text: say(e.goal.line) })]);
    if (e.goal.of > 1) {
      const share = Math.max(0, Math.min(1, e.goal.done / e.goal.of));
      goal.append(
        el('div', { class: 'lc-goal-progress' }, [
          el('span', { class: 'lc-goal-bar' }, [el('i', { attrs: { style: `width:${Math.round(share * 100)}%` } })]),
          el('span', { text: t('{done} of {of}', { done: e.goal.done, of: e.goal.of }) }),
        ]),
      );
    }
    body.append(goal);
    const ideas = e
      .suggestions()
      .map((s) => entryOf(s.entry))
      .filter((x) => x !== null)
      .slice(0, 3);
    if (ideas.length > 0) {
      const list = el('ul', { class: 'lc-asks-ideas', attrs: { 'data-ui': 'asks-ideas' } });
      for (const i of ideas)
        list.append(
          el('li', { attrs: { 'data-entry': i.id } }, [
            el('img', { attrs: { src: pictureUrl(i.id), alt: '', width: '48', height: '36', loading: 'lazy', decoding: 'async', draggable: 'false' } }),
            el('span', {}, [el('b', { text: i.name }), el('span', { text: i.how })]),
          ]),
        );
      body.append(el('div', {}, [el('p', { class: 'lc-asks-head', text: t('To discover') }), list]));
    }
    if (e.lowestWant) body.append(el('p', { class: 'lc-asks-want', attrs: { 'data-ui': 'asks-want' }, text: wantLine(e.lowestWant) }));
  });
}
