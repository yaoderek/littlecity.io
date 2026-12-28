// Where a runway lies (Fighting 48): its middle line, its ends, and whether a point is over it. Pure. Owner: Fighting.
import { CELL_H, DIR4, keyX, keyY, keyZ, SEA_Y, type CellKey, type Dir4 } from '@/core/grid';
import { wholeCells } from '@/core/whole';
import type { World } from '@/core/world';
import { CARRIER_SCALE } from '@/empire/voyage/sailing';
import { MID } from '@/parts/actors/ships/carrier/carrier';
import { CARRIER as C } from '@/parts/actors/ships/carrier/plan';
import { RUNWAY_FLOOR } from '@/parts/lights/planes/runway';
import { cellsOfKind } from '@/world/standing';

/** Rows of the hangar, rows in all, squares across; the row a plane stands on. */
export const STRIP = { shed: 3, long: 12, wide: 3, stand: 4.1 } as const;

export interface Strip {
  first: CellKey;
  rot: Dir4;
  /** The middle of its first row, and the ground's height there (world units). */
  x: number;
  y: number;
  z: number;
  /** The way she takes off, and that way in degrees (0 north, 90 west). */
  ax: number;
  az: number;
  heading: number;
  /** It is the deck of her carrier: it goes where she goes (its numbers are kept to hers every frame). */
  deck?: true;
}

/** The runway whose first square this is. */
export function stripAt(first: CellKey, rot: Dir4): Strip {
  const [ax, az] = DIR4[rot]!, [sx, sz] = DIR4[((rot + 1) & 3) as Dir4]!;
  return { first, rot, x: keyX(first) + 0.5 + sx, y: keyY(first) * CELL_H, z: keyZ(first) + 0.5 + sz, ax, az, heading: ((Math.atan2(-ax, -az) * 180) / Math.PI + 360) % 360 };
}
/** Every runway standing whole. */
export function stripsOf(world: World): Strip[] {
  const out: Strip[] = [];
  for (const c of cellsOfKind(world, 'runway')) {
    const b = world.blocks.get(c)!;
    if (b.color !== 0) continue;
    const all = wholeCells('runway', c, b.rot as Dir4);
    if (all?.every((o) => world.blocks.get(o)?.kind === 'runway')) out.push(stripAt(c, b.rot as Dir4));
  }
  return out;
}
/** Her drawing's middle against her rig's (columns, at her scale), and what of Look's plan is her strip. */
const AT = (z: number): number => (z + MID) * CARRIER_SCALE;
/** Her carrier's deck as a strip, laid on `into` (the same object for a whole flight). */
export function deckOn(into: Strip, ship: { x: number; z: number; heading: number }): Strip {
  const h = (ship.heading * Math.PI) / 180, ax = -Math.sin(h), az = -Math.cos(h), out = AT(C.start[2]) - STRIP.stand, side = C.start[0] * CARRIER_SCALE;
  // (Her port side is +X in her own frame.)
  return Object.assign(into, { x: ship.x + ax * out + az * side, z: ship.z + az * out - ax * side, y: SEA_Y + C.deck.y * CARRIER_SCALE - RUNWAY_FLOOR, ax, az, heading: ship.heading, deck: true as const });
}
export const newDeck = (): Strip => ({ first: -1 as CellKey, rot: 0, x: 0, y: 0, z: 0, ax: 0, az: -1, heading: 0, deck: true });
/** Where a plane lies parked on her: rows along the deck's strip and squares to its right, its turn from her bow (radians), its height over the boards. */
export function parkedOn(i: number): { along: number; side: number; turn: number } {
  // (The one astern of the start: clear of the tail of the plane that stands there.)
  const p = C.parked[i]!;
  return { along: STRIP.stand + (p.at[2] - C.start[2]) * CARRIER_SCALE - (i === 2 ? 1.1 : 0), side: -(p.at[0] - C.start[0]) * CARRIER_SCALE, turn: p.yaw };
}
/** Where a blimp's nose is made fast. */
export const MOORED = { along: STRIP.stand + (C.mooring[2] - C.start[2]) * CARRIER_SCALE, side: -(C.mooring[0] - C.start[0]) * CARRIER_SCALE, up: (C.mooring[1] - C.deck.y) * CARRIER_SCALE } as const;
/** A point along its line (rows from its first), so far to the right of it. */
export const onStrip = (s: Strip, along: number, side = 0): { x: number; z: number } => ({ x: s.x + s.ax * along - s.az * side, z: s.z + s.az * along + s.ax * side });
/** Rows along it and squares to the side of a point. */
export const alongStrip = (s: Strip, x: number, z: number): { along: number; side: number } => ({ along: (x - s.x) * s.ax + (z - s.z) * s.az, side: -(x - s.x) * s.az + (z - s.z) * s.ax });
/** Columns from a point to its edge (0: over it). */
export function offStrip(s: Strip, x: number, z: number): number {
  const { along, side } = alongStrip(s, x, z);
  return Math.hypot(Math.max(0, -0.5 - along, along - STRIP.long + 0.5), Math.max(0, Math.abs(side) - STRIP.wide / 2));
}
