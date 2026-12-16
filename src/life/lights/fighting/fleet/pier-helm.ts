// (Lighthouses 08c) "Take the helm" over a ship of hers while she is at no helm: a clickable tag (../../tag/tag.ts),
// one a ship. (Sea 22b) Shown only over the ship under the pointer, over her own masthead (`pointedAt`). A click (or
// E) asks the helm job for that ship (src/empire/jobs/helm.ts `askHelm`) and takes the helm as the sea's wheel does
// (`window.__lc.sea.takeHelm()`, the handle the prepared scenes take it by). Put away with the sea's pills, a job,
// an eye in the sky or the map. Caps: PIER_HELM.cap tags.
// (Slice 05b, Derek 2026-12-15: "whenever you hover over any ship, it should offer the option of taking the helm")
// Every ship of hers, the first boat too, wherever she lies: at a pier, lying off, following. The hull under the
// pointer wears her outline on the water (the helm ring's pencil, swelling once as it comes to her) and the tag.
// (Sea 22c) The sea's own wheel tag (src/life/lights/sea/start.ts, over the voyage's craft) is folded in: while any
// other ship of hers is tagged here, the craft is one more hull under the pointer, and the wheel shows only while
// she is the one pointed at (`firstBoatTag`), so one tag stands at a time. With no other ship, the wheel stands as ever.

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
export const PIER_HELM = { cap: 12, up: 4.2, step: 8, tries: 24, pad: 4 } as const;

/** A rectangle on the screen (CSS pixels). */
export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const meets = (a: Rect, b: Rect, pad = 0): boolean => a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.y0 < b.y1 + pad && b.y0 < a.y1 + pad;

/**
 * The ships that get a tag (Slice 05b: every ship of hers, wherever she lies): afloat where she is known, not the
 * one at the helm, and not `wheel`, the craft the sea's own wheel tag stands over (the voyage's: her first boat, or
 * the ship she was last at the helm of); none while she is at a helm.
 */
export function pierHelmShips(ships: readonly FleetShipView[], atHelm: boolean, wheel: 'first' | number = 'first'): FleetShipView[] {
  if (atHelm) return [];
  return ships.filter((s) => s.ship !== wheel && !s.helm && Number.isFinite(s.x) && Number.isFinite(s.z)).slice(0, PIER_HELM.cap);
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

/** (Sea 22c) The sea's wheel: null, no other ship of hers is tagged here (it stands as ever); else whether hers is the hull under the pointer. */
let firstPointed: boolean | null = null;
/** (Sea 22c) Whether the sea's wheel tag may stand (src/life/lights/sea/start.ts): see `firstPointed`. */
export function firstBoatTag(): boolean | null {
  return firstPointed;
}
/** The wheel stands this high over the water (world units; ../../sea/start.ts sets it over her mast). */
const FIRST_UP = 2.2;

const sea = (): { takeHelm?(): boolean } | null | undefined => (globalThis as { __lc?: { sea?: { takeHelm?(): boolean } | null } }).__lc?.sea;
const takeTheHelm = (): void => void sea()?.takeHelm?.();

/**
 * (Slice 05b) Her hull's outline on the water, round her drawn hull a little wide: a long rounded shape, fuller
 * astern, coming to a soft point at her bow. Points along her (`n` of them), as (along, across) in her own columns.
 */
export function hullRing(long: number, beam: number, n = 28): [number, number][] {
  const L = long / 2 + 0.35, B = beam / 2 + 0.3;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    // (Bow at c = 1: the beam narrows toward it, so the shape reads as a hull and not an egg.)
    const w = B * (1 - 0.32 * Math.max(0, c) ** 2);
    return [c * L, s * w] as [number, number];
  });
}

/**
 * The tags, made in the sea's layer as asked for, one a ship. (Sea 22b) Only the ship under the pointer shows hers,
 * over her own masthead: ships lying side by side at a yard all tagged at once stood a pile of tags over nobody's.
 * (Slice 05b) Every ship of hers, wherever she lies (at a pier, lying off, following): the one under the pointer
 * wears her outline on the water and the tag; a click on it or E takes her helm. The sea's own wheel (over the
 * voyage's craft) is one more hull under the pointer, outlined the same.
 */
