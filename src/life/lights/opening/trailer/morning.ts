// What is painted over the game's own morning (Slice 07, 09): the Great Lighthouse's own outline, far off and dark; gulls; the title. One flat canvas,
// each thing where it stands in the world as the game's eye sees it, gone before the eye comes down to the town. Owner: Slice.

import type { EyePose } from '@/render/api';
import { clamp, hash, smooth } from '../../films/ink/maths';
import { TITLE } from './beats';
import type { Tower } from './tower';
import { dropTitle, writeTitle } from './title';

const DEG = Math.PI / 180;

/** What is painted on the morning's sky is there from here. */
const MORNING = TITLE.from - 0.7;
export class Morning {
  readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D | null;
  private yaw: number | null = null;
  private tower: HTMLCanvasElement | null = null;
  private across = 1;
  private tried = 0;
  placed: { title: [number, number, number]; tower: [number, number]; horizon: number } | null = null;

  constructor(parent: HTMLElement) {
    this.canvas.dataset.ui = 'opening-morning';
    this.canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147482970;pointer-events:none;';
    parent.append(this.canvas);
    this.g = this.canvas.getContext('2d');
  }
  /** The Great Lighthouse as it is (./tower.ts), its foot lost in the morning's mist. */
  stand(o: Tower['outline'], dark: string, flip: boolean): void {
    if (this.tower) return;
    const c = document.createElement('canvas'), g = c.getContext('2d');
    [c.width, c.height, this.across] = [o.w, o.h, o.across];
    if (!g) return;
    const im = g.createImageData(o.w, o.h), rgb = [1, 3, 5].map((i) => parseInt(dark.slice(i, i + 2), 16));
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (o.on[y * o.w + x]) im.data.set([...rgb, 255 * smooth(0.97, 0.5, y / o.h)], (y * o.w + (flip ? o.w - 1 - x : x)) * 4);
    g.putImageData(im, 0, 0);
    this.tower = c;
  }
  /** `side`: which side of the picture the tower stands on, as it did in the storm (-1 left, 1 right). The title stands at `at`, `on` 1 to 0 (a tap: it stops there and goes). */
  draw(t: number, eye: EyePose | null, dark: string, side: -1 | 1, at = t, on = 1): void {
    const g = this.g, w = this.canvas.clientWidth, h = this.canvas.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!g || !w) return;
    if (this.canvas.width !== Math.round(w * dpr)) [this.canvas.width, this.canvas.height] = [Math.round(w * dpr), Math.round(h * dpr)];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const title = (k: number, off: number): void => writeTitle(g, k, w * (w < h ? 0.585 : 0.53), h * 0.2, Math.min(w * (w < h ? 0.74 : 0.82), 860, h * 0.95), dark, off, dpr);
    // (Drawn once under the film's first dark: made as it is first seen, it would hold the morning up.)
    if (t < MORNING && this.tried < 3) {
      this.tried++;
      title(1, 0);
    }
    if (t < MORNING || t >= TITLE.gone || !eye) return;
    // (The tower keeps the place the still view gives it once the eye comes down: not the first eye seen, which may not have come to the beach yet.)
    if (this.yaw === null) this.yaw = eye.yaw + side * -8;
    const f = h / 2 / Math.tan((eye.fov * DEG) / 2), flat = h / 2 + Math.tan(eye.pitch * DEG) * f, left = 1 - smooth(TITLE.go, TITLE.gone, t);
    // The tower, ten degrees high, its foot lost in the morning's mist.
    const off = ((this.yaw + side * (w < h ? -8 : -24) - eye.yaw) * DEG), x = w / 2 - Math.tan(off) * f, tall = Math.tan(11 * DEG) * f;
    if (Math.abs(off) < 1 && tall < h * 2) {
      g.globalAlpha = 0.55 * left * smooth(MORNING, MORNING + 0.8, t);
      if (this.tower) g.drawImage(this.tower, x - (tall * this.across) / 2, flat - tall, tall * this.across, tall);
      g.globalAlpha = 1;
    }
    // Gulls, on twos; over the title or under it, never across it.
    const two = Math.floor(t * 12);
    g.globalAlpha = 0.85 * left * smooth(MORNING + 0.2, MORNING + 1, t);
    g.strokeStyle = dark;
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const s = (0.012 + 0.012 * hash(i, 2)) * Math.max(w, h) * 0.6, gx = w * (0.12 + 0.13 * i + 0.05 * hash(i, 3)) + (t - 38.7) * w * 0.012 * (1 + hash(i, 4)), sky = flat - tall * (0.5 + 1.1 * hash(i, 5)) - 4 * Math.sin(t + i), gy = sky > h * 0.05 && sky < h * 0.42 ? h * (0.02 + 0.045 * hash(i, 7)) : sky, up = Math.sin(two * 0.9 + i * 2) * 0.35 + 0.25;
      g.lineWidth = Math.max(1.4, s * 0.11);
      g.beginPath();
      g.moveTo(gx - s, gy - s * up);
      g.quadraticCurveTo(gx - s * 0.45, gy - s * (up + 0.35), gx, gy);
      g.quadraticCurveTo(gx + s * 0.45, gy - s * (up + 0.35), gx + s, gy - s * up);
      g.stroke();
    }
    this.placed = { title: [w * (w < h ? 0.585 : 0.53), h * 0.2, Math.min(w * (w < h ? 0.74 : 0.82), 860, h * 0.95)], tower: [Math.round(x), Math.round(tall)], horizon: Math.round(flat) };
    g.globalAlpha = on;
    const k = clamp((at - TITLE.from) / (TITLE.to - TITLE.from));
    if (k > 0 && on > 0) title(k, clamp((at - TITLE.go) / (TITLE.gone - TITLE.go)));
    g.globalAlpha = 1;
  }
  release(): void {
    dropTitle();
    this.canvas.width = this.canvas.height = 0;
    this.canvas.remove();
  }
}
