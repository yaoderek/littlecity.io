// The Empire's almanac, back (Slice 04b; Home 05's, cut in Slice 03b). Owner: Slice. Derek, 2026-12-15: "I don't
// know why you also got rid of the almanac. That should also be on the right side."
//
// Its button is Free build's almanac button (the same picture, the same round size: one look per thing), on the
// right under the count, above the Missions. It shows from the step that asks for it (or once anything is found),
// and pulses while the guide asks her to look (`call`). The sheet is the logbook's paper (recipes.css), beside the
// town on the side away from the fire; Esc, its button or a tap outside closes it.
//
//   To try next  three combinations not yet found (`recipePages`), each drawn as the game draws the finished
//                building, its name, how to make it (its Blocks where they go, the tray's picture of each kind
//                with how many) and what it pays: Blocks, and gold once the town knows gold.
//   Found        everything found, small and in colour; what is offered and not yet found in pencil.
//
// A tap on a drawing pencils that building's plot on the ground where it fits and closes the sheet. A Discovery
// is told with Free build's unlock moment (../unlock.ts), its stars landing on this button.

import { recipeOf } from '@/empire/lights/home/discover';
import { discoveryPays } from '@/empire/lights/home/rules';
import { contentOf } from '@/empire/lights/shared/content';
import { COLLECTION } from '@/guide/collection';
import firstShape, { shapeOfEntry, type Shape } from '@/life/lights/home/first-shape/first-shape.rules';
import { recipePieces, type RecipePiece } from '@/life/lights/shore/pencil';
import { PALETTE } from '@/style/palette';
import { el, iconButton } from '../dom';
import { hasIcon, icon } from '../icons';
import type { Empire } from './api';
import lines from './almanac.lines';
import { blockIcon } from './block-icon';
import { COIN } from './count';
import logLines from './logbook.lines';
import { discoveryName } from './names';
import { drawBlocks, drawingUrl, kindsOf, paysOf, recipePages, sideFor } from './recipes';
import { goldText } from './words';
import './almanac.css';

export interface Almanac {
  readonly button: HTMLElement;
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  close(): boolean;
  toggle(): void;
  /** A few times a second: the button comes when it is due. */
  refresh(): void;
  /** The button pulses (the guide asks her to look in it) or not. */
  call(on: boolean): void;
  dispose(): void;
}

export interface AlmanacOptions {
  /** Pencils the entry's plot on the ground by her town. */
  pencil?(entry: string): boolean;
  /** Where the fire is on the screen now, or null. */
  fire?(): readonly [number, number] | null;
  /** Its button is on the screen now (default: always). */
  due?(): boolean;
  /** It was opened (the guide's step that asks for it is done). */
  opened?(): void;
}

type AlmanacEmpire = Pick<Empire, 'suggestions' | 'knows' | 'teach' | 'snapshot'>;

/** The first shapes' own recipes: two House Blocks. */
const SHAPES: Readonly<Record<Shape, readonly RecipePiece[]>> = {
  beside: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 1, y: 0, z: 0, kind: 'house', flat: false }],
  top: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 0, y: 1, z: 0, kind: 'house', flat: false }],
};
export const piecesOf = (entry: string): readonly RecipePiece[] => {
  const shape = shapeOfEntry(entry);
  return shape ? SHAPES[shape] : recipePieces(entry);
};

/** A kind the tray has no picture of: a tile of its ground's colour. */
const tile = (): string => `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 14 L42 24 L24 34 L6 24 Z" fill="${PALETTE.grass}" stroke="${PALETTE.ink}" stroke-width="2" stroke-linejoin="round"/></svg>`;

// A drawing not found yet is the same drawing in pencil alone: its dark lines kept, in pencil's colour.
const PENCIL = `<svg class="lc-almanac-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="lc-almanac-pencil" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.33  0 0 0 0 0.30  0 0 0 0 0.28  -1.8 -3.54 -0.66 0 4.3" result="ink"/><feComposite in="ink" in2="SourceAlpha" operator="in"/></filter></svg>`;

/** What a combination not yet found pays: its Blocks (`paysOf`) and, once the town knows gold, its gold. */
export function triesPay(e: AlmanacEmpire, entry: string, shapes: readonly Shape[] | null, made: number): { blocks: number; gold: number } {
  const blocks = paysOf(e, entry, shapes, made);
  if (shapeOfEntry(entry) || !e.knows('gold')) return { blocks, gold: 0 };
  const found = COLLECTION.find((x) => x.id === entry);
  const gold = found ? (discoveryPays(e, recipeOf(found).blocks)?.gold ?? 0) : 0;
  return { blocks, gold };
}