export class PierHelms {
  private tags = new Map<string, HTMLButtonElement>();
  /** Where the pointer is (client pixels), and the listener that keeps it. */
  private pointer: { x: number; y: number } | null = null;
  private onMove: ((e: PointerEvent) => void) | null = null;
  private onKey: ((e: KeyboardEvent) => void) | null = null;
  /** What E does now (the ship under the pointer), or null. */
  private hovered: (() => void) | null = null;
  private ring: { svg: SVGSVGElement; under: SVGPathElement; line: SVGPathElement } | null = null;
  /** Which hull the outline is round ('' none): it swells once as it comes to a new one. */
  private ringOn = '';

  private outline(layer: HTMLElement, d: string | null, who: string): void {
    if (!this.ring && d) {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'lc-sea-ring lc-ship-hover');
      svg.dataset.ui = 'ship-hover';
      const under = document.createElementNS(NS, 'path');
      under.setAttribute('class', 'lc-sea-ring-under');
      const line = document.createElementNS(NS, 'path');
      line.setAttribute('class', 'lc-sea-ring-line');
      svg.append(under, line);
      layer.appendChild(svg);
      this.ring = { svg, under, line };
    }
    const r = this.ring;
    if (!r) return;
    if (r.svg.parentElement !== layer) layer.appendChild(r.svg);
    if (!d) {
      r.svg.style.display = 'none';
      this.ringOn = '';
      return;
    }
    r.svg.style.display = 'block';
    r.under.setAttribute('d', d);
    r.line.setAttribute('d', d);
    if (this.ringOn !== who) {
      this.ringOn = who;
      r.svg.classList.remove('lc-sea-ring-on');
      void r.svg.getBoundingClientRect();
      r.svg.classList.add('lc-sea-ring-on');
    }
  }

  /** Each frame. `all`: every ship of hers as the fleet's rules see them; `hidden`: the sea's pills are put away. */
  update(voyage: Voyage | null, all: readonly FleetShipView[], hidden: boolean): void {
    const view = appView();
    const w = view?.canvas?.clientWidth ?? 0, h = view?.canvas?.clientHeight ?? 0;
    const off = !voyage || hidden || inJob() || !view?.worldToScreen || !!view.getEyeCamera?.() || !w || !h || voyage.helm;
    if (!this.onMove && typeof window !== 'undefined') {
      this.onMove = (e) => void (this.pointer = { x: e.clientX, y: e.clientY });
      window.addEventListener('pointermove', this.onMove, { passive: true });
      this.onKey = (e) => {
        if (!this.hovered || e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.key !== 'e' && e.key !== 'E')) return;
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        e.preventDefault();
        const act = this.hovered;
        this.hovered = null;
        act();
      };
      window.addEventListener('keydown', this.onKey);
    }
    const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
    const none = (): void => {
      for (const el of this.tags.values()) el.hidden = true;
      if (layer) this.outline(layer, null, '');
      this.hovered = null;
    };
    if (off || !voyage || !layer) {
      firstPointed = null;
      return none();
    }
    const wheel: 'first' | number = voyage.craft.kind === 'first' || voyage.craft.ship === null ? 'first' : voyage.craft.ship;
    const ships = pierHelmShips(all, voyage.helm, wheel);
    const on = (p: [number, number, number]): [number, number] => view!.worldToScreen!(p);
    const words = seaLines.line('sea.take-helm') || t('Take the helm');
    const take = (ship: 'first' | number): void => {
      // (The first boat, when another craft is the voyage's: asked for as the helm job's `true`, src/empire/jobs/helm.ts.)
      if (askHelm(voyage, ship === 'first' ? (true as unknown as number) : ship)) takeTheHelm();
    };
    const tagOf = (ship: 'first' | number): HTMLButtonElement => {
      const k = String(ship);
      let el = this.tags.get(k);
      if (!el) {
        el = actTag({ ui: 'sea-take-helm', words, how: 'e', act: () => take(ship) });
        el.dataset.ship = k;
        el.hidden = true;
        layer.appendChild(el);
        this.tags.set(k, el);
      }
      return el;
    };
    // Her area: her hull as drawn, up through her masthead and the tag standing over it (so the pointer can reach it).
    const shown = [...this.tags.values()].find((el) => !el.hidden);
    const th = shown?.offsetHeight || 26;
    const anchors = ships.map((s) => {
      const [x, y] = on([s.x, SEA_Y + (s.kind === 'first' ? FIRST_UP : PIER_HELM.up), s.z]);
      return { x, y };
    });
    const areas = ships.map((s, i) => {
      const r = hullRect(on, s), a = anchors[i]!;
      return { x0: Math.min(r.x0, a.x - 20), y0: Math.min(r.y0, a.y - th - 16), x1: Math.max(r.x1, a.x + 20), y1: r.y1 };
    });
    // (Sea 22c) The voyage's craft, last: her hull up through the sea's own wheel tag.
    const fb = voyage.boat;
    const wk = { x: fb.x, z: fb.z, heading: fb.heading, kind: voyage.craft.kind };
    const fr = hullRect(on, wk), [fx, fy] = on([fb.x, SEA_Y + FIRST_UP, fb.z]);
    // (Not yet mended, she has no wheel: an area nobody can point at.)
    areas.push(voyage.repaired ? { x0: Math.min(fr.x0, fx - 20), y0: Math.min(fr.y0, fy - th - 16), x1: Math.max(fr.x1, fx + 20), y1: fr.y1 } : { x0: 0, y0: 0, x1: -1, y1: -1 });
    const box = (view!.canvas as { getBoundingClientRect?(): DOMRect } | undefined)?.getBoundingClientRect?.();
    const p = this.pointer && box ? { x: this.pointer.x - box.left, y: this.pointer.y - box.top } : null;
    // (Off the canvas, over the page's own buttons: nothing is pointed at.)
    const overPage = p && typeof document !== 'undefined' && this.pointer ? document.elementFromPoint(this.pointer.x, this.pointer.y) : null;
    const free = !overPage || overPage === view!.canvas || !!overPage.closest?.('[data-ui="sea"]');
    const pointed = free ? pointedAt(p, areas) : -1;
    firstPointed = ships.length ? pointed === ships.length : null;
    // Her outline on the water, round the hull pointed at.
    const hull = pointed < 0 ? null : pointed < ships.length ? ships[pointed]! : wk;
    let d: string | null = null;
    if (hull) {
      const [long, beam] = drawnHullOf(hull.kind as CraftKind);
      const a = (hull.heading * Math.PI) / 180, fx2 = -Math.sin(a), fz2 = -Math.cos(a);
      d = '';
      for (const [u, v] of hullRing(long, beam)) {
        const [x, y] = on([hull.x + fx2 * u - fz2 * v, SEA_Y + 0.05, hull.z + fz2 * u + fx2 * v]);
        d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      d += 'Z';
    }
    this.outline(layer, d, pointed < 0 ? '' : pointed < ships.length ? String(ships[pointed]!.ship) : 'wheel');
    const i = pointed < ships.length ? pointed : -1;
    const id = i >= 0 ? String(ships[i]!.ship) : '';
    for (const [k, el] of this.tags) if (k !== id) el.hidden = true;
    // E takes the hovered ship's helm (the wheel's own: the sea's takeHelm, as its tag does).
    this.hovered = pointed < 0 ? null : i >= 0 ? (() => take(ships[i]!.ship)) : takeTheHelm;
    if (i < 0) return;
    const el = tagOf(ships[i]!.ship);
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
    this.ring?.svg.remove();
    this.ring = null;
    if (this.onMove && typeof window !== 'undefined') window.removeEventListener('pointermove', this.onMove);
    if (this.onKey && typeof window !== 'undefined') window.removeEventListener('keydown', this.onKey);
    this.onMove = null;
    this.onKey = null;
    this.hovered = null;
    this.pointer = null;
    firstPointed = null;
  }
}
