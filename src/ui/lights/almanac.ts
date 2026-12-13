// The Empire's almanac (Home 05). Owner: Home. Free build's almanac (src/ui/guide.ts) is not this and is
// not touched: in an Empire its button is put away (almanac.css) and this one stands in its place.
//
// A paper spread over the middle of the town, at most 60% of the screen wide, the town seen round it. A tap
// outside it or Esc closes it; the view does not move.
//
//   left page    three to try next, from the rules (`suggestions()`; before them the first shape not yet
//                found): each drawn large as its Blocks, numbered in the order they are set down, its name,
//                and under it what it gives as a picture and a word
//   right page   everything found, small and in colour; what is offered and not yet found, in grey pencil.
//                A building whose idea has not come is not shown.
//
// A tap on a drawing pencils that building's plot on the ground where it fits (the town's pencil,
// src/life/lights/shore/pencil.system.ts) and closes the spread. The button appears with the first
// Discovery. This is where the three suggestions of the old card The town asks now live.

import { contentOf } from '@/empire/lights/shared/content';
import firstShape, { SHAPE_ENTRY, shapeOfEntry, type Shape } from '@/life/lights/home/first-shape/first-shape.rules';
import { recipePieces, type RecipePiece } from '@/life/lights/shore/pencil';
import { el, iconButton } from '../dom';
import { pictureUrl } from '../guide';
import type { Empire, Good } from './api';
import lines from './almanac.lines';
import { goodPicture } from './goods';
import { discoveryName } from './names';
import { goodName } from './words';
import './almanac.css';

export interface Almanac {
  /** The button (hidden until the first Discovery) and the spread with the ground it closes on. */
  readonly button: HTMLElement;
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  /** True if it was open. */
  close(): boolean;
  toggle(): void;
  /** A few times a second: the button comes with the first Discovery. */
  refresh(): void;
  dispose(): void;
}

type AlmanacEmpire = Pick<Empire, 'suggestions' | 'knows' | 'teach' | 'snapshot'>;

