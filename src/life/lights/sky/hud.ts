// What stands on the picture while she flies (Fighting 48): the missile's own clock, the bombs she has left under it, and the way
// back to the runway at the picture's edge. On a phone the bombs are a button. Owner: Fighting.
import { FLYING } from './fly';
import type { Aloft } from './pilot';
import { alongStrip, onStrip, STRIP } from './strip';
import '../sea/missile/missile.css';
import './sky.css';

const BOMB = '<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M8 3h8l-1.5 7h-5z" fill="#e9b95a" stroke="#3a2a33" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="21" r="9.5" fill="#6a6472" stroke="#3a2a33" stroke-width="2.2"/><path d="M5 14.500a9.5 9.5 0 0 1 14 0" fill="none" stroke="#d2553f" stroke-width="3.4"/><path d="M7.5 21.500a4.8 4.8 0 0 1 3-3.9" fill="none" stroke="#fff4dc" stroke-width="1.8" stroke-linecap="round"/></svg>';
const SOCK = '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M8 5v26" stroke="#3a2a33" stroke-width="3" stroke-linecap="round"/><path d="M9 6l20 4v5L9 18z" fill="#fff4dc" stroke="#3a2a33" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 6l6 1.200v9.600L9 18z M21 8.400l4 .8v6.700l-4 .7z" fill="#d2553f"/></svg>';
/** Under this many seconds the clock is red. */
export const LAST = 10;

export function skyHud(layer: HTMLElement, drop: () => void, screen: (p: readonly [number, number, number]) => { x: number; y: number; behind: boolean; w: number; h: number } | null): { step(on: Aloft | null): void; remove(): void } {
  const make = (cls: string): HTMLElement => {
    const e = document.createElement('div');
    e.className = cls;
    e.hidden = true;
    layer.appendChild(e);
    return e;
  };
  const clock = make('lc-fuse lc-sky-clock'), bombs = make('lc-sky-bombs'), home = make('lc-sky-home');
  const whole = document.createElement('b'), bar = document.createElement('s');
  clock.append(whole, bar);
  clock.setAttribute('aria-hidden', 'true');
  bombs.dataset.ui = 'sky-bombs';
  home.innerHTML = SOCK;
  home.setAttribute('aria-hidden', 'true');
  // (A finger on the bombs lets one go; it steers nothing.)
  for (const e of ['pointerdown', 'pointerup', 'touchstart'] as const) bombs.addEventListener(e, (ev) => {
    ev.stopPropagation();
    if (ev.cancelable) ev.preventDefault();
    if (e === 'pointerdown') drop();
  }, { passive: false });
  let said = -1, kind = '', left = -1;
  const hide = (e: HTMLElement, on: boolean): void => void (e.hidden !== on && (e.hidden = on));
  return {
    step(on) {
      const up = !!on && on.phase === 'flight', here = up || (!!on && on.phase === 'run');
      hide(clock, !here);
      hide(bombs, !here);
      if (!here) hide(home, true);
      if (!on || !here) return;
      const s = Math.ceil(on.p.left);
      if (s !== said) {
        said = s;
        whole.textContent = String(s);
        clock.classList.toggle('lc-fuse-last', s <= LAST);
      }
      bar.style.transform = `scaleX(${(on.p.left / FLYING[on.kind].time).toFixed(3)})`;
      if (kind !== on.kind) {
        kind = on.kind;
        left = -1;
        bombs.innerHTML = BOMB.repeat(FLYING[on.kind].bombs);
      }
      if (left !== on.bombs) {
        left = on.bombs;
        [...bombs.children].forEach((e, i) => e.classList.toggle('lc-sky-gone', i >= left));
      }
      // The windsock, on the picture's edge toward the runway, or over it.
      const at = onStrip(on.strip, STRIP.long / 2), far = Math.hypot(at.x - on.p.x, at.z - on.p.z), q = up ? screen([at.x, on.strip.y + 2.6, at.z]) : null;
      hide(home, !q || far < 9 || Math.abs(alongStrip(on.strip, on.p.x, on.p.z).side) + far < 9);
      if (!q) return;
      const cx = q.w / 2, cy = q.h / 2, edge = 46;
      let dx = q.x - cx, dy = q.y - cy;
      if (q.behind) [dx, dy] = [-dx, Math.abs(dy) + q.h];
      const k = Math.min(1, (cx - edge) / Math.max(1, Math.abs(dx)), (cy - edge - (dy < 0 ? 70 : 34)) / Math.max(1, Math.abs(dy)));
      home.style.transform = `translate(${(cx + dx * k - 17).toFixed(0)}px, ${(cy + dy * k - 17).toFixed(0)}px)`;
    },
    remove: () => [clock, bombs, home].forEach((e) => e.remove()),
  };
}
