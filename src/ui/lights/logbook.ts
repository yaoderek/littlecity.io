// The Empire's logbook (Home 09). Owner: Home. Derek: "You don't need to show the things you've already
// found: that's what the almanac is for. Make it very obvious, maybe give it an icon: the logbook, the
// mission book… build this and this."
//
// Its own button, with its own drawing (a ship's log, bound, with a ticked list on its label), beside the
// almanac's and the same size (the almanac's `lc-round`). The goal line under the count and the guide's note
// open it too. One sheet beside the town, as the almanac's: on the side away from the fire, the town alive
// behind it; Esc, its button or a tap outside closes it.
//
//   To do    the story's next steps as short orders (./guide/todo.ts): the first is the one to do now, in
//            full ink, and is what the goal card says; the next two are fainter. Each has a small drawing of
//            the thing, what it costs and what it pays. A step done is ticked, then leaves. A tap on one
//            closes the sheet and the guide points where it is done (the marked square, or the piece on the
//            bar), as a wish's tap does.
//   To try   up to three combinations not yet found (the almanac's own three, `almanacPages`), drawn with
//            their pieces, each with what it pays: Blocks, and gold too once the town knows gold. A tap
//            pencils its plot, as the almanac's does. What is found is the almanac's, not shown here.

import { recipeOf } from '@/empire/lights/home/discover';
import { discoveryPays } from '@/empire/lights/home/rules';
import { contentOf } from '@/empire/lights/shared/content';
import { COLLECTION } from '@/guide/collection';
import firstShape, { shapeOfEntry, type Shape } from '@/life/lights/home/first-shape/first-shape.rules';
import { recipePieces, type RecipePiece } from '@/life/lights/shore/pencil';
import { PALETTE, RAMPS } from '@/style/palette';
import { el } from '../dom';
import { hasIcon, icon } from '../icons';
import type { Empire } from './api';
import { almanacPages, drawBlocks, drawingUrl, kindsOf, paysOf, sideFor } from './almanac';
import almanacLines from './almanac.lines';
import { blockIcon } from './block-icon';
import { COIN } from './count';
import { goodPicture } from './goods';
import type { TodoCost, TodoPay, TodoPicture, TodoRow } from './guide/todo';
import lines from './logbook.lines';
import { discoveryName } from './names';
import { goldText } from './words';
import './logbook.css';

/** The logbook's own drawing: a ship's log bound in leather, a ribbon, and on its label a list, two ticked. */
const BOOK =
  `<path d="M11 5.6 Q8.6 5.8 8.8 8.4 L9 40.6 Q9 43 11.4 43 L38.4 42.8 Q40.6 42.8 40.4 40.4 L40.2 8 Q40.2 5.6 37.8 5.6 Z" fill="${RAMPS.wood[3]}"/>` +
  `<path stroke-width="1.5" d="M13.6 6 L13.8 42.6"/>` +
  `<path stroke-width="1.5" d="M17.6 10.8 L36 10.6 L36.2 35.6 L17.8 35.8 Z" fill="${PALETTE.white}"/>` +
  `<path stroke-width="2.2" stroke="${PALETTE.leafDark}" d="M19.8 16.4 L21.4 18.2 L24.4 14.6 M19.8 23.4 L21.4 25.2 L24.4 21.6"/>` +
  `<path stroke-width="1.4" d="M26.4 17 L33.4 16.8 M26.4 24 L33.4 23.8 M26.4 31 L33.2 30.8"/>` +
  `<path stroke-width="1.4" d="M20 28.6 L23.6 28.6 L23.6 32 L20 32 Z"/>` +
  `<path stroke-width="1.5" d="M31.4 42.8 L31.4 47 L33.4 45.2 L35.4 47 L35.4 42.8" fill="${PALETTE.red}"/>`;
const bookIcon = (): string =>
  `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">${BOOK}</g></svg>`;
