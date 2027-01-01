// Sailing on one world (design 8; CONTRACTS Stage 2), pure. Owner: Voyage. Copied from the lattice build's
// rule (feat/empire src/empire/sea/sailing.ts) and put on the world's own columns.
//
//   steer      −1 to 1 (A/D, a drag, the stick): she turns, quicker the faster she goes, never not at all,
//              so a becalmed boat can still be pointed away from a shore
//   throttle   −1 to 1 (W and S, the stick up and down): W held, she gathers way to full speed in about a
//              second; let go, she glides down to a stop over about two; S slows her, stops her, then backs
//              her gently. No sail to trim: the sail fills and furls by itself with her way (a look). Full
//              speed 2.6 columns a second; a following wind adds up to 15%, and no wind slows her (./boat.system.ts
//              shows it: a pennant, streaks)
//   land       looked for ahead with her real hull: she slows as a shore nears and comes to rest a little
//              off it, gently; nothing is ever hit hard. A dock (a block at the water's level) is a shore,
//              and so are the world's last columns. Turned away, she sails on; grazing, she slides along
//   momentum   (2026-12-15, Derek: "your speed should gradually accelerate ... when going in one direction for a
//              bit") held at full way on a steady course with open water ahead, she builds way past her top
//              speed, up to MOMENTUM.gain more over MOMENTUM.build seconds; a hard turn, land ahead, or W let go
//              bleeds it off again. Only her own ship steered by hand (`momentum` in the step's options): not
//              the dinghy, not on a course ("Sail there")
//   the dark   nothing out there turns her or takes the helm: the voyage gives her top speed and turn by
//              what she is (../lights/sea/tuning.ts CRAFT) and her speed's share in a heavy sea (`top`); a
//              `limit` (0 to 1) is a line she does not cross outward (the lamp's end, when wrecks are off)
//
// Positions are world columns (x, z: a column's middle is +0.5); headings are CameraPose.yaw's degrees
// (0 looks toward −z, 90 toward −x).

import { hyp } from '@/core/hyp';
import type { ShipKind } from '@/empire/lights-api';
import type { CraftKind } from '@/empire/lights/sea/tuning';
import { BOAT_HULLS, BOATS_DRAWN, type BoatHull } from '@/parts/actors/ships/boats';
import { rigOf } from '@/parts/actors/ships/rig';
import { isBoat } from '@/empire/lights/sea/boats';
import { BOATS } from '@/style/boats';
import { depthIn, SOLID_TOL } from './solid';

export const HELM = {
  /** Columns a second at full speed (a first voyage to the beacon is 80 to 130 columns: under a minute). */
  top: 2.6,
  /** Degrees a second at full way, and the least turn, when stopped. */
  turn: 45,
  minTurn: 30,
  /** How quickly she gathers way with W held (1/s: about a second to full), glides down when let go (about
   * two to a stop), and loses way with S. */
  accel: 3,
  glide: 1.6,
  slow: 2.6,
  /** Backing with S held: this share of her top speed. */
  back: 0.3,
  /** How hard she can lose way before a shore (columns/s²): she sees it in time to stop at this. */
  brake: 1.4,
  /** Columns a second she drops back, stern first, when pinned bow-on with no room to turn. */
  sternway: 0.5,
  /** The longest step (s): a long frame is cut into steps no longer than this. */
  step: 1 / 30,
} as const;

/** (2026-12-15) Her way built up on a long straight run in open water: see the head of this file. */
export const MOMENTUM = {
  /** At full run, her top speed is this share more. */
  gain: 0.7,
  /** Seconds of a steady run to build it all. */
  build: 6,
  /** Columns of open water she needs ahead of her middle to build it. */
  open: 14,
  /** A steer over this (0–1) is a turn: it bleeds the run, harder the harder she is turned. */
  steady: 0.3,
  /** Seconds it takes to lose it all: turned hard, with land ahead, or W let go. */
  turnLoss: 1.5,
  landLoss: 1,
  easeLoss: 2,
} as const;

/**
 * The slide (Sea, order 03: never stuck). W held against a shore, she slides along it: she keeps this share of
 * the speed she is asking for, and her bow is eased off toward the open side at up to `ease` degrees a second.
 * `offs`: how far off her bow the open water is looked for, nearest first (degrees, either side).
 */
export const SLIDE = { keep: 0.4, ease: 20, offs: [15, 30, 45, 60, 75, 90, 105, 120], patience: 1.5, carry: 2.5 } as const;

/**
 * Her hull on the water, columns (length overall, beam): the wreck's hull mended (src/parts/lights/landfall.ts,
 * about 3.2 by 1.3), taken in a little at the rounded bow and stern.
 */
export const HULL: readonly [length: number, beam: number] = [3.1, 1.25];

/** A skiff is drawn as a small cog: a single mast, her castles low. */
export const SKIFF_SCALE = 0.72;

/** (Sea 40) Her ironclad is drawn this much larger than the Iron Fleet's: longer than her galleon by more than two columns, and broader: from her helm's high eye she is plainly the biggest. */
export const IRONCLAD_SCALE = 1.42;

/** (Fighting 48) Her carrier is drawn this much smaller than Look's sheet of her: a third longer than the ironclad, and her deck still wider than any plane. */
export const CARRIER_SCALE = 0.8;

/** The drawing a ship of this kind is built and sails in, and its scale (src/life/lights/ships draws her by it). */
export function drawingOf(kind: ShipKind): { hull: 'cog' | 'galleon' | 'pathfinder' | 'frigate' | 'ironclad' | 'freighter' | BoatHull; scale: number } {
  // (Home 46) The container ship is the Free game's freighter, as large as it is there: longer than her ironclad.
  if (kind === 'freighter') return { hull: 'freighter', scale: 1 };
  if (isBoat(kind)) return { hull: kind, scale: kind === 'carrier' ? CARRIER_SCALE : 1 };
  if (kind === 'pathfinder' || kind === 'frigate') return { hull: kind, scale: 1 };
  if (kind === 'ironclad') return { hull: kind, scale: IRONCLAD_SCALE };
  return kind === 'galleon' ? { hull: 'galleon', scale: 1 } : { hull: 'cog', scale: kind === 'skiff' ? SKIFF_SCALE : 1 };
}

/**
 * (Fighting 06c) What each drawing shows past her rig's hull at the rail and below (y ≤ 1.2), measured from the
 * meshes at look 0 (src/parts/actors/ships; fighting/fleet/hulls.test.ts holds them): the rudder astern, the beak
 * ahead, the wales abeam. Columns at scale 1. The galleon's bowsprit rising over the bow is left out.
 */
