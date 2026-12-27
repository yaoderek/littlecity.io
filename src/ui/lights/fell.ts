// Felling with the axe, by a left-click (Home 17). Owner: Home (src/ui/lights).
//
// Derek, 2026-12-18: "Trees should show an axe icon when you hover over them; if you click them it chops down the tree
// with the axe icon cutting it down." "And by click I mean left click." With nothing in hand (or Auto), the pointer
// over a tree she may fell (the rules' `fellable`) is an axe (one icon only: Derek, 2026-12-18, "it should only be
// one, which is the cursor one when hovering"). A left-click chops it: the axe leaves the pointer (a plain pointer
// meanwhile), drawn in the game's icon manner (the tray's ink and wobble, the markers' white halo), goes to the trunk
// and swings into it, little chips of pale wood flying out of the cut at each bite, drawn in the
// same manner (src/life/lights/work/fell.system.ts times the blows and fells it at the last). With a piece in hand a left-click places the piece as always; right-click erases.
//
// Which tree is under the pointer: the block the click would pick, if it is a tree of hers; else the nearest tree
// whose trunk or crown is drawn under the pointer, so long as nothing the pick hit stands in front of it.

import type { CellKey } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import type { LifeStage } from '@/life/api';
import { empireOf, landingOf } from '@/life/lights/empire';
import { AXE_AFTER, axeLift, bitesBetween, BLOW, chopTree, choppingOn, fellableTrees, HIT, type ChopView } from '@/life/lights/work/fell.system';
import { clamp01, easeIn, easeInOut, lerp } from '@/life/motion/ease';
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
/** The axe as the cursor draws it (the same handle and ink), so the one leaving the pointer is the pointer's own. */
export const AXE_ICON =
  `<svg class="lc-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="${PALETTE.ink}" ` +
  `stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${BODY.replaceAll(PALETTE.wood, RAMPS.wood[2] ?? PALETTE.wood)}</svg>`;

/** The pointer over a tree she may fell: the axe, raised to chop (its point the blade's edge). 32 px, turned `deg`. */
const CURSOR = { size: 32, deg: -28, x: 18, y: 6 } as const;
const cursorOf = (deg: number, x: number, y: number): string => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 48 48" fill="none" stroke="${PALETTE.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">` +
    `<g transform="rotate(${deg} 11 43)">${BODY.replaceAll(PALETTE.wood, RAMPS.wood[2] ?? PALETTE.wood)}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, pointer`;
};
export const AXE_CURSOR = cursorOf(CURSOR.deg, CURSOR.x, CURSOR.y);
export const isAxeCursor = (c: string): boolean => c === AXE_CURSOR;

/** The axe's size on screen (px): about two thirds of the tree's drawn height, within these (at the trunk, a little more). */
const SIZE_MIN = 22;
const SIZE_MAX = 34;
const CHOP_SIZE = 1.2;
/** Its turn (degrees, clockwise) wound back, and in the cut. */
const RAISED = -62;
const STRUCK = 22;
/** Chips at a bite: how many, their life (s), their fall (px/s²). */
const CHIPS = 4;
const CHIP_LIFE = 0.5;
const CHIP_FALL = 520;

interface Chip {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  turn: number;
  age: number;
  /** The ground's line under it on the screen: it stops there. */
  floor: number;
}

type Tree = { cell: CellKey; x: number; y: number; z: number; foot: number; scale: number };

/** How far along the ray (world units) a point lies. */
const along = (r: { origin: Vec3; dir: Vec3 }, x: number, y: number, z: number): number => (x - r.origin[0]) * r.dir[0] + (y - r.origin[1]) * r.dir[1] + (z - r.origin[2]) * r.dir[2];