/** The first boat, small: a hull and a sail (the helm's to-do). */
const BOAT = `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 30 L41 30 L35 39 L13 39 Z" fill="${RAMPS.wood[3]}"/><path d="M24 30 L24 7"/><path d="M25.5 9 L37 27 L25.5 27 Z" fill="${PALETTE.white}"/><path d="M4 42 Q10 39.5 16 42 T28 42 T40 42 T46 41" stroke="${PALETTE.sea}"/></svg>`;

/** The first shapes' own recipes: two House Blocks (as the almanac draws them). */
const SHAPES: Readonly<Record<Shape, readonly RecipePiece[]>> = {
  beside: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 1, y: 0, z: 0, kind: 'house', flat: false }],
  top: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 0, y: 1, z: 0, kind: 'house', flat: false }],
};
const piecesOf = (entry: string): readonly RecipePiece[] => {
  const shape = shapeOfEntry(entry);
  return shape ? SHAPES[shape] : recipePieces(entry);
};

/** A done to-do stays ticked this long once it has been seen (ms), then leaves (logbook.css fades it). */
const TICKED_MS = 1800;
/** A to-do done while the sheet was shut is still shown ticked when it opens within this long (ms). */
const TICK_KEPT_MS = 90_000;

export interface Logbook {
  readonly button: HTMLElement;
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  close(): boolean;
  toggle(): void;
  /** A few times a second: the To do is followed (a step done is ticked while it is open). */
  refresh(): void;
  dispose(): void;
}

export interface LogbookOptions {
  /** The To do now (the guide's `todo()`); none: no To do. */
  todo?(): TodoRow[];
  /** A to-do's line tapped: the guide points where it is done (its `show`). */
  show?(steps: readonly string[]): boolean;
  /** Whether a to-do is done now (the guide's `isDone`): a line that leaves the list is ticked only if it is. */
  done?(id: string): boolean;
  /** Pencils the entry's plot on the ground by her town (a To-try tapped). */
  pencil?(entry: string): boolean;
  /** Where the fire is on the screen now, or null. */
  fire?(): readonly [number, number] | null;
}

type LogEmpire = Pick<Empire, 'suggestions' | 'knows' | 'teach' | 'snapshot'>;

const blocksWord = (n: number): string => lines.line('logbook.cost-blocks', { n });

/** The small drawing of a to-do's thing. */
function picture(p: TodoPicture): string {
  if ('icon' in p) return hasIcon(p.icon) ? icon(p.icon) : icon('unknown');
  if ('good' in p) return goodPicture(p.good, 'lc-logbook-good');
  if ('block' in p) return blockIcon('lc-logbook-good');
  if ('boat' in p) return BOAT;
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
  if (p.blocks) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'blocks' } }, [el('span', { html: blockIcon('lc-logbook-block'), attrs: { 'aria-hidden': 'true' } }), el('span', { text: almanacLines.line('almanac.pay', { n: p.blocks }) })]));
  if (p.gold === true) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'gold' } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('logbook.earns') })]));
  else if (p.gold) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'gold' } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('logbook.pay-gold', { gold: goldText(p.gold) }) })]));
  if (p.good) parts.push(el('span', { class: 'lc-logbook-gain', attrs: { 'data-pay': 'good', 'data-good': p.good }, html: goodPicture(p.good, 'lc-logbook-good') }));
  // (The arrow only after a cost: "14 gold → +1 Block"; a line with no cost shows what it pays alone.)
  return parts.length ? el('span', { class: 'lc-logbook-pays' }, [...(arrow ? [el('span', { class: 'lc-logbook-arrow', text: '→', attrs: { 'aria-hidden': 'true' } })] : []), ...parts]) : null;
}

/** A kind the tray has no picture of: a tile of its ground's colour (as the almanac's). */
const tile = (): string => `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 14 L42 24 L24 34 L6 24 Z" fill="${PALETTE.grass}" stroke="${PALETTE.ink}" stroke-width="2" stroke-linejoin="round"/></svg>`;

