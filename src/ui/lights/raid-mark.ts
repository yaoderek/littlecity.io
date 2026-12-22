// The raid out of the view (Fighting 26b): from the bell until it ends, a red round marker at the screen's edge, its
// arrow pointing to the raiders; a click (a tap) takes the view to them. The view never goes by itself. In the view, or
// on the map (its own mark there shows the raid), there is none. Kept at a helm: a click there leaves it. Owner: Fighting.

import { el } from '../dom';
import { edgeAt, type Room } from './phone/away';
import lines from './phone/phone.lines';
import './raid-mark.css';

const ARROW = '<svg viewBox="-12 -12 24 24" aria-hidden="true" focusable="false"><path d="M -8 -8 L 11 0 L -8 8 L -4 0 Z"/></svg>';
/** Half the marker, and the pixels it keeps from a card (a finger's 44 across). */
const HALF = 22;
/** Frames between two looks at where the cards lie. */
const CARDS_EVERY = 12;

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** From `at` straight toward the screen's middle until the marker covers none of `cards` (never past the middle). */
export function clearOf(at: { x: number; y: number }, w: number, h: number, cards: readonly Rect[]): { x: number; y: number } {
  const covered = (x: number, y: number): boolean => cards.some((r) => x > r.left - HALF - 4 && x < r.right + HALF + 4 && y > r.top - HALF - 4 && y < r.bottom + HALF + 4);
  const dx = w / 2 - at.x, dy = h / 2 - at.y, d = Math.hypot(dx, dy);
  for (let s = 0; s < d; s += 8) {
    const x = at.x + (dx * s) / d, y = at.y + (dy * s) / d;
    if (!covered(x, y)) return { x, y };
  }
  return at;
}

export interface RaidMark {
  readonly el: HTMLElement;
  /** Once a frame: the raiders as they lie on the screen (null: no raid, or the view is the map). */
  frame(at: { x: number; y: number } | null, w: number, h: number): void;
}

export function createRaidMark(go: () => void, cardsIn: () => Rect[]): RaidMark {
  const button = el('button', { class: 'lc-raid-mark', html: ARROW, attrs: { type: 'button', 'data-ui': 'raid-mark', 'data-ui-keep': '', 'aria-label': lines.line('phone.there'), hidden: '' }, on: { click: () => go() } });
  // (A press on it is never a click on the town, or a shot at the helm.)
  button.addEventListener('pointerdown', (e) => e.stopPropagation());
  const pic = button.firstElementChild as SVGElement;
  let cards: Rect[] = [];
  let look = 0;
  return {
    el: button,
    frame(at, w, h) {
      const m = 24;
      const off = !!at && !(at.x >= m && at.x <= w - m && at.y >= m && at.y <= h - m);
      if (button.hidden === off) button.hidden = !off;
      if (!off) {
        look = 0;
        return;
      }
      if (look-- <= 0) {
        look = CARDS_EVERY;
        cards = cardsIn();
      }
      const room: Room = { left: 34, right: 34, top: 34, bottom: 34 };
      const e = edgeAt(at.x, at.y, w, h, room);
      const p = clearOf(e, w, h, cards);
      button.style.transform = `translate(${Math.round(p.x - HALF)}px, ${Math.round(p.y - HALF)}px)`;
      pic.style.rotate = `${Math.round(e.turn)}deg`;
    },
  };
}
