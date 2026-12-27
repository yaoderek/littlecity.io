// The glows above the mist (Sea, order 03). Owner: Sea.
//
// From the helm the cloud lies over the sea out to the horizon, and what she steers home by glows above it: home's fire
// and the lit lands' lights, each a warm glow with a soft halo on the cloud at its foot. (The lighthouses and the
// wonders stand over the mist as they are: ../lighthouses/towers.show.ts, render/mist.ts.)
//
// They are drawn on one canvas over the picture (the sea's layer), through the helm's eye: the mist is laid by the view
// over the world's own shapes, so a glow that must stand clear of it is drawn after it. A glow shrinks with distance as
// the eye sees it and is never under 14 pixels tall; at the end of far sight it thins away rather than stopping, and it
// thins as she comes up to the thing itself. Nothing here is saved or read by the rules.
// (Platform 33) Drawn again only when a glow moved or changed, and only the part they lay on is wiped (../drawn.ts).

import { Drawn, STEP } from '../drawn';

/** A glow is never under this many pixels tall. */
export const MIN_TALL = 14;
/** Columns over which a glow thins away at the end of far sight, and as she comes up to the thing itself. */
// (Look 09: from 22 columns off it still blazed over a town that stood there to be seen, and bleached its roofs.)
export const THIN = { far: 12, nearFrom: 30, nearTo: 62 } as const;
/** How much of a glow is left in broad day. */
const BY_DAY = 0.45;

export interface Standing {
  id: string;
  /** World columns, and the world heights of its foot (the cloud's top) and its head. */
  x: number;
  z: number;
  foot: number;
  head: number;
  /** Seen from this far whatever her far sight (left out: as far as that). */
  sight?: number;
  /** (World 21) It thins away this much further off (columns): a town in plain sight needs no glow laid over it. */
  clear?: number;
  /** Its place above the picture's top (the helm looks down at the sea): it glows at the top edge then, in its own direction. */
  top?: boolean;
}

export interface HorizonView {
  w: number;
  h: number;
  dt: number;
  /** Where a world point falls on the picture (CSS pixels), or null behind the eye. */
  project(p: readonly [number, number, number]): [number, number] | null;
  from: { x: number; z: number };
  /** How dark the hour is, 0 (day) to 1. */
  dark: number;
  /** Far sight now, columns. */
  sight: number;
  things: readonly Standing[];
}

/** How far under the picture's top edge a glow held there stands (CSS pixels). */
const TOP = 34;

/** How strongly a glow `d` columns off shows (0 to 1) with far sight `sight`. */
export function shows(d: number, sight: number, clear = 0): number {
  const far = Math.max(0, Math.min(1, (sight - d) / THIN.far));
  const near = Math.max(0, Math.min(1, (d - clear - THIN.nearFrom) / (THIN.nearTo - THIN.nearFrom)));
  return far * near;
}

/** A glow's height on the picture: as the eye sees it, never under MIN_TALL. */
export function tall(footY: number, headY: number): number {
  return Math.max(MIN_TALL, footY - headY);
}

export interface Horizon {
  draw(v: HorizonView): void;
  /** Nothing drawn (out of the helm). */
  clear(): void;
  /** For tests and pictures: what was drawn last (id, its height in pixels, how strongly). */
  drawn(): readonly { id: string; x: number; y: number; tall: number; alpha: number }[];
  dispose(): void;
}

export function createHorizon(layer: HTMLElement): Horizon {
  const canvas = document.createElement('canvas');
  canvas.className = 'lc-sea-horizon';
  // (Platform 35) Out of the page while it shows nothing: empty, it still kept a layer of the whole screen on the card.
  canvas.hidden = true;
  layer.prepend(canvas);
  const g = canvas.getContext('2d');
  let time = 0;
  const held = new Drawn();
  let last: { id: string; x: number; y: number; tall: number; alpha: number }[] = [];
  // Each glow's own presence, eased (so far sight widening brings them up, never a pop).
  const presence = new Map<string, number>();

  const glow = (x: number, y: number, r: number, a: number): void => {
    if (!g || a <= 0.01) return;
    held.covers(x - r, y - r, x + r, y + r);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(255, 240, 205, ${a})`);
    grad.addColorStop(0.25, `rgba(255, 205, 128, ${a * 0.75})`);
    grad.addColorStop(1, 'rgba(255, 205, 128, 0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const halo = (x: number, y: number, rx: number, ry: number, a: number): void => {
    if (!g || a <= 0.01) return;
    held.covers(x - rx, y - ry, x + rx, y + ry);
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    grad.addColorStop(0, `rgba(255, 214, 150, ${a})`);
    grad.addColorStop(0.5, `rgba(255, 196, 128, ${a * 0.45})`);
    grad.addColorStop(1, 'rgba(255, 190, 120, 0)');
    g.fillStyle = grad;
    g.fillRect(-rx, -rx, rx * 2, rx * 2);
    g.restore();
  };

  return {
    draw(v) {
      if (!g) return;
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      if (canvas.width !== Math.round(v.w * dpr) || canvas.height !== Math.round(v.h * dpr)) {
        canvas.width = Math.round(v.w * dpr);
        canvas.height = Math.round(v.h * dpr);
      }
      time += v.dt;
      held.begin().of(canvas.width).of(canvas.height);
      last = [];
      const seenNow = new Set<string>();
      // Far ones first, so a near glow stands over a far one's halo.
      const order = [...v.things].map((s) => ({ s, d: Math.hypot(s.x - v.from.x, s.z - v.from.z) })).sort((a, b) => b.d - a.d);
      for (const { s, d } of order) {
          const want = shows(d, Math.max(v.sight, s.sight ?? 0), s.clear) * (BY_DAY + (1 - BY_DAY) * v.dark);
        const was = presence.get(s.id) ?? (time < 0.5 ? want : 0);
        const a = was + (want - was) * Math.min(1, v.dt * 2.2);
        if (a < 0.004 && want <= 0) {
          presence.delete(s.id);
          continue;
        }
        presence.set(s.id, a);
        seenNow.add(s.id);
        const foot = v.project([s.x, s.foot, s.z]);
        const head = v.project([s.x, s.head, s.z]);
        if (!foot || !head) continue;
        const hpx = tall(foot[1], head[1]);
        const footY = s.top ? Math.max(foot[1], TOP + hpx) : foot[1];
        if (foot[0] < -200 || foot[0] > v.w + 200 || footY < -50 || foot[1] - hpx > v.h + 50) continue;
        const x = foot[0];
        last.push({ id: s.id, x, y: footY - hpx, tall: hpx, alpha: a });
        held.of(x, STEP).of(footY, STEP).of(hpx, STEP).of(a, 1 / 256);
      }
      for (const id of presence.keys()) if (!seenNow.has(id)) presence.delete(id);
      canvas.hidden = last.length === 0;
      if (held.same()) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      held.wipe(g);
      for (const { x, y, tall: hpx, alpha: a } of last) {
        const r = Math.max(22, Math.min(60, hpx * 2.2));
        halo(x, y + hpx, r * 3.4, r * 0.6, 0.5 * a);
        glow(x, y + hpx * 0.5, r, 0.75 * a);
      }
    },
    clear() {
      if (g) held.wipe(g);
      held.forget();
      canvas.hidden = true;
      last = [];
      presence.clear();
      time = 0;
    },
    drawn: () => last,
    dispose() {
      canvas.remove();
    },
  };
}
