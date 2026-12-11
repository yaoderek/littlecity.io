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
import { pictureUrl } from '../guide';
import type { Empire } from './api';
import { chapterFourParts, entryOf, goalWords, goldRows, kindName, rateText, wantLine } from './words';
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

/**
 * The chapter's goal, three things to discover, the lowest want (design 4, 7.4, 7.5): one small card, the
 * welcome card's size (art-1 fix 9). The goal and its bar; the three as a row of small pictures, the name
 * and how-to line of the one hovered or tapped under them; the want in one line. It opens only when asked.
 */
export function createAsks(empire: () => Empire, playable: (chapter: number) => boolean = () => true, first: () => string | null = () => null): Card {
  /** The picture whose how-to line shows (hovered or tapped), kept across redraws. */
  let picked: string | null = null;
  let api: Card | null = null;
  const made = card('town-asks', t('The town asks'), (body) => {
    const e = empire();
    const goal = el('div', { class: 'lc-asks-goal', attrs: { 'data-ui': 'asks-goal' } }, [el('p', { text: goalWords(e) })]);
    if (e.chapter === 4) {
      // Stage 3: chapter 4's two parts, each ticked as it is met (in place of the bar).
      goal.replaceChildren(
        el(
          'ul',
          { class: 'lc-goal-parts', attrs: { 'data-ui': 'goal-parts' } },
          chapterFourParts(e.goal.done).map((p) => el('li', { class: p.done ? 'lc-part-done' : '', attrs: { 'data-done': String(p.done) } }, [el('span', { class: 'lc-tick', attrs: { 'aria-hidden': 'true' } }), el('span', { text: p.line })])),
        ),
      );
    } else if (e.goal.of > 1) {
      const share = Math.max(0, Math.min(1, e.goal.done / e.goal.of));
      goal.append(
        el('div', { class: 'lc-goal-progress' }, [
          el('span', { class: 'lc-goal-bar' }, [el('i', { attrs: { style: `width:${Math.round(share * 100)}%` } })]),
          el('span', { text: t('{done} of {of}', { done: e.goal.done, of: e.goal.of }) }),
        ]),
      );
    }
    // (Mend 13: a chapter that cannot be played yet in this build shows no goal.)
    if (playable(e.chapter)) body.append(goal);
    // The guide (./guide, marked): the single next thing to do toward it, in plain words.
    const firstLine = playable(e.chapter) ? first() : null;
    if (firstLine) body.append(el('p', { class: 'lc-asks-first', attrs: { 'data-ui': 'asks-first' } }, [el('b', { text: t('First:') }), el('span', { text: firstLine })]));
    const ideas = e
      .suggestions()
      .map((s) => entryOf(s.entry))
      .filter((x) => x !== null)
      .slice(0, 3);
    if (ideas.length > 0) {
      if (!ideas.some((i) => i.id === picked)) picked = null;
      const pick = (id: string | null): void => {
        picked = id;
        api?.refresh();
      };
      const row = el('div', { class: 'lc-asks-ideas', attrs: { 'data-ui': 'asks-ideas', role: 'list' } });
      for (const i of ideas)
        row.append(
          el(
            'button',
            {
              class: `lc-asks-idea${i.id === picked ? ' lc-asks-picked' : ''}`,
              attrs: { type: 'button', role: 'listitem', 'data-entry': i.id, title: i.name, 'aria-label': i.name, 'aria-pressed': String(i.id === picked) },
              on: {
                pointerenter: (ev) => {
                  if ((ev as PointerEvent).pointerType === 'mouse') pick(i.id);
                },
                click: () => pick(picked === i.id && !matchMedia('(hover: hover)').matches ? null : i.id),
              },
            },
            [el('img', { attrs: { src: pictureUrl(i.id), alt: '', width: '44', height: '33', loading: 'lazy', decoding: 'async', draggable: 'false' } })],
          ),
        );
      const chosen = ideas.find((i) => i.id === picked);
      const how = chosen
        ? el('p', { class: 'lc-asks-how', attrs: { 'data-ui': 'asks-how' } }, [el('b', { text: chosen.name }), el('span', { text: chosen.how })])
        : el('p', { class: 'lc-asks-how lc-asks-head', attrs: { 'data-ui': 'asks-how' }, text: t('To discover') });
      body.append(el('div', {}, [row, how]));
    }
    if (e.lowestWant) body.append(el('p', { class: 'lc-asks-want', attrs: { 'data-ui': 'asks-want' }, text: wantLine(e.lowestWant) }));
  });
  api = made;
  return made;
}
