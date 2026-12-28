// (Sea 56) The boarders' count on the page: 5, 4, 3, 2, 1 over the ship they are on, and "Sink them!" under it. The ship off
// her screen, it stands at the screen's edge on that side. Owner: Sea. ./harpooners.show.ts calls it.

import { SEA_Y } from '@/core/grid';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { appView } from '@/life/lights/view';
import { seaLayer } from '@/life/page';
import type { EyePose } from '@/render/api';
import './count.css';

/** World units over the ship's water the number stands: clear of a galleon's masts from her helm. */
const OVER = 3.2;

export class CountDrawing {
  private el: HTMLElement | null = null;
  private n: HTMLElement | null = null;
  private say: HTMLElement | null = null;
  private shown = 0;

  /** `left`: seconds left (null: no count). True on the frame a new number shows. */
  draw(left: number | null, at: { x: number; z: number } | null, words: string): boolean {
    const layer = left === null || !at ? null : seaLayer();
    if (!layer || !at || left === null) {
      if (this.el) this.el.hidden = true;
      this.shown = 0;
      return false;
    }
    if (!this.el || this.el.parentElement !== layer) {
      this.el?.remove();
      this.el = document.createElement('div');
      this.el.className = 'lc-boarded';
      this.el.dataset.ui = 'boarded-count';
      this.n = document.createElement('div');
      this.n.className = 'lc-boarded-n';
      this.say = document.createElement('div');
      this.say.className = 'lc-boarded-say';
      this.el.append(this.n, this.say);
      layer.append(this.el);
    }
    this.el.hidden = false;
    const n = Math.max(1, Math.ceil(left - 1e-6)), fresh = n !== this.shown;
    if (fresh) {
      this.shown = n;
      this.n!.textContent = String(n);
      this.n!.classList.remove('lc-boarded-beat');
      void this.n!.offsetWidth;
      this.n!.classList.add('lc-boarded-beat');
    }
    if (this.say!.textContent !== words) this.say!.textContent = words;
    const view = appView() as { canvas?: HTMLCanvasElement; getEyeCamera?(): EyePose | null; worldToScreen(p: [number, number, number]): readonly [number, number] } | undefined, c = view?.canvas;
    if (!view || !c) return fresh;
    const W = c.clientWidth, H = c.clientHeight, eye = view.getEyeCamera?.() ?? null, p: [number, number, number] = [at.x, SEA_Y + OVER, at.z];
    // (Behind her: at the foot of the screen, on the side it lies.)
    const s = eye ? eyeToScreen(eye, p, W, H) ?? [W / 2 + Math.sign(Math.cos((eye.yaw * Math.PI) / 180) * (at.x - eye.eye[0]) - Math.sin((eye.yaw * Math.PI) / 180) * (at.z - eye.eye[2])) * W, H] : view.worldToScreen(p);
    const w = this.el.offsetWidth, h = this.el.offsetHeight;
    const x = Math.max(w / 2 + 16, Math.min(W - w / 2 - 16, s[0])), y = Math.max(78, Math.min(H - h - 90, s[1] - h));
    this.el.style.transform = `translate(${Math.round(x - w / 2)}px, ${Math.round(y)}px)`;
    return fresh;
  }

  release(): void {
    this.el?.remove();
    this.el = null;
  }
}
