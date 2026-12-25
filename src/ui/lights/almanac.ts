// The Empire's almanac, back (Slice 04b; Home 05's, cut in Slice 03b). Owner: Slice. Derek, 2026-12-15: "I don't
// know why you also got rid of the almanac. That should also be on the right side."
//
// Its button is Free build's almanac button (the same picture, the same round size: one look per thing), on the
// right under the count, above the Missions. It shows from the step that asks for it (or once anything is found),
// and pulses while the guide asks her to look (`call`). The sheet is the logbook's paper (recipes.css), on the
// right in the same column, under the Missions (Slice 04d).
//
// (Slice 04c) Derek, 2026-12-15: "The Almanac should stay open when you click on it … you want to use it as a
// reference when you're building. Just keep it open until clicked again." Only its button or Esc closes it (and a
// card that must take its place: a town's). The ground round the sheet lets every click through, so the town is
// built, tapped and turned with it open; the sheet follows what is found while it is open.
//
//   To try next  three combinations not yet found (`recipePages`), each drawn as the game draws the finished
//                building, its name, how to make it (its Blocks where they go, the tray's picture of each kind
//                with how many), what it makes from then on (Home 18: "0.24 a second"), and what finding it pays: Blocks, and gold once the town knows gold.
//   Beyond your harbour  (Home 18) a settlement's charter, trade routes, great works: a picture each, a line or two.
//   Seen at sea  (Slice 06) the great firsts' films, to see again.
//   Found        everything found, small and in colour; what is offered and not yet found in pencil.
//
// A tap on a drawing pencils that building's plot on the ground where it fits (the sheet stays open). A Discovery
// is told with Free build's unlock moment (../unlock.ts), its stars landing on this button.

import { recipeOf } from '@/empire/lights/home/discover';
import { discoveryPays } from '@/empire/lights/home/rules';
import { RATE } from '@/empire/lights/home/tuning';
import { isWork } from '@/empire/lights/home/works';
import type { ProducerKind } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { COLLECTION } from '@/guide/collection';
import firstShape, { shapeOfEntry, type Shape } from '@/life/lights/home/first-shape/first-shape.rules';
import filmLines from '@/life/lights/films/films.lines';
import { recipePieces, type RecipePiece } from '@/life/lights/shore/pencil';
import { PALETTE } from '@/style/palette';
import { el, iconButton } from '../dom';
import { hasIcon, icon } from '../icons';
import type { Empire } from './api';
import lines from './almanac.lines';
import { giftTiles } from './gifts';
import { blockIcon } from './block-icon';
import { COIN } from './count';
import logLines from './logbook.lines';
import { discoveryName } from './names';
import { drawBlocks, drawingUrl, kindsOf, paysOf, recipePages } from './recipes';
import { makesHtml, makesText } from './works/works-ui';
import { goldText } from './words';
import { REALM_ID, realmDone, type RealmAct } from './guide/realm-todo';
import { REALM_ICON } from './works/realm-icons';
import realmLines from './works/realm.lines';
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
  /**
   * (Home 17) The view is zoomed out: the button steps back (fades, its place kept so the Missions stay put) until the
   * view comes in again. Derek, 2026-12-18: "The Almanac should get auto-hidden when you zoom out (if opened, the card
   * stays open)." An open sheet is never closed by it, and keeps its button (the way to close it).
   */
  away(on: boolean): void;
  dispose(): void;
}

export interface AlmanacOptions {
  /** Pencils the entry's plot on the ground by her town. */
  pencil?(entry: string): boolean;
  /** Its button is on the screen now (default: always). */
  due?(): boolean;
  /** It was opened (the guide's step that asks for it is done). */
  opened?(): void;
  /** (Slice 04c) The buildings "To try next" shows now, as it is drawn (the block kinds they need come to the bar). */
  tries?(entries: readonly string[]): void;
  /** (Slice 06) The great firsts she has seen at sea, and to see one again. */
  seen?(): readonly { id: string; name: string }[];
  again?(id: string): void;
}

const REALM_ACTS: readonly RealmAct[] = ['charter', 'route', 'great'];
type AlmanacEmpire = Pick<Empire, 'suggestions' | 'knows' | 'teach' | 'snapshot'>;

