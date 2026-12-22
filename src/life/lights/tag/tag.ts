// The clickable tag (Platform 13): a tag floating over a thing in the world exists only if acting on it does
// something, and it shows how. Owner: Platform.
//
// `actTag` makes it: the sea's paper pill (`.lc-sea-bubble`, ../sea/sea.css) with its picture, its words and, at its
// right end, one `span.lc-act-how`: the E (or Q) key cap where that key does it (the ringed act at a helm, never on touch), else a
// small click mark (a fingertip with two taps). A tag with a picture and no words wears no mark: its hover lift and
// the hand cursor say it (./tag.css). `setHow` changes the how, and dims it (`can = false`: what is lacking, the
// dashed border). `tagWords` sets its picture and words and keeps the mark.
//
// Placing is the caller's (a tag is put in place by its `transform`): nothing here moves it.

//
// (Look 04) Under a finger a tag is a picture: its price beside a coin if it has one, and its words only for a moment
// once it is tapped (`lc-act-told`).

import { COIN_PICTURE } from '../sea/touch/pictures';
import './tag.css';

export type How = 'e' | 'q' | 'click';

/** The click mark: a pointer hand's fingertip with two short taps above it, 10 px, in the ink at 60 %. */
export const CLICK_MARK =
  '<svg class="lc-act-click" viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">' +
  '<path d="M3.9 9.6V5.4a1.05 1.05 0 0 1 2.1 0v4.2"/>' +
  '<path d="M2.7 3.3 1.7 2.3M7.2 3.3l1-1"/>' +
  '</svg>';

const howOf = new WeakMap<HTMLElement, { el: HTMLSpanElement; k: string }>();

/** A finger is a click: on a screen with no hover the E key cap is never shown. */
const noHover = (): boolean => typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;

/** (Look 04) A finger's screen: tags are pictures there. */
const finger = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** (Look 04) How long a tapped tag says its words (ms). */
export const TOLD_MS = 1900;
const told = new WeakMap<HTMLElement, number>();
const tell = (b: HTMLElement): void => {
  if (!b.classList.contains('lc-act-picture')) return;
  b.classList.add('lc-act-told');
  window.clearTimeout(told.get(b));
  told.set(b, window.setTimeout(() => b.classList.remove('lc-act-told'), TOLD_MS));
};
/** (Look 04) The first sum in a tag's words ("Mend 150 · 40 short": 150), or ''. */
export const sumIn = (words: string): string => /\d+(?:[.,\u00a0\u202f ]\d{3})*/.exec(words)?.[0] ?? '';

/** A clickable tag in the world: E, Enter (it is a button) or a click does `act`. Hidden until placed. */
export function actTag(o: { ui: string; words?: string; picture?: string; how: How; act: () => void }): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'lc-sea-bubble lc-act-tag';
  b.dataset.ui = o.ui;
  b.hidden = true;
  // (A press on a tag is the tag's: never the town's tap or the view's drag under it.)
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    o.act();
    tell(b);
  });
  const how = document.createElement('span');
  how.className = 'lc-act-how';
  howOf.set(b, { el: how, k: '' });
  setHow(b, o.how);
  tagWords(b, o.picture ?? '', o.words ?? '');
  return b;
}

/**
 * Its picture (an SVG's markup, or '') and its words (or ''), the how kept at its right end. A tag with no
 * words wears no how (a wordless picture tag).
 */
export function tagWords(b: HTMLElement, picture: string, words: string): void {
  const sum = sumIn(words);
  // (Look 04) A tag with neither a picture nor a sum keeps its words under a finger too.
  const pictured = !!words && finger() && (picture.includes('<svg') || sum !== '');
  b.classList.toggle('lc-act-picture', pictured);
  b.innerHTML = picture;
  if (pictured) {
    b.setAttribute('aria-label', words);
    if (sum) b.insertAdjacentHTML('beforeend', `<span class="lc-act-sum">${COIN_PICTURE}<b>${sum}</b></span>`);
    b.insertAdjacentHTML('beforeend', '<b class="lc-act-words"></b>');
    b.lastElementChild!.textContent = words;
  } else if (words) {
    const s = document.createElement('b');
    s.textContent = words;
    b.appendChild(s);
    const how = howOf.get(b);
    if (how) b.appendChild(how.el);
  }
  b.classList.toggle('lc-act-wordless', !words);
}

/** How the tag is done (the E key cap, or the click mark) and whether it can be now (`can = false`: dimmed, dashed). */
export function setHow(b: HTMLElement, how: How, can = true): void {
  const h = howOf.get(b);
  if (!h) return;
  const shown: How = how !== 'click' && noHover() ? 'click' : how;
  const k = `${shown}|${can ? 1 : 0}`;
  b.classList.toggle('lc-sea-lacking', !can);
  if (h.k === k) return;
  h.k = k;
  b.dataset.how = shown;
  if (shown !== 'click') {
    h.el.innerHTML = `<kbd>${shown.toUpperCase()}</kbd>`;
    h.el.removeAttribute('aria-hidden');
  } else {
    h.el.innerHTML = CLICK_MARK;
    h.el.setAttribute('aria-hidden', 'true');
  }
  h.el.classList.toggle('lc-act-dim', !can);
}

/** A tag that cannot be done shakes (the sea's own shake, ../sea/sea.css `lc-sea-no`). */
export function shakeTag(b: HTMLElement): void {
  b.classList.remove('lc-sea-no');
  void b.offsetWidth;
  b.classList.add('lc-sea-no');
}
