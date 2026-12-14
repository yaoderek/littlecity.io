// Where each piece the tide gave back is kept (Home 08b), as the two who carried it up set it down. Pure but for
// the shape it is given: no stage, no clock, the same places every load (they follow the save's `given`).
//
//   the bell        on a post by the fire, in front of it from the default view
//   the figurehead  standing by the fire on the other side, looking out
//   the lantern     on a post on the shore beside the home pier's quay, in plain view (none such: by the fire)
//   the rest        barrel, nails, chest, chart and cask in a small pile behind the fire
//
// Each on level land at the fire's height, outside the fire circle's seats, on nothing built.

import { CELL_H, columnIndex, inColumnBounds, key } from '@/core/grid';
import type { ShapePlan } from '@/resolve/plan';
import type { Piece } from './tide.rules';
import { seenFromView } from './tide.sand';

export interface Spot {
  x: number;
  y: number;
  z: number;
  /** Turned to face (place() yaw). */
  yaw: number;
}

/** Columns out from the fire: past the circle's furthest seat. */
const RING = 2.85;
/** The default view's bearing from the fire toward the camera (yaw 45°). */
const FRONT = Math.PI / 4;
/** Each piece's place round the fire (bearing from the fire, a turn from FRONT), and how far out. */
const ROUND: Record<Exclude<Piece, 'lantern'>, { turn: number; out: number }> = {
  bell: { turn: -0.95, out: 0 },
  figurehead: { turn: 1.0, out: 0.15 },
  barrel: { turn: Math.PI - 0.35, out: 0 },
  nails: { turn: Math.PI - 0.05, out: 0.2 },
  chest: { turn: Math.PI + 0.3, out: 0 },
  chart: { turn: Math.PI + 0.3, out: 0 },
  cask: { turn: Math.PI - 0.65, out: 0.15 },
};

const heightAt = (shape: ShapePlan, x: number, z: number): number => (inColumnBounds(x, z) ? (shape.terrain.height[columnIndex(x, z)] ?? 0) : 0);

/** Open level ground at this height: land, nothing built on it. */
function open(shape: ShapePlan, x: number, z: number, h: number): boolean {
  const cx = Math.floor(x), cz = Math.floor(z);
  if (heightAt(shape, cx, cz) !== h) return false;
  for (let y = h; y < h + 3; y++) if (shape.kinds.has(key(cx, y, cz))) return false;
  return true;
}

/** Where each piece is kept by this fire (the lantern by `pier`, the quay or pier the sea show names, when there is one). */
export function keepSpots(shape: ShapePlan, fire: { x: number; z: number }, pier: { x: number; z: number; seaward: { x: number; z: number } } | null): Record<Piece, Spot> {
  const h = heightAt(shape, Math.floor(fire.x), Math.floor(fire.z));
  const taken: Spot[] = [];
  const out = {} as Record<Piece, Spot>;
  const find = (bearing: number, r: number, face: number | null): Spot => {
    // Round either way from the bearing, a little further out at each turn, and on round the whole fire if the
    // water or a house comes close on that side.
    for (let k = 0; k < 30; k++) {
      const turn = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.22;
      for (const rr of [r, r + 0.7]) {
        const a = bearing + turn;
        const x = fire.x + Math.sin(a) * rr, z = fire.z + Math.cos(a) * rr;
        if (!open(shape, x, z, h) || taken.some((t) => Math.hypot(t.x - x, t.z - z) < 0.55)) continue;
        const s = { x, y: h * CELL_H, z, yaw: face ?? a + Math.PI };
        taken.push(s);
        return s;
      }
    }
    const s = { x: fire.x + Math.sin(bearing) * r, y: h * CELL_H, z: fire.z + Math.cos(bearing) * r, yaw: bearing + Math.PI };
    taken.push(s);
    return s;
  };
  for (const p of ['bell', 'figurehead', 'barrel', 'nails', 'chest', 'cask'] as const) {
    const o = ROUND[p];
    // The bell's post and the figurehead face the fire's way; the pile lies as it was dropped.
    out[p] = find(FRONT + o.turn, RING + o.out, p === 'figurehead' ? FRONT + o.turn : null);
  }
  // The chart lies rolled on the chest's lid.
  out.chart = { ...out.chest, y: out.chest.y + 0.2, yaw: out.chest.yaw + 0.4 };
  if (pier) {
    // On the shore beside the pier (its quay), a little to one side of where its loads stand.
    const n = Math.hypot(pier.seaward.x, pier.seaward.z) || 1;
    const ux = pier.seaward.x / n, uz = pier.seaward.z / n;
    let best: Spot | null = null;
    // Seen from the default view (not behind a house by the quay).
    for (const back of [0, 0.5, 1, 1.5, 2])
      for (const side of [0.85, -0.85, 1.3, -1.3, 1.8, -1.8]) {
        if (best) break;
        const x = pier.x - ux * back + uz * side, z = pier.z - uz * back - ux * side;
        const ch = heightAt(shape, Math.floor(x), Math.floor(z));
        if (ch > 0 && open(shape, x, z, ch) && seenFromView(shape, x, ch * CELL_H + 0.4, z)) best = { x, y: ch * CELL_H, z, yaw: Math.atan2(ux, uz) };
      }
    out.lantern = best ?? find(FRONT - 1.7, RING, null);
  } else out.lantern = find(FRONT - 1.7, RING, null);
  return out;
}