/** (Home 18) The producer an entry's building is (the bread chain's bakery is found as the mill house); null: it makes nothing. */
export const producerOf = (entry: string): ProducerKind | null => {
  const k = entry === 'mill-house' ? 'bakery' : entry;
  return isWork(k) || (RATE as Readonly<Record<string, number>>)[k]! > 0 ? (k as ProducerKind) : null;
};
/** (Home 18) What one more of it would make in her town, as it stands now; null: nothing, or she does not know gold yet. */
export function makesOf(e: Pick<Empire, 'knows' | 'paysNext'>, entry: string): { gold: number; blocks: number } | null {
  const kind = shapeOfEntry(entry) ? null : producerOf(entry);
  if (!kind || (!isWork(kind) && !e.knows('gold')) || !e.paysNext) return null;
  const m = e.paysNext(kind);
  return m.gold > 0 || m.blocks > 0 ? m : null;
}

/** The first shapes' own recipes: two House Blocks. */
const SHAPES: Readonly<Record<Shape, readonly RecipePiece[]>> = {
  beside: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 1, y: 0, z: 0, kind: 'house', flat: false }],
  top: [{ x: 0, y: 0, z: 0, kind: 'house', flat: false }, { x: 0, y: 1, z: 0, kind: 'house', flat: false }],
};
export const piecesOf = (entry: string): readonly RecipePiece[] => {
  const shape = shapeOfEntry(entry);
  return shape ? SHAPES[shape] : recipePieces(entry);
};

