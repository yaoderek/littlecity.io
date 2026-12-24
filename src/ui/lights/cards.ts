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
import awayLines from './away.lines';
import { COIN } from './count';
import { goldRows, goldText, kindName, rateText } from './words';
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
export function createGoldCard(empire: () => Empire, more?: () => HTMLElement | null): Card {
  return card('gold-card', t('Where the gold comes from'), (body) => {
    const rows = goldRows(empire().producers());
    if (rows.length === 0) {
      body.append(el('p', { class: 'lc-lights-none', text: t('Nothing earns yet. A market stall brings gold by itself.') }));
      const row = more?.();
      if (row) body.append(row);
      return;
    }
    const list = el('ul', { class: 'lc-gold-rows' });
    for (const r of rows) {
      const name = r.n > 1 ? t('{name} ×{n}', { name: kindName(r.kind), n: r.n }) : kindName(r.kind);
      list.append(el('li', { attrs: { 'data-kind': r.kind } }, [el('span', { text: name }), el('span', { class: 'lc-rate', text: rateText(r.rate) })]));
    }
    body.append(list);
    // (Fighting 30: Automend.)
    const row = more?.();
    if (row) body.append(row);
  });
}

// (Home 05: The town asks is gone. Its three suggestions are the left page of the Empire's almanac, ./almanac.ts.)

// ── (Home 06c) "While you were away", on the shared paper tag (the Blocks tag's: lights.css) ──
//
//   ┌─────────────────────────┐
//   │ While you were away     │      under the count, for a while; a tap puts it away
//   │ Market stall ×2   ◉ 240 │      the tills that earned, by name, biggest first
//   │ Bakery            ◉ 120 │
//   └─────────────────────────┘

/** The most rows on the tag; past it, the smallest tills share one row (The rest). */
export const AWAY_ROWS = 4;
/** How long the tag stays before it fades by itself, ms (lights.css fades it over the same time). */
const AWAY_MS = 12000;

export interface AwayRow {
  /** A producer's kind; '' for The rest. */
  kind: string;
  n: number;
  gold: number;
}

/** What earned while away, a row a kind of till (`by` are tills' doors, as the producers' `at`), biggest first. */
export function awayRows(by: readonly { at: number; gold: number }[], producers: readonly { at: number; kind: string }[]): AwayRow[] {
  const kindAt = new Map(producers.map((p) => [p.at, p.kind]));
  const rows = new Map<string, AwayRow & { at: Set<number> }>();
  for (const b of by) {
    if (b.gold <= 0) continue;
    const kind = kindAt.get(b.at) ?? '';
    let r = rows.get(kind);
    if (!r) rows.set(kind, (r = { kind, n: 0, gold: 0, at: new Set() }));
    if (!r.at.has(b.at)) {
      r.at.add(b.at);
      r.n++;
    }
    r.gold += b.gold;
  }
  const out = [...rows.values()].map(({ kind, n, gold }) => ({ kind, n, gold }));
  const named = out.filter((r) => r.kind !== '').sort((a, b) => b.gold - a.gold || b.n - a.n || a.kind.localeCompare(b.kind));
  const unnamed = out.find((r) => r.kind === '');
  const keep = named.length + (unnamed ? 1 : 0) > AWAY_ROWS ? AWAY_ROWS - 1 : named.length;
  const rest = [...named.slice(keep), ...(unnamed ? [unnamed] : [])];
  const shown = named.slice(0, keep);
  if (rest.length) shown.push({ kind: '', n: rest.reduce((a, r) => a + r.n, 0), gold: rest.reduce((a, r) => a + r.gold, 0) });
  return shown;
}

export interface AwayTag {
  readonly el: HTMLElement;
  /** Shows the tills that earned while away (nothing to show: stays put away). */
  show(by: readonly { at: number; gold: number }[], producers: readonly { at: number; kind: string }[]): void;
  /** Puts it away (true if it was out). */
  close(): boolean;
}

export function createAwayTag(): AwayTag {
  const tag = el('div', { class: 'lc-pop lc-away-tag', attrs: { 'data-ui': 'away-tag', role: 'status', hidden: '' } });
  let timer = 0;
  const api: AwayTag = {
    el: tag,
    show(by, producers) {
      const rows = awayRows(by, producers);
      if (rows.length === 0) return;
      tag.replaceChildren(
        el('div', { class: 'lc-tag-name', text: t('While you were away') }),
        ...rows.map((r) => {
          const name = r.kind === '' ? awayLines.line('away.rest') : r.n > 1 ? t('{name} ×{n}', { name: kindName(r.kind), n: r.n }) : kindName(r.kind);
          return el('div', { class: 'lc-away-row', attrs: { 'data-kind': r.kind } }, [el('span', { text: name }), el('span', { class: 'lc-buy-cost', html: `${COIN}${goldText(r.gold)}` })]);
        }),
      );
      tag.hidden = true;
      void tag.offsetWidth;
      tag.hidden = false;
      clearTimeout(timer);
      timer = window.setTimeout(() => (tag.hidden = true), AWAY_MS);
    },
    close() {
      if (tag.hidden) return false;
      clearTimeout(timer);
      tag.hidden = true;
      return true;
    },
  };
  tag.addEventListener('click', () => api.close());
  return api;
}
