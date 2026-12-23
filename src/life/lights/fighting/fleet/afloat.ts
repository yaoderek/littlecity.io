// Where her ships are while they sail with her (Fighting, orders 06b and 11; moved here from the old fight's
// battle/afloat.ts by order 06d).
//
// The Ships owner draws the player's ships (src/life/lights/ships/fleet.system.ts); while a ship is out at sea with
// the fleet, the fleet's drawing (./fleet.show.ts) says where she is (one marked line there reads `fleetPose`): her
// place and heading, her way, how far she has settled (sinking) and her list. Let go, she glides to her mooring.

import type { LifeStage } from '@/life/api';

export interface FleetPose {
  x: number;
  z: number;
  /** Degrees, as the boat's. */
  heading: number;
  speed: number;
  throttle: number;
  /** 0 afloat to 1 under (she settles by the stern and lists), and which way she lists. */
  sink: number;
  list: number;
  /** (Sea 37) Sailing in to moor: her sails come down while she still has way. */
  furl?: boolean;
}

const poses = new WeakMap<LifeStage, (id: number) => FleetPose | null>();

/** The fleet's drawing gives where the rules have each ship she has given an order (null: none any more). */
export function useFleetPoses(stage: LifeStage, fn: ((id: number) => FleetPose | null) | null): void {
  if (fn) poses.set(stage, fn);
  else poses.delete(stage);
}

/** Where ship `id` is out with the fleet, or null (at her mooring, or gliding back to it). */
export function fleetPose(stage: LifeStage, id: number): FleetPose | null {
  return poses.get(stage)?.(id) ?? null;
}