/** (Slice 06) What a film is played by. */
const PLAY = `<svg class="lc-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5 L18.5 12 L8 18.5 Z" fill="#f2c14e" stroke="${PALETTE.ink}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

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

/** The tray's strip at the bottom the sheet stays clear of (recipes.css `.lc-recipe`'s bottom padding), px. */
const TRAY = 132;
/** The least height under the Missions the sheet lies in; less, and it stands beside the column. */
const ROOM = 300;

/** A mouse's press moved this far (px) on the sheet drags it; less is a click on what is under it. */
const DRAG_PX = 5;

/** (Home 31) The sheet follows a mouse's drag, as a finger's does by itself; the click that ends a drag presses nothing. */
export function dragScroll(sheet: HTMLElement): void {
  let at: { y: number; top: number; id: number } | null = null, moved = false;
  sheet.addEventListener('pointerdown', (ev) => {
    moved = false;
    if (ev.pointerType === 'mouse' && ev.button === 0 && sheet.scrollHeight > sheet.clientHeight) at = { y: ev.clientY, top: sheet.scrollTop, id: ev.pointerId };
  });
  sheet.addEventListener('pointermove', (ev) => {
    if (!at || ev.pointerId !== at.id) return;
    if (!moved && Math.abs(ev.clientY - at.y) < DRAG_PX) return;
    if (!moved) {
      moved = true;
      sheet.setPointerCapture(ev.pointerId);
      sheet.classList.add('lc-dragged');
    }
    sheet.scrollTop = at.top - (ev.clientY - at.y);
  });
  for (const end of ['pointerup', 'pointercancel'] as const)
    sheet.addEventListener(end, () => {
      at = null;
      sheet.classList.remove('lc-dragged');
    });
  sheet.addEventListener(
    'click',
    (ev) => {
      if (!moved) return;
      moved = false;
      ev.stopPropagation();
      ev.preventDefault();
    },
    { capture: true },
  );
}

export function createAlmanac(empire: () => Empire, o: AlmanacOptions = {}): Almanac {
  const label = lines.line('almanac.open');
  // (Free build's almanac button, the same picture: one look per thing.)
  const button = iconButton('guide', label, { class: 'lc-round lc-almanac-open', attrs: { hidden: '', 'data-ui': 'almanac-open', 'aria-expanded': 'false' } });
  const next = el('div', { class: 'lc-recipe-page', attrs: { 'data-ui': 'almanac-next' } });
  const realm = el('div', { class: 'lc-recipe-page lc-almanac-realm', attrs: { 'data-ui': 'almanac-realm', hidden: '' } });
  const given = el('div', { class: 'lc-recipe-page lc-almanac-realm', attrs: { 'data-ui': 'almanac-given', hidden: '' } });
  const seen = el('div', { class: 'lc-recipe-page lc-almanac-seen', attrs: { 'data-ui': 'almanac-seen', hidden: '' } });
  const found = el('div', { class: 'lc-recipe-page lc-almanac-found', attrs: { 'data-ui': 'almanac-found' } });
  const sheet = el('div', { class: 'lc-card lc-recipe-sheet lc-almanac-sheet', attrs: { role: 'dialog', 'aria-label': label, 'data-ui': 'almanac' } }, [next, given, realm, found, seen]);
  const root = el('div', { class: 'lc-recipe lc-almanac', attrs: { hidden: '', 'data-ui': 'almanac-ground' } }, [el('span', { html: PENCIL }), sheet]);
  let isOpen = false;

  const shapes = (): readonly Shape[] | null => {
    try {
      return contentOf(empire(), firstShape)?.found() ?? null;
    } catch {
      return null;
    }
  };
  const choose = (entry: string): void => {
    if (!shapeOfEntry(entry)) o.pencil?.(entry);
  };
  /** What the sheet was drawn from (tries and found): drawn again only when it changes. */
  let drawn = '';
  const drawing = (entry: string, w: number, h: number): HTMLElement =>
    el('img', { class: 'lc-recipe-drawing', attrs: { src: drawingUrl(entry), alt: '', width: String(w), height: String(h), decoding: 'async', draggable: 'false' } });
  const small = (entry: string, isFound: boolean): HTMLElement => {
    const name = discoveryName(entry), makes = makesOf(empire(), entry);
    return el(
      'button',
      { class: `lc-almanac-small${isFound ? '' : ' lc-almanac-unfound'}`, attrs: { type: 'button', 'data-entry': entry, 'data-found': String(isFound), title: name, 'aria-label': name }, on: { click: () => choose(entry) } },
      [drawing(entry, 56, 42), el('span', { text: name }), ...(makes ? [el('span', { class: 'lc-almanac-makes', html: makesHtml(makes), attrs: { 'aria-label': makesText(makes) } })] : [])],
    );
  };
  /**
   * (Home 18) What other islands and the sea open up: a charter, a trade route, a great work, from the chapter she sails
   * in. Three pictures; the one tapped has its lines under them (at first the first she has not done).
   */
  let read: RealmAct | null = null, wrote = '';
  const fillRealm = (e: Empire): void => {
    const on = !!e.realm && e.chapter >= 3;
    if (realm.hidden === on) realm.hidden = !on;
    if (!on) return;
    const done = realmDone(e), at = read ?? REALM_ACTS.find((k) => !done.has(`${REALM_ID}${k}`)) ?? 'charter';
    if (wrote === at) return;
    wrote = at;
    realm.replaceChildren(
      el('h3', { text: realmLines.line('realm.almanac') }),
      el('div', { class: 'lc-almanac-three' }, REALM_ACTS.map((k) =>
        el('button', { class: 'lc-almanac-small', attrs: { type: 'button', 'data-realm': k, 'aria-pressed': String(k === at) }, on: { click: () => { read = k; fillRealm(empire()); } } }, [
          el('span', { class: 'lc-almanac-realm-pic', html: REALM_ICON[k] }),
          el('span', { text: realmLines.line(`realm.${k}`) }),
        ]),
      )),
      el('p', { attrs: { 'aria-live': 'polite' }, text: realmLines.line(`realm.${at}-what`) }),
    );
  };
  /** (Fighting 31) What the wonders give, once she sails: those still to win are dark shapes. */
  let gave = '-';
  const fillGifts = (e: Empire): void => {
    const g = giftTiles(e), on = e.chapter >= 3 && g.tiles.length > 0;
    if (given.hidden === on) given.hidden = !on;
    if (!on || g.key === gave) return;
    gave = g.key;
    given.replaceChildren(...g.tiles);
  };
  /** (Slice 06) The films of the great firsts: a name each, tapped to see it again. The sheet is there as she left it after. */
  let shown = '';
  const fillSeen = (): void => {
    const list = o.seen?.() ?? [], key = list.map((f) => f.id + f.name).join('|');
    if (seen.hidden !== (list.length === 0)) seen.hidden = list.length === 0;
    if (key === shown) return;
    shown = key;
    seen.replaceChildren(
      el('h3', { text: filmLines.line('films.almanac') }),
      el('div', { class: 'lc-almanac-films' }, list.map((f) =>
        el('button', { class: 'lc-almanac-small lc-almanac-film', attrs: { type: 'button', 'data-film': f.id }, on: { click: () => o.again?.(f.id) } }, [el('span', { html: PLAY, attrs: { 'aria-hidden': 'true' } }), el('span', { text: f.name })]),
      )),
    );
  };
  const fill = (): void => {
    const e = empire();
    fillRealm(e);
    fillGifts(e);
    fillSeen();
    const have = shapes();
    const p = recipePages(e, have);
    const tries = p.next.filter((x) => !p.found.includes(x)).slice(0, 3);
    const not = p.offered.filter((x) => !p.found.includes(x) && !tries.includes(x));
    const key = `${tries.join(',')}|${p.found.join(',')}|${not.join(',')}|${e.knows('gold')}|${[...tries, ...p.found, ...not].map((x) => makesOf(e, x)).map((m) => (m ? makesText(m) : '')).join()}`;
    o.tries?.(tries);
    if (key === drawn) return;
    drawn = key;
    next.hidden = tries.length === 0;
    next.replaceChildren(
      el('h3', { text: lines.line('almanac.try') }),
      el(
        'div',
        { class: 'lc-recipe-three' },
        tries.map((entry) => {
          const pieces = piecesOf(entry);
          const pay = triesPay(e, entry, have, p.made);
          const makes = makesOf(e, entry);
          return el('button', { class: 'lc-recipe-try', attrs: { type: 'button', 'data-entry': entry }, on: { click: () => choose(entry) } }, [
            drawing(entry, 112, 84),
            el('b', { text: discoveryName(entry) }),
            ...(makes ? [el('span', { class: 'lc-almanac-makes', html: makesHtml(makes) })] : []),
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
    found.hidden = p.found.length + not.length === 0;
    found.replaceChildren(el('h3', { text: lines.line('almanac.found') }), el('div', { class: 'lc-almanac-grid' }, [...p.found.map((x) => small(x, true)), ...not.map((x) => small(x, false))]));
  };
  /**
   * (Slice 04d) Derek, 2026-12-16: "Have the Almanac either above or below the Missions, it's annoying where it is
   * right now." In the column on the right, directly under the Missions (under its button while they are not
   * there), its right edge the column's, so the town's middle stays clear and the Missions stay readable. On a screen
   * too short for it there (less than `ROOM` under the Missions) it lies over them, still at the right under its button:
   * beside the column it stood over the middle of the town (Home 36, Derek: "it blocks the middle").
   */
  const place = (): void => {
    const host = root.parentElement?.getBoundingClientRect();
    const side = button.closest<HTMLElement>('[data-ui="lights-side"]');
    const col = side?.getBoundingClientRect();
    const b = button.getBoundingClientRect();
    if (!host || !side || !col || col.width <= 0 || b.height <= 0) return;
    const missions = side.querySelector<HTMLElement>('[data-ui="missions"]:not([hidden])')?.getBoundingClientRect();
    const above = missions && missions.height > 0 ? missions.bottom : b.bottom;
    const under = above + 8 - host.top;
    const room = host.height - under - TRAY;
    const over = room < ROOM;
    const top = `${Math.round(Math.max(8, over ? b.bottom + 8 - host.top : under))}px`;
    const right = `${Math.round(Math.max(6, host.right - col.right))}px`;
    if (root.dataset.at !== (over ? 'over' : 'under')) root.dataset.at = over ? 'over' : 'under';
    if (root.style.getPropertyValue('--lc-almanac-top') !== top) root.style.setProperty('--lc-almanac-top', top);
    if (root.style.getPropertyValue('--lc-almanac-right') !== right) root.style.setProperty('--lc-almanac-right', right);
  };
  const draw = (): void => {
    try {
      fill();
    } catch (error) {
      console.error('lights: the almanac could not be read', error);
    }
  };
  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape' || !isOpen) return;
    // (The interface's own Escape listens on the window too, and would move the view.)
    ev.stopImmediatePropagation();
    api.close();
  };
  // (Slice 04c) The ground round the sheet takes no clicks (recipes.css): the town is built through it. A click on
  // the sheet itself goes no further.
  sheet.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  sheet.addEventListener('click', (ev) => ev.stopPropagation());
  sheet.addEventListener('wheel', (ev) => ev.stopPropagation(), { passive: true });
  dragScroll(sheet);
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
      drawn = '';
      draw();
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
      // (Slice 04c) Open, it follows what is found and what comes next.
      if (isOpen) {
        draw();
        place();
      }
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
    away(on) {
      const want = on && !isOpen;
      if (button.classList.contains('lc-almanac-away') !== want) button.classList.toggle('lc-almanac-away', want);
    },
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      root.remove();
      button.remove();
    },
  };
  return api;
}
