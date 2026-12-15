// The Empire's almanac (Home 05, 05c). Owner: Home. Free build's almanac (src/ui/guide.ts) is not this and is
// not touched: in an Empire its button is put away (almanac.css) and this one stands in its place.
//
// One sheet of paper beside the town: on the side of the screen away from the fire, never wider than 40% of
// the screen, the town alive behind it. Esc, its button or a tap anywhere outside it closes it; the view does
// not move.
//
//   To try next  three from the rules (`suggestions()`; before them the first shape not yet found). Each is a
//                drawing of the finished building as the game draws it (the picture Free build's almanac
//                shows; the two first shapes have theirs in public/guide/first/), its name, under it how to
//                make it (its Blocks where they go, each kind in the game's own colours, and the tray's own
//                picture of each kind with how many) and the Blocks it brings, as a number.
//   Found        everything found, small and in colour; what is offered and not yet found as a pencil
//                outline of the same drawing. A building whose idea has not come is not shown.
//
// A tap on a drawing pencils that building's plot on the ground where it fits (the town's pencil,
// src/life/lights/shore/pencil.system.ts) and closes the sheet. The button appears with the first
// Discovery. This is where the three suggestions of the old card The town asks now live.

import { prizeNow, recipeOf } from '@/empire/lights/home/discover';
import { discoveryPays } from '@/empire/lights/home/rules';
import { BEFORE_GOLD, PENCIL as PLOT } from '@/empire/lights/home/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { COLLECTION } from '@/guide/collection';
import firstShape, { PAY, SHAPE_ENTRY, shapeOfEntry, type Shape } from '@/life/lights/home/first-shape/first-shape.rules';
import storytellerLines from '@/life/lights/home/visits/storyteller/storyteller.lines';
import storyteller from '@/life/lights/home/visits/storyteller/storyteller.rules';
import { nameToldWith } from '@/life/lights/home/visits/storyteller/storyteller.show';
import { recipePieces, type RecipePiece } from '@/life/lights/shore/pencil';
import { PALETTE, RAMPS } from '@/style/palette';
import { el, iconButton } from '../dom';
import { pictureUrl } from '../guide';
import { hasIcon, icon } from '../icons';
import type { Empire } from './api';
import lines from './almanac.lines';
import { blockIcon } from './block-icon';
import { discoveryName } from './names';
import './almanac.css';

export interface Almanac {
  /** The button (hidden until the first Discovery) and the sheet with the ground it closes on. */
  readonly button: HTMLElement;
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  /** (Home 06b) Opens it at one entry (a wish's answer): that drawing is ringed once. An entry not on the sheet: opened plainly. */
  openAt(entry: string): void;
  /** True if it was open. */
  close(): boolean;
  toggle(): void;
  /** A few times a second: the button comes with the first Discovery. */
  refresh(): void;
  dispose(): void;
}

type AlmanacEmpire = Pick<Empire, 'suggestions' | 'knows' | 'teach' | 'snapshot'>;

/** The first shapes' own recipes: two House Blocks. */
const SHAPES: Readonly<Record<Shape, readonly RecipePiece[]>> = {
  beside: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 1, y: 0, z: 0, kind: 'house', flat: false }],
  top: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 0, y: 1, z: 0, kind: 'house', flat: false }],
};

