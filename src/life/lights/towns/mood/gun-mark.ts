// Where the cannon of the town she fights is (Derek, 2026-12-25: "usually, there's an enemy indicator that tells you where it
// is"): one red arrowhead over it for as long as they fight, on the sea's layer; off the screen, at its edge on the way it lies.

import type { EyePose } from '@/render/api';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { edgeOf } from '@/life/lights/sea/fight-view';
import { appView, mapK } from '@/life/lights/view';
import { seaLayer } from '@/life/page';
import './gun-mark.css';

/** CSS pixels the arrowhead stands over the gun. */
const OVER = 26;

export class GunMark {
  private el: HTMLElement | null = null;
  /** The gun's place in the world, or null: none to show. */
  show(at: readonly [number, number, number] | null): void {
    const view = appView(), layer = seaLayer(), eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null;
    if (!at || !view?.canvas || !layer || !eye || mapK() > 0.05) {
      if (this.el) this.el.hidden = true;
      return;
    }
    if (!this.el?.isConnected) {
      this.el = document.createElement('div');
      this.el.className = 'lc-gun-mark';
      this.el.dataset.ui = 'town-gun-mark';
      this.el.innerHTML = '<svg viewBox="-15 -15 30 30"><path d="M10 0L-8 -10L-3.5 0L-8 10Z"/></svg>';
      layer.appendChild(this.el);
    }
    const w = view.canvas.clientWidth, h = view.canvas.clientHeight, edge = edgeOf(eye, at, w, h), p = edge ? null : eyeToScreen(eye, at, w, h);
    this.el.hidden = !edge && !p;
    if (edge) this.el.style.transform = `translate(${edge.x.toFixed(1)}px, ${edge.y.toFixed(1)}px) rotate(${edge.turn.toFixed(1)}deg)`;
    else if (p) this.el.style.transform = `translate(${p[0].toFixed(1)}px, ${(p[1] - OVER).toFixed(1)}px) rotate(90deg)`;
  }
  release(): void {
    this.el?.remove();
    this.el = null;
  }
}
