// What a film writes over the picture (Slice 06): its name and a small "skip", straight on the picture in the game's own
// lettering; the dark of a storm. And the two soft ways into a film that has no way to fly to: the game's warm cloud (seen
// again from the Almanac, far off), and, for someone who asks for less motion, the last picture fading into the next.
// Only transforms and opacity change as it plays. Owner: Slice.

import { rand } from '@/core/rand';
import { CLOUD } from '@/render/cloud';
import type { TimeSignal } from '@/life/api';
import { smooth } from './flight';
import './films.css';

export interface Overlay {
  name(text: string, shown: number): void;
  skip(shown: number): void;
  /** A shade over the picture: 0 none, 1 as dark as a storm's noon. `flash` 0 to 1: lightning in it. */
  shade(k: number, flash: number): void;
  /** Warm cloud over the picture: 0 none, 1 nothing else is seen. */
  cloud(k: number, part: TimeSignal['part']): void;
  /** Takes the picture as this frame draws it and lays it over what comes after; `fade(1)` shows it whole, 0 not at all. */
  hold(canvas: HTMLCanvasElement): void;
  readonly held: boolean;
  fade(k: number): void;
  remove(): void;
}

/** The cloud's picture: small and soft, so stretched over the page it has no edge to see. */
const W = 256, H = 160;
/** Smooth noise, 0 to 1. */
function noise(seed: number, x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), at = (a: number, b: number): number => rand(seed, 'film-cloud', a, b);
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}
const drawn = new Map<string, HTMLCanvasElement>();
/** Long soft banks one behind another, as the mist lies over the sea (src/render/cloud.ts its colours), its hollows shaded, its crowns in the sun. */
function banks(seed: number, part: TimeSignal['part']): HTMLCanvasElement {
  const key = `${part}${seed}`, had = drawn.get(key);
  if (had) return had;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  const mix = (a: readonly number[], b: readonly number[], k: number): number[] => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * k);
  // (By day the sun is in it: toward the evening's peach, as the banks are seen from the water.)
  const c = CLOUD[part], day = part === 'day', lit = day ? mix(c.lit, CLOUD.dusk.lit, 0.35) : c.lit, shade = day ? mix(c.shade, CLOUD.dusk.shade, 0.55) : c.shade, rim = day ? c.lit : mix(c.lit, c.rim, 0.6);
  const img = g.createImageData(W, H);
  for (let y = 0, o = 0; y < H; y++)
    for (let x = 0; x < W; x++, o += 4) {
      const wide = noise(seed, x / 74 + 9, y / 15), bend = (wide - 0.5) * 1.6;
      const n = 0.5 * wide + 0.32 * noise(seed + 7, x / 34 + bend, y / 8.5 + bend) + 0.18 * noise(seed + 13, x / 13 + bend, y / 4.2);
      const k = smooth((n - 0.27) / 0.4), crown = smooth((n - 0.6) / 0.16);
      for (let i = 0; i < 3; i++) {
        const v = shade[i]! + (lit[i]! - shade[i]!) * k;
        img.data[o + i] = Math.round((v + (rim[i]! - v) * 0.7 * crown) * 255);
      }
      img.data[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  drawn.set(key, canvas);
  return canvas;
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
  skip.textContent = skipWord;
  root.append(name, skip);
  parent.appendChild(root);
  const under = (cls: string, el: HTMLElement = document.createElement('div')): HTMLElement => {
    el.className = cls;
    parent.insertBefore(el, root);
    return el;
  };
  // (Beside the words, not over them; made when a film first asks for one.)
  let dark: HTMLElement | null = null, darkWas = 0, nameWas = -1, skipWas = -1;
  let clouds: HTMLElement[] | null = null, cloudWas = -1;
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
    cloud(k, part) {
      if (Math.abs(k - cloudWas) < 0.002) return;
      cloudWas = k;
      if (!clouds) {
        if (k <= 0) return;
        clouds = [1, 2].map((seed) => under('lc-film-cloud', banks(seed, part)));
      }
      // (Two banks drifting in from either side, whole before they have come to rest.)
      clouds.forEach((c, i) => {
        c.style.opacity = Math.min(1, k * 1.15).toFixed(3);
        c.style.transform = `translate3d(${((i ? 1 : -1) * (1 - k) * 9).toFixed(2)}%, ${((1 - k) * 4).toFixed(2)}%, 0) scale(1.24)`;
        c.style.visibility = k > 0.001 ? 'visible' : 'hidden';
      });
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
      for (const el of [dark, last, ...(clouds ?? [])]) el?.remove();
      root.remove();
    },
  };
}
