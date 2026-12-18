// Felling with the axe, by a left-click (Home 17). Owner: Home (src/ui/lights).
//
// Derek, 2026-12-18: "Trees should show an axe icon when you hover over them; if you click them it chops down the tree
// with the axe icon cutting it down." "And by click I mean left click." With nothing in hand (or Auto), the pointer
// over a tree she may fell (the rules' `fellable`) shows an axe over its crown, drawn in the game's icon manner (the
// tray's ink and wobble, the markers' white halo), and the pointer is an axe. A left-click chops it: the axe comes
// down beside the trunk and swings into it (src/life/lights/work/fell.system.ts times the blows, throws the chips and
// fells it at the last). With a piece in hand a left-click places the piece as always; right-click erases.
//
// Which tree is under the pointer: the block the click would pick, if it is a tree of hers; else the nearest tree
// whose trunk or crown is drawn under the pointer, so long as nothing the pick hit stands in front of it.

import type { CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { LifeStage } from '@/life/api';
import { empireOf, landingOf } from '@/life/lights/empire';
import { AXE_AFTER, axeLift, BLOW, chopTree, choppingOn, fellableTrees, HIT } from '@/life/lights/work/fell.system';
import { clamp01, easeInOut, lerp } from '@/life/motion/ease';
import { PALETTE, RAMPS } from '@/style/palette';
import { el } from '../dom';
import './fell.css';

/** What the click would pick at a point: the block (null: the ground or water) and where it hit (world units). */
export type TreePick = { cell: CellKey | null; point: Vec3 } | null;
export type Picker = (x: number, y: number) => TreePick;

/** The trees looked at for the one under the pointer (nearest the fire first), and how long that list is kept (ms). */
const LOOK_TREES = 400;
const LOOK_MS = 400;
/** A tree drawn in front of what the pick hit by at least this much (world units along the ray) is the one aimed at. */
const BEHIND = 0.7;

/** The axe's drawing (the old Axe tool's, Slice 04d), 48 × 48: its handle's foot at PIVOT, its blade's edge at EDGE. */
const BODY =
  `<path d="M9.4 42.2 L29.4 11.6 L32.8 13.8 L12.8 44.4 Z" fill="${PALETTE.wood}"/>` +
  `<path d="M27.6 8.6 L33.8 12.6 L36 11.6 Q41 9.6 43.4 12.2 Q44.4 21.4 38.2 27.4 Q35.4 25.4 33 23.2 L29 20.4 L23.8 16.4 Z" fill="#d9d4cc"/>` +
  `<path stroke-width="1.2" d="M38.6 14.4 Q40.4 19.4 37.2 23.4"/>` +
  `<path stroke-width="1.2" d="M15.4 37.4 L18.2 39.2"/>`;
const PIVOT: readonly [number, number] = [11, 43];
const EDGE: readonly [number, number] = [42.4, 18];
/** The axe as the tray draws a tool (ink outline, the wobble). */
export const AXE_ICON =
  `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" ` +
  `stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g filter="url(#lc-wobble)">${BODY}</g></svg>`;

/** The pointer over a tree she may fell: the axe, raised to chop (its point the blade's edge). */
const cursorOf = (deg: number, x: number, y: number): string => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="${PALETTE.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">` +
    `<g transform="rotate(${deg} 11 43)">${BODY.replaceAll(PALETTE.wood, RAMPS.wood[2] ?? PALETTE.wood)}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, pointer`;
};
export const AXE_CURSOR = cursorOf(-28, 18, 6);
export const isAxeCursor = (c: string): boolean => c === AXE_CURSOR;

/** The axe's size on screen (px): about two thirds of the tree's drawn height, within these. */
const SIZE_MIN = 22;
const SIZE_MAX = 34;
/** Over the crown (the hover): upright as drawn, its middle this many px over the crown's top. */
const OVER = 15;
/** Its turn (degrees, clockwise) wound back, and in the cut. */
const RAISED = -48;
const STRUCK = 18;

type Tree = { cell: CellKey; x: number; y: number; z: number; foot: number; scale: number };

/** How far along the ray (world units) a point lies. */
const along = (r: { origin: Vec3; dir: Vec3 }, x: number, y: number, z: number): number => (x - r.origin[0]) * r.dir[0] + (y - r.origin[1]) * r.dir[1] + (z - r.origin[2]) * r.dir[2];

export interface Felling {
  /** The axes over the town (one over the tree under the pointer, one at each tree being chopped). */
  readonly el: HTMLElement;
  /** The tree under the pointer now (it wears the axe), or null. */
  readonly over: CellKey | null;
  /** The pointer moved (null: it left, or felling is not on now): the tree under it wears the axe. */
  hover(x: number | null, y: number, pick: Picker | null): CellKey | null;
  /** A left-click with nothing in hand: the tree under it is chopped. False: no tree of hers there. */
  chop(x: number, y: number, pick: Picker | null): boolean;
  /** Each frame: the axes follow their trees; `on` false (the map, a piece in hand) puts the hover's away. */
  frame(on: boolean): void;
  dispose(): void;
}

export function createFelling(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number], screenToRay?: (x: number, y: number) => { origin: Vec3; dir: Vec3 } | null | undefined): Felling {
  const layer = el('div', { class: 'lc-axes', attrs: { 'data-ui': 'axes', 'aria-hidden': 'true' } });
  const makeAxe = (): HTMLElement => el('div', { class: 'lc-axe', attrs: { 'data-ui': 'axe' }, html: AXE_ICON });
  const hoverAxe = makeAxe();
  hoverAxe.hidden = true;
  layer.append(hoverAxe);
  const chopAxes = new Map<CellKey, HTMLElement>();

  let trees: Tree[] = [];
  let treesAt = -Infinity;
  const candidates = (): Tree[] => {
    const now = performance.now();
    if (now - treesAt > LOOK_MS) {
      const fire = landingOf(stage)?.fire ?? null;
      trees = fellableTrees(stage, LOOK_TREES, fire ? { x: fire.x + 0.5, z: fire.z + 0.5 } : null);
      treesAt = now;
    }
    return trees;
  };

  /** A tree's drawn trunk and crown on the screen: its foot, its crown's middle and radius, its top (px). */
  const drawn = (q: Tree) => {
    const [fx, fy] = worldToScreen([q.x, q.foot, q.z]);
    const [tx, ty] = worldToScreen([q.x, q.y, q.z]);
    const h = Math.hypot(tx - fx, ty - fy);
    return { fx, fy, tx, ty, h, cx: lerp(fx, tx, 0.62), cy: lerp(fy, ty, 0.62), r: Math.max(7, h * 0.34) };
  };
  const sizeOf = (h: number): number => Math.round(Math.min(SIZE_MAX, Math.max(SIZE_MIN, h * 0.7)));

  /** The tree of hers under the pointer, or null. */
  const under = (x: number, y: number, pick: Picker | null): Tree | null => {
    if (empireOf(stage)?.homes === 0) return null;
    const list = candidates();
    if (list.length === 0) return null;
    const ray = screenToRay?.(x, y) ?? null;
    let best: Tree | null = null;
    let bd = Infinity;
    for (const q of list) {
      const d = drawn(q);
      if (d.h < 3) continue;
      // On the crown, or on the trunk (from its foot to the crown's middle).
      const onCrown = Math.hypot(x - d.cx, y - d.cy) <= d.r;
      const sx = d.cx - d.fx, sy = d.cy - d.fy;
      const k = clamp01(((x - d.fx) * sx + (y - d.fy) * sy) / Math.max(1e-6, sx * sx + sy * sy));
      const onTrunk = Math.hypot(x - (d.fx + sx * k), y - (d.fy + sy * k)) <= Math.max(5, d.h * 0.1);
      if (!onCrown && !onTrunk) continue;
      // The nearest the camera of those drawn under the pointer (the one in front).
      const depth = ray ? along(ray, q.x, (q.y + q.foot) / 2, q.z) : Math.hypot(x - d.cx, y - d.cy);
      if (depth < bd) [bd, best] = [depth, q];
    }
    if (!best) return null;
    const p = pick?.(x, y) ?? null;
    // The block the click picks is a tree of hers: that one.
    if (p?.cell != null && p.cell !== best.cell) {
      const hit = list.find((q) => q.cell === p.cell);
      if (hit) return hit;
    }
    // Something the pick hit stands in front of it (a house before the tree): not the tree.
    if (p && ray && p.cell !== best.cell && along(ray, p.point[0], p.point[1], p.point[2]) < bd - BEHIND) return null;
    return best;
  };

  let over: Tree | null = null;
  let lastX = 0, lastY = 0;
  let picker: Picker | null = null;
  let camKey = '';

  const place = (axe: HTMLElement, size: number, px: number, py: number, deg: number, alpha: number): void => {
    const s = size / 48;
    // (The box is moved so its handle's foot is at (px, py), and turned about it.)
    const tf = `translate(${(px - PIVOT[0] * s).toFixed(1)}px, ${(py - PIVOT[1] * s).toFixed(1)}px) rotate(${deg.toFixed(1)}deg)`;
    if (axe.style.transform !== tf) axe.style.transform = tf;
    const w = `${size}px`;
    if (axe.style.width !== w) {
      axe.style.width = w;
      axe.style.height = w;
      axe.style.transformOrigin = `${PIVOT[0] * s}px ${PIVOT[1] * s}px`;
    }
    const o = alpha >= 1 ? '' : alpha.toFixed(2);
    if (axe.style.opacity !== o) axe.style.opacity = o;
  };
  /** The handle's foot for the axe drawn upright with its middle OVER px over the crown's top. */
  const overPivot = (tx: number, ty: number, size: number): [number, number] => {
    const s = size / 48;
    return [tx - (24 - PIVOT[0]) * s, ty - OVER - (24 - PIVOT[1]) * s];
  };
  /** The handle's foot for the axe in the cut: turned STRUCK, its blade's edge on the trunk's left side. */
  const cutPivot = (bx: number, by: number, size: number, trunk: number): [number, number] => {
    const s = size / 48;
    const a = (STRUCK * Math.PI) / 180;
    const ex = (EDGE[0] - PIVOT[0]) * s, ey = (EDGE[1] - PIVOT[1]) * s;
    const rx = ex * Math.cos(a) - ey * Math.sin(a), ry = ex * Math.sin(a) + ey * Math.cos(a);
    return [bx - trunk - rx, by - ry];
  };

  const api: Felling = {
    el: layer,
    get over() {
      return over?.cell ?? null;
    },
    hover(x, y, pick) {
      if (x === null) {
        over = null;
        picker = null;
        return null;
      }
      lastX = x;
      lastY = y;
      picker = pick;
      over = under(x, y, pick);
      return over?.cell ?? null;
    },
    chop(x, y, pick) {
      const q = under(x, y, pick);
      if (!q || !chopTree(stage, q.cell)) return false;
      // The axe over its crown is the one that comes down to chop.
      const d = drawn(q);
      const size = sizeOf(d.h);
      const axe = makeAxe();
      const [px, py] = overPivot(d.tx, d.ty, size);
      place(axe, size, px, py, 0, 1);
      axe.hidden = false;
      layer.append(axe);
      chopAxes.set(q.cell, axe);
      treesAt = -Infinity;
      over = null;
      hoverAxe.hidden = true;
      return true;
    },
    frame(on) {
      // The axes at work, each beside its trunk.
      const chops = choppingOn(stage);
      const live = new Set<CellKey>();
      for (const c of chops) {
        const axe = chopAxes.get(c.cell);
        if (!axe) continue;
        live.add(c.cell);
        const [bx, by] = worldToScreen([c.x, c.y, c.z]);
        const [fx, fy] = worldToScreen([c.x, c.y - 0.1, c.z]);
        const [tx, ty] = worldToScreen([c.x, c.top, c.z]);
        const h = Math.hypot(tx - fx, ty - fy);
        const size = sizeOf(h);
        const trunk = Math.max(1.5, h * 0.035);
        const [cx, cy] = cutPivot(bx, by, size, trunk);
        const lift = axeLift(c.t);
        let deg = lerp(STRUCK, RAISED, lift);
        let px = cx, py = cy;
        // First it comes down from over the crown, wound back.
        const come = BLOW * 0.55;
        if (c.t < come) {
          const g = easeInOut(c.t / come);
          const [ox, oy] = overPivot(tx, ty, size);
          px = lerp(ox, cx, g);
          py = lerp(oy, cy, g);
          deg = lerp(0, RAISED, g);
        }
        const alpha = c.t <= HIT ? 1 : 1 - clamp01((c.t - HIT) / AXE_AFTER);
        place(axe, size, px, py, deg, alpha);
      }
      for (const [cell, axe] of chopAxes)
        if (!live.has(cell)) {
          axe.remove();
          chopAxes.delete(cell);
        }
      // The tree under the pointer wears the axe (looked at again when the view has moved under a still pointer).
      if (!on) over = null;
      else if (picker) {
        const r = screenToRay?.(lastX, lastY);
        const key = r ? `${r.origin[0].toFixed(3)},${r.origin[1].toFixed(3)},${r.origin[2].toFixed(3)},${r.dir[0].toFixed(4)},${r.dir[2].toFixed(4)}` : '';
        if (key !== camKey) {
          camKey = key;
          over = under(lastX, lastY, picker);
        }
      }
      if (over && chopAxes.has(over.cell)) over = null;
      if (!over) {
        if (!hoverAxe.hidden) hoverAxe.hidden = true;
        return;
      }
      const d = drawn(over);
      const size = sizeOf(d.h);
      const [px, py] = overPivot(d.tx, d.ty, size);
      place(hoverAxe, size, px, py, 0, 1);
      if (hoverAxe.hidden) hoverAxe.hidden = false;
    },
    dispose() {
      layer.remove();
      chopAxes.clear();
    },
  };
  return api;
}