// Each kind of Block in the game's own colours (src/style/palette.ts, as the tray's pictures use them): its
// walls and its top, so a House reads as a House (plaster under a red roof), a Tower as a Tower (stone under
// blue), a Dock as timber; what lies flat is its ground's colour.
const STONE = PALETTE.stone, WOOD = PALETTE.wood;
const BLOCK: Readonly<Record<string, readonly [wall: string, top: string]>> = {
  house: [RAMPS.wall[0]!, RAMPS.roof[0]!],
  auto: [RAMPS.wall[0]!, RAMPS.roof[0]!],
  tower: [STONE, RAMPS.roof[1]!],
  arch: [STONE, RAMPS.stone[4]!],
  wall: [STONE, RAMPS.stone[4]!],
  pillar: [PALETTE.marble, PALETTE.marble],
  marble: [PALETTE.marble, PALETTE.marble],
  stairs: [RAMPS.stone[1]!, STONE],
  dock: [RAMPS.wood[3]!, WOOD],
  fence: [RAMPS.wood[3]!, WOOD],
};
const FLAT: Readonly<Record<string, string>> = { garden: PALETTE.garden, field: PALETTE.yellow, path: PALETTE.path, plaza: PALETTE.plaza, floor: PALETTE.grass };
const shade = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number): number => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
};

/**
 * A recipe drawn as its Blocks where they go: each a small box in pencil and its kind's colours (BLOCK), seen
 * from the corner, numbered on its top in the order it is set down (`numbers`); a piece that lies flat is a
 * tile of its ground's colour.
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
  pieces.forEach((p, i) => void (!p.flat && !p.side && p.kind !== 'tree' && nth.set(i, ++n)));
  const numbered = numbers && n <= 9;
  for (const { p, i } of order) {
    if (p.side) {
      // A fence or wall: a low board along that side of its square, in its own colour.
      const [ax, az, bx, bz] = p.side === 'E' ? [p.x + 1, p.z, p.x + 1, p.z + 1] : [p.x, p.z + 1, p.x + 1, p.z + 1];
      const c = (BLOCK[p.kind] ?? BLOCK.fence!)[0];
      out.push(`<polygon data-kind="${p.kind}" points="${pts([px(ax, p.y + 1, az), px(bx, p.y + 1, bz), px(bx, p.y + 1.5, bz), px(ax, p.y + 1.5, az)])}" fill="${c}"/>`);
      continue;
    }
    if (p.flat) {
      const c = FLAT[p.kind] ?? FLAT.floor!;
      out.push(`<polygon data-kind="${p.kind}" points="${pts([px(p.x, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x, p.y + 1, p.z + 1)])}" fill="${c}"/>`);
      continue;
    }
    if (p.kind === 'tree') {
      // A tree is a tree: a round crown on its trunk.
      const [bx, by] = px(p.x + 0.5, p.y, p.z + 0.5);
      pts([[bx - 12, by - 30], [bx + 12, by + 1]]);
      out.push(`<path data-kind="tree" d="M${bx.toFixed(1)} ${by.toFixed(1)} v-10" fill="none" stroke="${PALETTE.trunk}" stroke-width="3.4" stroke-linecap="round"/><circle data-kind="tree" cx="${bx.toFixed(1)}" cy="${(by - 18).toFixed(1)}" r="11" fill="${PALETTE.leafDark}" stroke="#5b5550" stroke-width="1.6"/>`);
      continue;
    }
    const [c, lid] = BLOCK[p.kind] ?? BLOCK.house!;
    const top = pts([px(p.x, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x, p.y + 1, p.z + 1)]);
    const left = pts([px(p.x, p.y + 1, p.z + 1), px(p.x + 1, p.y + 1, p.z + 1), px(p.x + 1, p.y, p.z + 1), px(p.x, p.y, p.z + 1)]);
    const right = pts([px(p.x + 1, p.y + 1, p.z), px(p.x + 1, p.y + 1, p.z + 1), px(p.x + 1, p.y, p.z + 1), px(p.x + 1, p.y, p.z)]);
    out.push(`<polygon points="${left}" fill="${c}"/><polygon points="${right}" fill="${shade(c, 0.86)}"/><polygon data-kind="${p.kind}" points="${top}" fill="${lid}"/>`);
    if (numbered) {
      const [tx, ty] = px(p.x + 0.5, p.y + 1, p.z + 0.5);
      out.push(`<text x="${tx.toFixed(1)}" y="${(ty + 3.6).toFixed(1)}" text-anchor="middle" class="lc-almanac-n">${nth.get(i)}</text>`);
    }
  }
  const pad = 3;
  return `<svg class="lc-almanac-draw" viewBox="${(x0 - pad).toFixed(1)} ${(y0 - pad).toFixed(1)} ${(x1 - x0 + pad * 2).toFixed(1)} ${(y1 - y0 + pad * 2).toFixed(1)}" aria-hidden="true">${out.join('')}</svg>`;
}

/** A kind the tray has no picture of: a tile of its ground's colour. */
const tile = (kind: string): string => `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 14 L42 24 L24 34 L6 24 Z" fill="${FLAT[kind] ?? BLOCK[kind]?.[0] ?? FLAT.floor!}" stroke="${PALETTE.ink}" stroke-width="2" stroke-linejoin="round"/></svg>`;

