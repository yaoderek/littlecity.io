// One blast (Slice 02): a cannonball that comes down on blocks is the Free game's mischief blast there. This
// file is the plain part, shared by the rules that fire (her gun, the duel's foes, a wonder's guns) and the
// drawings that show the ball: the ball's arc, and where along it the ball first meets a standing block.
//
// The arc is the one her gun has always drawn (gun.show.ts): from the muzzle to a point just over the water,
// raised in the middle by ARC.base + ARC.by a column. Traced through the world's blocks in short steps; the
// first block whose cell the ball enters (rubble lets it through) is where it comes down. Pure: no drawing.

import { CELL_H, SEA_Y, key } from '@/core/grid';
import type { World } from '@/core/world';
import { ruinStage } from '@/world/damage';

/** The ball's arc: how high over the straight line (world units), by the columns it flies. */
export const ARC = { base: 0.5, by: 0.07 } as const;

/**
 * The blast of one ball on blocks (the Free bomb is power 1): stone goes to rubble within 0.95 × power × 0.7 of
 * where it lands, wrecked to 1.6 × power × 0.7, shaken to 2.7 × power; wood and brick at the full numbers.
 * `ships`: a ship within this of the blast takes a hit (the gun's own hit). `from`: the trace starts this far
 * along from the muzzle (her own rail and pier are never her target).
 */
export const SHOT = { power: 1.5, ships: 1.4, from: 1.2, step: 0.2 } as const;

/** Where the muzzle stands over the water, when the rules have no drawing to ask (her rail's height). */
export const MUZZLE_Y = SEA_Y + 0.6;
/** Where a ball that meets nothing comes down: just over the water. */
export const FALL_Y = SEA_Y + 0.2;

export interface ArcEnds {
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
}

/** A point of the arc at u (0 to 1). */
export function arcAt(a: ArcEnds, u: number): { x: number; y: number; z: number } {
  const dx = a.to.x - a.from.x, dz = a.to.z - a.from.z, dy = a.to.y - a.from.y;
  const high = ARC.base + Math.hypot(dx, dz) * ARC.by;
  return { x: a.from.x + dx * u, y: a.from.y + dy * u + 4 * u * (1 - u) * high, z: a.from.z + dz * u };
}

/** Where a ball meets blocks: the point (world units), the cell it entered, and how far along its arc (0 to 1). */
export interface Strike {
  x: number;
  y: number;
  z: number;
  u: number;
}

/** A block stops a ball while it stands (rubble does not). */
function stands(w: World, x: number, y: number, z: number): boolean {
  if (x < 0 || z < 0 || y < 0 || y > 63) return false;
  const b = w.blocks.get(key(x, y, z));
  return !!b && ruinStage(b.ruin) < 3;
}

/** The first standing block along the arc (from SHOT.from along), or null: the ball comes down where it was laid. */
export function strikeOf(w: World | null, a: ArcEnds): Strike | null {
  if (!w) return null;
  const far = Math.hypot(a.to.x - a.from.x, a.to.z - a.from.z);
  const len = far + Math.abs(a.to.y - a.from.y) + 1;
  const steps = Math.max(2, Math.ceil(len / SHOT.step));
  const start = far > 0 ? Math.min(0.5, SHOT.from / far) : 1;
  for (let i = 0; i <= steps; i++) {
    const u = start + ((1 - start) * i) / steps;
    const p = arcAt(a, u);
    if (stands(w, Math.floor(p.x), Math.floor(p.y / CELL_H), Math.floor(p.z))) return { x: p.x, y: p.y, z: p.z, u };
  }
  return null;
}

/** A ball laid from (fromX, fromZ) at the muzzle's height to (x, z) just over the water: where it meets blocks first. */
export function shotOf(w: World | null, fromX: number, fromZ: number, x: number, z: number, fromY = MUZZLE_Y): Strike | null {
  return strikeOf(w, { from: { x: fromX, y: fromY, z: fromZ }, to: { x, y: FALL_Y, z } });
}
