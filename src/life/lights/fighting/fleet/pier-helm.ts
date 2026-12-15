// (Lighthouses 08c) "Take the helm" over each ship of hers lying at her pier with its helm free (the won fort's
// jetty, her home pier), while she is at no helm: a clickable tag (../../tag/tag.ts), one a ship. (Sea 22b) Shown
// only over the ship under the pointer, over her own masthead (`pointedAt`). A click asks the helm job for that ship (src/empire/jobs/helm.ts
// `askHelm`) and takes the helm as the sea's wheel does (`window.__lc.sea.takeHelm()`, the handle the prepared
// scenes take it by). Put away with the sea's pills, a job, an eye in the sky or the map. Caps: CAP tags.
// (Sea 22c) The first boat's own wheel tag (src/life/lights/sea/start.ts) is folded in: while any ship of hers lies
// tagged here, the first boat is one more hull under the pointer, and her wheel shows only while she is the one
// pointed at (`firstBoatTag`), so one tag stands at a time. With no ship of hers by, her wheel stands as ever.

import { SEA_Y } from '@/core/grid';
import { askHelm } from '@/empire/jobs/helm';
import { drawnHullOf } from '@/empire/voyage/sailing';
import type { Voyage } from '@/empire/voyage/voyage';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { t } from '@/i18n';
import { actTag } from '@/life/lights/tag/tag';
import { appView, inJob } from '@/life/lights/view';
import seaLines from '@/life/lights/sea/sea.lines';
import type { FleetShipView } from './fleet.rules';

/** Tags at most; the tag's foot this high over the water (world units: over her masthead); lifted this many pixels a try. */
export const PIER_HELM = { cap: 6, up: 4.2, step: 8, tries: 24, pad: 4 } as const;

/** A rectangle on the screen (CSS pixels). */
export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const meets = (a: Rect, b: Rect, pad = 0): boolean => a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.y0 < b.y1 + pad && b.y0 < a.y1 + pad;

/** The ships that get a tag: hers lying at a pier (not out), not the one at the helm, never the first boat; none while she is at a helm. */
export function pierHelmShips(ships: readonly FleetShipView[], atHelm: boolean): FleetShipView[] {
  if (atHelm) return [];
  return ships.filter((s) => typeof s.ship === 'number' && s.kind !== 'first' && !s.out && !s.helm).slice(0, PIER_HELM.cap);
}

/**
 * Each tag's rectangle: its foot at its anchor (bottom middle), lifted a step at a time until it meets no hull's
 * rectangle and no tag stood before it (null: none found in `tries`, it is not shown).
 */
export function standTags(anchors: readonly { x: number; y: number }[], w: number, h: number, hulls: readonly Rect[]): (Rect | null)[] {
  const stood: Rect[] = [];
  return anchors.map((a) => {
    for (let i = 0; i < PIER_HELM.tries; i++) {
      const y1 = a.y - i * PIER_HELM.step;
      const r = { x0: a.x - w / 2, y0: y1 - h, x1: a.x + w / 2, y1 };
      if (hulls.some((q) => meets(r, q, PIER_HELM.pad)) || stood.some((q) => meets(r, q, PIER_HELM.pad))) continue;
      stood.push(r);
      return r;
    }
    return null;
  });
}

/**
 * (Sea 22b) The ship under the pointer: the one whose area (her hull up through her tag) holds it, the nearest
 * middle where they overlap; -1: none (or no pointer).
 */
