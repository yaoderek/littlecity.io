// Tapping the town's things (copied from the retired src/life/empire/taps.ts). Owner: Town.
//
// The interface calls `tapAt(stage, ray)` first for any click with no tool held; true means the town
// took the click (a ripe bubble was gathered). Each system that draws something tappable registers a
// TARGET: given the ray, how far along it the thing is hit (null: missed) and what to do. The nearest
// hit wins; a click that hits nothing but falls within NEAR_PX on the screen of a thing that says where it
// is drawn (`near`) counts as a tap on the nearest such (Home 02b: a tap that misses a hand or a bubble by
// a little builds nothing). Coins fly to the gold count, whose place on the screen the interface gives with
// `setCoinTarget` (and blocks to the tray's Blocks count with `setBlocksTarget`).

import type { LifeStage } from '@/life/api';
import { appView } from './view';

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
  /**
   * Where it is drawn, for a tap that misses it by a little: its centre and world radius (`r`), or a screen
   * size in CSS pixels (`px`) and a shift of its centre up the screen (`up`, CSS pixels) for a thing drawn
   * on the page over a point (a hand).
   */
  near?: { at: V3; r?: number; px?: number; up?: number };
  /**
   * (Slice 04f) It opens a card (a shipyard, a dock, a ship, a town): with a piece in hand the click is the piece's,
   * never the card's. Derek, 2026-12-16: "If you click on that square for the house, it'll open the shipyard instead
   * of placing a house."
   */
  card?: boolean;
  /**
   * (Sea 34) Taken whatever is in hand, and the pointer is a hand over it with no piece's preview under it: the
   * shipyard, whose own pieces a click opens (src/life/lights/ships/yard-hover.ts). Its `hit` misses where the click
   * is the builder's (a pale square of its next part).
   */
  always?: boolean;
  /** (Slice 04f) A ripe bubble: gathered as the pointer passes over it (`gatherAt`), no click needed. */
  gather?: boolean;
}

/** A tap this many CSS pixels at most beside a hand or a bubble counts as a tap on it. */
export const NEAR_PX = 20;

export type V3 = { x: number; y: number; z: number };

interface Registry {
  targets: Set<() => readonly TapTarget[]>;
  /** (Home 06a6) Squares marked for building: a tap on one is the builder's, whatever is drawn over it. */
  keeps: Set<(o: V3, d: V3) => boolean>;
}

const registries = new WeakMap<LifeStage, Registry>();
function registryOf(stage: LifeStage): Registry {
  let r = registries.get(stage);
  if (!r) registries.set(stage, (r = { targets: new Set(), keeps: new Set() }));
  return r;
}

const v3 = (p: Ray['origin']): V3 => (Array.isArray(p) ? { x: p[0]!, y: p[1]!, z: p[2]! } : (p as V3));

/**
 * A click with no tool held, as a ray from the eye (view.screenToRay). True when something of the
 * empire's was tapped (the interface then does nothing more with the click).
 */
export function tapAt(stage: LifeStage, ray: Ray, o: { held?: boolean } = {}): boolean {
  const best = takerAt(stage, ray, false, o.held === true);
  if (!best) return false;
  best.act();
  return true;
}

/**
 * (Home 06b7) Whether a click along this ray would be taken by a thing drawn over the town (a bubble, a hand: a
 * target that says where it is drawn), doing nothing. The pointer's preview of the piece in hand is not drawn
 * under it: a tap there gathers, it builds nothing. (The ground's own targets, the mist's tag among them, keep
 * the preview: the mist's soft refusal is the interface's.)
 */
export function tapsDrawn(stage: LifeStage, ray: Ray): boolean {
  return takerAt(stage, ray, true) !== null;
}

/**
 * (Platform 13) The thing drawn over the town that a click along this ray would take (a bubble, a hand, the
 * visitor: a target that says where it is drawn), doing nothing; null: none. The town view's
 * hover asks it, for the hand cursor (src/ui/lights/index.ts `hover`).
 */
export function tapTargetAt(stage: LifeStage, ray: Ray): TapTarget | null {
  return takerAt(stage, ray, true);
}

/**
 * The thing a click along this ray would tap, or null (the builder's: nothing of the town's, or a marked square).
 * `drawn`: only the things that say where they are drawn (`near`).
 */
