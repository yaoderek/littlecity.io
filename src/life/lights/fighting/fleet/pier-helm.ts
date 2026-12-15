// (Lighthouses 08c) "Take the helm" over each ship of hers lying at her pier with its helm free (the won fort's
// jetty, her home pier), while she is at no helm: a clickable tag (../../tag/tag.ts), one a ship, each stood clear
// of every hull on the screen and of the others. A click asks the helm job for that ship (src/empire/jobs/helm.ts
// `askHelm`) and takes the helm as the sea's wheel does (`window.__lc.sea.takeHelm()`, the handle the prepared
// scenes take it by). Put away with the sea's pills, a job, an eye in the sky or the map. Caps: CAP tags.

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

const takeTheHelm = (): void => void (globalThis as { __lc?: { sea?: { takeHelm?(): boolean } | null } }).__lc?.sea?.takeHelm?.();

/** The tags, made in the sea's layer as asked for, one a ship. */
export class PierHelms {
  private tags = new Map<number, HTMLButtonElement>();

  /** Each frame. `all`: every ship of hers as the fleet's rules see them; `hidden`: the sea's pills are put away. */
  update(voyage: Voyage | null, all: readonly FleetShipView[], hidden: boolean): void {
    const view = appView();
    const w = view?.canvas?.clientWidth ?? 0, h = view?.canvas?.clientHeight ?? 0;
    const ships = !voyage || hidden || inJob() || !view?.worldToScreen || view.getEyeCamera?.() || !w || !h ? [] : pierHelmShips(all, voyage.helm);
    const want = new Set(ships.map((s) => s.ship as number));
    for (const [id, el] of this.tags) if (!want.has(id)) el.hidden = true;
    if (!ships.length || !voyage) return;
    const layer = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[data-ui="sea"]');
    if (!layer) return;
    const on = (p: [number, number, number]): [number, number] => view!.worldToScreen!(p);
    const words = seaLines.line('sea.take-helm') || t('Take the helm');
    const els = ships.map((s) => {
      const id = s.ship as number;
      let el = this.tags.get(id);
      if (!el) {
        el = actTag({ ui: 'sea-take-helm', words, how: 'click', act: () => (askHelm(voyage, id) ? takeTheHelm() : undefined) });
        el.dataset.ship = String(id);
        layer.appendChild(el);
        this.tags.set(id, el);
      }
      return el;
    });
    // Measured shown (hidden, a button has no size).
    for (const el of els) el.hidden = false;
    const hulls = all.filter((s) => s.kind !== 'first' || !s.helm).map((s) => hullRect(on, s));
    const anchors = ships.map((s) => {
      const [x, y] = on([s.x, SEA_Y + PIER_HELM.up, s.z]);
      return { x, y };
    });
    const tw = Math.max(...els.map((el) => el.offsetWidth || 110)), th = Math.max(...els.map((el) => el.offsetHeight || 26));
    standTags(anchors, tw, th, hulls).forEach((r, i) => {
      const el = els[i]!;
      if (!r || r.x1 < 0 || r.y1 < 0 || r.x0 > w || r.y0 > h) {
        el.hidden = true;
        return;
      }
      // (The sea's pill stands with its foot at its point, 8 pixels up: ./sea.css.)
      el.style.transform = `translate(${Math.round((r.x0 + r.x1) / 2)}px, ${Math.round(r.y1 + 8)}px)`;
    });
  }

  release(): void {
    for (const el of this.tags.values()) el.remove();
    this.tags.clear();
  }
}
