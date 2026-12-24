// The mortar's own big reticle at the helm (Sea 29). Owner: Sea.
//
// With a mortar fitted to the ship at the helm, the water where her view looks wears a second, big circle: the blast's
// own size (MORTAR.radius), in the boat's warm red, not the guns' ink, so the two never read as one. While it loads,
// its ring fills in clockwise from the far side (one smooth line, not the guns' ticks); loaded, eight short rays
// point in at a lit centre, the shell's high arc is pencilled from her to it, and a few words under it say how to fire
// ("Mortar · click"; Look 04: none on a phone, whose button says it). (Fighting 23) Drawn while the mortar is her chosen weapon (C at the helm); a click fires it
// (./mortar.rules.ts `fire`): the ring swells once. Past the reach it is held at the reach; too near, it greys. On a
// phone it is drawn while Fire is held.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import type { Empire } from '@/empire/lights-api';
import type { EyePose } from '@/render/api';
import lines from './mortar.lines';
import mortar, { MORTAR } from './mortar.rules';
import './mortar.css';

/** (Platform 31) Shows or hides an element, writing the DOM only when that changes (most frames it does not). */
function setHidden(el: HTMLElement, hidden: boolean): void {
  if (el.hidden !== hidden) el.hidden = hidden;
}

const NS = 'http://www.w3.org/2000/svg';

export interface MortarReticle {
  /** Each frame at the helm: `on` her view is the helm's; `at` where the view's middle meets the water. */
  draw(eye: EyePose | null, on: boolean, at: { x: number; z: number } | null, dt: number): void;
  /** A click with the mortar chosen: fires at the circle. False: nothing fired (and the circle says why). */
  fire(): boolean;
  /** (For tests and pictures) What was drawn last: where, how far loaded, whether held at the reach. */
  drawn(): { x: number; z: number; loaded: number; held: boolean; near: boolean } | null;
}

/** (Fighting 31) What the circle is for: the mortar unless another is said (the isle ship's isle: its own size, reach, words). */
export interface LobbedPiece {
  radius: number;
  aim(p: { x: number; z: number }): { x: number; z: number; near: boolean; held?: boolean; wait: number; loaded: number } | null;
  fire(p: { x: number; z: number }): boolean;
  ready(): string;
  near(): string;
  loading(): string;
}

