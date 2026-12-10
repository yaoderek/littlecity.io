// The camera's maths (Look, Stage 1). Pure: no Three.js, no DOM, so it is
// unit-tested in Node. The view (index.ts) holds two poses, the GOAL the UI
// steers and the SHOWN pose that eases toward it, and builds its projection
// from `frameOf(shown)`.
//
// The camera is orthographic. It looks at `target` from the direction given
// by yaw and pitch; zoom 1 fits the 48-column map in the view's height.

import { CELL_H, MAP_DEFAULT, SIZE_X, SIZE_Y, SIZE_Z, key, keyX, keyY, keyZ } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { CameraPose } from './api';

export const PITCH_MIN = 10;
export const PITCH_MAX = 85;
export const ZOOM_MAX = 14;
/** How far the camera sits from its target. Only the clip planes depend on it. */
export const CAMERA_DISTANCE = 200;
/**
 * The clip planes keep to what can be drawn: anything within 130 units of the target. From any legal
 * target that is the whole map, the paper under it and the clouds drifting in from off the page
 * (camera.test.ts checks it). The tighter the range, the finer the depth buffer's steps; the coplanar
 * tie-break in the surface shader is counted in those steps (index.ts, Z_STEP).
 */
export const CAMERA_NEAR = CAMERA_DISTANCE - 130;
export const CAMERA_FAR = CAMERA_DISTANCE + 130;
/** The target may leave the map by this many columns, so the slab's edge can be centred. */
const TARGET_MARGIN = 3;
/** One world: columns of the margin round the world that a far view may show past its edge. */
const FRAME_MARGIN = 22;
/** Higher is snappier. The shown pose covers 1 − e^(−RATE × dt) of the gap each frame. */
const EASE_RATE = 14;

const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * The widest view allowed: far enough out that the whole island (the map's
 * diagonal) fits whichever way the view is turned, on any aspect ratio.
 */
export function zoomMin(aspect: number): number {
  return clamp(aspect * 0.62, 0.22, 0.7) / mapScale();
}
/**
 * One world: the map's size over the 48 columns zoom is measured against (1 on the island, 5.33 on a
 * 256 world). Zoom always means "48 columns fit the view's height", so the same zoom shows the same
 * detail on any map; only the widest view goes further out.
 */
export function mapScale(): number {
  return Math.max(SIZE_X, SIZE_Z) / MAP_DEFAULT;
}

/**
 * Added by Empire (src/render/sea): while the view's sea is open the camera may leave the map. The
 * target keeps within this box (render space, columns) and the zoom may go down to `zoomMin`. Absent
 * (Free build): the map and zoomMin(aspect), as ever.
 */
export interface SeaBounds {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  zoomMin: number;
}

/**
 * Empire's lowest pitch over the open sea. At Free build's 10° the view grazes the ground: a hill or a
 * tower in front stands across everything behind it, the land between is a sliver and the far regions
 * a smear at the top of the screen ("noclip from weird POVs"). From 24° the ground is always read as
 * ground, and turning still shows the sides of things.
 */
export const SEA_PITCH_MIN = 24;

/** A legal pose: pitch 10–85 (never from under the island), zoom and target in range. */
export function clampPose(p: CameraPose, aspect: number, sea?: SeaBounds | null): CameraPose {
  if (sea) {
    return {
      yaw: p.yaw,
      pitch: clamp(p.pitch, SEA_PITCH_MIN, PITCH_MAX),
      zoom: clamp(p.zoom, sea.zoomMin, ZOOM_MAX),
      target: [clamp(p.target[0], sea.x0, sea.x1), clamp(p.target[1], 0, SIZE_Y), clamp(p.target[2], sea.z0, sea.z1)],
    };
  }
  const zoom = clamp(p.zoom, zoomMin(aspect), ZOOM_MAX);
  // One world: drawn far out, the view keeps the world on screen like a chart on a table (art-0 fix 3):
  // the target may go no nearer an edge than the view's half-width less a margin, so at the widest view
  // the whole world is framed, the landing where it really is. (The island's 48 columns: as ever.)
  const along = (v: number, size: number): number => {
    const loose = clamp(v, -TARGET_MARGIN, size + TARGET_MARGIN);
    if (mapScale() <= 1) return loose;
    const half = (MAP_DEFAULT / 2 / zoom) * Math.min(1, aspect);
    const lo = half - FRAME_MARGIN, hi = size - half + FRAME_MARGIN;
    return lo > hi ? size / 2 : clamp(loose, lo, hi);
  };
  return {
    yaw: p.yaw,
    pitch: clamp(p.pitch, PITCH_MIN, PITCH_MAX),
    zoom,
    target: [along(p.target[0], SIZE_X), clamp(p.target[1], 0, SIZE_Y), along(p.target[2], SIZE_Z)],
  };
}