export function createAlmanac(empire: () => Empire, o: AlmanacOptions = {}): Almanac {
  const label = lines.line('almanac.open');
  // (Free build's almanac button, the same picture: one look per thing.)
  const button = iconButton('guide', label, { class: 'lc-round lc-almanac-open', attrs: { hidden: '', 'data-ui': 'almanac-open', 'aria-expanded': 'false' } });
  const next = el('div', { class: 'lc-recipe-page', attrs: { 'data-ui': 'almanac-next' } });
  const found = el('div', { class: 'lc-recipe-page lc-almanac-found', attrs: { 'data-ui': 'almanac-found' } });
  const sheet = el('div', { class: 'lc-card lc-recipe-sheet lc-almanac-sheet', attrs: { role: 'dialog', 'aria-label': label, 'data-ui': 'almanac' } }, [next, found]);
  const root = el('div', { class: 'lc-recipe lc-almanac', attrs: { hidden: '', 'data-ui': 'almanac-ground', 'data-side': 'right' } }, [el('span', { html: PENCIL }), sheet]);
  let isOpen = false;

  const shapes = (): readonly Shape[] | null => {
    try {
      return contentOf(empire(), firstShape)?.found() ?? null;
    } catch {
      return null;
    }
  };
  const choose = (entry: string): void => {
    api.close();
    if (!shapeOfEntry(entry)) o.pencil?.(entry);
  };
  const drawing = (entry: string, w: number, h: number): HTMLElement =>
    el('img', { class: 'lc-recipe-drawing', attrs: { src: drawingUrl(entry), alt: '', width: String(w), height: String(h), decoding: 'async', draggable: 'false' } });
  const small = (entry: string, isFound: boolean): HTMLElement => {
    const name = discoveryName(entry);
    return el(
      'button',
      { class: `lc-almanac-small${isFound ? '' : ' lc-almanac-unfound'}`, attrs: { type: 'button', 'data-entry': entry, 'data-found': String(isFound), title: name, 'aria-label': name }, on: { click: () => choose(entry) } },
      [drawing(entry, 56, 42), el('span', { text: name })],
    );
  };
  const fill = (): void => {
    const e = empire();
    const have = shapes();
    const p = recipePages(e, have);
    const tries = p.next.filter((x) => !p.found.includes(x)).slice(0, 3);
    next.hidden = tries.length === 0;
    next.replaceChildren(
      el('h3', { text: lines.line('almanac.try') }),
      el(
        'div',
        { class: 'lc-recipe-three' },
        tries.map((entry) => {
          const pieces = piecesOf(entry);
          const pay = triesPay(e, entry, have, p.made);
          return el('button', { class: 'lc-recipe-try', attrs: { type: 'button', 'data-entry': entry }, on: { click: () => choose(entry) } }, [
            drawing(entry, 112, 84),
            el('b', { text: discoveryName(entry) }),
            el('span', { class: 'lc-recipe-make', html: drawBlocks(pieces, true) }),
            el(
              'span',
              { class: 'lc-recipe-kinds' },
              kindsOf(pieces).map((k) => el('span', { class: 'lc-recipe-kind', attrs: { 'data-kind': k.kind } }, [el('span', { html: hasIcon(k.kind) ? icon(k.kind) : tile(), attrs: { 'aria-hidden': 'true' } }), el('span', { text: `×${k.n}` })])),
            ),
            el('span', { class: 'lc-almanac-pays' }, [
              el('span', { class: 'lc-recipe-pay', attrs: { 'data-pay': String(pay.blocks) } }, [el('span', { html: blockIcon('lc-recipe-block'), attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('almanac.pay', { n: pay.blocks }) })]),
              ...(pay.gold > 0 ? [el('span', { class: 'lc-recipe-pay', attrs: { 'data-gold': String(pay.gold) } }, [el('span', { html: COIN, attrs: { 'aria-hidden': 'true' } }), el('span', { text: logLines.line('logbook.pay-gold', { gold: goldText(pay.gold) }) })])] : []),
            ]),
          ]);
        }),
      ),
    );
    const not = p.offered.filter((x) => !p.found.includes(x) && !tries.includes(x));
    found.hidden = p.found.length + not.length === 0;
    found.replaceChildren(el('h3', { text: lines.line('almanac.found') }), el('div', { class: 'lc-almanac-grid' }, [...p.found.map((x) => small(x, true)), ...not.map((x) => small(x, false))]));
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
    // (The interface's own Escape listens on the window too, and would move the view.)
    ev.stopImmediatePropagation();
    api.close();
  };
  // A tap on the ground round the sheet closes it, and goes no further (nothing is built by it).
  root.addEventListener('pointerdown', (ev) => {
    ev.stopPropagation();
    if (ev.target === root) api.close();
  });
  root.addEventListener('click', (ev) => ev.stopPropagation());
  button.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  button.addEventListener('click', (ev) => {
    ev.stopPropagation();
    api.toggle();
  });
  window.addEventListener('keydown', onKey, true);

  const api: Almanac = {
    button,
    el: root,
    get isOpen() {
      return isOpen;
    },
    open() {
      if (isOpen) return;
      isOpen = true;
      try {
        fill();
      } catch (error) {
        console.error('lights: the almanac could not be read', error);
      }
      place();
      root.hidden = false;
      button.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      button.classList.remove('lc-almanac-call');
      o.opened?.();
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
      if (!button.hidden) return;
      let due: boolean;
      try {
        due = o.due?.() ?? true;
      } catch {
        due = false;
      }
      if (due) button.hidden = false;
    },
    call(on) {
      if (button.classList.contains('lc-almanac-call') !== on) button.classList.toggle('lc-almanac-call', on);
    },
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      root.remove();
      button.remove();
    },
  };
  return api;
}
