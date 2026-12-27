// What strikes the drawn towers, and which are down (Fighting 38). Owner: Lighthouses.
//
// Whoever sets off something big says so here (`blowAt`: the missile's pilot, a mortar's bomb); ../towers.show.ts takes the
// blows, breaks its towers (./falling.ts) and says what is coming down (`downOn`), which the pilot's eye stays with.

import type { CellKey } from '@/core/grid';
import type { LifeStage } from '@/life/api';

export interface Blow {
  x: number;
  y: number;
  z: number;
  /** The way it flew, level, a unit long. */
  dir: readonly [number, number];
  /** How near a tower's wall it must be, and how far its stones burst (columns). */
  near: number;
  reach: number;
  /** It came down from above: through the roof, and burst inside. */
  above?: true;
}

/** A tower that is down or coming down, for the eye that watches it. World units. */
export interface Down {
  id: string;
  foot: { x: number; y: number; z: number };
  /** How high it stood over its foot; the height it is broken at; the way it goes over. */
  tall: number;
  broke: number;
  dir: readonly [number, number];
  /** Seconds since it was last hit. */
  since: number;
  /** The middle of what still comes down; null: all of it is down. */
  middle: readonly [number, number, number] | null;
  /** How hard the ground shakes now (0 to 1). */
  shake: number;
}

/** A blast among something built (Fighting 38): what it broke, for ../../wonders/falling, which brings down what that held up. */
export interface Burst {
  x: number;
  y: number;
  z: number;
  dir: readonly [number, number];
  hit: readonly { cell: CellKey; stage: number }[];
}

interface Falls {
  blows: Blow[];
  bursts: Burst[];
  down: Map<string, Down>;
}
const falls = new WeakMap<LifeStage, Falls>();
const of = (stage: LifeStage): Falls => {
  let f = falls.get(stage);
  if (!f) falls.set(stage, (f = { blows: [], bursts: [], down: new Map() }));
  return f;
};

export const blowAt = (stage: LifeStage, b: Blow): void => void of(stage).blows.push(b);
export const takeBlows = (stage: LifeStage): Blow[] => of(stage).blows.splice(0);
export const tellDown = (stage: LifeStage, id: string, d: Down | null): void => void (d ? of(stage).down.set(id, d) : of(stage).down.delete(id));
export const burstAt = (stage: LifeStage, b: Burst): void => void of(stage).bursts.push(b);
export const takeBursts = (stage: LifeStage): Burst[] => of(stage).bursts.splice(0);
/** Some of a tower or a wonder is still on its way to the ground. */
export const comingDown = (stage: LifeStage): boolean => [...(falls.get(stage)?.down.values() ?? [])].some((d) => d.middle !== null);
/** This tower is broken: down, or going up again. */
export const brokenOn = (stage: LifeStage, id: string): boolean => falls.get(stage)?.down.has(id) ?? false;
/** The tower nearest a point that was hit in the last seconds and is down or coming down. */
export function downOn(stage: LifeStage, x: number, z: number, near = 60): Down | null {
  let best: Down | null = null, far = near;
  for (const d of falls.get(stage)?.down.values() ?? []) {
    const away = Math.hypot(d.foot.x - x, d.foot.z - z);
    if (away < far) [best, far] = [d, away];
  }
  return best;
}
