// Tapping the town's things (copied from the retired src/life/empire/taps.ts). Owner: Town.
//
// The interface calls `tapAt(stage, ray)` first for any click with no tool held; true means the town
// took the click (a ripe bubble was gathered). Each system that draws something tappable registers a
// TARGET: given the ray, how far along it the thing is hit (null: missed) and what to do. The nearest
// hit wins. Coins fly to the gold count, whose place on the screen the interface gives with
// `setCoinTarget` (and blocks to the tray's Blocks count with `setBlocksTarget`).

import type { LifeStage } from '@/life/api';

export interface Ray {
  origin: readonly [number, number, number] | { x: number; y: number; z: number };
  dir: readonly [number, number, number] | { x: number; y: number; z: number };
}

/** A thing in the town that can be tapped. */
export interface TapTarget {
  /** How far along the ray it is hit (smaller is nearer the eye), or null. */
  hit(o: V3, d: V3): number | null;
  /** Do it. */
  act(): void;
}

export type V3 = { x: number; y: number; z: number };

interface Registry {
  targets: Set<() => readonly TapTarget[]>;
}

const registries = new WeakMap<LifeStage, Registry>();
function registryOf(stage: LifeStage): Registry {
  let r = registries.get(stage);
  if (!r) registries.set(stage, (r = { targets: new Set() }));
  return r;
}

const v3 = (p: Ray['origin']): V3 => (Array.isArray(p) ? { x: p[0]!, y: p[1]!, z: p[2]! } : (p as V3));

/**
 * A click with no tool held, as a ray from the eye (view.screenToRay). True when something of the
 * empire's was tapped (the interface then does nothing more with the click).
 */
export function tapAt(stage: LifeStage, ray: Ray): boolean {
  const r = registries.get(stage);
  if (!r || r.targets.size === 0) return false;
  const o = v3(ray.origin), d0 = v3(ray.dir);
  const l = Math.hypot(d0.x, d0.y, d0.z) || 1;
  const d = { x: d0.x / l, y: d0.y / l, z: d0.z / l };
  let best: TapTarget | null = null, bestT = Infinity;
  for (const list of r.targets) {
    for (const t of list()) {
      const at = t.hit(o, d);
      if (at !== null && at < bestT) {
        bestT = at;
        best = t;
      }
    }
  }
  if (!best) return false;
  best.act();
  return true;
}

/** An empire system offers its tappable things (asked afresh at each tap). Returns the unregister. */
export function addTapTargets(stage: LifeStage, list: () => readonly TapTarget[]): () => void {
  const r = registryOf(stage);
  r.targets.add(list);
  return () => r.targets.delete(list);
}

/**
 * A sphere of radius `r` round `c` against a ray (o, unit d): how far along the ray it is first met, or
 * null. Things are tapped by a generous sphere: fingers are big.
 */
export function hitSphere(o: V3, d: V3, c: V3, r: number): number | null {
  const ox = c.x - o.x, oy = c.y - o.y, oz = c.z - o.z;
  const t = ox * d.x + oy * d.y + oz * d.z;
  if (t < 0) return null;
  const px = o.x + d.x * t - c.x, py = o.y + d.y * t - c.y, pz = o.z + d.z * t - c.z;
  const miss = px * px + py * py + pz * pz;
  return miss <= r * r ? t - Math.sqrt(r * r - miss) : null;
}

// ─────────────────────────────────────────────────── the coin count's place ──

let coinTarget: (() => readonly [x: number, y: number] | null) | null = null;

/**
 * The interface says where the gold count is on the screen (CSS pixels from the canvas's top left), so
 * coins fly to it. Null: they fly up toward the top right of the view.
 */
export function setCoinTarget(fn: (() => readonly [x: number, y: number] | null) | null): void {
  coinTarget = fn;
}

/** Where coins fly to on the screen now, or null. */
export function coinTargetNow(): readonly [number, number] | null {
  return coinTarget?.() ?? null;
}

let blocksTarget: (() => readonly [x: number, y: number] | null) | null = null;

/** The interface says where the tray's Blocks count is on the screen (CSS pixels), so blocks won fly to it. */
export function setBlocksTarget(fn: (() => readonly [x: number, y: number] | null) | null): void {
  blocksTarget = fn;
}

/** Where blocks fly to on the screen now, or null. */
export function blocksTargetNow(): readonly [number, number] | null {
  return blocksTarget?.() ?? null;
}

let almanacTarget: (() => readonly [x: number, y: number] | null) | null = null;

/**
 * The interface says where the almanac's button is on the screen (CSS pixels): a discovery's stars fly to it
 * (a discovery is a new page in the almanac; Derek, 2026-12-09: "I don't know what stars are").
 */
export function setAlmanacTarget(fn: (() => readonly [x: number, y: number] | null) | null): void {
  almanacTarget = fn;
}

/** Where a discovery's stars fly to on the screen now, or null. */
export function almanacTargetNow(): readonly [number, number] | null {
  return almanacTarget?.() ?? null;
}
