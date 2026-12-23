// Where the town's own figures stand and how they walk (src/life/lights): the ground's height at a
// column, and a way from one place to another along the walking graph (the residents' own routes,
// src/life/people/route.ts and track.ts), so a settler never walks through a house or a tree. Where
// the graph has no way (no dressing yet, a test), a straight line over the ground. Pure but for the
// router's memory.

import { CELL_H, columnIndex, inColumnBounds, key } from '@/core/grid';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { walksOf, type Walks } from '@/resolve/walks';
import { createRouter, type Router } from '../people/route';
import { outdoorRoute, trackOf } from '../people/track';
import type { Pt } from './walker';

export interface P2 {
  x: number;
  z: number;
}

/** The ground's height (world y) at a point: the terrain's level there (0 over water). */
export function groundY(shape: ShapePlan | null, x: number, z: number): number {
  const cx = Math.floor(x), cz = Math.floor(z);
  if (!shape || !inColumnBounds(cx, cz)) return CELL_H;
  return (shape.terrain.height[columnIndex(cx, cz)] ?? 1) * CELL_H;
}

/** True where the column is land (height over 0). */
export function isLand(shape: ShapePlan, x: number, z: number): boolean {
  const cx = Math.floor(x), cz = Math.floor(z);
  return inColumnBounds(cx, cz) && (shape.terrain.height[columnIndex(cx, cz)] ?? 0) > 0;
}

/** The walking graph's node nearest a point on the ground (within `r` columns), or -1. */
export function nodeNear(nav: Walks, shape: ShapePlan, p: P2, r = 4): number {
  const x0 = Math.floor(p.x), z0 = Math.floor(p.z);
  let best = -1, bd = Infinity;
  for (let dz = -r; dz <= r; dz++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = x0 + dx, z = z0 + dz;
      if (!inColumnBounds(x, z)) continue;
      const h = shape.terrain.height[columnIndex(x, z)] ?? 0;
      for (const y of [h, h + 1, h - 1]) {
        if (y < 0) continue;
        const n = nav.nodeAt.get(key(x, y, z));
        if (n === undefined) continue;
        const d = Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) + (y === h ? 0 : 0.5);
        if (d < bd) {
          bd = d;
          best = n;
        }
        break;
      }
    }
  }
  return best;
}

/** A straight line over the ground from a to b, a point every half column. */
export function straight(shape: ShapePlan | null, a: P2, b: P2): Pt[] {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
  const out: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n;
    out.push({ x, y: groundY(shape, x, z), z });
  }
  return out;
}

/** Ways over one town's walking graph. */
export class Paths {
  private router: Router | null = null;
  private nav: Walks | null = null;
  shape: ShapePlan | null = null;

  /** The town changed. */
  sync(shape: ShapePlan, dressing: DressingPlan | null): void {
    this.shape = shape;
    const nav = dressing ? walksOf(dressing) : null;
    if (nav && nav !== this.nav) {
      this.nav = nav;
      this.router = nav.size > 0 ? createRouter(nav) : null;
    }
  }

  /** The way from a to b (not including a): along the graph where it has one, else straight. */
  way(a: P2, b: P2): Pt[] {
    const shape = this.shape;
    const nav = this.nav, router = this.router;
    if (shape && nav && router && Math.hypot(b.x - a.x, b.z - a.z) > 2.5) {
      const from = nodeNear(nav, shape, a), to = nodeNear(nav, shape, b);
      if (from >= 0 && to >= 0 && from !== to && nav.part(from) === nav.part(to)) {
        const t = trackOf(nav, [outdoorRoute(nav, router, from, to, true)], false);
        if (t) {
          const out: Pt[] = [];
          // Onto the graph, along it (a point every quarter column or so), and off it to the place.
          out.push(...straight(shape, a, { x: t.x[0]!, z: t.z[0]! }));
          // Every sample over a step or a rise (a hop's arc, a ladder, stairs), else one in five.
          for (let i = 0; i < t.x.length; i++) {
            const act = t.act[i] ?? null;
            const rise = i > 0 && Math.abs(t.y[i]! - t.y[i - 1]!) > 1e-4;
            const after = i + 1 < t.x.length && (t.act[i + 1] !== null || Math.abs(t.y[i + 1]! - t.y[i]!) > 1e-4);
            if (i % 5 === 0 || act !== null || rise || after) out.push(act ? { x: t.x[i]!, y: t.y[i]!, z: t.z[i]!, act } : { x: t.x[i]!, y: t.y[i]!, z: t.z[i]! });
          }
          const last = t.x.length - 1;
          out.push({ x: t.x[last]!, y: t.y[last]!, z: t.z[last]! });
          out.push(...straight(shape, { x: t.x[last]!, z: t.z[last]! }, b));
          return out;
        }
      }
    }
    return straight(shape, a, b);
  }
}
