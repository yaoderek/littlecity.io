// (Look 04) Every card of the Empire's as a sheet from the bottom on a phone: the shipyard's, a ship's (with the Shop and
// her fleet), a town's and a trader's, the finds', the gold's, the Almanac and the Missions. The cards themselves are
// made and filled where they always were; ./sheets.css lays them along the bottom, full width, over the tray. Here: a
// finger drawing one down closes it (it follows the finger; let go before a fifth of its height, it springs back). A
// list scrolled part way down scrolls first. Owner: Look.

import { touchLook } from './look';
import './sheets.css';
import './cards.css';

export const SHEET = '.lc-lights-card, .lc-recipe-sheet, .lc-missions';

/** Let go this far down (px), or going this fast (px a ms), it closes. */
const FAR = 84;
const FAST = 0.45;
/** A finger that has moved this far down draws the sheet. */
const START = 7;

/** What a let-go sheet does: `down` px drawn, at `speed` px a ms. */
export const lets = (down: number, speed: number): 'close' | 'back' => (down > FAR || (down > 24 && speed > FAST) ? 'close' : 'back');

/** The scrolled box between `from` and its sheet (null: nothing scrolled, the sheet may be drawn). */
const scrolled = (from: Element, sheet: Element): boolean => {
  for (let n: Element | null = from; n && n !== sheet.parentElement; n = n.parentElement) if (n.scrollTop > 0) return true;
  return false;
};

/** Watches `root` for a finger drawing a sheet down; `close(sheet)` puts that one away. Returns the end of it. */
export function drawnSheets(root: HTMLElement, close: (sheet: HTMLElement) => void): () => void {
  let on: { sheet: HTMLElement; id: number; x: number; y: number; dy: number; at: number; speed: number; drawn: boolean } | null = null;
  const rest = (sheet: HTMLElement): void => {
    sheet.style.transition = '';
    sheet.style.translate = '';
  };
  const start = (e: TouchEvent): void => {
    if (on || e.touches.length !== 1 || !touchLook()) return;
    const from = e.target instanceof Element ? e.target : null;
    const sheet = from?.closest<HTMLElement>(SHEET);
    if (!from || !sheet || scrolled(from, sheet)) return;
    const t = e.touches[0]!;
    on = { sheet, id: t.identifier, x: t.clientX, y: t.clientY, dy: 0, at: performance.now(), speed: 0, drawn: false };
  };
  const move = (e: TouchEvent): void => {
    if (!on) return;
    const t = [...e.changedTouches].find((x) => x.identifier === on!.id);
    if (!t) return;
    const dy = t.clientY - on.y;
    if (!on.drawn) {
      if (Math.abs(t.clientX - on.x) > START || dy < -START) return void (on = null);
      if (dy < START) return;
      on.drawn = true;
      on.sheet.style.transition = 'none';
    }
    e.preventDefault();
    const now = performance.now();
    on.speed = (dy - on.dy) / Math.max(1, now - on.at);
    on.dy = dy;
    on.at = now;
    on.sheet.style.translate = `0 ${Math.max(0, dy - START)}px`;
  };
  const end = (e: TouchEvent): void => {
    if (!on || ![...e.changedTouches].some((x) => x.identifier === on!.id)) return;
    const { sheet, dy, speed, drawn } = on;
    on = null;
    if (!drawn) return;
    e.preventDefault();
    sheet.style.transition = 'translate 0.2s ease-out';
    if (lets(dy, speed) === 'back' || e.type === 'touchcancel') {
      sheet.style.translate = '0 0';
      window.setTimeout(() => rest(sheet), 220);
      return;
    }
    sheet.style.translate = '0 105%';
    window.setTimeout(() => {
      close(sheet);
      rest(sheet);
    }, 190);
  };
  root.addEventListener('touchstart', start, { passive: true });
  root.addEventListener('touchmove', move, { passive: false });
  root.addEventListener('touchend', end);
  root.addEventListener('touchcancel', end);
  return () => {
    root.removeEventListener('touchstart', start);
    root.removeEventListener('touchmove', move);
    root.removeEventListener('touchend', end);
    root.removeEventListener('touchcancel', end);
  };
}
