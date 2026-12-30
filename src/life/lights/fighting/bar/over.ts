// The small bar over each enemy ship about her (Derek, 2026-12-29: "the small health bar over enemies is better"): red, no
// name, nothing else. It says two things at a glance: this one is an enemy, and how much of it is left. A hit leaves a chip
// of white, as on a giant's. A ship of hers never has one.
import { SEA_Y } from '@/core/grid';
import type { Foe } from '@/empire/lights/fighting/foes';
import { eyeToScreen } from '@/life/lights/sea/eye';
import { appView } from '@/life/lights/view';
import type { EyePose } from '@/render/api';
import type { BarFoe } from './bar';

/** Columns from her within which an enemy has one; how wide it is, by its hull's points (CSS pixels). */
const OVER = { near: 60, wide: [34, 90] as const, point: 0.45 };
/** Over its masts, by its length on the water; over a gun of a tower. */
const highOf = (f: Foe | undefined): number =>
  f?.muzzle !== undefined && f.long === undefined ? f.muzzle + 1.2 : SEA_Y + Math.max(2.6, Math.min(8.5, (f?.long ?? 4) * 0.8));

/** The red pennant at its end: an enemy's. */
const FLAG = '<svg class="lc-over-flag" viewBox="0 0 15 23" aria-hidden="true" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="M3.2 1.6 Q8 .4 13.6 4.8 Q8.4 6.2 3.3 9.8 Z" fill="#cf4636" stroke-width="1.6"/><path d="M3.1 1 L3.4 21.6" fill="none" stroke-width="2.2"/></svg>';

interface One { el: HTMLElement; fill: HTMLElement; chip: HTMLElement; left: number; of: number }

export class OverShips {
  private readonly bars = new Map<string, One>();

  /** Each frame: every ship of `foes` afloat and near has its bar over it; `guns`: the guns' list of them, where each lies now. */
  place(layer: HTMLElement, foes: readonly BarFoe[], guns: readonly Foe[], her: { x: number; z: number }): void {
    const view = appView(), eye = (view?.getEyeCamera?.() as EyePose | null | undefined) ?? null, on = new Set<string>();
    if (eye && view?.canvas && foes.some((f) => f.ships)) {
      const w = view.canvas.clientWidth, h = view.canvas.clientHeight, now = new Map(guns.map((g) => [g.id, g]));
      for (const s of foes.flatMap((f) => f.ships ?? [])) {
        const g = now.get(s.id), x = g?.x ?? s.x, z = g?.z ?? s.z, left = g ? g.hits - g.taken : s.left, of = g?.hits ?? s.of;
        if (s.sunk || left <= 0 || Math.hypot(x - her.x, z - her.z) > OVER.near) continue;
        const p = eyeToScreen(eye, [x, highOf(g), z], w, h);
        if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue;
        on.add(s.id);
        const b = this.of(layer, s.id, of);
        if (b.left !== left || b.of !== of) {
          [b.left, b.of] = [left, of];
          b.fill.style.transform = b.chip.style.transform = `scaleX(${Math.min(1, left / Math.max(1, of)).toFixed(3)})`;
        }
        b.el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -50%)`;
      }
    }
    for (const [id, b] of this.bars) if (!on.has(id)) {
      b.el.remove();
      this.bars.delete(id);
    }
  }

  hide(): void {
    for (const b of this.bars.values()) b.el.remove();
    this.bars.clear();
  }

  private of(layer: HTMLElement, id: string, of: number): One {
    const had = this.bars.get(id);
    if (had?.el.isConnected) return had;
    const el = document.createElement('div'), chip = document.createElement('i'), fill = document.createElement('i');
    el.className = 'lc-over-bar';
    el.dataset.ui = 'over-bar';
    chip.className = 'lc-bar-chip';
    fill.className = 'lc-bar-fill';
    el.style.width = `${Math.round(Math.max(OVER.wide[0], Math.min(OVER.wide[1], 24 + of * OVER.point)))}px`;
    const track = document.createElement('span');
    track.className = 'lc-over-track';
    track.append(chip, fill);
    el.innerHTML = FLAG;
    el.prepend(track);
    layer.appendChild(el);
    const b = { el, fill, chip, left: -1, of: -1 };
    this.bars.set(id, b);
    return b;
  }
}
