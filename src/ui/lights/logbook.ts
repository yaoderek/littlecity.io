// The Empire's Missions (Home 09's logbook; Slice 04b). Owner: Slice. Derek, 2026-12-15: "add the missions, move
// the missions to the right side of the screen. I don't like how it's on the left."
//
// A small card on the right, under the count (and the Almanac's button), there from the first roof: no button,
// no sheet over the town. The story's next steps as short orders (./guide/todo.ts): the first is the mission now,
// highlighted, and is what the guide's note says; the next two are fainter ("these are some of your missions").
// Each has a small drawing of the thing, what it costs and what it pays. A mission done is ticked, then leaves.
// A tap on one says its hint again and the guide points where it is done (a tucked hint comes back: ./guide).
// (The combinations to try are the Almanac's again: ./almanac.ts.)

import { PALETTE, RAMPS } from '@/style/palette';
import { el } from '../dom';
import { hasIcon, icon } from '../icons';
import type { Empire } from './api';
import { blockIcon } from './block-icon';
import { COIN } from './count';
import { goodPicture } from './goods';
import { REALM_ICON } from './works/realm-icons';
import type { TodoCost, TodoPay, TodoPicture, TodoRow } from './guide/todo';
import lines from './logbook.lines';
import start from './guide/start.lines';
import { goldText, rateText } from './words';
import { drawingUrl } from './recipes';
import './logbook.css';

/** The first boat, small: a hull and a sail (the helm's to-do). */
const BOAT = `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 30 L41 30 L35 39 L13 39 Z" fill="${RAMPS.wood[3]}"/><path d="M24 30 L24 7"/><path d="M25.5 9 L37 27 L25.5 27 Z" fill="${PALETTE.white}"/><path d="M4 42 Q10 39.5 16 42 T28 42 T40 42 T46 41" stroke="${PALETTE.sea}"/></svg>`;

/** A done to-do stays ticked this long once it has been seen (ms), then leaves (logbook.css fades it). */
const TICKED_MS = 3200;
/** A to-do done while the sheet was shut is still shown ticked when it opens within this long (ms). */
const TICK_KEPT_MS = 90_000;

export interface Logbook {
  /** The Missions card (on the right, in the count's column). */
  readonly el: HTMLElement;
  /** Never a sheet over the town: always false (kept for the callers that close cards). */
  readonly isOpen: boolean;
  /** Draws her eye to it: the card comes in afresh. */
  open(): void;
  close(): boolean;
  toggle(): void;
  /** A few times a second: the missions are followed (a mission done is ticked, then leaves). */
  refresh(): void;
  /** A mission's line on the screen now, or null (a tucked hint flies to it). */
  rowOf(id: string): HTMLElement | null;
  dispose(): void;
}

export interface LogbookOptions {
  /** The missions now (the guide's `todo()`); none: the card is put away. */
  todo?(): TodoRow[];
  /** A mission's line tapped: the guide says its hint again and points where it is done (its `show`). */
  show?(steps: readonly string[], id: string): boolean;
  /** Whether a mission is done now (the guide's `isDone`): a line that leaves the list is ticked only if it is. */
  done?(id: string): boolean;
  /** (Look 05) A mission was just done: its few notes. */
  finished?(id: string): void;
  /** The card is wanted now (default: whenever there is a mission). */
  shown?(): boolean;
  /** (Slice 04d) The season and the year, small at the title's end ("Autumn, Year 1"); null: none. */
  season?(): string | null;
}

const blocksWord = (n: number): string => lines.line('logbook.cost-blocks', { n });

/** The small drawing of a to-do's thing. */
function picture(p: TodoPicture): string {
  if ('icon' in p) return hasIcon(p.icon) ? icon(p.icon) : icon('unknown');
  if ('good' in p) return goodPicture(p.good, 'lc-logbook-good');
  if ('block' in p) return blockIcon('lc-logbook-good');
  if ('boat' in p) return BOAT;
  if ('realm' in p) return REALM_ICON[p.realm];
  // (Slice 04b) A building's own drawing, small (the Almanac's picture of it).
  if ('entry' in p) return `<img class="lc-logbook-entry" src="${drawingUrl(p.entry)}" alt="" width="30" height="23" decoding="async" draggable="false">`;
  return '';
}

