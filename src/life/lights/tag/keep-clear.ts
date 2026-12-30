// Tags over things at the helm, kept clear of each other (Look 09; Derek, 2026-12-27: "Dive and Moor overlap sometimes on
// the submarine"). Each tag is placed by whoever owns it, over its own thing, and two things may lie one over the other on
// the screen: her own word ("Dive") and the ring's by her side ("Moor"). Once a frame, when all are placed, this looks
// at them together: the first in the list stays, each after it goes up over what it would lie on, or under it where there is no room
// above. What stands still on the page (cards, buttons, the chart) is kept clear of too, sideways where that is nearer.

import { canvasBox, sizeOf, stillBox } from '@/life/lights/boxes';

export interface Box {
  l: number;
  t: number;
  r: number;
  b: number;
}

/** Pixels between two tags (the upper one's tail is 7 long), from a thing of the page, from the screen's sides and its top. */
const GAP = { tag: 9, page: 8, side: 8, top: 8 } as const;
/** A tag stands this far over its point (../sea/sea.css `.lc-sea-bubble`). */
const LIFT = 8;

const meets = (a: Box, b: Box, g: number): boolean => a.l < b.r + g && a.r > b.l - g && a.t < b.b + g && a.b > b.t - g;
const moved = (a: Box, x: number, y: number): Box => ({ l: a.l + x, t: a.t + y, r: a.r + x, b: a.b + y });

/**
 * How far to move each box, in their order, so none lies on one before it, on `fixed`, or off a screen `w` by `h`: the nearest place that is
 * free, up before down. A box with no free place stays where it is.
 */
export function clearOf(boxes: readonly Box[], fixed: readonly Box[], w: number, h: number): [number, number][] {
  const laid: Box[] = [];
  return boxes.map((q) => {
    const inX = Math.max(GAP.side - q.l, Math.min(0, w - GAP.side - q.r)), a = moved(q, inX, 0);
    const free = (c: Box): boolean => c.l >= GAP.side - 0.5 && c.r <= w - GAP.side + 0.5 && c.t >= GAP.top - 0.5 && c.b <= h - GAP.side + 0.5 && !laid.some((o) => meets(c, o, GAP.tag - 0.5)) && !fixed.some((o) => meets(c, o, GAP.page - 0.5));
    let best: [number, number] = [0, 0], cost = Infinity;
    const tries = (x: number, y: number, more: number): void => {
      const d = Math.abs(x) + Math.abs(y) + more;
      if (d < cost && free(moved(a, x, y))) [best, cost] = [[x, y], d];
    };
    tries(0, 0, 0);
    if (cost > 0) {
      // Every edge of what may be in the way: over it, under it, beside it, and the corners those make.
      const xs = [0], ups = [0], downs = [0];
      for (const [o, g] of [...laid.map((o) => [o, GAP.tag] as const), ...fixed.map((o) => [o, GAP.page] as const)]) {
        xs.push(o.l - g - a.r, o.r + g - a.l);
        ups.push(o.t - g - a.b);
        downs.push(o.b + g - a.t);
      }
      for (const x of xs) {
        for (const y of ups) tries(x, y, x ? 12 : 0);
        for (const y of downs) tries(x, y, (y ? 12 : 0) + (x ? 12 : 0));
      }
    }
    laid.push(moved(a, best[0], best[1]));
    return cost === Infinity ? [0, 0] : [best[0] + inX, best[1]];
  });
}

/** What of the page is kept clear of, looked for twice a second (each one's box is asked as `stillBox` has it). */
let found: { page: string; els: HTMLElement[]; until: number } | null = null;
const onThePage = (page: string): HTMLElement[] => {
  const now = performance.now();
  if (!found || found.page !== page || now > found.until) found = { page, els: [...document.querySelectorAll<HTMLElement>(page)], until: now + 500 };
  return found.els;
};

/** What stands on the page at the helm, and nothing over the sea may lie on. */
export const HELM_PAGE = '.lc-helm-missions, .lc-helm-column, .lc-helm-column-touch > .lc-places, .lc-helm-chart, .lc-trader-home, .lc-belt-item, .lc-helm-keys, .lc-ht-btn, .lc-treasure-corner, .lc-trail-btn, .lc-sea-keys-on, .lc-pass, .lc-foe-bar, .lc-own-bar, .lc-ask';

const standing = (page: string, c: DOMRect): Box[] => {
  const fixed: Box[] = [];
  for (const el of onThePage(page)) {
    const r = stillBox(el);
    if (r.width > 0) fixed.push({ l: r.left - c.left, r: r.right - c.left, t: r.top - c.top, b: r.bottom - c.top });
  }
  return fixed;
};

/** The nearest place to a point where a mark reaching `half` pixels each way lies on nothing of the helm's page. */
export function offPage(x: number, y: number, half: number, canvas: Element): [number, number] {
  const c = canvasBox(canvas), [[dx, dy]] = clearOf([{ l: x - half, r: x + half, t: y - half, b: y + half }], standing(HELM_PAGE, c), c.width, c.height) as [[number, number]];
  return [x + dx, y + dy];
}

const AT = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/;

/** The tags of a helm, the first the one that never gives way, and what of the page they keep clear of (selectors); every frame, after all are placed. */
export function keepClear(tags: readonly HTMLElement[], page: string, canvas: Element): void {
  const up: { el: HTMLElement; x: number; y: number }[] = [], boxes: Box[] = [];
  for (const el of tags) {
    if (el.hidden) continue;
    const m = AT.exec(el.style.transform);
    if (!m) continue;
    const x = Number(m[1]), y = Number(m[2]), { w, h } = sizeOf(el);
    if (!w) continue;
    up.push({ el, x, y });
    boxes.push({ l: x - w / 2, r: x + w / 2, t: y - LIFT - h, b: y - LIFT });
  }
  if (!up.length) return;
  const c = canvasBox(canvas);
  clearOf(boxes, standing(page, c), c.width, c.height).forEach(([dx, dy], i) => {
    if (dx || dy) up[i]!.el.style.transform = `translate(${Math.round(up[i]!.x + dx)}px, ${Math.round(up[i]!.y + dy)}px)`;
  });
}