const PAST_RIG = {
  cog: { stern: 0.3, bow: 0.47, beam: 0.06 },
  galleon: { stern: 0.17, bow: 0.16, beam: 0.07 },
  // (Sea 22) The pathfinder's rudder and stem; the frigate's rudder and short beak.
  pathfinder: { stern: 0.26, bow: 0.12, beam: 0.05 },
  frigate: { stern: 0.17, bow: 0.1, beam: 0.06 },
  // (Sea 40) Her ironclad's rudder; her ram is in her rig's bow already.
  ironclad: { stern: 0.17, bow: 0.03, beam: 0.06 },
  freighter: { stern: 0, bow: 0, beam: 0.02 },
  ...(Object.fromEntries(BOAT_HULLS.map((k) => [k, BOATS_DRAWN[k].past])) as Record<BoatHull, { stern: number; bow: number; beam: number }>),
} as const;

/** Her drawn hull, bow and stern along her (+ ahead of where she is drawn from) and its beam, columns at her scale. */
function drawnOf(kind: ShipKind): { bow: number; stern: number; beam: number } {
  const d = drawingOf(kind);
  const rig = rigOf(d.hull, 0), past = PAST_RIG[d.hull];
  return { bow: (rig.bow + past.bow) * d.scale, stern: (rig.stern - past.stern) * d.scale, beam: (2 * rig.halfBeam + past.beam) * d.scale };
}

/**
 * A craft's hull on the water, columns (length overall, beam), said once: the first boat is `HULL`; the dinghy
 * is the fishing boat she is drawn as (src/life/lights/sea/meshes.ts, unscaled); a ship is her drawing's rig,
 * bow to stern and side to side, at her drawing's scale.
 */
export function hullOf(kind: CraftKind): readonly [length: number, beam: number] {
  if (kind === 'first') return HULL;
  if (kind === 'dinghy') return [BOATS.fishLength, BOATS.fishBeam];
  const d = drawingOf(kind);
  const rig = rigOf(d.hull, 0);
  return [(rig.bow - rig.stern) * d.scale, 2 * rig.halfBeam * d.scale];
}

/**
 * (Sea 22c) How high a ship's tallest masthead stands over the water (columns, her drawing's rig at its scale); a
 * boat's (the first boat, the dinghy): null, the helm's view is laid for them as they are.
 */
export function mastheadOf(kind: CraftKind): number | null {
  if (kind === 'first' || kind === 'dinghy') return null;
  const d = drawingOf(kind);
  return Math.max(...rigOf(d.hull, 0).masts.map((m) => m.head)) * d.scale;
}

/**
 * (Fighting 06c) A craft's hull as drawn, the size she keeps off at and is hit at in a fight (columns): a ship's
 * rudder to beak and wale to wale, under half a column longer than `hullOf`'s rig at either end; a boat's is
 * `hullOf`'s. (Sea's lanes and berths stay laid for `hullOf`: at the drawn size her harbour's lanes stop short.)
 */
export function drawnHullOf(kind: CraftKind): readonly [length: number, beam: number] {
  if (kind === 'first' || kind === 'dinghy') return hullOf(kind);
  const h = drawnOf(kind);
  return [h.bow - h.stern, h.beam];
}

/** (Fighting 06c) How far ahead of her drawing's origin her drawn hull's middle lies (columns): her drawing is laid that far astern, so `drawnHullOf` round where she is covers it. */
export function hullMiddleOf(kind: ShipKind): number {
  const h = drawnOf(kind);
  return (h.bow + h.stern) / 2;
}

/**
 * (Sea 14) A hull on the water as a rectangle: its middle, its bow's heading, its drawn length and beam (columns).
 * The same rectangle as the duel's (src/life/lights/fighting/duel/duel.rules.ts `HullBox`, `boxOfShip`, `boxOfFoe`).
 */
export interface HullBox {
  x: number;
  z: number;
  heading: number;
  long: number;
  beam: number;
}

/** (Sea 14) A craft afloat now, as `Voyage.hulls()` lists it: its rectangle and whose it is (`first`, `ship:3`, `foe:sloop-1`, …). */
export interface Afloat extends HullBox {
  what: string;
}

/** (Sea 14) Water her rectangle keeps between it and another hull's (columns): they never quite touch. */
export const HULL_GAP = 0.08;

// (Platform 25) The two rectangles' corners, worked into two scratch arrays: the duel, the fleet and every craft that
// gives way ask these many times a frame, and the corners as lists of pairs were a sixth of what a fight threw away.
// The same sums in the same order as before (the corners [l, w], [l, −w], [−l, −w], [−l, w]; directionOf's bow).
const CA = new Float64Array(8), CB = new Float64Array(8);
const SA = [1, 1, -1, -1], SC = [1, -1, -1, 1];
function cornersInto(b: HullBox, out: Float64Array): void {
  const r = (b.heading * Math.PI) / 180;
  const fx = -Math.sin(r), fz = -Math.cos(r);
  const l = b.long / 2, w = b.beam / 2;
  for (let i = 0; i < 4; i++) {
    const a = SA[i]! * l, c = SC[i]! * w;
    out[2 * i] = b.x + fx * a - fz * c;
    out[2 * i + 1] = b.z + fz * a + fx * c;
  }
}

/**
 * (Sea 18) The one test of two rectangles (the helm's, the duel's, the craft that give way): how deep they lie in each
 * other along the axis that parts them soonest (columns), or 0 when some axis shows water between them (or they touch).
 * Their corners in `ca`, `cb` (cornersInto).
 */
function depthOf(a: HullBox, b: HullBox, ca: Float64Array, cb: Float64Array): number {
  let depth = Infinity;
  for (let k = 0; k < 4; k++) {
    const h = k === 0 ? a.heading : k === 1 ? a.heading + 90 : k === 2 ? b.heading : b.heading + 90;
    const r = (h * Math.PI) / 180;
    const ux = -Math.sin(r), uz = -Math.cos(r);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let i = 0; i < 8; i += 2) {
      const p = ca[i]! * ux + ca[i + 1]! * uz;
      a0 = Math.min(a0, p);
      a1 = Math.max(a1, p);
    }
    for (let i = 0; i < 8; i += 2) {
      const p = cb[i]! * ux + cb[i + 1]! * uz;
      b0 = Math.min(b0, p);
      b1 = Math.max(b1, p);
    }
    const over = Math.min(a1, b1) - Math.max(a0, b0);
    if (over <= 0) return 0;
    depth = Math.min(depth, over);
  }
  return depth;
}

/** (Sea 14) How deep two rectangles lie in each other (columns, the least push that parts them); 0 apart or touching. */
export function overlapOf(a: HullBox, b: HullBox): number {
  const reach = (hyp(a.long, a.beam) + hyp(b.long, b.beam)) / 2;
  if (Math.abs(a.x - b.x) > reach || Math.abs(a.z - b.z) > reach) return 0;
  cornersInto(a, CA);
  cornersInto(b, CB);
  return depthOf(a, b, CA, CB);
}