function takerAt(stage: LifeStage, ray: Ray, drawn = false, held = false): TapTarget | null {
  const r = registries.get(stage);
  if (!r || r.targets.size === 0) return null;
  const o = v3(ray.origin), d0 = v3(ray.dir);
  const l = Math.hypot(d0.x, d0.y, d0.z) || 1;
  const d = { x: d0.x / l, y: d0.y / l, z: d0.z / l };
  // (Home 06a6) A tap on a square marked for building is the builder's: a find's hand drawn over the Orchard's
  // marked square ate the tap that should have planted its tree.
  for (const keep of r.keeps) if (keep(o, d)) return null;
  let best: TapTarget | null = null, bestT = Infinity;
  for (const list of r.targets) {
    for (const t of list()) {
      if ((drawn && !t.near && !t.always) || (held && t.card && !t.always)) continue;
      const at = t.hit(o, d);
      if (at !== null && at < bestT) {
        bestT = at;
        best = t;
      }
    }
  }
  return best ?? nearest(r, o, d);
}

/** (Slice 04f) A pointer passing this many CSS pixels at most beside a ripe bubble gathers it. */
export const GATHER_PX = 6;

/**
 * (Slice 04f) Derek, 2026-12-16: "Make collecting the bubbles … a hover instead of a click." The pointer resting along
 * this ray gathers the ripe bubble under it (or within GATHER_PX of its edge on the screen): true if one was.
 */
export function gatherAt(stage: LifeStage, ray: Ray): boolean {
  const r = registries.get(stage);
  if (!r || r.targets.size === 0) return false;
  const o = v3(ray.origin), d0 = v3(ray.dir);
  const l = Math.hypot(d0.x, d0.y, d0.z) || 1;
  const d = { x: d0.x / l, y: d0.y / l, z: d0.z / l };
  let best: TapTarget | null = null, bestT = Infinity;
  for (const list of r.targets) {
    for (const t of list()) {
      if (!t.gather) continue;
      const at = t.hit(o, d);
      if (at !== null && at < bestT) [bestT, best] = [at, t];
    }
  }
  best ??= nearest(r, o, d, GATHER_PX, true);
  if (!best) return false;
  best.act();
  return true;
}

/** The thing drawn nearest the click on the screen, within `px` (NEAR_PX) of its edge, or null (`gather`: only ripe bubbles). */
function nearest(r: Registry, o: V3, d: V3, px = NEAR_PX, gather = false): TapTarget | null {
  const toScreen = appView()?.worldToScreen;
  if (!toScreen) return null;
  const sc = (p: V3): readonly [number, number] | null => {
    const s = toScreen([p.x, p.y, p.z]);
    return Number.isFinite(s[0]) && Number.isFinite(s[1]) ? s : null;
  };
  // The click's place on the screen: any point along its ray is drawn there.
  const click = sc({ x: o.x + d.x * 5, y: o.y + d.y * 5, z: o.z + d.z * 5 });
  if (!click) return null;
  let best: TapTarget | null = null, bestD = Infinity;
  for (const list of r.targets) {
    for (const t of list()) {
      const n = t.near;
      if (!n || (gather && !t.gather)) continue;
      const c = sc(n.at);
      if (!c) continue;
      let size = n.px ?? 0;
      if (n.r) {
        const top = sc({ x: n.at.x, y: n.at.y + n.r, z: n.at.z });
        if (top) size += Math.hypot(top[0] - c[0], top[1] - c[1]);
      }
      const gap = Math.hypot(click[0] - c[0], click[1] - (c[1] - (n.up ?? 0))) - size;
      if (gap <= px && gap < bestD) {
        bestD = gap;
        best = t;
      }
    }
  }
  return best;
}

/** An empire system offers its tappable things (asked afresh at each tap). Returns the unregister. */
export function addTapTargets(stage: LifeStage, list: () => readonly TapTarget[]): () => void {
  const r = registryOf(stage);
  r.targets.add(list);
  return () => r.targets.delete(list);
}

/**
 * (Home 06a6) A system marks squares for building (the Orchard's six): `on(o, d)` says the ray (o, unit d) lands
 * on one. A tap there is never taken by the town, so the tool or the tray builds on it. Returns the unregister.
 */
export function addTapKeeps(stage: LifeStage, on: (o: V3, d: V3) => boolean): () => void {
  const r = registryOf(stage);
  r.keeps.add(on);
  return () => r.keeps.delete(on);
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

let logbookTarget: (() => readonly [x: number, y: number] | null) | null = null;

/**
 * The interface says where the logbook's button is on the screen (CSS pixels): a discovery's stars fly to it
 * (Derek, 2026-12-09: "I don't know what stars are"; the almanac they flew to is cut, Slice 03b).
 */
export function setLogbookTarget(fn: (() => readonly [x: number, y: number] | null) | null): void {
  logbookTarget = fn;
}

/** Where a discovery's stars fly to on the screen now, or null. */
export function logbookTargetNow(): readonly [number, number] | null {
  return logbookTarget?.() ?? null;
}
