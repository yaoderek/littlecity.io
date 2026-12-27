// Where a thing out of a wreck hangs while she sails on (Sea 50): off the side the wreck lay on, a little before her middle. Pure.
import { directionOf } from '@/empire/voyage/sailing';
import { boatOf } from '@/empire/lights/sea/boats';

/** Columns off her middle to the side, by how big she is; how far before it; its middle's height over the water. */
const OFF: Readonly<Record<string, number>> = { cog: 4.6, pathfinder: 4.6, frigate: 5.8, galleon: 6.6, ironclad: 6.8 };
export const HANG = { fore: 1.4, high: 2.5, size: 2.5 } as const;

export function hangAt(boat: { x: number; z: number; heading: number }, kind: string, side: number): { x: number; z: number } {
  const [fx, fz] = directionOf(boat.heading), off = (OFF[kind] ?? (boatOf(kind) ? 4.4 : 3.6)) * side;
  return { x: boat.x + fx * HANG.fore - fz * off, z: boat.z + fz * HANG.fore + fx * off };
}