function costOf(c: TodoCost | null): HTMLElement | null {
  if (!c) return null;
  if (c.free) return el('span', { class: 'lc-logbook-cost', attrs: { 'data-cost': 'free' }, text: lines.line('logbook.free') });
  if (c.gold !== undefined) return el('span', { class: 'lc-logbook-cost', attrs: { 'data-cost': 'gold' } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('logbook.cost-gold', { gold: goldText(c.gold) }) })]);
  if (c.blocks !== undefined) return el('span', { class: 'lc-logbook-cost', attrs: { 'data-cost': 'blocks' } }, [el('span', { html: blockIcon('lc-logbook-block'), attrs: { 'aria-hidden': 'true' } }), el('span', { text: blocksWord(c.blocks) })]);
  return null;
}

function paysOfRow(p: TodoPay | null, arrow: boolean): HTMLElement | null {
  if (!p) return null;
  const parts: HTMLElement[] = [];
  if (p.blocks) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'blocks' } }, [el('span', { html: blockIcon('lc-logbook-block'), attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('logbook.pay-blocks', { n: p.blocks }) })]));
  if (p.gold === true) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'gold' } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('logbook.earns') })]));
  else if (p.gold) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'gold' } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('logbook.pay-gold', { gold: goldText(p.gold) }) })]));
  if (p.rate) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'rate' } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: rateText(p.rate) })]));
  if (p.good) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'good', 'data-good': p.good }, html: goodPicture(p.good, 'lc-logbook-good') }));
  // (The arrow only after a cost: "14 gold → +1 Block"; a line with no cost shows what it pays alone.)
  return parts.length ? el('span', { class: 'lc-logbook-pays' }, [...(arrow ? [el('span', { class: 'lc-logbook-arrow', text: '→', attrs: { 'aria-hidden': 'true' } })] : []), ...parts]) : null;
}

