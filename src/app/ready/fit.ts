// A prepared scene framed for the screen it is opened on: every point of its thing inside the part of the screen no bar or
// sheet covers. A camera given once for a wide screen leaves half of it off a phone's. Owner: Home.

import type { TownView } from '@/render/api';

type P = readonly [number, number, number];
/** The screen's free part: px off each edge. */
export interface Free {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** A tall narrow screen (a phone upright): the scenes' wide framing does not hold there. */
export const isTall = (): boolean => window.innerWidth < 600;

/** Looks at `points` (grid units) as near as they all fit, their middle in the middle of the free part. */
export function fitView(view: Pick<TownView, 'setCamera' | 'getCamera' | 'worldToScreen' | 'screenToRay'>, points: readonly P[], free: Free, most = 6): void {
  if (!points.length) return;
  const w = window.innerWidth - free.left - free.right, h = window.innerHeight - free.top - free.bottom;
  const box = (): { x: number; y: number; w: number; h: number } => {
    const at = points.map((p) => view.worldToScreen([p[0], p[1], p[2]])), xs = at.map((a) => a[0]), ys = at.map((a) => a[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  };
  const ground = (x: number, y: number): [number, number] => {
    const r = view.screenToRay(x, y), k = (0.6 - r.origin[1]) / r.dir[1];
    return [r.origin[0] + r.dir[0] * k, r.origin[2] + r.dir[2] * k];
  };
  // (Three turns: the size settles at the first, the place at the next.)
  for (let i = 0; i < 3; i++) {
    const b = box(), cam = view.getCamera();
    view.setCamera({ zoom: Math.min(most, cam.zoom * Math.min(w / Math.max(1, b.w), h / Math.max(1, b.h))) });
    const n = box(), from = ground(free.left + w / 2, free.top + h / 2), to = ground(n.x, n.y), c = view.getCamera().target;
    view.setCamera({ target: [c[0] + to[0] - from[0], c[1], c[2] + to[1] - from[1]] });
  }
}
