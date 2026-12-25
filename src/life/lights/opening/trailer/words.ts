// The story's few lines, brushed low in the picture by the title's hand (Slice 09), one at a time: each writes itself in, and is washed
// away by what comes. A language the hand has no letters for is written in a brush face the machine has, uncovered from its first
// character to its last at the same pace. A flat canvas over the film. Owner: Slice.

import { currentLang } from '@/i18n/index';
import lines from '../opening.lines';
import { clamp, hash, smooth } from '../../films/ink/maths';
import { FILM, WORDS } from './beats';
import { canWrite, written } from './hand';

const NIGHT = '#f6e9cb', DAY = '#46284a';
/** Seconds a line takes to go. */
const GOES = 0.75;
/** Brush faces as they come with the machines people have; then what stands nearest. */
const FACES: Partial<Record<string, string>> = {
  zh: "'Kaiti SC', STKaiti, KaiTi, 'Kaiti TC', 'Noto Serif SC', serif", ja: "'Klee One', Klee, YuKyokasho, 'Yu Kyokasho', 'UD Digi Kyokasho N-R', 'HGSeikaishotaiPRO', 'Hiragino Mincho ProN', serif", ko: "GungSeo, Gungsuh, 'Nanum Pen Script', 'Nanum Myeongjo', AppleMyungjo, serif",
};

export class Words {
  readonly canvas = document.createElement('canvas');
  private readonly g: CanvasRenderingContext2D | null;
  private was = '';

  constructor(parent: HTMLElement) {
    this.canvas.dataset.ui = 'opening-words';
    this.canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147482985;pointer-events:none;';
    parent.append(this.canvas);
    this.g = this.canvas.getContext('2d');
  }

  /** `left` 1 to 0: brought down with the picture (a tap). `still`: no writing and no washing, they come and go (reduced motion). */
  draw(t: number, left = 1, still = false): void {
    const g = this.g, c = this.canvas, w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!g || !w) return;
    const l = left > 0 ? WORDS.find((x) => t >= x.from && t < x.gone + GOES) : undefined, k = l ? clamp((t - l.from) / l.write) : 0, off = l ? clamp((t - l.gone) / GOES) : 0;
    // (While a line only stands there nothing is drawn.)
    const now = l ? `${l.key} ${k.toFixed(3)} ${off.toFixed(3)} ${left.toFixed(2)} ${w} ${h}` : '';
    if (now === this.was) return;
    this.was = now;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) [c.width, c.height] = [Math.round(w * dpr), Math.round(h * dpr)];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!l) return;
    const text = lines.line(l.key), day = t > FILM.white, size = Math.max(11.5, Math.min(w, h * 1.45) * 0.0158), y = h * (l.key === 'opening.again' ? 0.35 : w < h ? 0.86 : day ? 0.925 : 0.885);
    g.globalAlpha = left * (still ? k * (1 - off) : 1);
    g.fillStyle = day ? DAY : NIGHT;
    // (A breath of the picture's own dark, or of the day's paper, round the letters: they are read on any water.)
    g.shadowColor = day ? 'rgba(255,244,228,0.95)' : 'rgba(1,3,10,0.85)';
    g.shadowBlur = size * 0.7 * dpr;
    const K = still ? 1 : k, O = still ? 0 : off;
    if (canWrite(text)) this.brush(g, text, K, O, w, y, size);
    else this.face(g, text, K, O, w, y, size * 1.95);
  }

  /** Two lines where one is too long for the picture. */
  private static cut(text: string, fits: (s: string) => boolean, gap: RegExp): string[] {
    if (fits(text)) return [text];
    let best = [text], even = Infinity;
    for (const m of text.matchAll(gap)) {
      const at = m.index + m[0].length, a = text.slice(0, at).trimEnd(), b = text.slice(at), d = Math.abs(a.length - b.length);
      if (b && d < even) [best, even] = [[a, b], d];
    }
    return best;
  }
  private brush(g: CanvasRenderingContext2D, text: string, k: number, off: number, w: number, y: number, size: number): void {
    const rows = Words.cut(text, (x) => written(x, 7).long * size < w * 0.88, / /g), s = Math.min(size, ...rows.map((r) => (w * 0.88) / written(r, 7).long)), all = rows.reduce((n, r) => n + written(r, 7).long, 0);
    let done = 0;
    rows.forEach((r, i) => {
      const { dabs, long } = written(r, 7), part = long / all, here = clamp((k - done) / part), x0 = w / 2 - (long * s) / 2, y0 = y + (i - (rows.length - 1) / 2) * s * 3.1;
      done += part;
      g.beginPath();
      for (const p of dabs) {
        if (p.at > here) break;
        // Washed off from the side the water comes from: each touch lifts, thins and runs with it.
        const go = off > 0 ? clamp(off * 2.1 - (p.x / long) * 0.75 - hash(Math.floor(p.x * 3), i) * 0.35) : 0, q = p.r * (1 - go) * 1.12;
        if (q <= 0.004) continue;
        const px = x0 + (p.x - p.y * 0.1 * -1 + go * go * 2.6) * s, py = y0 - (p.y + go * go * 0.9 * (hash(Math.floor(p.x * 5), 2) - 0.2)) * s;
        g.moveTo(px + q * s, py);
        g.ellipse(px, py, q * s * 1.12, q * s * 0.88, -0.7, 0, 6.2832);
      }
      g.fill();
    });
  }
  private face(g: CanvasRenderingContext2D, text: string, k: number, off: number, w: number, y: number, size: number): void {
    const font = (px: number): string => `${px}px ${FACES[currentLang()] ?? 'serif'}`, alpha = g.globalAlpha;
    g.font = font(size);
    const rows = Words.cut(text, (x) => g.measureText(x).width < w * 0.88, /[，、,。 ]/g), px = size * Math.min(1, ...rows.map((r) => (w * 0.88) / g.measureText(r).width));
    g.font = font(px);
    const n = [...rows.join('')].length;
    let i = 0;
    rows.forEach((r, j) => {
      let x = w / 2 - g.measureText(r).width / 2;
      const y0 = y + (j - (rows.length - 1) / 2) * px * 1.45;
      for (const c of r) {
        const wide = g.measureText(c).width, on = clamp(k * (n + 1.5) - i), go = off > 0 ? clamp(off * 2.1 - (i / n) * 0.75 - hash(i, 4) * 0.35) : 0;
        if (on > 0 && go < 1) {
          g.save();
          g.globalAlpha = alpha * (1 - go) * smooth(0, 0.5, on);
          g.beginPath();
          g.rect(x - px * 0.3, y0 - px * 1.3, (wide + px * 0.6) * on, px * 2);
          g.clip();
          g.fillText(c, x + go * go * px, y0 - go * go * px * 0.3 * hash(i, 6));
          g.restore();
        }
        x += wide;
        i++;
      }
    });
  }
  release(): void {
    this.canvas.remove();
  }
}