// (Platform 33) One rectangle against many columns' squares (solid.ts `depthIn`, a pose beside a pier): her corners, the
// four axes and where she lies along each are worked out once, by the sums of `overlapOf`, so every number is the same.
const UX = new Float64Array(4), UZ = new Float64Array(4), A0 = new Float64Array(4), A1 = new Float64Array(4);
const AT = new Float64Array(3);
/** The rectangle `columnIn` is asked about from now on. */
export function askAbout(a: HullBox): void {
  AT[0] = a.x;
  AT[1] = a.z;
  AT[2] = (hyp(a.long, a.beam) + Math.SQRT2) / 2;
  cornersInto(a, CA);
  for (let k = 0; k < 4; k++) {
    const r = ((k === 0 ? a.heading : k === 1 ? a.heading + 90 : k === 2 ? 0 : 90) * Math.PI) / 180;
    const ux = (UX[k] = -Math.sin(r)), uz = (UZ[k] = -Math.cos(r));
    let a0 = Infinity, a1 = -Infinity;
    for (let i = 0; i < 8; i += 2) {
      const p = CA[i]! * ux + CA[i + 1]! * uz;
      a0 = Math.min(a0, p);
      a1 = Math.max(a1, p);
    }
    A0[k] = a0;
    A1[k] = a1;
  }
}
/** `overlapOf` that rectangle and the square of the column (`cx`, `cz`). */
export function columnIn(cx: number, cz: number): number {
  const x = cx + 0.5, z = cz + 0.5;
  if (Math.abs(AT[0]! - x) > AT[2]! || Math.abs(AT[1]! - z) > AT[2]!) return 0;
  let depth = Infinity;
  for (let k = 0; k < 4; k++) {
    const ux = UX[k]!, uz = UZ[k]!;
    const w0 = (x - 0.5) * ux, w1 = (x + 0.5) * ux, d0 = (z - 0.5) * uz, d1 = (z + 0.5) * uz;
    const b0 = Math.min(w0 + d0, w0 + d1, w1 + d0, w1 + d1), b1 = Math.max(w0 + d0, w0 + d1, w1 + d0, w1 + d1);
    const over = Math.min(A1[k]!, b1) - Math.max(A0[k]!, b0);
    if (over <= 0) return 0;
    if (over < depth) depth = over;
  }
  return depth;
}

/**
 * Each corner of `p` to each side of `q` (corners in order round), the least: the corner's distance to the nearest point
 * of the side (all in one function, so no number is boxed to pass it on).
 */
function cornerGap(p: Float64Array, q: Float64Array, g: number): number {
  for (let j = 0; j < 8; j += 2) {
    const px = p[j]!, pz = p[j + 1]!;
    for (let i = 0; i < 4; i++) {
      const n = ((i + 1) % 4) * 2;
      const ax = q[2 * i]!, az = q[2 * i + 1]!, bx = q[n]!, bz = q[n + 1]!;
      const vx = bx - ax, vz = bz - az, len = vx * vx + vz * vz;
      const k = len > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len)) : 0;
      g = Math.min(g, hyp(px - ax - vx * k, pz - az - vz * k));
    }
  }
  return g;
}
/** (Sea 18, the duel's, moved here) Water between two hulls (columns, edge to edge); below 0 they overlap (by `overlapOf`). */
export function hullGap(a: HullBox, b: HullBox): number {
  cornersInto(a, CA);
  cornersInto(b, CB);
  const depth = depthOf(a, b, CA, CB);
  if (depth > 0) return -depth;
  return cornerGap(CB, CA, cornerGap(CA, CB, Infinity));
}

/**
 * (Platform 33) `hullGap(a, b) < gap`, told at once when the rings round the two hulls are farther apart than that
 * (the ships of a sea ask it of one another at every frame, and most lie far off).
 */
export function hullsWithin(a: HullBox, b: HullBox, gap: number): boolean {
  if (hyp(b.x - a.x, b.z - a.z) - (hyp(a.long, a.beam) + hyp(b.long, b.beam)) / 2 > gap + 1e-6) return false;
  return hullGap(a, b) < gap;
}

/** (Sea 14) The deepest any of `hulls` lies in `her`; 0 when she touches none. */
export function deepestIn(her: HullBox, hulls: readonly HullBox[]): number {
  let d = 0;
  for (const o of hulls) d = Math.max(d, overlapOf(her, o));
  return d;
}

/** (Sea 14) A point inside any of `hulls`, each widened by `pad` (what she looks ahead for, as for a shore). */
function insideAny(hulls: readonly HullBox[], pad: number): Solid {
  return (x, z) => {
    for (const o of hulls) {
      const dx = x - o.x, dz = z - o.z;
      const [fx, fz] = directionOf(o.heading);
      if (Math.abs(dx * fx + dz * fz) <= o.long / 2 + pad && Math.abs(-dx * fz + dz * fx) <= o.beam / 2 + pad) return true;
    }
    return false;
  };
}

export interface Boat {
  x: number;
  z: number;
  heading: number;
  /** Columns a second, now (negative: backing). */
  speed: number;
  /** −1 … 1: forward (W), nothing, back (S). */
  throttle: number;
  /**
   * (Sea, order 10) Her craft's share of its pace now: `ctx.craftPace?.(craft)` as the shell reads it for her each
   * frame (1, or a third for a ship the duel has crippled, "No gun"). Left out: 1. Never saved.
   */
  pace?: number;
  /** (Fighting 23 §5) Her craft's share of its turn now (a big rudder, topsails), as the shell reads it. Left out: 1. Never saved. */
  turn?: number;
  /** (2026-12-15) Her run built up on a straight course in open water, 0 to 1 (MOMENTUM). Left out: none. Never saved. */
  run?: number;
  /** (Sea 43) Oars out: she turns as she lies, and backs nearly as fast as she sails; as the shell reads it. Never saved. */
  oars?: boolean;
  /** (Sea 43) An iron ram at her bow: she does not lose way for a hull ahead of her (nor pass through it); as the shell reads it. Never saved. */
  ram?: boolean;
}

/** The wind where she is: the way it blows toward, and how hard (0–1.2). */
export interface SeaWind {
  dirX: number;
  dirZ: number;
  strength: number;
}

/** What a hull may not touch at a world point: land, a dock, the world's edge. */
export type Solid = (x: number, z: number) => boolean;

