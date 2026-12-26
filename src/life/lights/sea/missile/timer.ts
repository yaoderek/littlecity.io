// The missile's clock: the seconds of fuel left, counting down over the flight. Boost runs it faster, the last seconds are
// red and beep, and at nought the missile goes off (./pilot.ts). Owner: Sea.

import type { Flown } from './pilot';

/** From this many seconds left it is red and beeps (heard in ./missile.show.ts). */
export const LAST = 4;
/** (Fighting 41) The firework's, which burns a third as long. */
const SHORT = 1.6;

export function missileTimer(layer: HTMLElement): { step(on: Flown | null): void } {
  const box = document.createElement('div'), whole = document.createElement('b'), part = document.createElement('i'), bar = document.createElement('s');
  box.className = 'lc-fuse';
  box.setAttribute('aria-hidden', 'true');
  box.hidden = true;
  box.append(whole, part, bar);
  layer.appendChild(box);
  let said = -1;
  return {
    step(on) {
      // (It stays for a moment on what was left when the missile went off.)
      const shown = !!on && (on.phase === 'flight' || (on.phase === 'blast' && on.t < 0.5));
      if (box.hidden === shown) box.hidden = !shown;
      if (!on || !shown) return void (said = -1);
      const left = on.f.fuel, s = Math.floor(left);
      if (s !== said) {
        whole.textContent = String(s).padStart(2, '0');
        said = s;
      }
      const small = on.kind === 'firework';
      box.classList.toggle('lc-fuse-small', small);
      box.classList.toggle('lc-fuse-last', left < (small ? SHORT : LAST));
      part.textContent = `.${String(Math.floor((left - s) * 100)).padStart(2, '0')}`;
      bar.style.transform = `scaleX(${(left / on.f.how.fuel).toFixed(3)})`;
      box.classList.toggle('lc-fuse-fast', on.f.boosting);
    },
  };
}
