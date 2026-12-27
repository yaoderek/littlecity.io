// What a film writes over the picture (Slice 06): its name and a small "skip", straight on the picture in the game's own
// lettering; the dark of a storm. And, for someone who asks for less motion, the last picture fading into the next.
// Only transforms and opacity change as it plays. Owner: Slice.

import { keyCap } from '../ask/ask';
import './films.css';

export interface Overlay {
  name(text: string, shown: number): void;
  skip(shown: number): void;
  /** A shade over the picture: 0 none, 1 as dark as a storm's noon. `flash` 0 to 1: lightning in it. */
  shade(k: number, flash: number): void;
  /** Takes the picture as this frame draws it and lays it over what comes after; `fade(1)` shows it whole, 0 not at all. */
  hold(canvas: HTMLCanvasElement): void;
  readonly held: boolean;
  fade(k: number): void;
  remove(): void;
}

export function mountOverlay(parent: HTMLElement, font: string, skipWord: string): Overlay {
  const root = document.createElement('div');
  root.className = 'lc-film';
  root.dataset.ui = 'film';
  root.style.fontFamily = font;
  const name = document.createElement('div');
  name.className = 'lc-film-name';
  name.setAttribute('role', 'status');
  const skip = document.createElement('div');
  skip.className = 'lc-film-skip';
  skip.append(keyCap('E'), skipWord);
  root.append(name, skip);
  parent.appendChild(root);
  const under = (cls: string, el: HTMLElement = document.createElement('div')): HTMLElement => {
    el.className = cls;
    parent.insertBefore(el, root);
    return el;
  };
  // (Beside the words, not over them; made when a film first asks for one.)
  let dark: HTMLElement | null = null, darkWas = 0, nameWas = -1, skipWas = -1;
  let last: HTMLCanvasElement | null = null, held = false, gone = false;
  return {
    name(text, shown) {
      if (Math.abs(shown - nameWas) < 0.004) return;
      if (name.textContent !== text) name.textContent = text;
      nameWas = shown;
      name.style.opacity = shown.toFixed(3);
    },
    skip(shown) {
      if (Math.abs(shown - skipWas) < 0.004) return;
      skipWas = shown;
      skip.style.opacity = shown.toFixed(3);
    },
    shade(k, flash) {
      const v = k * (1 - 0.8 * flash);
      if (Math.abs(v - darkWas) < 0.003) return;
      darkWas = v;
      (dark ??= under('lc-film-shade')).style.opacity = v.toFixed(3);
    },
    hold(canvas) {
      held = false;
      // (Read as soon as this frame is drawn: once it has been shown, the page lets the picture go.)
      queueMicrotask(() => {
        if (gone) return;
        const c = (last ??= under('lc-film-last', document.createElement('canvas')) as HTMLCanvasElement);
        [c.width, c.height] = [canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height];
        c.getContext('2d')?.drawImage(canvas, 0, 0, c.width, c.height);
        c.style.opacity = '1';
        held = true;
      });
    },
    get held() {
      return held;
    },
    fade(k) {
      if (last) last.style.opacity = k.toFixed(3);
    },
    remove() {
      gone = true;
      for (const el of [dark, last]) el?.remove();
      root.remove();
    },
  };
}
