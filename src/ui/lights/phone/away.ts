// (Look 04) What the guide asks for is off the edge of the screen: a round button at that edge, an ink arrow
// pointing the way; tapped, the view goes there (../guide/index.ts asks for it). (Home 30: a wide screen has it too.)
// Owner: Look.
import { el } from '../../dom';
import lines from './phone.lines';

/** The room it keeps to the screen's edges: the pill and round buttons above, the note and the tray below. */
export interface Room {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** Where the button stands for a place at (x, y), off a screen `w` by `h`, and which way it points (degrees, 0 to the right). */
export function edgeAt(x: number, y: number, w: number, h: number, room: Room): { x: number; y: number; turn: number } {
  const cx = (room.left + w - room.right) / 2, cy = (room.top + h - room.bottom) / 2;
  const dx = x - cx, dy = y - cy;
  const hw = Math.max(1, (w - room.right - room.left) / 2), hh = Math.max(1, (h - room.bottom - room.top) / 2);
  const k = 1 / Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh, 1e-6);
  const f = Math.min(1, k);
  return { x: cx + dx * f, y: cy + dy * f, turn: (Math.atan2(dy, dx) * 180) / Math.PI };
}

const ARROW =
  '<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)"><path d="M8 24.6 Q22 23 39 24"/><path d="M27.6 12.6 Q33 19.4 39.6 24 Q32.8 28.6 28.4 35.6"/></g></svg>';

export interface Away {
  readonly el: HTMLElement;
  /** The place asked for, as it lies on the screen (null: it is in sight, or nothing is asked). */
  show(at: { x: number; y: number } | null, w: number, h: number): void;
}

export function createAway(go: () => void): Away {
  const button = el('button', { class: 'lc-btn lc-round lc-phone-away', html: `<span class="lc-btn-icon">${ARROW}</span>`, attrs: { type: 'button', 'data-ui': 'phone-away', 'aria-label': lines.line('phone.there'), hidden: '' }, on: { click: () => go() } });
  button.addEventListener('pointerdown', (e) => e.stopPropagation());
  const pic = button.firstElementChild as HTMLElement;
  return {
    el: button,
    show(at, w, h) {
      if (button.hidden !== !at) button.hidden = !at;
      if (!at) return;
      const low = h < 500;
      const e = edgeAt(at.x, at.y, w, h, { left: w >= 900 ? 60 : 34, right: w >= 900 ? 300 : low ? 96 : 34, top: low ? 40 : 190, bottom: low ? 140 : 210 });
      button.style.transform = `translate(${Math.round(e.x - 24)}px, ${Math.round(e.y - 24)}px)`;
      pic.style.rotate = `${Math.round(e.turn)}deg`;
    },
  };
}