export function createLogbook(_empire: () => Empire, o: LogbookOptions = {}): Logbook {
  const title = start.line('start.title');
  const list = el('div', { class: 'lc-logbook-list', attrs: { 'data-ui': 'logbook-todo' } });
  // (Slice 04d) The title, and the season and the year at its end in the same small type.
  const when = el('span', { class: 'lc-missions-season', attrs: { 'data-ui': 'missions-season' } });
  const root = el('div', { class: 'lc-card lc-missions', attrs: { hidden: '', 'data-ui': 'missions', role: 'region', 'aria-label': title } }, [el('h3', {}, [el('span', { text: title }), when]), list]);
  const season = (): void => {
    let text: string | null;
    try {
      text = o.season?.() ?? null;
    } catch {
      text = null;
    }
    if ((when.textContent || null) !== text) when.textContent = text ?? '';
  };
  /** The missions' lines last seen, and those since done: ticked, then gone. */
  let last: TodoRow[] = [];
  const ticked: { row: TodoRow; at: number; seen: number | null }[] = [];
  let drawn = '', stood = '';
  /** (Home 36) The lines she has had before her: one that comes after them wears a small dot till she points at it. */
  let known: Set<string> | null = null;
  const looked = (row: HTMLElement, id: string): void => {
    known?.add(id);
    row.removeAttribute('data-new');
  };

  const follow = (): TodoRow[] => {
    let rows: TodoRow[];
    try {
      rows = o.todo?.() ?? [];
    } catch {
      rows = [];
    }
    const t0 = performance.now();
    // A line that has left the list since it was last read, and is done, is ticked at the top, then gone. (One
    // that left undone, the story having moved under it, just goes. Nothing when the list comes back empty: the
    // guide could not be read this time.)
    const doneNow = (id: string): boolean => {
      try {
        return o.done?.(id) ?? false;
      } catch {
        return false;
      }
    };
    if (rows.length > 0) for (const r of last) if (!rows.some((x) => x.id === r.id) && !ticked.some((x) => x.row.id === r.id) && doneNow(r.id)) {
      ticked.push({ row: { ...r, done: true }, at: t0, seen: null });
      o.finished?.(r.id);
    }
    if (rows.length > 0) last = rows;
    for (let i = ticked.length - 1; i >= 0; i--) {
      const k = ticked[i]!;
      if (rows.some((x) => x.id === k.row.id) || (k.seen !== null ? t0 - k.seen > TICKED_MS : t0 - k.at > TICK_KEPT_MS)) ticked.splice(i, 1);
    }
    return rows;
  };
  const rowEl = (r: TodoRow, rank: number): HTMLElement => {
    const cost = costOf(r.cost);
    const terms = [cost, paysOfRow(r.pays, !!cost)].filter((x): x is HTMLElement => !!x);
    return el(
      'button',
      { class: `lc-logbook-row${r.done ? ' lc-logbook-done' : ''}`, attrs: { type: 'button', 'data-todo': r.id, 'data-rank': String(rank), ...(r.done ? { 'data-done': '' } : {}), ...(r.on ? { 'data-on': '', 'aria-pressed': 'true' } : {}), ...(r.ready ? { 'data-ready': '' } : {}), ...(!r.done && known && !known.has(r.id) ? { 'data-new': '' } : {}) }, on: {
          pointerenter: (e) => looked(e.currentTarget as HTMLElement, r.id),
          click: (e) => {
            looked(e.currentTarget as HTMLElement, r.id);
            if (!r.done) o.show?.(r.steps, r.id);
            api.refresh();
          },
          // Folded away, a ticked line is gone for good: the card hidden and shown again (the map, a card over it) would
          // play its leaving from the start.
          animationend: (e) => {
            const row = e.currentTarget as HTMLElement;
            if (r.done && e.target === row) row.style.display = 'none';
          },
        } },
      [
        el('span', { class: 'lc-logbook-pic', html: picture(r.picture), attrs: { 'aria-hidden': 'true' } }),
        el('span', { class: 'lc-logbook-words' }, [el('b', { text: r.text }), ...(terms.length ? [el('span', { class: 'lc-logbook-terms' }, terms)] : [])]),
        // (Home 36) "Done", what it paid under it, and that is all: nothing follows by itself.
        ...(r.done ? [el('span', { class: 'lc-logbook-tick' }, [el('span', { class: 'lc-logbook-tick-word', text: lines.line('logbook.done') }), el('span', { html: icon('tick'), attrs: { 'aria-hidden': 'true' } })])] : []),
      ],
    );
  };
  const draw = (rows: readonly TodoRow[]): void => {
    const t0 = performance.now();
    for (const k of ticked) k.seen ??= t0;
    const shown = [...ticked.map((k) => k.row), ...rows];
    let wanted: boolean;
    try {
      wanted = o.shown?.() ?? true;
    } catch {
      wanted = false;
    }
    const hide = !wanted || shown.length === 0;
    if (root.hidden !== hide) root.hidden = hide;
    const key = shown.map((r) => `${r.id}:${r.done}:${r.on}:${r.ready}:${r.text}:${JSON.stringify(r.cost)}`).join('|');
    if (key === drawn) return;
    drawn = key;
    // (The first lines a sitting opens with are no news.)
    known ??= new Set(rows.map((r) => r.id));
    // (Home 33) Only words changed (what is still missing, with every coin): written in place, so a row pressed is the row let go.
    const same = shown.map((r) => `${r.id}:${r.done}:${r.on}:${r.ready}:${JSON.stringify(r.cost)}:${JSON.stringify(r.pays)}`).join('|');
    if (same === stood && list.childElementCount === shown.length) {
      shown.forEach((r, i) => {
        const b = list.children[i]!.querySelector('b');
        if (b && b.textContent !== r.text) b.textContent = r.text;
      });
      return;
    }
    stood = same;
    let rank = 0;
    list.replaceChildren(...shown.map((r) => rowEl(r, r.done ? -1 : rank++)));
  };

  root.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  root.addEventListener('click', (ev) => ev.stopPropagation());

  const api: Logbook = {
    el: root,
    isOpen: false,
    open() {
      drawn = stood = '';
      draw(follow());
      root.classList.remove('lc-missions-look');
      void root.offsetWidth;
      root.classList.add('lc-missions-look');
    },
    close: () => false,
    toggle() {
      api.open();
    },
    refresh() {
      draw(follow());
      season();
    },
    rowOf(id) {
      if (root.hidden) return null;
      return list.querySelector<HTMLElement>(`[data-todo="${CSS.escape(id)}"]`) ?? list.querySelector<HTMLElement>('[data-rank="0"]');
    },
    dispose() {
      root.remove();
    },
  };
  return api;
}