/**
 * Added by Empire: half the depth the orbit camera's clip planes must span round its target to hold
 * everything a view over the open sea can show, from the paper under the sea (y −4) to the top of a
 * tall stack and the clouds (y 66): never less than Free build's 130 (CAMERA_FAR − CAMERA_DISTANCE).
 */
export function seaClipReach(pose: CameraPose, width: number, height: number): number {
  const f = frameOf(pose, width, height);
  const sp = Math.max(0.05, Math.sin(pose.pitch * DEG)), cp = Math.cos(pose.pitch * DEG);
  const ty = f.target[1];
  // Along the view, a point at height y under the screen offset b (up the screen) lies (ty + cp·b − y) / sp from the target.
  const far = (ty + cp * f.halfH + 4) / sp;
  const near = (66 - ty + cp * f.halfH) / sp;
  // (`__lcClipWide`: the clip check's stand-in for planes far wider than needed, tools/nav-check.mjs.)
  const wide = (globalThis as { __lcClipWide?: number }).__lcClipWide ?? 1;
  return Math.max(CAMERA_FAR - CAMERA_DISTANCE, Math.max(far, near) + 8) * wide;
}

/** Everything the projection needs, in world units. */
export interface CameraFrame {
  /** The looked-at point. */
  target: Vec3;
  /** Unit vectors: screen right, screen up, and the direction the camera looks. */
  right: Vec3;
  up: Vec3;
  forward: Vec3;
  /** Camera position. */
  eye: Vec3;
  /** Half the view's size in world units. */
  halfW: number;
  halfH: number;
}

export function frameOf(pose: CameraPose, width: number, height: number): CameraFrame {
  const yaw = pose.yaw * DEG;
  const pitch = pose.pitch * DEG;
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  // From the target toward the camera.
  const back: Vec3 = [cp * sy, sp, cp * cy];
  const target: Vec3 = [pose.target[0], pose.target[1] * CELL_H, pose.target[2]];
  const halfH = MAP_DEFAULT / 2 / pose.zoom;
  return {
    target,
    right: [cy, 0, -sy],
    up: [-sp * sy, cp, -sp * cy],
    forward: [-back[0], -back[1], -back[2]],
    eye: [target[0] + back[0] * CAMERA_DISTANCE, target[1] + back[1] * CAMERA_DISTANCE, target[2] + back[2] * CAMERA_DISTANCE],
    halfW: halfH * (width / Math.max(1, height)),
    halfH,
  };
}

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** CSS pixel position of a world point. */
export function project(f: CameraFrame, p: Vec3, width: number, height: number): [number, number] {
  const d: Vec3 = [p[0] - f.target[0], p[1] - f.target[1], p[2] - f.target[2]];
  return [((dot(d, f.right) / f.halfW + 1) / 2) * width, ((1 - dot(d, f.up) / f.halfH) / 2) * height];
}

/** The world ray under a CSS pixel. It starts on the camera's plane, in front of everything. */
export function rayAt(f: CameraFrame, x: number, y: number, width: number, height: number): { origin: Vec3; dir: Vec3 } {
  const a = ((x / width) * 2 - 1) * f.halfW;
  const b = (1 - (y / height) * 2) * f.halfH;
  return {
    origin: [f.eye[0] + f.right[0] * a + f.up[0] * b, f.eye[1] + f.right[1] * a + f.up[1] * b, f.eye[2] + f.right[2] * a + f.up[2] * b],
    dir: f.forward,
  };
}

/**
 * World units along the ground (right, and "into the screen") for a screen
 * offset in world units. A vertical screen offset is stretched by 1 / sin(pitch),
 * so the ground under the pointer follows the pointer.
 */
function groundOffset(f: CameraFrame, pitchDeg: number, a: number, b: number): [number, number] {
  const len = Math.hypot(f.up[0], f.up[2]) || 1;
  const stretch = 1 / Math.max(0.17, Math.sin(pitchDeg * DEG));
  return [f.right[0] * a + (f.up[0] / len) * b * stretch, f.right[2] * a + (f.up[2] / len) * b * stretch];
}

/** The target slid along the ground so the picture moves by (dx, dy) CSS pixels, unclamped. */
function slide(pose: CameraPose, dx: number, dy: number, width: number, height: number): CameraPose {
  const f = frameOf(pose, width, height);
  const perPixel = (f.halfH * 2) / Math.max(1, height);
  const [mx, mz] = groundOffset(f, pose.pitch, -dx * perPixel, dy * perPixel);
  return { ...pose, target: [pose.target[0] + mx, pose.target[1], pose.target[2] + mz] };
}