/** What a combination not yet found pays: its Blocks (the almanac's sum) and, once the town knows gold, its gold. */
export function triesPay(e: LogEmpire, entry: string, shapes: readonly Shape[] | null, made: number): { blocks: number; gold: number } {
  const blocks = paysOf(e, entry, shapes, made);
  if (shapeOfEntry(entry) || !e.knows('gold')) return { blocks, gold: 0 };
  const found = COLLECTION.find((x) => x.id === entry);
  const gold = found ? (discoveryPays(e, recipeOf(found).blocks)?.gold ?? 0) : 0;
  return { blocks, gold };
}

export function createLogbook(empire: () => Empire, o: LogbookOptions = {}): Logbook {
  const label = lines.line('logbook.open');
  const button = el('button', {
    class: 'lc-btn lc-round lc-logbook-open',
    title: label,
    attrs: { type: 'button', 'aria-label': label, 'data-ui': 'logbook-open', 'aria-expanded': 'false' },
  }, [el('span', { class: 'lc-btn-icon', html: bookIcon() })]);
  const todo = el('div', { class: 'lc-almanac-page lc-logbook-todo', attrs: { 'data-ui': 'logbook-todo' } });
  const tries = el('div', { class: 'lc-almanac-page lc-logbook-tries', attrs: { 'data-ui': 'logbook-try' } });
  const sheet = el('div', { class: 'lc-card lc-almanac-sheet lc-logbook-sheet', attrs: { role: 'dialog', 'aria-label': label, 'data-ui': 'logbook' } }, [todo, tries]);
  const root = el('div', { class: 'lc-almanac lc-logbook', attrs: { hidden: '', 'data-ui': 'logbook-ground', 'data-side': 'right' } }, [sheet]);
  let isOpen = false;
  /** The To do's lines last seen, and those since done: ticked, then gone. */
  let last: TodoRow[] = [];
  const ticked: { row: TodoRow; at: number; seen: number | null }[] = [];
  let drawn = '';

  const shapes = (): readonly Shape[] | null => {
    try {
      return contentOf(empire(), firstShape)?.found() ?? null;
    } catch {
      return null;
    }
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
    if (rows.length > 0) for (const r of last) if (!rows.some((x) => x.id === r.id) && !ticked.some((x) => x.row.id === r.id) && doneNow(r.id)) ticked.push({ row: { ...r, done: true }, at: t0, seen: null });
    if (rows.length > 0) last = rows;
    for (let i = ticked.length - 1; i >= 0; i--) {
      const k = ticked[i]!;
      if (rows.some((x) => x.id === k.row.id) || (k.seen !== null ? t0 - k.seen > TICKED_MS : t0 - k.at > TICK_KEPT_MS)) ticked.splice(i, 1);
    }
    return rows;
  };
  const tapped = (r: TodoRow): void => {
    api.close();
    o.show?.(r.steps);
  };
  const rowEl = (r: TodoRow, rank: number): HTMLElement => {
    const cost = costOf(r.cost);
    const terms = [cost, paysOfRow(r.pays, !!cost)].filter((x): x is HTMLElement => !!x);
    return el(
      'button',
      { class: `lc-logbook-row${r.done ? ' lc-logbook-done' : ''}`, attrs: { type: 'button', 'data-todo': r.id, 'data-rank': String(rank), ...(r.done ? { 'data-done': '' } : {}) }, on: { click: () => (r.done ? undefined : tapped(r)) } },
      [
        el('span', { class: 'lc-logbook-pic', html: picture(r.picture), attrs: { 'aria-hidden': 'true' } }),
        el('span', { class: 'lc-logbook-words' }, [el('b', { text: r.text }), ...(terms.length ? [el('span', { class: 'lc-logbook-terms' }, terms)] : [])]),
        ...(r.done ? [el('span', { class: 'lc-logbook-tick', html: icon('tick'), attrs: { 'aria-label': lines.line('logbook.done') } })] : []),
      ],
    );
  };
  const drawTodo = (rows: readonly TodoRow[]): void => {
    const t0 = performance.now();
    for (const k of ticked) k.seen ??= t0;
    const shown = [...ticked.map((k) => k.row), ...rows];
    const key = shown.map((r) => `${r.id}:${r.done}:${r.text}`).join('|');
    if (key === drawn) return;
    drawn = key;
    let rank = 0;
    todo.replaceChildren(
      el('h3', { text: lines.line('logbook.todo') }),
      shown.length
        ? el('div', { class: 'lc-logbook-list' }, shown.map((r) => rowEl(r, r.done ? -1 : rank++)))
        : el('p', { class: 'lc-logbook-nothing', text: lines.line('logbook.nothing') }),
    );
  };
  const drawTries = (): void => {
    const e = empire();
    const have = shapes();
    const p = almanacPages(e, have);
    const next = p.next.filter((x) => !p.found.includes(x)).slice(0, 3);
    tries.hidden = next.length === 0;
    tries.replaceChildren(
      el('h3', { text: lines.line('logbook.try') }),
      el(
        'div',
        { class: 'lc-almanac-three' },
        next.map((entry) => {
          const pieces = piecesOf(entry);
          const pay = triesPay(e, entry, have, p.made);
          return el('button', { class: 'lc-almanac-try lc-logbook-tryone', attrs: { type: 'button', 'data-entry': entry }, on: { click: () => choose(entry) } }, [
            el('img', { class: 'lc-almanac-drawing', attrs: { src: drawingUrl(entry), alt: '', width: '112', height: '84', decoding: 'async', draggable: 'false' } }),
            el('b', { text: discoveryName(entry) }),
            el('span', { class: 'lc-almanac-make', html: drawBlocks(pieces, true) }),
            el(
              'span',
              { class: 'lc-almanac-kinds' },
              kindsOf(pieces).map((k) => el('span', { class: 'lc-almanac-kind', attrs: { 'data-kind': k.kind } }, [el('span', { html: hasIcon(k.kind) ? icon(k.kind) : tile(), attrs: { 'aria-hidden': 'true' } }), el('span', { text: `×${k.n}` })])),
            ),
            el('span', { class: 'lc-logbook-trypay' }, [
              el('span', { class: 'lc-almanac-pay', attrs: { 'data-pay': String(pay.blocks) } }, [el('span', { html: blockIcon('lc-almanac-block'), attrs: { 'aria-hidden': 'true' } }), el('span', { text: almanacLines.line('almanac.pay', { n: pay.blocks }) })]),
              ...(pay.gold > 0 ? [el('span', { class: 'lc-almanac-pay', attrs: { 'data-gold': String(pay.gold) } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('logbook.pay-gold', { gold: goldText(pay.gold) }) })])] : []),
            ]),
          ]);
        }),
      ),
    );
  };
  const choose = (entry: string): void => {
    api.close();
    if (!shapeOfEntry(entry)) o.pencil?.(entry);
  };
  const place = (): void => {
    let at: readonly [number, number] | null;
    try {
      at = o.fire?.() ?? null;
    } catch {
      at = null;
    }
    const w = root.parentElement?.getBoundingClientRect().width ?? window.innerWidth;
    root.dataset.side = sideFor(at ? at[0] : null, w);
  };
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape' || !isOpen) return;
    // (Home 06c) Immediate: the interface's own Escape listens on the window too, and would move the view.
    ev.stopImmediatePropagation();
    api.close();
  };
  root.addEventListener('pointerdown', (ev) => {
    ev.stopPropagation();
    if (ev.target === root) api.close();
  });
  root.addEventListener('click', (ev) => ev.stopPropagation());
  button.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  button.addEventListener('click', () => api.toggle());
  window.addEventListener('keydown', onKey, true);

  const api: Logbook = {
    button,
    el: root,
    get isOpen() {
      return isOpen;
    },
    open() {
      if (isOpen) return;
      isOpen = true;
      drawn = '';
      drawTodo(follow());
      try {
        drawTries();
      } catch {
        tries.hidden = true;
      }
      place();
      root.hidden = false;
      button.setAttribute('aria-expanded', 'true');
    },
    close() {
      if (!isOpen) return false;
      isOpen = false;
      root.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      return true;
    },
    toggle() {
      if (isOpen) api.close();
      else api.open();
    },
    refresh() {
      const rows = follow();
      if (isOpen) drawTodo(rows);
    },
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      root.remove();
      button.remove();
    },
  };
  return api;
}