const piecesOf = (entry: string): readonly RecipePiece[] => {
  const shape = shapeOfEntry(entry);
  return shape ? SHAPES[shape] : recipePieces(entry);
};

/** How many of each kind a recipe takes, in the order they are first set down. */
export function kindsOf(pieces: readonly RecipePiece[]): { kind: string; n: number }[] {
  const out: { kind: string; n: number }[] = [];
  for (const p of pieces) {
    const k = p.kind === 'auto' ? 'house' : p.kind;
    const have = out.find((x) => x.kind === k);
    if (have) have.n++;
    else out.push({ kind: k, n: 1 });
  }
  return out;
}

/** The finished building's picture: the game's own drawing of it (the first shapes' are in their own folder). */
export function drawingUrl(entry: string): string {
  const shape = shapeOfEntry(entry);
  return shape ? `${import.meta.env.BASE_URL}guide/first/${shape}.webp` : pictureUrl(entry);
}

/**
 * The Blocks a Discovery brings when it is built as drawn (the rules' own sums: the first shapes' PAY; any
 * other, half its recipe's Blocks, 2 to 12, and before gold is known the first few 2 to 4). Built inside its
 * pencilled plot it brings half as much again; that is told when it comes, not promised here.
 */
export function paysOf(e: AlmanacEmpire, entry: string, shapes: readonly Shape[] | null, made: number): number {
  if (shapeOfEntry(entry)) return (shapes?.length ?? 0) === 0 ? PAY.first : PAY.next;
  const found = COLLECTION.find((x) => x.id === entry);
  if (!found) return BEFORE_GOLD.prizeMin;
  const cost = recipeOf(found).blocks;
  return (discoveryPays(e, cost) ?? prizeNow(cost, { knowsGold: e.knows('gold'), sold: false, made })).blocks;
}

/** What `n` Blocks become when the building is made inside its pencilled plot: the rules' own half as much again, rounded up (`PENCIL.bonus`). */
export function plotPays(n: number): number {
  return Math.ceil(n * PLOT.bonus);
}

/**
 * The Blocks a pencilled plot's building brings (Home 05d: the plot's chip says it): what the sheet says of it
 * (`paysOf`), made in the plot. Null when the rules cannot be asked.
 */
export function plotPaysOf(e: Empire, entry: string): number | null {
  try {
    const shapes = contentOf(e, firstShape)?.found() ?? null;
    return plotPays(paysOf(e, entry, shapes, almanacPages(e, shapes).made));
  } catch {
    return null;
  }
}

