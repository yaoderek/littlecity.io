// What the gifts' drawings share each frame (Fighting 31). Owner: Fighting.
import type { InstanceHandle, LifeStage } from '@/life/api';
import type { Fx } from '@/life/lights/sea/acts/gun.show';
import type { Cast } from '@/life/lights/sea/met/kit/cast';
import { drawnHull } from '@/life/lights/ships/fleet.system';
import type { WonderGifts } from './wonder-gifts.rules';

export interface Kit {
  stage: LifeStage;
  fx: Fx;
  cast: Cast;
  api: WonderGifts;
  /** Seconds the world has gone, and since the last frame. */
  t: number;
  dt: number;
  m: number[];
  m2: number[];
  m3: number[];
}
export type P3 = [number, number, number];
export type Hull = NonNullable<ReturnType<typeof drawnHull>>;
export type { InstanceHandle };

/** Her ship's hull as drawn, by her craft's key (`bellship-7`) or id; null: not drawn now. */
export const hullBy = (k: Kit, ship: string | number): Hull | null => drawnHull(k.stage, typeof ship === 'number' ? ship : Number(ship.slice(ship.lastIndexOf('-') + 1)));

/** A point of a frame, in the world. */
export function out(m: ArrayLike<number>, x: number, y: number, z: number, p: P3): P3 {
  p[0] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
  p[1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
  p[2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
  return p;
}
