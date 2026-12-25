// The treasure map while she hunts (Sea 45): a small torn piece over the helm's chart, turned as she turns: her bow is always up, she
// a little boat in its middle, the land, the inked line and the red X going round her. Owner: Sea.
//
//   the piece    its paper is drawn once. The land round her is inked once every CORNER.moves columns on a sheet of its own (the
//                parchment's hand: ./parchment.ts `chartInto`), and laid under the line turned and slid as she goes
//   the X        where it lies; further off than the piece reaches, at its edge, the way it is
//   a click      brings the whole map out large (./card.ts); N folds the piece away and out again
//
// Nothing is drawn while she and the line stand as they stood. Nothing is allocated in a frame.

import { inkCross } from './ink';
import { CROSS, INK, PARCHMENT } from './inks';
import type { P } from './maps';
import { chartInto, torn } from './parchment';
import type { Route } from './route';

export const CORNER = {
  w: 172, h: 146,
  /** Pixels a column, and columns she goes before the land is inked again. */
  k: 1.35, moves: 16,
  /** The X at the edge: so far in from it. */
  rim: 17,
} as const;
/** The sheet of land: a square of so many columns round her, enough for any turn of the piece. */
const SPAN = Math.ceil(Math.hypot(CORNER.w, CORNER.h) / CORNER.k) + 2 * CORNER.moves + 4;

export class CornerMap {
  private el: HTMLButtonElement | null = null;
  private g: CanvasRenderingContext2D | null = null;
  private paper: HTMLCanvasElement | null = null;
  private land: HTMLCanvasElement | null = null;
  private readonly at = { x: NaN, z: NaN };
  private readonly was = { x: NaN, z: NaN, h: NaN, at: -1, n: -1 };
  private readonly dpr = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
  constructor(private touch: boolean, private word: () => string, private click: () => void) {}

  get shown(): boolean {
    return !!this.el && this.el.classList.contains('lc-on');
  }
  /** Where it lies on the page (the large map slides there). */
  get box(): DOMRect | null {
    return this.el?.getBoundingClientRect() ?? null;
  }

