// When the computer takes the graphics away (its driver starts again, it wakes from sleep, its card is out of memory). The
// browser mostly gives them back within a second or two, and the view draws everything anew (src/render/index.ts). Where it
// does not, the page was an empty sheet with the buttons on it, for good and without a word: then this says what happened.

import { t } from '@/i18n';
import { el } from '@/ui/dom';

/** How long she looks at nothing before it is said (ms of the page being seen). */
const WAIT = 3000;

export function watchGraphics(canvas: HTMLCanvasElement): void {
  let wait = 0, card: HTMLElement | null = null, lost = false;
  const look = (): void => {
    window.clearTimeout(wait);
    if (lost && !card && document.visibilityState === 'visible') wait = window.setTimeout(say, WAIT);
  };
  const say = (): void => {
    card = el('div', { class: 'lc-card lc-welcome', attrs: { role: 'alertdialog', 'data-ui': 'graphics-lost', style: 'display: block; width: 280px; position: fixed; left: 50%; top: 40%; transform: translate(-50%, -50%); z-index: 1000; pointer-events: auto' } }, [
      el('strong', { text: t('The picture is gone') }),
      el('p', { text: t('Your computer stopped drawing the game. Reload to go on where you were.'), attrs: { style: 'margin: 6px 0 10px' } }),
      el('button', { class: 'lc-text-btn lc-primary', text: t('Reload'), attrs: { type: 'button' }, on: { click: () => location.reload() } }),
    ]);
    (document.querySelector('.lc-ui') ?? document.body).append(card);
  };
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    look();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    window.clearTimeout(wait);
    card?.remove();
    card = null;
  });
  document.addEventListener('visibilitychange', look);
}
