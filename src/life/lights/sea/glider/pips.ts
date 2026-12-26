// The glider's bombs left, at the top of the picture where the missile has its clock (Fighting 41). Owner: Fighting.
import type { Aloft } from './pilot';
import { GLIDER } from './glider.rules';
import './glider.css';

const BOMB = '<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M8 3h8l-1.500 7h-5z" fill="#e9b95a" stroke="#3a2a33" stroke-width="2.200" stroke-linejoin="round"/><circle cx="12" cy="21" r="9.500" fill="#6a6472" stroke="#3a2a33" stroke-width="2.200"/><path d="M5 14.500a9.500 9.500 0 0 1 14 0" fill="none" stroke="#d2553f" stroke-width="3.400"/><path d="M7.500 21.500a4.800 4.800 0 0 1 3-3.900" fill="none" stroke="#fff4dc" stroke-width="1.800" stroke-linecap="round"/></svg>';

export function bombPips(layer: HTMLElement): { step(on: Aloft | null): void } {
  const box = document.createElement('div');
  box.className = 'lc-bombs';
  box.setAttribute('aria-hidden', 'true');
  box.hidden = true;
  box.innerHTML = BOMB.repeat(GLIDER.bombs);
  layer.appendChild(box);
  let said = -1;
  return {
    step(on) {
      const shown = !!on && on.phase === 'flight';
      if (box.hidden === shown) box.hidden = !shown;
      if (!on || on.bombs === said) return;
      said = on.bombs;
      [...box.children].forEach((e, i) => e.classList.toggle('lc-bomb-gone', i >= said));
    },
  };
}