/** Slides the target along the ground so the picture moves by (dx, dy) CSS pixels. */
export function panPose(pose: CameraPose, dx: number, dy: number, width: number, height: number, sea?: SeaBounds | null): CameraPose {
  return clampPose(slide(pose, dx, dy, width, height), width / Math.max(1, height), sea);
}

/** Multiplies zoom. With (x, y), the ground point under that CSS pixel stays under it. */
export function zoomPose(pose: CameraPose, factor: number, width: number, height: number, x?: number, y?: number, sea?: SeaBounds | null): CameraPose {
  const aspect = width / Math.max(1, height);
  const zoom = clamp(pose.zoom * factor, sea ? sea.zoomMin : zoomMin(aspect), ZOOM_MAX);
  if (x === undefined || y === undefined || zoom === pose.zoom) return clampPose({ ...pose, zoom }, aspect, sea);
  const f = frameOf(pose, width, height);
  const a = ((x / width) * 2 - 1) * f.halfW;
  const b = (1 - (y / height) * 2) * f.halfH;
  const [gx, gz] = groundOffset(f, pose.pitch, a, b);
  const keep = 1 - pose.zoom / zoom;
  return clampPose({ ...pose, zoom, target: [pose.target[0] + gx * keep, pose.target[1], pose.target[2] + gz * keep] }, aspect, sea);
}

/** One damping step of the shown pose toward the goal. `dt` in seconds; 0 or less snaps. */
export function easePose(shown: CameraPose, goal: CameraPose, dt: number): CameraPose {
  if (!(dt > 0)) return goal;
  const k = 1 - Math.exp(-EASE_RATE * dt);
  const mix = (a: number, b: number): number => (Math.abs(b - a) < 1e-4 ? b : a + (b - a) * k);
  return {
    yaw: mix(shown.yaw, goal.yaw),
    pitch: mix(shown.pitch, goal.pitch),
    // Zoom eases in log space, so zooming in and out feel alike.
    zoom: Math.abs(goal.zoom - shown.zoom) < 1e-4 ? goal.zoom : Math.exp(mix(Math.log(shown.zoom), Math.log(goal.zoom))),
    target: [mix(shown.target[0], goal.target[0]), mix(shown.target[1], goal.target[1]), mix(shown.target[2], goal.target[2])],
  };
}

export function samePose(a: CameraPose, b: CameraPose): boolean {
  return a.yaw === b.yaw && a.pitch === b.pitch && a.zoom === b.zoom && a.target[0] === b.target[0] && a.target[1] === b.target[1] && a.target[2] === b.target[2];
}

/**
 * The world points at the tops of a town's columns (the highest block's top, a roof's height over it),
 * for fitTops; `cells` are the town's block cells.
 */
export function columnTops(cells: Iterable<number>): Vec3[] {
  const high = new Map<number, number>();
  for (const c of cells) {
    const col = key(keyX(c), 0, keyZ(c)), y = keyY(c);
    if ((high.get(col) ?? -1) < y) high.set(col, y);
  }
  return [...high].map(([col, y]): Vec3 => [keyX(col) + 0.5, (y + 1) * CELL_H + ROOF, keyZ(col) + 0.5]);
}
/** About the tallest roof over a top storey (a spire), world units. */
const ROOF = 1.5;

/**
 * The whole-island view drawn back, and lifted, just enough that `tops` (world points) are in the
 * picture too, its bottom edge kept where it was; never closer than `pose`, no wider than the widest
 * zoom (the tops win then). The pose itself when everything already fits.
 */
export function fitTops(pose: CameraPose, tops: readonly Vec3[], width: number, height: number): CameraPose {
  const f = frameOf(pose, width, height);
  const margin = f.halfH * 0.06;
  let hi = -Infinity;
  for (const p of tops) hi = Math.max(hi, dot([p[0] - f.target[0], p[1] - f.target[1], p[2] - f.target[2]], f.up));
  if (hi + margin <= f.halfH) return pose;
  const aspect = width / Math.max(1, height);
  const zoom = Math.max(zoomMin(aspect), MAP_DEFAULT / (hi + margin + f.halfH));
  // The middle of the picture moves up the screen to keep the tops in; lifting the target by Δ moves it by Δ cos(pitch).
  const centre = hi + margin - MAP_DEFAULT / 2 / zoom;
  return clampPose({ ...pose, zoom, target: [pose.target[0], pose.target[1] + centre / f.up[1] / CELL_H, pose.target[2]] }, aspect);
}

/** Screen pixels per world unit (CSS pixels). */
export function pixelsPerUnit(pose: CameraPose, height: number): number {
  return (height * pose.zoom) / MAP_DEFAULT;
}

