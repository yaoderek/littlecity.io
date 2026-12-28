// Where her missions are (Sea 47; Derek, 2026-12-25: "it would be nice having a point on the map that you can see where
// your next destination is"). Owner: Sea.
//
// A row of the Missions that has a place (../../todo.ts `at`) is a gold pin, the same everywhere: on the world map with its
// name, on the small chart (held on the rim, its tip outward, while it lies beyond), on the town's map, and the one
// chosen also at the edge of the helm's view with how far it is (./goal-arrow.show.ts). Shown through the mist: the
// pin, never the land. The chosen one is the nearest, until she clicks one. Nothing here is saved.

import { besideMark, type Box } from '@/render/maplabels';
import type { LifeStage } from '@/life/api';
import { todosOf } from '../../todo';
import { townTodo } from '../../towns/town-step';

export interface Goal {
  id: string;
  text: string;
  x: number;
  z: number;
  /** (Wonders 02) Its wonder's task: first of all, and marked in the world by itself (../../fighting/wonder-task). */
  first?: boolean;
  /** It can wait: after the others, however near. */
  waits?: boolean;
}

let picked: string | null = null;
/** A row's own id: ashore the shows' rows carry `show-` before it (src/ui/lights/guide/todo.ts). */
const plain = (id: string): string => id.replace(/^show-/, '');

export const pick = (id: string): void => void (picked = plain(id));
export const isPicked = (id: string): boolean => picked !== null && picked === plain(id);

/** The missions that are somewhere, the chosen one first, then by how far they are from `from`. */
export function goalsOf(stage: LifeStage, from: { x: number; z: number }): Goal[] {
  const town = townTodo(), out: Goal[] = [];
  for (const r of town ? [...todosOf(stage), town] : todosOf(stage)) if (r.at && Number.isFinite(r.at.x) && Number.isFinite(r.at.z)) out.push({ id: r.id, text: r.text, x: r.at.x + 0.5, z: r.at.z + 0.5, ...(r.first ? { first: true } : {}), ...('waits' in r && r.waits ? { waits: true } : {}) });
  const far = (g: Goal): number => (g.first ? -2 : isPicked(g.id) ? -1 : Math.hypot(g.x - from.x, g.z - from.z) + (g.waits ? 1e6 : 0));
  return out.sort((a, b) => far(a) - far(b));
}

/** A mission's name on a map: its words, only the first sentence of a long one. */
export function goalName(text: string): string {
  if (text.length <= 34) return text;
  return /^.{6,}?(?=[.!?](?:\s|$)|[。！？])/u.exec(text)?.[0] ?? text;
}

// ── the helm's world map opened at a mission (../start.ts gives the way) ──
let opener: ((x: number, z: number) => void) | null = null;
export const onLookAt = (fn: typeof opener): void => void (opener = fn);
export const lookAt = (x: number, z: number): void => opener?.(x, z);

// ── the pin ──
const PIN = 'M0 0C-1.6 -4.6 -6.4 -7.4 -6.4 -12.6A6.4 6.4 0 0 1 6.4 -12.6C6.4 -7.4 1.6 -4.6 0 0Z';
const GOLD = '#f0b83c', INK = '#3a2f2a', PAPER = '#fbf7ee';
/** Its height and half its width at size 1 (CSS pixels). */
export const PIN_BOX = { h: 20, half: 8 } as const;
let path: Path2D | null = null;

/** The pin, its tip at (x, y). `turn`: radians its tip is turned from straight down (clockwise on the screen). */
export function drawPin(g: CanvasRenderingContext2D, x: number, y: number, k = 1, turn = 0): void {
  path ??= new Path2D(PIN);
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(k, k);
  g.lineJoin = 'round';
  g.lineWidth = 4.4;
  g.strokeStyle = PAPER;
  g.stroke(path);
  g.fillStyle = GOLD;
  g.fill(path);
  g.lineWidth = 1.5;
  g.strokeStyle = INK;
  g.stroke(path);
  g.beginPath();
  g.arc(0, -12.6, 2.3, 0, Math.PI * 2);
  g.fillStyle = INK;
  g.fill();
  g.restore();
}

/**
 * The places a mission's name may take beside its pin's box: as any name's (src/render/maplabels.ts `besideMark`), then further off
 * above and below, to either side. A mission without its name says nothing, so it is given more room than the rest.
 */
export function besidePin(box: Box, w: number, h: number): Box[] {
  const up = box.y - 2 - h, down = box.y + box.h + 2, left = box.x + box.w - w, right = box.x;
  const more = [[right, up], [left, up], [right, down], [left, down], [right, up - h], [left, up - h], [right, down + h], [left, down + h], [right, down + h * 2], [left, down + h * 2]] as const;
  return [...besideMark(box, w, h, 2), ...more.map(([x, y]) => ({ x, y, w, h }))];
}

/** The turn that points a pin's tip along (dx, dy) on the screen. */
export const tipTo = (dx: number, dy: number): number => Math.atan2(dy, dx) - Math.PI / 2;

/** The same pin for the page: its tip at the bottom middle of a 20 × 23 drawing. */
export const pinSvg = (): string =>
  `<svg viewBox="-10 -21.5 20 23" width="20" height="23" aria-hidden="true"><path d="${PIN}" fill="none" stroke="${PAPER}" stroke-width="4.4" stroke-linejoin="round"/><path d="${PIN}" fill="${GOLD}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="0" cy="-12.6" r="2.3" fill="${INK}"/></svg>`;