/** What the Empire's almanac shows now: three to try next, everything found, and what is offered (pure but for the rules it reads). */
export function almanacPages(e: AlmanacEmpire, shapes: readonly Shape[] | null, ribbons: readonly string[] = []): { next: string[]; found: string[]; offered: string[]; made: number } {
  const firsts = shapes ? (['beside', 'top'] as const).filter((x) => !shapes.includes(x)).map((x) => SHAPE_ENTRY[x]) : [];
  let offered: string[] = firsts;
  let made: string[];
  try {
    offered = [...firsts, ...e.suggestions().map((x) => x.entry)];
    const snap = e.snapshot() as { discovered?: unknown };
    made = Array.isArray(snap.discovered) ? snap.discovered.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    made = [];
  }
  // (Home 08c2) What the storyteller told of and is not found yet leads the page to try next, ribboned.
  const told = ribbons.filter((x) => !made.includes(x));
  offered = [...told, ...offered.filter((x) => !told.includes(x))];
  return { next: offered.slice(0, 3), found: [...(shapes ?? []).map((x) => SHAPE_ENTRY[x]), ...made], offered, made: made.length };
}

/** The side of the screen the sheet takes: away from the fire, so the fire stays in sight (right when it is not known). */
export function sideFor(fireX: number | null, width: number): 'left' | 'right' {
  return fireX !== null && Number.isFinite(fireX) && fireX > width / 2 ? 'left' : 'right';
}

// A drawing not found yet is the same drawing in pencil alone: its dark lines kept, in pencil's colour, the
// paint and the grass let go (never a grey smudge of the picture).
const PENCIL = `<svg class="lc-almanac-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="lc-almanac-pencil" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.33  0 0 0 0 0.30  0 0 0 0 0.28  -1.8 -3.54 -0.66 0 4.3" result="ink"/><feComposite in="ink" in2="SourceAlpha" operator="in"/></filter></svg>`;

// (Home 08c2) The storyteller's ribbon: a short band of red cloth with two tails, pinned at a drawing's corner.
const RIBBON = `<svg viewBox="0 0 12 17" width="12" height="17" aria-hidden="true" focusable="false"><path d="M1 0.5h10v15.5l-5-4.2-5 4.2z" fill="${PALETTE.red}" stroke="${PALETTE.redDark}" stroke-width="1" stroke-linejoin="round"/><path d="M1.5 3h9" stroke="#fffaf0" stroke-width="0.9" opacity="0.7"/></svg>`;

/** (Home 06b2) The sheet's heading: the town's name once the Flag is up (the Flag is known, or the story is past it); before, none. */
export function townHeading(o: { flag: boolean; chapter: number; name(): string }): string | null {
  return o.flag || o.chapter >= 3 ? o.name() : null;
}

export interface AlmanacOptions {
  /** Pencils the entry's plot on the ground by her town. */
  pencil?(entry: string): boolean;
  /** Where the fire is on the screen now (px from the interface's left), or null. */
  fire?(): readonly [number, number] | null;
  /** (Home 06b2) The town's name once the Flag is up: the sheet's heading. Null before the Flag: no heading, as it was. */
  town?(): string | null;
}