// ── Empire: the camera moved as a map (src/ui/nav.ts) ──────────────────────
//
// The orbit camera is orthographic, so moving its target along the line of sight changes nothing in the
// picture: only the point it turns about and the depth the clip planes are centred on. And sliding the
// target along the ground moves every point of the picture by the same amount, whatever its height, so a
// drag or a zoom about the cursor is exact for a hilltop as for the sea.

/** The point at world height `planeY` under a CSS pixel; null when the view looks along that plane. */
export function groundAt(f: CameraFrame, x: number, y: number, width: number, height: number, planeY: number): Vec3 | null {
  const r = rayAt(f, x, y, width, height);
  if (r.dir[1] > -1e-4) return null;
  const t = (planeY - r.origin[1]) / r.dir[1];
  return [r.origin[0] + r.dir[0] * t, planeY, r.origin[2] + r.dir[2] * t];
}

/**
 * `after` moved along the ground so the ground under (x, y) in the picture drawn for `before` is under
 * (x, y) again in the picture drawn for `after`: a zoom or a turn about the cursor, through the flat map's
 * rise and turn as well (`drawn` maps the player's pose to the pose drawn; the target is the same in both).
 * Unclamped.
 */
export function anchorPose(before: CameraPose, after: CameraPose, x: number, y: number, width: number, height: number, drawn: (p: CameraPose) => CameraPose = (p) => p): CameraPose {
  const f0 = frameOf(drawn(before), width, height);
  const p = groundAt(f0, x, y, width, height, f0.target[1]);
  if (!p) return after;
  const shown = drawn(after);
  const [px, py] = project(frameOf(shown, width, height), p, width, height);
  return { ...after, target: slide(shown, x - px, y - py, width, height).target };
}

/** Slides by (dx, dy) CSS pixels as drawn (`drawn`, as in anchorPose): the target of the player's pose, unclamped. */
export function slidePose(pose: CameraPose, dx: number, dy: number, width: number, height: number, drawn: (p: CameraPose) => CameraPose = (p) => p): CameraPose {
  return { ...pose, target: slide(drawn(pose), dx, dy, width, height).target };
}

/**
 * The target slid along the line of sight (of `drawnPose`, the pose drawn) until it is `levels` high: the
 * same picture, turning about the ground in the middle of the screen. Unclamped.
 */
export function liftPose(pose: CameraPose, levels: number, drawnPose: CameraPose = pose): CameraPose {
  const f = frameOf(drawnPose, 1, 1);
  if (f.forward[1] > -1e-3) return pose;
  const s = ((levels - pose.target[1]) * CELL_H) / f.forward[1];
  return { ...pose, target: [pose.target[0] + f.forward[0] * s, levels, pose.target[2] + f.forward[2] * s] };
}

/** A glide from one pose to another: how long it takes, and the pose `k` (0 to 1, eased) of the way. */
export interface Glide {
  seconds: number;
  at(k: number): CameraPose;
}

/**
 * A glide that draws back on the way when the two places are far apart, so both ends are on screen
 * at the middle of it and the trip reads as a trip; longer for longer trips, never more than two seconds.
 * The yaw goes the shorter way round.
 */
export function glide(from: CameraPose, to: CameraPose, aspect: number): Glide {
  const d = Math.hypot(to.target[0] - from.target[0], to.target[2] - from.target[2]);
  const halfW = (z: number): number => (MAP_DEFAULT / 2 / z) * Math.max(0.5, aspect);
  // Zoom at which both ends fit across the screen, with a margin.
  const fit = (MAP_DEFAULT / 2) * Math.max(0.5, aspect) / Math.max(1e-6, d * 0.65);
  const l0 = Math.log(from.zoom), l1 = Math.log(to.zoom);
  const dip = Math.max(0, (l0 + l1) / 2 - Math.log(fit));
  const seconds = clamp(0.7 + 0.35 * Math.log2(1 + d / (2 * halfW(Math.max(from.zoom, to.zoom)))), 0.7, 2);
  const yaw1 = from.yaw + ((((to.yaw - from.yaw + 180) % 360) + 360) % 360) - 180;
  return {
    seconds,
    at(k) {
      const e = k * k * k * (k * (k * 6 - 15) + 10);
      const mix = (a: number, b: number): number => a + (b - a) * e;
      return {
        yaw: mix(from.yaw, yaw1),
        pitch: mix(from.pitch, to.pitch),
        zoom: Math.exp(mix(l0, l1) - dip * 4 * e * (1 - e)),
        target: [mix(from.target[0], to.target[0]), mix(from.target[1], to.target[1]), mix(from.target[2], to.target[2])],
      };
    },
  };
}
