// A film's paper (Slice 06): two bars that close over the picture and part again, with the film's name on the lower one
// and a small "skip". Only transforms and opacity change as it moves. Owner: Slice.

import { rand } from '@/core/rand';
import './films.css';

/** How much of the picture's height each bar covers while a film plays. */
export const THIN = 0.085;
/** ... and closed: a little past the middle, so the two overlap. */
const SHUT = 0.515;

/** A bar's edge, cut by hand: along the top of a 1000 × 100 box, closed round below. */
export function edgePath(seed: number, flip: boolean): string {
  const y = (v: number): string => (flip ? 100 - v : v).toFixed(2);
  const n = 26;
  let d = `M-10 ${y(110)}L-10 ${y(0.7)}`;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 1000 + (i > 0 && i < n ? (rand(seed, 'film-x', i) - 0.5) * 18 : 0);
    d += `L${x.toFixed(1)} ${y(0.45 + 0.75 * rand(seed, 'film-y', i))}`;
  }
  return `${d}L1010 ${y(110)}Z`;
}

export interface Bars {
  /** 0: no paper; 1: the thin bars; 2: shut. Between: on the way. */
  set(k: number): void;
  name(text: string, shown: number): void;
  skip(shown: number): void;
  /** A shade over the picture, under the paper: 0 none, 1 as dark as a storm's noon. `flash` 0 to 1: lightning in it. */
  shade(k: number, flash: number): void;
  /** For someone who wants less motion: the paper is not moved but faded. */
  fade(k: number): void;
  remove(): void;
}

export function mountBars(parent: HTMLElement, font: string, skipWord: string, still: boolean): Bars {
  const root = document.createElement('div');
  root.className = 'lc-film';
  root.dataset.ui = 'film';
  root.style.fontFamily = font;
  const bar = (cls: string, flip: boolean): HTMLElement => {
    const el = document.createElement('div');
    el.className = `lc-film-bar ${cls}`;
    el.innerHTML = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="${edgePath(flip ? 3 : 8, flip)}"/></svg>`;
    root.appendChild(el);
    return el;
  };
  const top = bar('lc-film-top', true), low = bar('lc-film-low', false);
  const line = document.createElement('div');
  line.className = 'lc-film-line';
  const name = document.createElement('div');
  name.className = 'lc-film-name';
  name.setAttribute('role', 'status');
  const skip = document.createElement('div');
  skip.className = 'lc-film-skip';
  skip.textContent = skipWord;
  line.append(name, skip);
  low.appendChild(line);
  // (Beside the paper, not in it: it is multiplied over the page's picture. Made when a film first asks for one.)
  let dark: HTMLElement | null = null, darkWas = 0;
  parent.appendChild(root);
  let was = -1, nameWas = -1, skipWas = -1, tall = 0;
  const size = (): void => {
    const h = window.innerHeight;
    if (h === tall) return;
    tall = h;
    line.style.height = `${Math.round(h * THIN)}px`;
    was = -1;
  };
  size();
  return {
    set(k) {
      size();
      if (Math.abs(k - was) < 1e-4) return;
      was = k;
      const cover = k <= 1 ? THIN * k : THIN + (SHUT - THIN) * (k - 1);
      const px = (cover * tall).toFixed(1);
      top.style.transform = `translateY(${px}px)`;
      low.style.transform = `translateY(-${px}px)`;
    },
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
    fade(k) {
      if (still) root.style.opacity = k.toFixed(3);
    },
    shade(k, flash) {
      const v = k * (1 - 0.8 * flash);
      if (Math.abs(v - darkWas) < 0.003) return;
      darkWas = v;
      if (!dark) {
        dark = document.createElement('div');
        dark.className = 'lc-film-shade';
        parent.insertBefore(dark, root);
      }
      dark.style.opacity = v.toFixed(3);
    },
    remove() {
      dark?.remove();
      root.remove();
    },
  };
}