/** Her bow's way at a heading (CameraPose.yaw's convention). */
export function directionOf(heading: number): [dx: number, dz: number] {
  const r = (heading * Math.PI) / 180;
  return [-Math.sin(r), -Math.cos(r)];
}
/** The heading that points along (dx, dz). */
export function headingOf(dx: number, dz: number): number {
  return (((Math.atan2(-dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
}
/** The signed turn from one heading to another, −180 to 180 (+ to port: heading grows to the left). */
export function turnFrom(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

/** How far downwind she points: 0 dead into the wind, 0.5 across it, 1 dead before it. */
export function downwindOf(heading: number, wind: SeaWind): number {
  const [dx, dz] = directionOf(heading);
  const len = hyp(wind.dirX, wind.dirZ) || 1;
  return (1 + (dx * wind.dirX + dz * wind.dirZ) / len) / 2;
}
/** The wind never slows her; a following wind adds up to 15% (dead before it), nothing across or against. */
export function windFactor(heading: number, wind: SeaWind): number {
  return 1 + 0.15 * Math.max(0, downwindOf(heading, wind) * 2 - 1) * Math.min(1, wind.strength / 0.7);
}

/** The speed she makes for, by the throttle and the wind, at her top speed; negative backing. */
export function targetSpeed(boat: Boat, wind: SeaWind, top: number = HELM.top): number {
  const th = Math.max(-1, Math.min(1, boat.throttle));
  if (th < 0) return -top * HELM.back * -th;
  return top * th * windFactor(boat.heading, wind);
}

/** Points of her hull's footprint at a pose: what may not be solid. */
export function hullPoints(x: number, z: number, heading: number): [number, number][] {
  const [L, B] = HULL;
  const [fx, fz] = directionOf(heading);
  const out: [number, number][] = [];
  for (let a = -0.5; a <= 0.5001; a += 0.125) {
    // Narrower toward the ends.
    const w = 1 - (2 * Math.abs(a)) ** 2 * 0.6;
    for (const b of [-0.5, 0, 0.5]) out.push([x + fx * a * L + fz * b * B * w, z + fz * a * L - fx * b * B * w]);
  }
  return out;
}

/** Her whole hull at a pose touches nothing solid. */
export function hullFits(solid: Solid, x: number, z: number, heading: number): boolean {
  return hullPoints(x, z, heading).every(([px, pz]) => !solid(px, pz));
}

/**
 * Columns of open water straight ahead of her middle, up to `max`, looked along her line and either side
 * of it. A line that starts in something (her hull grazing a shore) is not counted, so she can always be
 * sailed off.
 */
export function clearAhead(solid: Solid, x: number, z: number, heading: number, max: number, halfBeam = HULL[1] / 2): number {
  const [dx, dz] = directionOf(heading);
  const px = -dz * halfBeam, pz = dx * halfBeam;
  const lines = [0, 1, -1].filter((k) => !solid(x + px * k, z + pz * k));
  if (!lines.includes(0)) return max;
  for (let d = 0.25; d <= max; d += Math.max(0.25, d / 40)) {
    const ax = x + dx * d, az = z + dz * d;
    for (const k of lines) if (solid(ax + px * k, az + pz * k)) return d;
  }
  return max;
}

export interface StepOptions {
  /** Her top speed now (columns a second: her kind's, times a heavy sea's share); HELM.top if not said. */
  top?: number;
  /** Her turn at full way (degrees a second); HELM.turn if not said. The least turn keeps HELM's share of it. */
  turn?: number;
  /** A line she does not cross outward: 0 to 1 at a point, and she is held where it reaches 1 and rises. */
  limit?(x: number, z: number): number;
  /**
   * (Sea 14) Every other hull on the water near her (`Voyage.hulls()`): met as a shore is met. A move that would lay
   * her rectangle (`hull`, widened by HULL_GAP) over one is not taken; lying in one already (a foe moved into her),
   * any move that takes her no deeper is, so she is never stuck. Left out: none, and she sails exactly as before.
   */
  hulls?: readonly HullBox[];
  /**
   * (Sea 14) Her own length and beam (`hullOf(kind)`), for `hulls`; HULL if not said. (Sea 19) Said, her whole rectangle
   * keeps out of every solid column too (`depthIn`), and the brake looks ahead by her length and beam.
   */
  hull?: readonly [length: number, beam: number];
  /** (2026-12-15) She builds a run on a straight course in open water (MOMENTUM): her own ship at the helm only. */
  momentum?: boolean;
  /** (Sea 43) Wheels or a screw, no sails: no wind to ask, full way at once ahead or astern, and she turns as she lies. */
  engine?: boolean;
}

/** (Sea 43) What an engine does: how quickly she gathers and loses way (a second), astern's share of her top, her turn's when still. */
const ENGINE = { quick: 6, back: 0.85, still: 0.9 } as const;

/** What a tick may ask of where she may lie: land as before, and the other hulls (Sea 14). */
interface Room {
  /** Her hull at a pose touches no land and lies no deeper in another hull than she does now. */
  fits(x: number, z: number, heading: number): boolean;
  /** Only the hulls' part of `fits`. */
  clear(x: number, z: number, heading: number): boolean;
  /** Land or another hull at a point (what the slide looks along for open water). */
  solid: Solid;
  /** The hulls near enough to matter this tick, and her own length and beam. */
  near: readonly HullBox[];
  size: readonly [length: number, beam: number];
}

function roomOf(boat: Boat, solid: Solid, opts: StepOptions): Room {
  const [L, B] = opts.hull ?? HULL;
  const reach = hyp(L, B) / 2 + HULL_GAP + 6;
  const near = (opts.hulls ?? []).filter((o) => hyp(o.x - boat.x, o.z - boat.z) <= reach + hyp(o.long, o.beam) / 2);
  // (Sea 19) Her own size given: her whole rectangle, not the first boat's points, keeps out of every solid column (a
  // pier's end, a slip, a span). Lying in one already (an old save), every move that takes her no deeper is free.
  const landFits: (x: number, z: number, h: number) => boolean = opts.hull
    ? (() => {
        const now = Math.max(SOLID_TOL, depthIn(solid, { x: boat.x, z: boat.z, heading: boat.heading, long: L, beam: B })) + 1e-9;
        return (x, z, h) => hullFits(solid, x, z, h) && depthIn(solid, { x, z, heading: h, long: L, beam: B }) <= now;
      })()
    : (x, z, h) => hullFits(solid, x, z, h);
  if (near.length === 0) return { fits: landFits, clear: () => true, solid, near, size: [L, B] };
  const box = (x: number, z: number, heading: number): HullBox => ({ x, z, heading, long: L + 2 * HULL_GAP, beam: B + 2 * HULL_GAP });
  const now = deepestIn(box(boat.x, boat.z, boat.heading), near);
  const clear = (x: number, z: number, h: number): boolean => deepestIn(box(x, z, h), near) <= now + 1e-9;
  const inHull = insideAny(near, HULL_GAP + 0.02);
  return { fits: (x, z, h) => landFits(x, z, h) && clear(x, z, h), clear, solid: (x, z) => solid(x, z) || inHull(x, z), near, size: [L, B] };
}

/** Like `clearAhead` for the other hulls only, with her own beam: columns of open water before her middle meets one. */
function hullAhead(hulls: readonly HullBox[], x: number, z: number, heading: number, max: number, halfBeam: number): number {
  if (hulls.length === 0) return max;
  return clearAhead(insideAny(hulls, HULL_GAP + 0.02), x, z, heading, max, halfBeam);
}

/**
 * (2026-12-15) Her run: built while W is held, the helm is steady, she is at her full way and the sea is open
 * MOMENTUM.open columns ahead; bled off by a hard turn, land ahead, or W let go.
 */
function runOn(boat: Boat, steer: number, base: number, solid: Solid, dt: number, halfBeam: number, limit: number): void {
  const run = boat.run ?? 0;
  const turning = Math.abs(steer) > MOMENTUM.steady;
  const open = limit < 0.5 && clearAhead(solid, boat.x, boat.z, boat.heading, MOMENTUM.open, halfBeam) >= MOMENTUM.open;
  if (boat.throttle > 0.5 && !turning && open && boat.speed >= base * 0.9) boat.run = Math.min(1, run + dt / MOMENTUM.build);
  else if (run > 0) {
    const loss = !open ? MOMENTUM.landLoss : turning ? MOMENTUM.turnLoss / Math.abs(steer) : boat.throttle <= 0.5 ? MOMENTUM.easeLoss : Infinity;
    boat.run = Math.max(0, run - dt / loss);
  }
}

/**
 * Moves her on by `dt` seconds. Returns how much a shore is holding her back (0 free, 1 at rest against
 * it), for the helm's hints.
 */
export function stepBoat(boat: Boat, steer: number, wind: SeaWind, solid: Solid, dt: number, opts: StepOptions = {}): number {
  let held = 0;
  const t = Math.max(0, Math.min(0.25, dt));
  const n = Math.max(1, Math.ceil(t / HELM.step - 1e-9));
  const long = (opts.hull?.[0] ?? 0) > ENGINES.over;
  for (let i = 0; i < n; i++) held = long ? steamTick(boat, steer, wind, solid, t / n, opts) : tick(boat, steer, wind, solid, t / n, opts);
  return held;
}

/**
 * (Sea 40) A hull longer than any but the ironclad's (`over` columns) cannot swing with her bow on a shore. W and the helm
 * held hard over with no way made for `patience` seconds, her engines go astern for `astern` seconds, the helm still over:
 * she backs off, comes round, and goes on. Every other ship is stepped as she always was.
 */
const ENGINES = { over: 9, patience: 0.6, still: 0.5, astern: 2.6 } as const;
function steamTick(boat: Boat, steer: number, wind: SeaWind, solid: Solid, dt: number, opts: StepOptions): number {
  const lean = leanOf(boat), ahead = boat.throttle;
  if (ahead <= 0 || Math.abs(steer) <= 0.3 || lean.clock < lean.course) {
    lean.pinned = lean.astern = 0;
    return tick(boat, steer, wind, solid, dt, opts);
  }
  const back = lean.astern > 0, x = boat.x, z = boat.z;
  if (back) {
    lean.astern -= dt;
    boat.throttle = -1;
  }
  const held = tick(boat, steer, wind, solid, dt, opts);
  boat.throttle = ahead;
  if (!back) {
    lean.pinned = held > 0 && hyp(boat.x - x, boat.z - z) / dt < ENGINES.still ? lean.pinned + dt : 0;
    if (lean.pinned >= ENGINES.patience) [lean.pinned, lean.astern] = [0, ENGINES.astern];
  }
  return held;
}

function tick(boat: Boat, steerIn: number, wind: SeaWind, solid: Solid, dt: number, opts: StepOptions): number {
  // (A crippled ship limps: a third of her pace under any helm, the duel's `craftPace`.)
  const base = (opts.top ?? HELM.top) * (boat.pace ?? 1);
  // (2026-12-15) A run built on a straight course carries her past her top speed.
  const top = base * (1 + MOMENTUM.gain * (opts.momentum ? (boat.run ?? 0) : 0));
  const full = (opts.turn ?? HELM.turn) * (boat.turn ?? 1);
  const limit = opts.limit?.(boat.x, boat.z) ?? 0;
  const way = Math.min(1, Math.abs(boat.speed) / Math.max(0.1, base));
  const least = opts.engine || boat.oars ? full * ENGINE.still : (full * HELM.minTurn) / HELM.turn;
  const rate = least + (full - least) * way;
  // A key held hard over while a shore holds her (Sea order 03b): after `SLIDE.patience` seconds of it the slide
  // has her for `SLIDE.carry` seconds, toward the side the key asks first, and then the helm is the key's again.
  // A course that steers by itself asks `steerToward` for its helm and is left to it, as before.
  const lean = leanOf(boat);
  lean.clock += dt;
  const asked = Math.max(-1, Math.min(1, steerIn));
  // (Fighting 57: not a great ship, which swings where she is (`swings`): the slide laid her along the canal again each time she was half round.)
  const byKey = Math.abs(asked) > 0.3 && lean.clock >= lean.course && (opts.hull?.[0] ?? 0) <= ENGINES.over;
  if (!byKey) lean.stuck = 0;
  const carried = byKey && lean.clock < lean.carry;
  const steer = carried ? 0 : asked;
  const x0 = boat.x, z0 = boat.z, was = boat.heading;
  // (Sea 14) Where she may lie this tick: land as ever, and every other hull near her.
  const room = roomOf(boat, solid, opts);
  const turn = -steer * rate * dt;
  const turned = (((boat.heading + turn) % 360) + 360) % 360;
  // She turns only where her hull has room to swing (else her bow or stern would sweep through a dock).
  let shut = false;
  if ((room.fits(boat.x, boat.z, turned) || !hullFits(solid, boat.x, boat.z, boat.heading)) && room.clear(boat.x, boat.z, turned)) boat.heading = turned;
  else if (turn !== 0 && fendOff(boat, room, turned, dt)) lean.shore = lean.clock + 0.25;
  else if (turn !== 0 && swings(boat, solid, room, turned, dt, opts)) lean.shore = lean.clock + 0.25;
  else shut = turn !== 0;
  if (shut && (Math.abs(boat.speed) < 0.3 || bowPinned(boat, room))) {
    // Her bow against a shore and no room to swing: she drops back a little, stern first, until she has.
    const [bx, bz] = directionOf(boat.heading);
    boat.speed = Math.min(boat.speed, 0);
    const bxp = boat.x - bx * HELM.sternway * dt, bzp = boat.z - bz * HELM.sternway * dt;
    if (room.fits(bxp, bzp, boat.heading)) {
      boat.x = bxp;
      boat.z = bzp;
    } else {
      // Wedged (bow and stern both against something): she is eased off whichever way lets her turn (stern
      // first, a little further each try), so she can never be pinned for good.
      let freed = false;
      for (const step of [0.04, 0.1, 0.2, 0.35]) {
        for (let k = 0; k < 16 && !freed; k++) {
          const a = Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8);
          const ca = Math.cos(a), sa = Math.sin(a);
          const px = boat.x + (bx * ca - bz * sa) * step, pz = boat.z + (bz * ca + bx * sa) * step;
          if (room.fits(px, pz, turned)) {
            // Eased there over a few frames, not jumped, unless the part way is no place for her hull (03b: she
            // was left a hand's breadth inside a rock there, the helm hard over at Haverstock).
            const ex = boat.x + (px - boat.x) * Math.min(1, dt * 6), ez = boat.z + (pz - boat.z) * Math.min(1, dt * 6);
            if (room.fits(ex, ez, turned)) [boat.x, boat.z, boat.heading] = [ex, ez, turned];
            else if (room.fits(ex, ez, boat.heading)) [boat.x, boat.z] = [ex, ez];
            else [boat.x, boat.z, boat.heading] = [px, pz, turned];
            freed = true;
          }
        }
        if (freed) break;
      }
    }
  }
  // Land ahead caps her speed at what she can still stop in, at her brake, a little off it.
  // (Sea 19: by her own length and beam when she says them.)
  const [ownL, ownB] = opts.hull ?? HULL;
  const bow = Math.max(HULL[0], ownL) / 2 + 0.3;
  const look = bow + (top * top) / (2 * HELM.brake) + 1;
  const ahead = clearAhead(solid, boat.x, boat.z, boat.heading, look, Math.max(HULL[1], ownB) / 2);
  let stop = Math.sqrt(2 * HELM.brake * Math.max(0, ahead - bow));
  // (Sea 14: only a shore's hold counts toward the slide carrying her off; held by a hull the helm stays the player's.)
  const landStop = stop;
  // Astern too, for backing.
  const astern = clearAhead(solid, boat.x, boat.z, boat.heading + 180, bow + 3, Math.max(HULL[1], ownB) / 2);
  let stopBack = Math.sqrt(2 * HELM.brake * Math.max(0, astern - bow));
  // (Sea 14) Another hull ahead (or astern) is met as a shore is: she sees it by her own length and beam and loses
  // way to lie a little off it.
  if (room.near.length) {
    const [hl, hb] = room.size;
    const hbow = hl / 2 + 0.3;
    const hAhead = hullAhead(room.near, boat.x, boat.z, boat.heading, hbow + (top * top) / (2 * HELM.brake) + 1, hb / 2);
    if (!boat.ram) stop = Math.min(stop, Math.sqrt(2 * HELM.brake * Math.max(0, hAhead - hbow)));
    const hAstern = hullAhead(room.near, boat.x, boat.z, boat.heading + 180, hbow + 3, hb / 2);
    stopBack = Math.min(stopBack, Math.sqrt(2 * HELM.brake * Math.max(0, hAstern - hbow)));
  }
  if (opts.momentum) runOn(boat, steer, base, solid, dt, Math.max(HULL[1], ownB) / 2, limit);
  else if (boat.run) boat.run = 0;
  const goal = opts.engine || (boat.oars && boat.throttle < 0) ? top * Math.max(-ENGINE.back, Math.min(1, boat.throttle)) : targetSpeed(boat, wind, top);
  const rateIn = (opts.engine && boat.throttle !== 0) || (boat.oars && boat.throttle < 0) ? ENGINE.quick : boat.throttle > 0 && goal >= boat.speed ? HELM.accel : boat.throttle < 0 ? HELM.slow : HELM.glide;
  const k = 1 - Math.exp(-rateIn * dt);
  boat.speed += (goal - boat.speed) * k;
  if (boat.speed > stop) boat.speed = Math.max(stop, boat.speed - HELM.brake * 4 * dt);
  if (boat.speed < -stopBack) boat.speed = Math.min(-stopBack, boat.speed + HELM.brake * 4 * dt);
  if (Math.abs(boat.speed) < 0.01 && goal === 0) boat.speed = 0;
  const free = Math.min(1, stop / top);
  // W held, the helm let be, and the shore ahead is what holds her under her share: she slides along it instead
  // of stopping. While she is steered the helm's own turn takes her off, as it always did: a helmsman working
  // round a shore, the player's or a course's, is not carried another way by the slide. (Tried and put back,
  // Sea order 03: letting the slide take a steered boat on after two or four seconds held broke the courses
  // that sail by themselves and let her run over her top speed.)
  const keep = boat.throttle > 0 && goal > 0 ? goal * SLIDE.keep : 0;
  // (How long a held key has had her against a shore, told when this tick is done.)
  const tell = (): void => {
    if (!byKey || carried) return;
    const made = hyp(boat.x - x0, boat.z - z0) / dt;
    if (made > 1) lean.stuck = 0;
    else if (keep > 0 && (shut || landStop < keep)) lean.stuck += dt;
    if (lean.stuck >= SLIDE.patience) {
      lean.stuck = 0;
      lean.carry = lean.clock + SLIDE.carry;
      if (lean.clock >= lean.until) [lean.side, lean.until] = [-Math.sign(asked), lean.clock + 2];
    }
  };
  // (A tick in which the shore turned her bow is told as held a little for a quarter second after: the shore
  // has her, not the sea.)
  const told = (): number => Math.max(1 - free, lean.clock < lean.shore ? 0.1 : 0);
  if (keep > 0 && Math.abs(steer) <= 0.3 && stop < keep && boat.speed < keep + 1e-6 && (opts.limit?.(boat.x, boat.z) ?? 0) < 1) {
    const h0 = boat.heading;
    if (slide(boat, steer, room, keep, dt, opts)) {
      if (boat.heading !== h0) lean.shore = lean.clock + 0.25;
      tell();
      return told();
    }
  }
  const [dx, dz] = directionOf(boat.heading);
  const nx = boat.x + dx * boat.speed * dt, nz = boat.z + dz * boat.speed * dt;
  // The limit's end is a line she does not cross outward.
  const ahead1 = opts.limit?.(nx, nz) ?? 0;
  const outward = ahead1 >= 1 && ahead1 > limit;
  if (!outward && (room.fits(nx, nz, boat.heading) || !hullFits(solid, boat.x, boat.z, boat.heading)) && room.clear(nx, nz, boat.heading)) {
    boat.x = nx;
    boat.z = nz;
  } else if (outward) boat.speed = 0; // held at the line, as at a shore: free to turn (or drop back) off it
  else {
    // Her side grazes a shore: she slides along it, her bow swinging off toward the open side, a little
    // way lost; only head on does she stop.
    let slid = false;
    for (const off of [25, -25, 50, -50]) {
      const [sx, sz] = directionOf(boat.heading + off);
      const tx = boat.x + sx * boat.speed * dt, tz = boat.z + sz * boat.speed * dt;
      // (Fighting 57: a great ship being turned keeps the bow she has: her own helm was undone by this in a canal.)
      const great = (opts.hull?.[0] ?? 0) > ENGINES.over && Math.abs(steer) > 0.3;
      const th = great ? boat.heading : (((boat.heading + Math.sign(off) * Math.min(Math.abs(off), SLIDE.ease * dt)) % 360) + 360) % 360;
      if (!room.fits(tx, tz, th)) continue;
      boat.x = tx;
      boat.z = tz;
      if (th !== boat.heading) lean.shore = lean.clock + 0.25;
      boat.heading = th;
      boat.speed = Math.max(Math.min(boat.speed, keep), boat.speed * (1 - Math.min(1, 1.5 * dt)));
      slid = true;
      break;
    }
    if (!slid) slid = Math.abs(steer) <= 0.3 && room.clear(nx, nz, boat.heading) && pastCorner(boat, room, keep, dt, opts);
    if (!slid) boat.speed = 0;
  }
  // (Platform 37) S held and no way made: a corner of rock touching her side alone reads as a shore close astern, and she
  // lay there dead still. She is eased off astern, or astern to a side, wherever her whole hull has room.
  if (boat.throttle < 0 && !outward && Math.abs(boat.x - x0) + Math.abs(boat.z - z0) < 1e-6) {
    for (const off of [0, 25, -25, 50, -50]) {
      const [bx, bz] = directionOf(boat.heading + 180 + off);
      const bxp = boat.x + bx * HELM.sternway * dt, bzp = boat.z + bz * HELM.sternway * dt;
      if ((opts.limit?.(bxp, bzp) ?? 0) >= 1 || !room.fits(bxp, bzp, boat.heading) || !room.clear(bxp, bzp, boat.heading)) continue;
      [boat.x, boat.z] = [bxp, bzp];
      break;
    }
  }
  if (!outward && boat.throttle !== 0 && (opts.hull?.[0] ?? 0) >= SWING.long && Math.abs(boat.x - x0) + Math.abs(boat.z - z0) < 1e-6 && Math.abs(turnFrom(was, boat.heading)) < 1e-6) {
    // (Held by the shore, not by a hull: bow on to one she rams, she does not go round it.)
    const [fx, fz] = directionOf(boat.heading), by = Math.sign(boat.throttle) * 0.3;
    const wedged = room.clear(boat.x + fx * by, boat.z + fz * by, boat.heading);
    const free = Math.abs(steer) <= 0.3 || (boat.throttle < 0 && lean.astern <= 0);
    if (wedged && !(free && comeStraight(boat, solid, room, dt, opts))) sidle(boat, room, dt, opts);
  }
  tell();
  return told();
}

/**
 * (Fighting 57) A great ship across a canal about as wide as she is long: her bow on one side of it, her stern on the other, and no
 * key turned her. Asked to turn so for `patience` seconds, she swings with her ends over its edges (`over` columns, her bow is that
 * fine there), never into another hull; lying so she may go anywhere that takes her no deeper.
 */
const SWING = { long: 9, patience: 2.5, over: 0.9 } as const;
function swings(boat: Boat, solid: Solid, room: Room, turned: number, dt: number, opts: StepOptions): boolean {
  const lean = leanOf(boat);
  if (!opts.hull || opts.hull[0] < SWING.long) return false;
  if (lean.clock - lean.tightAt > 1) lean.tight = 0;
  [lean.tight, lean.tightAt] = [lean.tight + dt, lean.clock];
  if (lean.tight < SWING.patience || !room.clear(boat.x, boat.z, turned) || !hullFits(solid, boat.x, boat.z, turned)) return false;
  if (overAt(boat, solid, turned, opts) > Math.max(SWING.over, overAt(boat, solid, boat.heading, opts))) return false;
  boat.heading = turned;
  return true;
}

const overAt = (boat: Boat, solid: Solid, heading: number, opts: StepOptions): number => depthIn(solid, { x: boat.x, z: boat.z, heading, long: opts.hull![0], beam: opts.hull![1] });

/**
 * (Fighting 57) W or S held, and wedged askew she makes no way and is not turned: she comes round by herself, the side that
 * frees her soonest, till the way she is asked is open.
 */
function comeStraight(boat: Boat, solid: Solid, room: Room, dt: number, opts: StepOptions): boolean {
  if (!opts.hull) return false;
  const by = Math.sign(boat.throttle) * 0.3, most = Math.max(SWING.over, overAt(boat, solid, boat.heading, opts)) + 0.1;
  const may = (h: number): boolean => room.clear(boat.x, boat.z, h) && hullFits(solid, boat.x, boat.z, h) && overAt(boat, solid, h, opts) <= most;
  let best = 0, least = Infinity;
  for (const side of [1, -1]) for (let a = 3; a < Math.min(least, 90); a += 3) {
    const h = boat.heading + side * a, [dx, dz] = directionOf(h);
    if (!may(h)) break;
    if (room.fits(boat.x + dx * by, boat.z + dz * by, h)) [best, least] = [side, a];
  }
  if (!best) return false;
  const h = (((boat.heading + best * Math.min(least, SLIDE.ease * dt)) % 360) + 360) % 360;
  if (!may(h)) return false;
  boat.heading = h;
  return true;
}

/** (Fighting 57) Nor that: pinched between two corners, bow and stern, with open water beside her. She goes over to it, the side with more of it. */
function sidle(boat: Boat, room: Room, dt: number, opts: StepOptions): void {
  const lean = leanOf(boat), step = 2 * HELM.sternway * dt;
  const wide = (side: number): number => clearAhead(room.solid, boat.x, boat.z, boat.heading + side * 90, 12);
  const first = lean.clock < lean.until ? lean.side : wide(1) >= wide(-1) ? 1 : -1;
  for (const side of [first, -first]) for (const a of boat.throttle > 0 ? [70, 90, 110] : [110, 90, 70]) {
    const [sx, sz] = directionOf(boat.heading + side * a), x = boat.x + sx * step, z = boat.z + sz * step;
    if ((opts.limit?.(x, z) ?? 0) >= 1 || !room.fits(x, z, boat.heading)) continue;
    [boat.x, boat.z, lean.side, lean.until] = [x, z, side, lean.clock + 4];
    return;
  }
}

interface Lean {
  side: number;
  until: number;
  clock: number;
  shore: number;
  /** Until when (on `clock`) a course is steering her: `steerToward` was asked for her helm. */
  course: number;
  /** Seconds a held key has had her against a shore; until when the slide carries her off it. */
  stuck: number;
  carry: number;
  /** (Sea 40) An ironclad's: seconds pinned bow on, and seconds of her engines astern still to run (`steamTick`). */
  pinned: number;
  astern: number;
  /** (Fighting 57) Seconds her turn has been shut by what she lies between, and when last (`swings`). */
  tight: number;
  tightAt: number;
}
const leans = new WeakMap<Boat, Lean>();
function leanOf(boat: Boat): Lean {
  let lean = leans.get(boat);
  if (!lean) leans.set(boat, (lean = { side: 0, until: 0, clock: 0, shore: 0, course: 0, stuck: 0, carry: 0, pinned: 0, astern: 0, tight: 0, tightAt: 0 }));
  return lean;
}

/**
 * (Fighting 56) W held, the helm let be, and a corner of rock at a great ship's bow, between the lines she looks ahead along: nothing told her of
 * it, and she lay there dead still. She is carried to a side, at first the one she last went to, till the corner is past her.
 */
function pastCorner(boat: Boat, room: Room, speed: number, dt: number, opts: StepOptions): boolean {
  if (speed <= 0 || boat.throttle <= 0 || !opts.hull) return false;
  const lean = leanOf(boat), kept = lean.clock < lean.until ? lean.side : 0;
  const first = kept || 1;
  for (const side of [first, -first]) for (const a of [50, 70, 90, 110]) {
    const [sx, sz] = directionOf(boat.heading + side * a);
    const tx = boat.x + sx * speed * dt, tz = boat.z + sz * speed * dt;
    if ((opts.limit?.(tx, tz) ?? 0) >= 1 || !room.fits(tx, tz, boat.heading)) continue;
    [boat.x, boat.z, boat.speed] = [tx, tz, speed];
    [lean.side, lean.until, lean.shore] = [side, lean.clock + 2, lean.clock + 0.25];
    return true;
  }
  return false;
}

/**
 * The slide itself: she is moved on at `speed` toward the open water nearest her bow (the side she is steered
 * to first, else the side that opens sooner), her bow eased after it. With no open water within 120 degrees
 * of her bow (a dead end) she drops back stern first while her bow comes round to the wider side. False when
 * nothing could be done (the old rule then holds her).
 */
function slide(boat: Boat, steer: number, room: Room, speed: number, dt: number, opts: StepOptions): boolean {
  const solid = room.solid;
  // The side she last slid or came round to is kept for two seconds of sliding, so she never dithers between two.
  const lean = leanOf(boat);
  const kept = lean.clock < lean.until ? lean.side : 0;
  const bow = HULL[0] / 2 + 0.3, side0 = HULL[1] / 2 + 0.6;
  const need = (a: number): number => side0 + (bow - side0) * Math.max(0, Math.cos((a * Math.PI) / 180)) + 0.5;
  // The nearest way with room to gather way again (three columns past her bow) is taken before one that only
  // lets her creep on along the shore.
  const open = (side: number): number | null => {
    for (const far of [3, 0]) for (const a of SLIDE.offs) if (clearAhead(solid, boat.x, boat.z, boat.heading + side * a, need(a) + far) >= need(a) + far - 1e-9) return a;
    return null;
  };
  // (While the player steers, the helm turns her; the slide only carries her along.)
  const turnTo = (h: number, x: number, z: number): number => {
    if (Math.abs(steer) > 0.3) return boat.heading;
    const d = ((((h - boat.heading) % 360) + 540) % 360) - 180;
    const th = (((boat.heading + Math.sign(d) * Math.min(Math.abs(d), SLIDE.ease * dt)) % 360) + 360) % 360;
    return room.fits(x, z, th) ? th : boat.heading;
  };
  const port = open(1), star = open(-1);
  const wide = (side: number): number => Math.max(...[45, 90, 135].map((a) => clearAhead(solid, boat.x, boat.z, boat.heading + side * a, 12)));
  // (A steering key turns her by `-steer`: the side she is asked toward.)
  const asked = Math.abs(steer) > 0.3 ? -Math.sign(steer) : 0;
  const first = asked !== 0 && open(asked) !== null ? asked : kept !== 0 && open(kept) !== null ? kept : port !== null && (star === null || port < star || (port === star && wide(1) >= wide(-1))) ? 1 : -1;
  for (const side of [first, -first]) {
    const from = side === 1 ? port : star;
    if (from === null) continue;
    for (const a of SLIDE.offs) {
      if (a < from) continue;
      const h = boat.heading + side * a;
      const [sx, sz] = directionOf(h);
      const tx = boat.x + sx * speed * dt, tz = boat.z + sz * speed * dt;
      if ((opts.limit?.(tx, tz) ?? 0) >= 1) continue;
      const th = turnTo(h, tx, tz);
      if (!room.fits(tx, tz, th)) continue;
      boat.x = tx;
      boat.z = tz;
      boat.heading = th;
      boat.speed = speed;
      lean.side = side;
      lean.until = lean.clock + 2;
      return true;
    }
  }
  // A dead end: stern first out of it, her bow coming round to the wider side.
  const [bx, bz] = directionOf(boat.heading);
  const tx = boat.x - bx * HELM.sternway * dt, tz = boat.z - bz * HELM.sternway * dt;
  if (!room.fits(tx, tz, boat.heading)) return false;
  const to = asked !== 0 ? asked : kept !== 0 ? kept : wide(1) >= wide(-1) ? 1 : -1;
  lean.side = to;
  lean.until = lean.clock + 2;
  boat.heading = turnTo(boat.heading + to * 90, tx, tz);
  boat.x = tx;
  boat.z = tz;
  boat.speed = 0;
  return true;
}

/**
 * (Sea 14) Her turn is shut by another hull (her bow or stern would swing into it): she is fended off it, eased a
 * hair away so the turn is made: by about as far as the turn swings her bow and stern, never more than FEND columns
 * a second. False when no such small push makes room (land behind her too).
 */
const FEND = 2.5;
function fendOff(boat: Boat, room: Room, turned: number, dt: number): boolean {
  if (room.near.length === 0) return false;
  const ways: [number, number][] = [];
  for (const o of [...room.near].sort((a, b) => hyp(a.x - boat.x, a.z - boat.z) - hyp(b.x - boat.x, b.z - boat.z))) {
    const d = hyp(boat.x - o.x, boat.z - o.z);
    if (d > 1e-6) ways.push([(boat.x - o.x) / d, (boat.z - o.z) / d]);
  }
  const [fx, fz] = directionOf(boat.heading);
  ways.push([fz, -fx], [-fz, fx], [-fx, -fz], [fx, fz]);
  const swing = (room.size[0] / 2) * Math.abs((turnFrom(boat.heading, turned) * Math.PI) / 180);
  for (const k of [1, 2, 4]) {
    const step = Math.min(FEND * dt, Math.max(0.004, swing) * k);
    for (const [ux, uz] of ways) {
      const px = boat.x + ux * step, pz = boat.z + uz * step;
      if (!room.fits(px, pz, turned)) continue;
      [boat.x, boat.z, boat.heading] = [px, pz, turned];
      return true;
    }
  }
  return false;
}

/** Her bow is against something a hand's breadth ahead (so way on her only grinds it). */
function bowPinned(boat: Boat, room: Room): boolean {
  const [dx, dz] = directionOf(boat.heading);
  return !room.fits(boat.x + dx * 0.2, boat.z + dz * 0.2, boat.heading);
}

/**
 * A steer (−1 … 1) toward a point: straight at it when the way is clear, otherwise toward whichever side
 * (within 130 degrees) has the longer clear water, so she works round what is in the way. (The tests'
 * helmsman; the relight's mooring.)
 */
export function steerToward(boat: Boat, tx: number, tz: number, solid: Solid): number {
  // (A course has her helm for the next half second: the slide leaves her to it, `tick`.)
  const lean = leanOf(boat);
  lean.course = lean.clock + 0.5;
  const want = headingOf(tx - boat.x, tz - boat.z);
  const far = Math.min(HELM.top * 4 + 6, hyp(tx - boat.x, tz - boat.z));
  let best = want, bestScore = -Infinity;
  for (const off of [0, 15, -15, 30, -30, 45, -45, 60, -60, 80, -80, 100, -100, 130, -130]) {
    const h = want + off;
    const clear = clearAhead(solid, boat.x, boat.z, h, far);
    if (clear >= far - 1e-9) return steerTo(boat.heading, h);
    const score = clear - Math.abs(off) * 0.02;
    if (score > bestScore) [bestScore, best] = [score, h];
  }
  return steerTo(boat.heading, best);
}

/** A steer that turns `from` toward `to`, eased near it. */
export function steerTo(from: number, to: number): number {
  return Math.max(-1, Math.min(1, -turnFrom(from, to) / 20));
}