export function mountMortarReticle(
  layer: HTMLElement,
  o: {
    empire: Empire;
    /** Her middle, where the shell is fired from. */
    her(): { x: number; z: number };
    /** A line through water points as the eye sees them (null: some behind the eye); a point on the screen. */
    waterLine(eye: EyePose, pts: readonly (readonly [number, number])[], close: boolean, y?: number): string | null;
    toScreen(eye: EyePose, p: readonly [number, number, number]): [number, number] | null;
    /** The height of what stands at a point (world units; the sea's own where nothing stands): the circle lies on it. */
    heightAt?(x: number, z: number): number;
    /** (Fighting 31) Another piece lobbed from her deck, in the mortar's place. */
    piece?: LobbedPiece;
    /** A short line by the circle (the helm's passing lines). */
    say?(line: string): void;
  },
): MortarReticle {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'lc-sea-ring lc-mortar-aim');
  svg.dataset.ui = o.piece ? 'isle-aim' : 'mortar-aim';
  const path = (cls: string): SVGPathElement => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', cls);
    svg.appendChild(p);
    return p;
  };
  const arcP = path('lc-mortar-arc');
  const under = path('lc-mortar-under');
  const empty = path('lc-mortar-empty');
  const load = path('lc-mortar-load');
  const rays = path('lc-mortar-rays');
  const dot = path('lc-mortar-dot');
  const pulse = path('lc-mortar-pulse');
  layer.appendChild(svg);
  const word = document.createElement('div');
  word.className = 'lc-mortar-word';
  word.dataset.ui = o.piece ? 'isle-word' : 'mortar-word';
  setHidden(word, true);
  word.textContent = o.piece?.ready() ?? lines.line('mortar.ready');
  layer.appendChild(word);

  let last: { x: number; z: number; loaded: number; held: boolean; near: boolean } | null = null;
  let point: { x: number; z: number } | null = null;
  let t = 0, firedAt = -9, readyAt = -9, wasLoaded = 1;
  const hide = (): void => {
    svg.style.display = 'none';
    setHidden(word, true);
    last = null;
  };
  const circle = (x: number, z: number, r: number, a0: number, sweep: number, n: number): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a0 + (sweep * i) / n) * r, z + Math.sin(a0 + (sweep * i) / n) * r] as [number, number]);

  return {
    draw(eye, on, at, dt) {
      t += dt;
      point = at;
      const m = on && eye && at ? (o.piece ?? contentOf(o.empire, mortar)) : null;
      const a = m && at ? m.aim(at) : null;
      if (!eye || !a) return hide();
      const R = o.piece?.radius ?? MORTAR.radius;
      const far = Math.atan2(-Math.cos((eye.yaw * Math.PI) / 180), -Math.sin((eye.yaw * Math.PI) / 180));
      const gy = Math.max(SEA_Y + 0.05, (o.heightAt?.(a.x, a.z) ?? SEA_Y) + 0.05);
      const ring = o.waterLine(eye, circle(a.x, a.z, R, far, Math.PI * 2, 56), true, gy);
      if (!ring) return hide();
      const part = a.loaded;
      const ready = part >= 1 && !a.near;
      if (part >= 1 && wasLoaded < 1) readyAt = t;
      wasLoaded = part;
      const fill = part >= 1 ? ring : part > 0.004 ? o.waterLine(eye, circle(a.x, a.z, R, far, Math.PI * 2 * part, Math.max(2, Math.round(56 * part))), false, gy) : '';
      let raysD = '';
      for (let k = 0; k < 8; k++) {
        const ang = far + (k * Math.PI) / 4;
        const c = Math.cos(ang), s = Math.sin(ang);
        raysD += o.waterLine(eye, [[a.x + c * R * 0.86, a.z + s * R * 0.86], [a.x + c * R * 0.62, a.z + s * R * 0.62]], false, gy) ?? '';
      }
      const dotD = o.waterLine(eye, circle(a.x, a.z, R * 0.12, far, Math.PI * 2, 14), true, gy) ?? '';
      // The shell's high arc, pencilled from her to the circle while it is loaded.
      let arcD = '';
      if (ready) {
        const h = o.her(), d = Math.hypot(a.x - h.x, a.z - h.z), high = 2 + d * 0.32;
        for (let i = 0; i <= 24; i++) {
          const u = i / 24;
          const p = o.toScreen(eye, [h.x + (a.x - h.x) * u, SEA_Y + 1 + (gy - SEA_Y - 1) * u + 4 * u * (1 - u) * high, h.z + (a.z - h.z) * u]);
          if (!p) {
            arcD = '';
            break;
          }
          arcD += `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
        }
      }
      under.setAttribute('d', ring);
      empty.setAttribute('d', ring);
      load.setAttribute('d', fill ?? '');
      rays.setAttribute('d', raysD);
      dot.setAttribute('d', dotD);
      arcP.setAttribute('d', arcD);
      // Loaded just now, or fired: one warm ring swells out and fades.
      const since = Math.min(t - readyAt, t - firedAt);
      const pu = since / 0.6;
      const pd = pu >= 0 && pu < 1 ? o.waterLine(eye, circle(a.x, a.z, R * (1 + 0.45 * (1 - (1 - pu) ** 2)), far, Math.PI * 2, 56), true, gy) : null;
      pulse.setAttribute('d', pd ?? '');
      if (pd) pulse.style.opacity = (1 - pu).toFixed(2);
      svg.classList.toggle('lc-mortar-ready', ready);
      svg.classList.toggle('lc-mortar-off', a.near || !!a.held);
      svg.style.display = 'block';
      // The words under the circle while it is ready: how to fire it.
      const below = o.toScreen(eye, [a.x - Math.cos(far) * R * 1.05, gy, a.z - Math.sin(far) * R * 1.05]);
      setHidden(word, !ready || !below);
      if (below && ready) word.style.transform = `translate(${Math.round(below[0])}px, ${Math.round(below[1] + 6)}px) translateX(-50%)`;
      last = { x: a.x, z: a.z, loaded: part, held: !!a.held, near: a.near };
    },
    fire() {
      const m = o.piece ?? contentOf(o.empire, mortar);
      if (!m || !point) return false;
      const a = m.aim(point);
      if (!a) return false;
      if (a.near) {
        o.say?.(o.piece?.near() ?? lines.line('mortar.near'));
        return false;
      }
      if (a.wait > 0) {
        o.say?.(o.piece?.loading() ?? lines.line('mortar.loading'));
        svg.classList.remove('lc-mortar-shake');
        void svg.getBoundingClientRect();
        svg.classList.add('lc-mortar-shake');
        return false;
      }
      if (!m.fire(point)) return false;
      firedAt = t;
      wasLoaded = 0;
      return true;
    },
    drawn: () => last,
  };
}