export interface Felling {
  /** The axes at work over the town (one at each tree being chopped). */
  readonly el: HTMLElement;
  /** The tree under the pointer now (the pointer is the axe), or null. */
  readonly over: CellKey | null;
  /** An axe is at work (tests, the pictures). */
  readonly busy: boolean;
  /** The pointer moved (null: it left, or felling is not on now): the tree under it wears the axe. */
  hover(x: number | null, y: number, pick: Picker | null): CellKey | null;
  /** A left-click with nothing in hand: the tree under it is chopped (`thumb`: or, on bare ground, the nearest within so many px). False: no tree of hers there. */
  chop(x: number, y: number, pick: Picker | null, thumb?: number): boolean;
  /** Each frame: the axes follow their trees; `on` false (the map, a piece in hand): no tree is under the pointer. */
  frame(on: boolean): void;
  dispose(): void;
}

export function createFelling(stage: LifeStage, worldToScreen: (p: Vec3) => readonly [number, number], screenToRay?: (x: number, y: number) => { origin: Vec3; dir: Vec3 } | null | undefined): Felling {
  const layer = el('div', { class: 'lc-axes', attrs: { 'data-ui': 'axes', 'aria-hidden': 'true' } });
  const makeAxe = (): HTMLElement => el('div', { class: 'lc-axe', attrs: { 'data-ui': 'axe' }, html: AXE_ICON });
  /** Each axe at work: its element, the chop's seconds last drawn, and where it left the pointer (the cursor's pose). */
  const chopAxes = new Map<CellKey, { el: HTMLElement; t: number; from: { x: number; y: number } }>();
  const chips: Chip[] = [];
  let seq = 0;
  let last = performance.now();
  /** A bite: a few chips fly out of the cut on the axe's side, up, and drop (a spread worked from a count, no chance); px, px/s. */
  const throwChips = (x: number, y: number, floor: number, size: number): void => {
    for (let i = 0; i < CHIPS; i++) {
      const s = ++seq;
      const a = Math.PI * (0.62 + ((s * 0.618) % 1) * 0.5);
      const v = size * (2 + ((s * 0.371) % 1) * 1.5);
      const node = el('span', { class: 'lc-axe-chip' });
      layer.append(node);
      chips.push({ el: node, x, y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v - size * 2.5, spin: (s * 47) % 360, turn: s % 2 ? 540 : -540, age: 0, floor });
    }
  };
  /** The view's level ways at a point: the screen's left, and toward the camera (unit, from how the ground is drawn). */
  const viewAt = (x: number, y: number, z: number): ChopView | undefined => {
    const [ox, oy] = worldToScreen([x, y, z]);
    const [ax, ay] = worldToScreen([x + 1, y, z]);
    const [bx, by] = worldToScreen([x, y, z + 1]);
    const X = [ax - ox, ay - oy], Z = [bx - ox, by - oy];
    const det = X[0]! * Z[1]! - Z[0]! * X[1]!;
    if (Math.abs(det) < 1e-6) return undefined;
    // The level way whose drawing goes (sx, sy) on the screen.
    const way = (sx: number, sy: number) => {
      const a = (sx * Z[1]! - Z[0]! * sy) / det, b = (X[0]! * sy - sx * X[1]!) / det;
      const l = Math.hypot(a, b) || 1;
      return { x: a / l, z: b / l };
    };
    return { left: way(-1, 0), near: way(0, 1) };
  };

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

  /** (Home 41) On bare ground: the tree whose crown is nearest, within `thumb` px. */
  const beside = (x: number, y: number, pick: Picker | null, thumb: number): Tree | null => {
    if (empireOf(stage)?.homes === 0 || (pick?.(x, y)?.cell ?? null) !== null) return null;
    let best: Tree | null = null, bd = thumb;
    for (const q of candidates()) {
      const d = drawn(q), far = Math.hypot(x - d.cx, y - d.cy);
      if (d.h >= 3 && far <= bd) [bd, best] = [far, q];
    }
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
  /** The handle's foot of the axe cursor whose point is at (x, y): where the chop's axe leaves the pointer. */
  const cursorPivot = (x: number, y: number): { x: number; y: number } => {
    const s = CURSOR.size / 48;
    return { x: x - CURSOR.x + PIVOT[0] * s, y: y - CURSOR.y + PIVOT[1] * s };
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
    chop(x, y, pick, thumb = 0) {
      const q = under(x, y, pick) ?? (thumb > 0 ? beside(x, y, pick, thumb) : null);
      if (!q || !chopTree(stage, q.cell, viewAt(q.x, q.foot, q.z))) return false;
      // The pointer's own axe leaves the hand and goes to chop (the pointer is a plain one meanwhile): one axe.
      const from = cursorPivot(x, y);
      const axe = makeAxe();
      place(axe, CURSOR.size, from.x, from.y, CURSOR.deg, 1);
      layer.append(axe);
      chopAxes.set(q.cell, { el: axe, t: 0, from });
      treesAt = -Infinity;
      over = null;
      return true;
    },
    frame(on) {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // The axes at work, each beside its trunk.
      const chops = choppingOn(stage);
      const live = new Set<CellKey>();
      for (const c of chops) {
        const held = chopAxes.get(c.cell);
        if (!held) continue;
        const axe = held.el;
        live.add(c.cell);
        const [bx, by] = worldToScreen([c.x, c.y, c.z]);
        const [fx, fy] = worldToScreen([c.x, c.foot, c.z]);
        const [tx, ty] = worldToScreen([c.x, c.top, c.z]);
        const h = Math.hypot(tx - fx, ty - fy);
        const size = Math.round(sizeOf(h) * CHOP_SIZE);
        const trunk = Math.max(1.5, h * 0.035);
        // A bite since the last frame: chips out of the cut.
        for (let n = bitesBetween(held.t, c.t); n > 0; n--) throwChips(bx - trunk, by, fy, size);
        held.t = c.t;
        const [cx, cy] = cutPivot(bx, by, size, trunk);
        const lift = axeLift(c.t);
        let deg = lerp(STRUCK, RAISED, lift);
        let px = cx, py = cy, sz = size;
        // First it goes from the pointer to the trunk, wound back.
        const come = BLOW * 0.55;
        if (c.t < come) {
          const g = easeInOut(c.t / come);
          px = lerp(held.from.x, cx, g);
          py = lerp(held.from.y, cy, g);
          deg = lerp(CURSOR.deg, RAISED, g);
          sz = Math.round(lerp(CURSOR.size, size, g));
        }
        const alpha = c.t <= HIT ? 1 : 1 - clamp01((c.t - HIT) / AXE_AFTER);
        place(axe, sz, px, py, deg, alpha);
      }
      for (const [cell, held] of chopAxes)
        if (!live.has(cell)) {
          held.el.remove();
          chopAxes.delete(cell);
        }
      // The chips fly, drop to the ground, and are gone by shrinking (nothing pops).
      let w = 0;
      for (const ch of chips) {
        ch.age += dt;
        if (ch.age >= CHIP_LIFE) {
          ch.el.remove();
          continue;
        }
        if (ch.y < ch.floor) {
          ch.vy += CHIP_FALL * dt;
          ch.x += ch.vx * dt;
          ch.y = Math.min(ch.floor, ch.y + ch.vy * dt);
          ch.spin += ch.turn * dt;
        }
        const k = 1 - easeIn(clamp01((ch.age - CHIP_LIFE * 0.6) / (CHIP_LIFE * 0.4)));
        ch.el.style.transform = `translate(${ch.x.toFixed(1)}px, ${ch.y.toFixed(1)}px) rotate(${ch.spin.toFixed(0)}deg) scale(${k.toFixed(2)})`;
        chips[w++] = ch;
      }
      chips.length = w;
      // The tree under the pointer (the axe cursor; looked at again when the view has moved under a still pointer).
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
    },
    get busy() {
      return chopAxes.size > 0;
    },
    dispose() {
      layer.remove();
      chopAxes.clear();
      chips.length = 0;
    },
  };
  return api;
}