  private make(layer: HTMLElement): void {
    const el = document.createElement('button'), c = document.createElement('canvas'), { w, h } = CORNER;
    el.type = 'button';
    el.className = `lc-treasure-corner${this.touch ? ' lc-treasure-touch' : ''}`;
    el.dataset.ui = 'treasure-corner';
    el.setAttribute('aria-label', this.word());
    c.width = Math.round(w * this.dpr);
    c.height = Math.round(h * this.dpr);
    el.append(c);
    if (!this.touch) el.insertAdjacentHTML('beforeend', '<i>N</i>');
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      el.blur();
      this.click();
    });
    layer.append(el);
    [this.el, this.g] = [el, c.getContext('2d')];
    const p = (this.paper = document.createElement('canvas')), g = p.getContext('2d')!;
    [p.width, p.height] = [c.width, c.height];
    g.scale(this.dpr, this.dpr);
    torn(g, w, h, 4711, 5);
    g.fillStyle = PARCHMENT;
    g.fill();
    g.clip();
    const edge = g.createRadialGradient(w / 2, h / 2, h * 0.36, w / 2, h / 2, w * 0.62);
    edge.addColorStop(0, 'rgba(150, 96, 44, 0)');
    edge.addColorStop(1, 'rgba(150, 96, 44, 0.36)');
    g.fillStyle = edge;
    g.fillRect(0, 0, w, h);
    torn(g, w, h, 4711, 5);
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.stroke();
  }

  show(on: boolean, layer: HTMLElement | null): void {
    if (on && layer && this.el?.parentElement !== layer) {
      this.el?.remove();
      this.make(layer);
      this.was.at = -1;
    }
    if (this.el && this.el.classList.contains('lc-on') !== on) this.el.classList.toggle('lc-on', on);
  }

  private inkLand(x: number, z: number, ground: (x: number, z: number) => number): void {
    const px = Math.round(SPAN * CORNER.k), l = (this.land ??= document.createElement('canvas'));
    if (l.width !== px) l.width = l.height = px;
    const g = l.getContext('2d');
    if (!g) return;
    const img = g.createImageData(px, px);
    chartInto(img, { x: x - SPAN / 2, z: z - SPAN / 2, k: CORNER.k }, 1, ground);
    g.putImageData(img, 0, 0);
    [this.at.x, this.at.z] = [x, z];
  }

  /** `heading`: hers, degrees (0 north, anticlockwise). */
  step(her: P, heading: number, route: Route | null, x: P | null, by: P | null, ground: (x: number, z: number) => number): void {
    const g = this.g, was = this.was;
    if (!g || !this.shown) return;
    if (!(Math.hypot(her.x - this.at.x, her.z - this.at.z) < CORNER.moves)) this.inkLand(her.x, her.z, ground);
    const n = route ? route.pts.length : 0, eaten = route ? route.at : 0;
    if (Math.abs(her.x - was.x) < 0.04 && Math.abs(her.z - was.z) < 0.04 && Math.abs(heading - was.h) < 0.15 && was.at === eaten && was.n === n) return;
    [was.x, was.z, was.h, was.at, was.n] = [her.x, her.z, heading, eaten, n];
    const { w, h, k } = CORNER, a = (heading * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), cx = w / 2, cy = h / 2, d = this.dpr;
    const put = (px: number, pz: number): void => {
      const dx = (px - her.x) * k, dz = (pz - her.z) * k;
      X = cx + dx * c - dz * s;
      Y = cy + dx * s + dz * c;
    };
    let X = 0, Y = 0;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    g.drawImage(this.paper!, 0, 0, w, h);
    g.globalCompositeOperation = 'source-atop';
    if (this.land) {
      put(this.at.x - SPAN / 2, this.at.z - SPAN / 2);
      g.setTransform(d * c, d * s, -d * s, d * c, d * X, d * Y);
      g.drawImage(this.land, 0, 0);
      g.setTransform(d, 0, 0, d, 0, 0);
    }
    if (route && n - eaten > 1) {
      g.beginPath();
      const far = Math.min(n, eaten + Math.ceil((w + h) / k / 1.3));
      for (let i = eaten; i < far; i += 2) {
        put(route.pts[i]!.x, route.pts[i]!.z);
        if (i === eaten) g.moveTo(X, Y);
        else g.lineTo(X, Y);
      }
      if (far === n) {
        put(route.pts[n - 1]!.x, route.pts[n - 1]!.z);
        g.lineTo(X, Y);
      }
      g.lineCap = g.lineJoin = 'round';
      g.setLineDash(DASH);
      g.lineDashOffset = (eaten * 1.3 * k) % 11.5;
      g.strokeStyle = INK;
      g.lineWidth = 2.3;
      g.stroke();
      g.setLineDash(NONE);
    }
    if (by) {
      put(by.x, by.z);
      if (X > 12 && Y > 12 && X < w - 12 && Y < h - 12) {
        g.beginPath();
        g.ellipse(X, Y, 8, 7, 0.3, 0.2, Math.PI * 2);
        g.strokeStyle = INK;
        g.lineWidth = 1.2;
        g.stroke();
      }
    }
    if (x) {
      put(x.x, x.z);
      const dx = X - cx, dy = Y - cy, out = Math.max(Math.abs(dx) / (w / 2 - CORNER.rim), Math.abs(dy) / (h / 2 - CORNER.rim));
      if (out <= 1) inkCross(g, X, Y, 9);
      else {
        // At the edge, a small one, and an arrow past it the way it lies.
        const ex = cx + dx / out, ey = cy + dy / out, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
        inkCross(g, ex, ey, 5.5);
        g.fillStyle = CROSS;
        g.beginPath();
        g.moveTo(ex + ux * 13, ey + uy * 13);
        g.lineTo(ex + ux * 8.5 - uy * 3.6, ey + uy * 8.5 + ux * 3.6);
        g.lineTo(ex + ux * 8.5 + uy * 3.6, ey + uy * 8.5 - ux * 3.6);
        g.fill();
      }
    }
    // She, her bow up.
    g.beginPath();
    g.moveTo(cx, cy - 10);
    g.quadraticCurveTo(cx + 6.5, cy - 2, cx + 4, cy + 8);
    g.lineTo(cx - 4, cy + 8);
    g.quadraticCurveTo(cx - 6.5, cy - 2, cx, cy - 10);
    g.lineJoin = 'round';
    g.strokeStyle = PARCHMENT;
    g.lineWidth = 5;
    g.stroke();
    g.fillStyle = '#fbf3de';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 4.5, cy);
    g.quadraticCurveTo(cx, cy - 3.5, cx + 4.5, cy);
    g.stroke();
  }

  dispose(): void {
    this.el?.remove();
    this.el = null;
  }
}
const DASH = [6.5, 5], NONE: number[] = [];
