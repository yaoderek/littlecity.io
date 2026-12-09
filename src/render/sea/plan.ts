// The sea view's decisions, as pure functions (design section 9.5): how much of each region to draw
// within the budgets, how far the camera may go, when the chart takes over, and what is under a
// point of the screen. No Three.js, no DOM: tested in Node.

import { CELL_H, SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { CHANNEL, REGION, SEA, SEA_REGIONS, type RegionId } from '@/empire/api';
import type { CameraPose } from '../api';
import type { SeaBounds } from '../camera';

/**
 * How much of a region is drawn (design 9.5's full, masses and outline, with one more step between):
 * full; masses (the real ground, plain building masses); lite (square ground and masses, a few
 * thousand triangles); outline (the ground in pencil).
 */
export type Detail = 'full' | 'masses' | 'lite' | 'outline';

/** Triangles for every region but the focus (design 9.5). */
export const BUDGET_DESKTOP = 1_500_000;
export const BUDGET_PHONE = 150_000;
/** Regions within this many rings of the focus are drawn in full; within OUTLINE_FROM − 1, as masses; beyond, an outline. */
export const FULL_RINGS = 2;
export const OUTLINE_FROM = 6;
/** Regions beyond this many rings are not drawn at all (the horizon). */
export const HORIZON_RINGS = 12;

/** Rings of regions between the focus and a region at this render-space corner (Chebyshev). */
export function ringOf(offset: readonly [number, number]): number {
  return Math.max(Math.abs(Math.round(offset[0] / REGION)), Math.abs(Math.round(offset[1] / REGION)));
}

export interface DetailAsk {
  id: RegionId;
  offset: readonly [number, number];
  /** Triangles each drawing costs (known once built, otherwise a guess). */
  cost: Record<Detail, number>;
  /** Not inked: mist, not drawn. */
  hidden?: boolean;
  /** What it is drawn at now: kept, where the budget allows, before anything else is raised to it (no flip-flop as costs become known). */
  shown?: Detail | null;
}

/**
 * The detail of each region, nearest first, within `budget` triangles: full within FULL_RINGS (unless
 * `rough`), masses within OUTLINE_FROM, an outline beyond; a region that does not fit steps down, and
 * one that fits in no form is not drawn (null).
 */
export function planDetail(asks: readonly DetailAsk[], budget: number, rough: boolean, chart = false): Map<RegionId, Detail | null> {
  const order = [...asks].sort((a, b) => ringOf(a.offset) - ringOf(b.offset) || Math.hypot(...a.offset) - Math.hypot(...b.offset) || a.id - b.id);
  const out = new Map<RegionId, Detail | null>();
  // Nearest the most; the real ground (masses) only within reach of a full drawing; lite out to the
  // outline's rings. The rough levels never draw a region in full. On the chart (`chart`) no island is
  // drawn in pencil: every one stands in its land's colours.
  const tiers = (ring: number): Detail[] =>
    ring <= FULL_RINGS ? (rough ? ['masses', 'lite', 'outline'] : ['full', 'masses', 'lite', 'outline']) : ring <= FULL_RINGS + 1 ? ['masses', 'lite', 'outline'] : ring < OUTLINE_FROM ? ['lite', 'outline'] : ['outline'];
  const wantsOf = (ring: number): Detail[] => (chart ? tiers(ring).map((d) => (d === 'outline' ? 'lite' : d)).filter((d, i, all) => all.indexOf(d) === i) : tiers(ring));
  // First every region at its cheapest, nearest first, so the horizon is never left empty; then what is
  // left of the budget goes to the nearest, each taking the most it can.
  let spent = 0;
  const drawn: DetailAsk[] = [];
  for (const a of order) {
    const ring = ringOf(a.offset);
    const least = wantsOf(ring).at(-1)!;
    if (a.hidden || ring > HORIZON_RINGS || spent + a.cost[least] > budget) {
      out.set(a.id, null);
      continue;
    }
    out.set(a.id, least);
    spent += a.cost[least];
    drawn.push(a);
  }
  // Those already drawn above their least keep it first; then the rest, nearest first.
  const keep = (a: DetailAsk): number => (a.shown && a.shown !== out.get(a.id) && wantsOf(ringOf(a.offset)).includes(a.shown) ? 0 : 1);
  drawn.sort((a, b) => keep(a) - keep(b));
  for (const a of drawn) {
    const least = out.get(a.id)!;
    for (const w of wantsOf(ringOf(a.offset))) {
      if (w === least) break;
      const extra = a.cost[w] - a.cost[least];
      if (spent + extra <= budget) {
        out.set(a.id, w);
        spent += extra;
        break;
      }
    }
  }
  return out;
}

/** A guess at a full drawing's triangles before it is built: the ground, and so much a structure. */
export function guessFull(structures: number): number {
  return 60_000 + structures * 1_800;
}

/** The orbit camera's widest zoom with the sea open: the whole sea across the screen, with paper round it. */
export function seaZoomMin(aspect: number): number {
  return (24 * Math.max(0.2, aspect)) / ((SEA / 2) * 1.15);
}

/** The zoom at which six regions fit across the screen: past it, the chart takes over (design 8.3). */
export function chartZoom(aspect: number): number {
  // zoom 1 shows 24 columns either side of the middle, up and down; across, that times the aspect.
  return (24 * Math.max(0.2, aspect)) / (REGION * 3);
}

/** 0 the sea, to 1 the chart, by zoom: the paper turns into the chart as the view draws back past six regions. */
export function chartAmount(zoom: number, aspect: number): number {
  const z6 = chartZoom(aspect);
  const t = (z6 * 0.98 - zoom) / (z6 * 0.98 - z6 * 0.62);
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/** Where the orbit camera's target may go with the sea open: over the whole sea, a little past its edge. */
export function seaBounds(origin: readonly [number, number], aspect: number): SeaBounds {
  const m = REGION;
  return { x0: origin[0] - m, z0: origin[1] - m, x1: origin[0] + SEA + m, z1: origin[1] + SEA + m, zoomMin: seaZoomMin(aspect) };
}

/** The region whose corner is at this render-space offset, given region 0's corner; null off the sea. */
export function regionAt(origin: readonly [number, number], x: number, z: number): { id: RegionId; gx: number; gz: number } | null {
  const gx = Math.floor((x - origin[0]) / REGION), gz = Math.floor((z - origin[1]) / REGION);
  if (gx < 0 || gz < 0 || gx >= SEA_REGIONS || gz >= SEA_REGIONS) return null;
  return { id: gx + gz * SEA_REGIONS, gx, gz };
}

/** True in a channel: the outer three columns of a region (CONTRACTS section 4). */
export function inChannel(localX: number, localZ: number): boolean {
  return localX < CHANNEL || localZ < CHANNEL || localX >= REGION - CHANNEL || localZ >= REGION - CHANNEL;
}

/**
 * What a ray meets first: the ground of a region (its terrain's column tops) or the sea's surface.
 * `heightAt(x, z)` is the ground's height in levels at a render-space column (0 for water or unknown).
 * Returns the render-space point, or null if the ray never comes down to the sea.
 */
export function rayOnSea(origin: Vec3, dir: Vec3, heightAt: (x: number, z: number) => number, maxLevel = 10): [number, number] | null {
  if (dir[1] >= -1e-6) return null;
  // From where the ray comes down through the highest ground there could be, to the sea's surface.
  const top = maxLevel * CELL_H;
  const t0 = Math.max(0, (top - origin[1]) / dir[1]);
  const t1 = (SEA_Y - origin[1]) / dir[1];
  if (t1 < 0) return null;
  const run = Math.hypot(dir[0], dir[2]) * (t1 - t0);
  const steps = Math.min(4000, Math.max(1, Math.ceil(run / 0.2)));
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((t1 - t0) * i) / steps;
    const x = origin[0] + dir[0] * t, y = origin[1] + dir[1] * t, z = origin[2] + dir[2] * t;
    const h = heightAt(Math.floor(x), Math.floor(z));
    if (h > 0 && y <= h * CELL_H) return [x, z];
  }
  return [origin[0] + dir[0] * t1, origin[2] + dir[2] * t1];
}

/** How far the sea has run out past the slab's edge `s` seconds into a reveal of `total` seconds (columns): fast, then slowing. */
export function revealFront(s: number, total: number): number {
  if (total <= 0) return Infinity;
  const t = Math.min(1, Math.max(0, s / total));
  // Over the slab's edge and out to the neighbours in the first second or so, on to the second ring,
  // then running away to the horizon.
  return t >= 1 ? Infinity : 220 * t ** 1.6 + 480 * t ** 5;
}

/** How much of the slab's sides is left at that moment: gone in the first third of the reveal. */
export function revealSlab(s: number, total: number): number {
  if (total <= 0) return 0;
  const t = Math.min(1, Math.max(0, s / (total * 0.35)));
  return 1 - t * t * (3 - 2 * t);
}

/** The distance from the focus slab's edge to the nearest point of a region at this offset: it shows once the sea has run that far. */
export function revealDistance(offset: readonly [number, number]): number {
  const near = (o: number): number => (o > 0 ? o - REGION : o < 0 ? -o - REGION : 0);
  return Math.hypot(Math.max(0, near(offset[0])), Math.max(0, near(offset[1]))) + CHANNEL * 2;
}

// ── the flat map (Derek, 2026-12-10: "if you zoom out far enough, it almost should turn into like a flat 2D map") ──

/** The zoom at which three regions fit across the screen's longer side: the 3D builder's view down to here. */
export function flatStart(aspect: number): number {
  // Across the longer side: on a phone held upright, three regions up and down.
  return (24 * Math.max(1, aspect)) / (REGION * 1.5);
}
/** The zoom at which the flat map has fully taken over: about five and a half regions across. */
export function flatFull(aspect: number): number {
  return flatStart(aspect) * 0.55;
}
/** 0 the 3D view, to 1 the flat map, by zoom: continuous both ways. */
export function flatAmount(zoom: number, aspect: number): number {
  const a = flatStart(aspect), b = flatFull(aspect);
  const t = Math.min(1, Math.max(0, (a - zoom) / (a - b)));
  return t * t * (3 - 2 * t);
}
/** How far the camera has risen to straight overhead and turned north-up: ahead of the cross-fade. */
export function flatTurn(amount: number): number {
  const t = Math.min(1, amount / 0.7);
  return t * t * (3 - 2 * t);
}
/** How much of the picture is the drawn map: behind the camera's turn, so the world is seen from above as it fades. */
export function flatFade(amount: number): number {
  const t = Math.min(1, Math.max(0, (amount - 0.25) / 0.75));
  return t * t * (3 - 2 * t);
}

/** The pose drawn: the player's own, risen toward straight overhead and turned toward north by `turn` (0 to 1). */
export function flatPose(pose: CameraPose, turn: number): CameraPose {
  if (turn <= 0) return pose;
  // The yaw the short way round to 0 (north up).
  const yaw = ((((pose.yaw % 360) + 540) % 360) - 180) * (1 - turn);
  return { ...pose, yaw, pitch: pose.pitch + (90 - pose.pitch) * turn };
}

/**
 * Where the camera may go with the sea open: over the known sea and a region round it (never off onto
 * bare paper); the widest zoom fits the known sea, or at least far enough out for the flat map.
 */
/** How far inside the known sea's outer edge the middle of the view stops, columns. */
export const KNOWN_INSET = 16;

export function knownBounds(origin: readonly [number, number], known: ReadonlySet<RegionId> | null, aspect: number, height = 900): SeaBounds {
  if (!known || known.size === 0) return seaBounds(origin, aspect);
  let gx0 = SEA_REGIONS, gz0 = SEA_REGIONS, gx1 = -1, gz1 = -1;
  for (const id of known) {
    const gx = id % SEA_REGIONS, gz = Math.floor(id / SEA_REGIONS);
    gx0 = Math.min(gx0, gx);
    gz0 = Math.min(gz0, gz);
    gx1 = Math.max(gx1, gx);
    gz1 = Math.max(gz1, gz);
  }
  const x0 = origin[0] + gx0 * REGION, z0 = origin[1] + gz0 * REGION;
  const x1 = origin[0] + (gx1 + 1) * REGION, z1 = origin[1] + (gz1 + 1) * REGION;
  // Fit the known sea with half a region round it: across (halfW = 24 · aspect / zoom) and up and down.
  const w = (x1 - x0) / 2 + REGION / 2, h = (z1 - z0) / 2 + REGION / 2;
  const fit = Math.min((24 * aspect) / w, 24 / h);
  void height;
  // The middle of the view keeps a third of a region inside the known sea: panned right to its edge, the
  // screen was three quarters mist (a corner of it, nothing but mist).
  const inset = KNOWN_INSET;
  return { x0: x0 + inset, z0: z0 + inset, x1: x1 - inset, z1: z1 - inset, zoomMin: Math.min(fit, flatFull(aspect) * 0.92) };
}
