// Where a thing out of a wreck hangs while she sails on (Sea 50): off the side the wreck lay on, a little before her middle. Pure.
import { directionOf } from '@/empire/voyage/sailing';
import { boatOf } from '@/empire/lights/sea/boats';

/** Columns off her middle to the side, by how big she is; how far before it; its middle's height over the water. */
const OFF: Readonly<Record<string, number>> = { cog: 4.2, pathfinder: 4.2, frigate: 5.4, galleon: 6.2, ironclad: 6.4 };
export const HANG = { fore: 1.4, high: 2.3, size: 1.9 } as const;

export function hangAt(boat: { x: number; z: number; heading: number }, kind: string, side: number): { x: number; z: number } {
  const [fx, fz] = directionOf(boat.heading), off = (OFF[kind] ?? (boatOf(kind) ? 4 : 3.1)) * side;
  return { x: boat.x + fx * HANG.fore - fz * off, z: boat.z + fz * HANG.fore + fx * off };
}