export function pointedAt(p: { x: number; y: number } | null, areas: readonly Rect[]): number {
  if (!p) return -1;
  let best = -1, bd = Infinity;
  areas.forEach((r, i) => {
    if (p.x < r.x0 || p.x > r.x1 || p.y < r.y0 || p.y > r.y1) return;
    const d = Math.hypot(p.x - (r.x0 + r.x1) / 2, p.y - (r.y0 + r.y1) / 2);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

/** A hull as drawn, its four corners on the screen: their bounding rectangle. */
function hullRect(on: (p: [number, number, number]) => [number, number], s: { x: number; z: number; heading: number; kind: string }): Rect {
  const [long, beam] = drawnHullOf(s.kind as CraftKind);
  const a = (s.heading * Math.PI) / 180;
  // (Heading 0 is toward −z, as `headingOf`.)
  const fx = -Math.sin(a), fz = -Math.cos(a), sx = -fz, sz = fx;
  const r = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    const [x, y] = on([s.x + fx * (long / 2) * u + sx * (beam / 2) * v, SEA_Y + 0.6, s.z + fz * (long / 2) * u + sz * (beam / 2) * v]);
    r.x0 = Math.min(r.x0, x);
    r.y0 = Math.min(r.y0, y);
    r.x1 = Math.max(r.x1, x);
    r.y1 = Math.max(r.y1, y);
  }
  return r;
}

/** (Sea 22c) Her first boat's wheel: null, no ship of hers is tagged here (it stands as ever); else whether she is the hull under the pointer. */
let firstPointed: boolean | null = null;
/** (Sea 22c) Whether the first boat's wheel tag may stand (src/life/lights/sea/start.ts): see `firstPointed`. */
export function firstBoatTag(): boolean | null {
  return firstPointed;
}
/** Her first boat's wheel stands this high over the water (world units; ../../sea/start.ts sets it over her mast). */
const FIRST_UP = 2.2;

const takeTheHelm = (): void => void (globalThis as { __lc?: { sea?: { takeHelm?(): boolean } | null } }).__lc?.sea?.takeHelm?.();

/**
 * The tags, made in the sea's layer as asked for, one a ship. (Sea 22b) Only the ship under the pointer shows hers,
 * over her own masthead: ships lying side by side at a yard all tagged at once stood a pile of tags over nobody's.
 */
export class PierHelms {
  private tags = new Map<number, HTMLButtonElement>();
  /** Where the pointer is (client pixels), and the listener that keeps it. */
  private pointer: { x: number; y: number } | null = null;
  private onMove: ((e: PointerEvent) => void) | null = null;

  /** Each frame. `all`: every ship of hers as the fleet's rules see them; `hidden`: the sea's pills are put away. */
  update(voyage: Voyage | null, all: readonly FleetShipView[], hidden: boolean): void {
    const view = appView();
    const w = view?.canvas?.clientWidth ?? 0, h = view?.canvas?.clientHeight ?? 0;
    const ships = !voyage || hidden || inJob() || !view?.worldToScreen || view.getEyeCamera?.() || !w || !h ? [] : pierHelmShips(all, voyage.helm);
    if (!this.onMove && typeof window !== 'undefined') {
      this.onMove = (e) => void (this.pointer = { x: e.clientX, y: e.clientY });
      window.addEventListener('pointermove', this.onMove, { passive: true });
    }
    if (!ships.length || !voyage) {
      for (const el of this.tags.values()) el.hidden = true;
      firstPointed = null;
      return;
    }
    const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
    if (!layer) return;
    const on = (p: [number, number, number]): [number, number] => view!.worldToScreen!(p);
    const words = seaLines.line('sea.take-helm') || t('Take the helm');
    const tagOf = (id: number): HTMLButtonElement => {
      let el = this.tags.get(id);
      if (!el) {
        el = actTag({ ui: 'sea-take-helm', words, how: 'click', act: () => (askHelm(voyage, id) ? takeTheHelm() : undefined) });
        el.dataset.ship = String(id);
        el.hidden = true;
        layer.appendChild(el);
        this.tags.set(id, el);
      }
      return el;
    };
    // Her area: her hull as drawn, up through her masthead and the tag standing over it (so the pointer can reach it).
    const shown = [...this.tags.values()].find((el) => !el.hidden);
    const th = shown?.offsetHeight || 26;
    const anchors = ships.map((s) => {
      const [x, y] = on([s.x, SEA_Y + PIER_HELM.up, s.z]);
      return { x, y };
    });
    const areas = ships.map((s, i) => {
      const r = hullRect(on, s), a = anchors[i]!;
      return { x0: Math.min(r.x0, a.x - 20), y0: Math.min(r.y0, a.y - th - 16), x1: Math.max(r.x1, a.x + 20), y1: r.y1 };
    });
    // (Sea 22c) The first boat, last: her hull up through her own wheel tag.
    const fb = voyage.first;
    const fr = hullRect(on, { x: fb.x, z: fb.z, heading: fb.heading, kind: 'first' }), [fx, fy] = on([fb.x, SEA_Y + FIRST_UP, fb.z]);
    areas.push({ x0: Math.min(fr.x0, fx - 20), y0: Math.min(fr.y0, fy - th - 16), x1: Math.max(fr.x1, fx + 20), y1: fr.y1 });
    const box = (view!.canvas as { getBoundingClientRect?(): DOMRect } | undefined)?.getBoundingClientRect?.();
    const p = this.pointer && box ? { x: this.pointer.x - box.left, y: this.pointer.y - box.top } : null;
    const pointed = pointedAt(p, areas);
    firstPointed = pointed === ships.length;
    const i = pointed < ships.length ? pointed : -1;
    const id = i >= 0 ? (ships[i]!.ship as number) : -1;
    for (const [k, el] of this.tags) if (k !== id) el.hidden = true;
    if (i < 0) return;
    const el = tagOf(id);
    // Measured shown (hidden, a button has no size).
    el.hidden = false;
    const [r] = standTags([anchors[i]!], el.offsetWidth || 110, el.offsetHeight || 26, []);
    if (!r || r.x1 < 0 || r.y1 < 0 || r.x0 > w || r.y0 > h) {
      el.hidden = true;
      return;
    }
    // (The sea's pill stands with its foot at its point, 8 pixels up: ./sea.css.)
    el.style.transform = `translate(${Math.round((r.x0 + r.x1) / 2)}px, ${Math.round(r.y1 + 8)}px)`;
  }

  release(): void {
    for (const el of this.tags.values()) el.remove();
    this.tags.clear();
    if (this.onMove && typeof window !== 'undefined') window.removeEventListener('pointermove', this.onMove);
    this.onMove = null;
    this.pointer = null;
    firstPointed = null;
  }
}