export function createAlmanac(empire: () => Empire, o: AlmanacOptions = {}): Almanac {
  // (Home 08c2) The storyteller's tag names what he told of in the almanac's own names (life never reads src/ui).
  nameToldWith(discoveryName);
  // (Free build's almanac button, the same picture: one look per thing.)
  const button = iconButton('guide', lines.line('almanac.open'), { class: 'lc-round lc-almanac-open', attrs: { hidden: '', 'data-ui': 'almanac-open', 'aria-expanded': 'false' } });
  // (Home 06b2) From the Flag on the sheet is headed with the town's name (a proper name, the same in every language).
  const town = el('h2', { class: 'lc-almanac-town', attrs: { 'data-ui': 'almanac-town', hidden: '' } });
  const next = el('div', { class: 'lc-almanac-page', attrs: { 'data-ui': 'almanac-next' } });
  const found = el('div', { class: 'lc-almanac-page lc-almanac-found', attrs: { 'data-ui': 'almanac-found' } });
  const sheet = el('div', { class: 'lc-card lc-almanac-sheet', attrs: { role: 'dialog', 'aria-label': lines.line('almanac.open'), 'data-ui': 'almanac' } }, [town, next, found]);
  const root = el('div', { class: 'lc-almanac', attrs: { hidden: '', 'data-ui': 'almanac-ground', 'data-side': 'right' } }, [el('span', { html: PENCIL }), sheet]);
  let isOpen = false;
  const shapes = (): readonly Shape[] | null => {
    try {
      return contentOf(empire(), firstShape)?.found() ?? null;
    } catch {
      return null;
    }
  };
  const ribbons = (): readonly string[] => {
    try {
      return contentOf(empire(), storyteller)?.ribbons() ?? [];
    } catch {
      return [];
    }
  };
  /** (Home 08c2) A small ribbon pinned to the corner of a drawing the storyteller told of. */
  const ribbon = (): HTMLElement =>
    el('span', { class: 'lc-almanac-ribbon', html: RIBBON, attrs: { 'data-ui': 'almanac-ribbon', title: storytellerLines.line('storyteller.ribbon'), role: 'img', 'aria-label': storytellerLines.line('storyteller.ribbon') } });
  const choose = (entry: string): void => {
    api.close();
    if (!shapeOfEntry(entry)) o.pencil?.(entry);
  };
  const drawing = (entry: string, w: number, h: number): HTMLElement =>
    el('img', { class: 'lc-almanac-drawing', attrs: { src: drawingUrl(entry), alt: '', width: String(w), height: String(h), decoding: 'async', draggable: 'false' } });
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
    const told = ribbons();
    const p = almanacPages(e, have, told);
    const name = o.town?.() ?? null;
    town.hidden = !name;
    town.textContent = name ?? '';
    next.replaceChildren(
      el('h3', { text: lines.line('almanac.try') }),
      el(
        'div',
        { class: 'lc-almanac-three' },
        p.next.map((entry) => {
          const pieces = piecesOf(entry);
          const n = paysOf(e, entry, have, p.made);
          const ribboned = told.includes(entry);
          return el('button', { class: 'lc-almanac-try', attrs: { type: 'button', 'data-entry': entry, ...(ribboned ? { 'data-ribbon': '' } : {}) }, on: { click: () => choose(entry) } }, [
            ...(ribboned ? [ribbon()] : []),
            drawing(entry, 112, 84),
            el('b', { text: discoveryName(entry) }),
            el('span', { class: 'lc-almanac-make', html: drawBlocks(pieces, true) }),
            el(
              'span',
              { class: 'lc-almanac-kinds' },
              kindsOf(pieces).map((k) => el('span', { class: 'lc-almanac-kind', attrs: { 'data-kind': k.kind } }, [el('span', { html: hasIcon(k.kind) ? icon(k.kind) : tile(k.kind), attrs: { 'aria-hidden': 'true' } }), el('span', { text: `×${k.n}` })])),
            ),
            el('span', { class: 'lc-almanac-pay', attrs: { 'data-pay': String(n) } }, [el('span', { html: blockIcon('lc-almanac-block'), attrs: { 'aria-hidden': 'true' } }), el('span', { text: lines.line('almanac.pay', { n }) })]),
          ]);
        }),
      ),
    );
    const not = p.offered.filter((x) => !p.found.includes(x));
    found.replaceChildren(el('h3', { text: lines.line('almanac.found') }), el('div', { class: 'lc-almanac-grid' }, [...p.found.map((x) => small(x, true)), ...not.map((x) => small(x, false))]));
  };
  /** Beside the town: the sheet takes the side of the screen the fire is not on. */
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
  // A tap on the ground round the sheet closes it, and goes no further (nothing is built by it).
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
      place();
      root.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      empire().teach('almanac');
    },
    openAt(entry) {
      api.close();
      api.open();
      const at = entry ? sheet.querySelector<HTMLElement>(`[data-entry="${entry.replace(/[^a-z0-9-]/gi, '')}"]`) : null;
      if (!at) return;
      at.classList.add('lc-almanac-asked');
      at.scrollIntoView({ block: 'nearest' });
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
