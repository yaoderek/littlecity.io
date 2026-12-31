// (Home 46) A container ship at work is led, not left to the fleet's own ways between harbours: ./port.show.ts says where on her
// trip she is, ../../ships/fleet.system.ts draws her there. Owner: Home.
import type { LifeStage } from '@/life/api';
import type { ShipBody } from '@/life/ships/body';

export interface Led {
  x: number;
  z: number;
  yaw: number;
  /** Columns a second. */
  speed: number;
}
/** What the fleet has drawn of a ship: her body (its containers the cranes lift), her hull's matrix and where she is. */
export interface DrawnShip {
  readonly body: ShipBody;
  readonly m: readonly number[];
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

const led = new WeakMap<LifeStage, Map<number, Led>>();
const drawn = new WeakMap<LifeStage, (id: number) => DrawnShip | null>();

export function lead(stage: LifeStage, id: number, at: Led | null): void {
  let m = led.get(stage);
  if (!m) led.set(stage, (m = new Map()));
  if (at) m.set(id, at);
  else m.delete(id);
}
export const ledOf = (stage: LifeStage, id: number): Led | null => led.get(stage)?.get(id) ?? null;

/** The fleet's own: how a ship of hers is drawn now. */
export const setDrawn = (stage: LifeStage, of: ((id: number) => DrawnShip | null) | null): void => void (of ? drawn.set(stage, of) : drawn.delete(stage));
export const drawnOf = (stage: LifeStage, id: number): DrawnShip | null => drawn.get(stage)?.(id) ?? null;