/** What a building gives, where it is more than its prize of Blocks. */
const GIVES: Readonly<Record<string, Good | 'sell'>> = {
  orchard: 'apples',
  pier: 'fish',
  'wheat-field': 'grain',
  windmill: 'flour',
  bakery: 'loaves',
  paddock: 'wool',
  'herb-garden': 'herbs',
  hives: 'honey',
  'market-stall': 'sell',
  stall: 'sell',
  market: 'sell',
  shop: 'sell',
};
const SELL = `<svg class="lc-good" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10l2-5h12l2 5z" fill="#d9663f" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 10v10M18 10v10M4 15h16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;

/** The first shapes' own recipes: two House Blocks. */
const SHAPES: Readonly<Record<Shape, readonly RecipePiece[]>> = {
  beside: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 1, y: 0, z: 0, kind: 'house', flat: false }],
  top: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 0, y: 1, z: 0, kind: 'house', flat: false }],
};

const WALL: Readonly<Record<string, string>> = { house: '#f3dfbf', tower: '#d9d3ca', marble: '#f2efe8', pillar: '#ece8df', arch: '#e3d6c0', dock: '#c9ad84', stairs: '#d8cdb9', fence: '#bd9c70', wall: '#c2bcb1', auto: '#f3dfbf' };
const FLAT: Readonly<Record<string, string>> = { garden: '#b9d48a', field: '#e3cf7a', path: '#dccba8', plaza: '#d9d2c5', floor: '#cfe0a6' };
const shade = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number): number => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
};

/**
 * A recipe drawn as its Blocks: each a small box in pencil and flat colour, seen from the corner, numbered on
 * its top in the order it is set down (`numbers`); a piece that lies flat is a tile on the ground.
 */
export function drawBlocks(pieces: readonly RecipePiece[], numbers: boolean): string {
  if (pieces.length === 0) return '';
  const A = 16, H = 13;
  const px = (x: number, y: number, z: number): [number, number] => [(x - z) * A, (x + z) * A * 0.5 - y * H];
  const order = pieces.map((p, i) => ({ p, i })).sort((a, b) => Number(b.p.flat) - Number(a.p.flat) || a.p.x + a.p.z - (b.p.x + b.p.z) || a.p.y - b.p.y);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const out: string[] = [];
  const pts = (list: [number, number][]): string => {
    for (const [x, y] of list) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    return list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  };
  // (Numbers only where they help: a recipe of a few Blocks. Counted over the Blocks, not the tiles.)
  const nth = new Map<number, number>();
  let n = 0;
  pieces.forEach((p, i) => void (!p.flat && nth.set(i, ++n)));
  const numbered = numbers && n <= 9;
  for (const { p, i } of order) {
    if (p.flat) {
      const c = FLAT[p.kind] ?? FLAT.floor!;
      out.push(`<polygon points="${pts([px(p.x, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x, p.y + 1, p.z + 1)])}" fill="${c}"/>`);
      continue;
    }
    const c = WALL[p.kind] ?? '#e9dfcd';
    const top = pts([px(p.x, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x, p.y + 1, p.z + 1)]);
    const left = pts([px(p.x, p.y + 1, p.z + 1), px(p.x + 1, p.y + 1, p.z + 1), px(p.x + 1, p.y, p.z + 1), px(p.x, p.y, p.z + 1)]);
    const right = pts([px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x + 1, p.y, p.z + 1), px(p.x + 1, p.y, p.z)]);
    out.push(`<polygon points="${left}" fill="${shade(c, 0.86)}"/><polygon points="${right}" fill="${shade(c, 0.72)}"/><polygon points="${top}" fill="${c}"/>`);
    if (numbered) {
      const [tx, ty] = px(p.x + 0.5, p.y + 1, p.z + 0.5);
      out.push(`<text x="${tx.toFixed(1)}" y="${(ty + 3.6).toFixed(1)}" text-anchor="middle" class="lc-almanac-n">${nth.get(i)}</text>`);
    }
  }
  const pad = 3;
  return `<svg class="lc-almanac-draw" viewBox="${(x0 - pad).toFixed(1)} ${(y0 - pad).toFixed(1)} ${(x1 - x0 + pad * 2).toFixed(1)} ${(y1 - y0 + pad * 2).toFixed(1)}" aria-hidden="true">${out.join('')}</svg>`;
}

const piecesOf = (entry: string): readonly RecipePiece[] => {
  const shape = shapeOfEntry(entry);
  return shape ? SHAPES[shape] : recipePieces(entry);
};

/** What the Empire's almanac shows now: three to try next, everything found, and what is offered (pure but for the rules it reads). */
export function almanacPages(e: AlmanacEmpire, shapes: readonly Shape[] | null): { next: string[]; found: string[]; offered: string[] } {
  const firsts = shapes ? (['beside', 'top'] as const).filter((x) => !shapes.includes(x)).map((x) => SHAPE_ENTRY[x]) : [];
  const offered = [...firsts, ...e.suggestions().map((x) => x.entry)];
  let made: string[];
  try {
    const snap = e.snapshot() as { discovered?: unknown };
    made = Array.isArray(snap.discovered) ? snap.discovered.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    made = [];
  }
  return { next: offered.slice(0, 3), found: [...(shapes ?? []).map((x) => SHAPE_ENTRY[x]), ...made], offered };
}

export function createAlmanac(empire: () => Empire, o: { pencil?(entry: string): boolean } = {}): Almanac {
  // (Free build's almanac button, the same picture: one look per thing.)
  const button = iconButton('guide', lines.line('almanac.open'), { class: 'lc-round lc-almanac-open', attrs: { hidden: '', 'data-ui': 'almanac-open', 'aria-expanded': 'false' } });
  const left = el('div', { class: 'lc-almanac-page lc-almanac-left', attrs: { 'data-ui': 'almanac-next' } });
  const right = el('div', { class: 'lc-almanac-page lc-almanac-right', attrs: { 'data-ui': 'almanac-found' } });
  const spread = el('div', { class: 'lc-card lc-almanac-spread', attrs: { role: 'dialog', 'aria-label': lines.line('almanac.open'), 'data-ui': 'almanac' } }, [left, right]);
  const root = el('div', { class: 'lc-almanac', attrs: { hidden: '', 'data-ui': 'almanac-ground' } }, [spread]);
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
  const gives = (entry: string): HTMLElement => {
    const g = GIVES[entry];
    const [pic, word] = g === 'sell' ? [SELL, lines.line('almanac.sell')] : g ? [goodPicture(g), goodName(g)] : [goodPicture('blocks'), lines.line('almanac.blocks')];
    return el('span', { class: 'lc-almanac-gives' }, [el('span', { html: pic, attrs: { 'aria-hidden': 'true' } }), el('span', { text: word })]);
  };
  const small = (entry: string, found: boolean): HTMLElement => {
    const name = discoveryName(entry);
    const pic = shapeOfEntry(entry)
      ? el('span', { class: 'lc-almanac-pic', html: drawBlocks(piecesOf(entry), false) })
      : el('img', { class: 'lc-almanac-pic', attrs: { src: pictureUrl(entry), alt: '', width: '44', height: '33', loading: 'lazy', decoding: 'async', draggable: 'false' } });
    return el(
      'button',
      { class: `lc-almanac-small${found ? '' : ' lc-almanac-grey'}`, attrs: { type: 'button', 'data-entry': entry, 'data-found': String(found), title: name, 'aria-label': name }, on: { click: () => choose(entry) } },
      [pic, el('span', { text: name })],
    );
  };
  const fill = (): void => {
    const p = almanacPages(empire(), shapes());
    left.replaceChildren(
      el('h3', { text: lines.line('almanac.try') }),
      ...p.next.map((entry) =>
        el('button', { class: 'lc-almanac-try', attrs: { type: 'button', 'data-entry': entry }, on: { click: () => choose(entry) } }, [
          el('span', { class: 'lc-almanac-big', html: drawBlocks(piecesOf(entry), true) }),
          el('span', { class: 'lc-almanac-words' }, [el('b', { text: discoveryName(entry) }), gives(entry)]),
        ]),
      ),
    );
    const grey = p.offered.filter((x) => !p.found.includes(x));
    right.replaceChildren(el('h3', { text: lines.line('almanac.found') }), el('div', { class: 'lc-almanac-grid' }, [...p.found.map((x) => small(x, true)), ...grey.map((x) => small(x, false))]));
  };
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape' || !isOpen) return;
    ev.stopPropagation();
    api.close();
  };
  // A tap on the ground round the spread closes it, and goes no further (nothing is built by it).
  root.addEventListener('pointerdown', (ev) => {
    ev.stopPropagation();
    if (ev.target === root) api.close();
  });
  root.addEventListener('click', (ev) => ev.stopPropagation());
  button.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  button.addEventListener('click', () => api.toggle());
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
      fill();
      root.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      empire().teach('almanac');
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
      const e = empire();
      if ((shapes()?.length ?? 0) > 0 || e.knows('shape') || e.knows('almanac')) button.hidden = false;
    },
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      root.remove();
      button.remove();
    },
  };
  return api;
}
