// Where the player's ships are while they sail with the fleet (CONTRACTS Stage 5a). Owner: Battle.
//
// The Ships owner draws the player's ships (src/life/lights/ships/fleet.system.ts); while a ship is at sea with
// the fleet the battle says where she is (one marked line there reads `battlePose`): her place and heading, her
// way, how far she has settled (sinking) and her list. When the battle lets her go she glides to her mooring.

import type { LifeStage } from '@/life/api';

export interface BattlePose {
  x: number;
  z: number;
  /** Degrees, as the boat's. */
  heading: number;
  speed: number;
  throttle: number;
  /** 0 afloat to 1 under (she settles by the stern and lists), and which way she lists. */
  sink: number;
  list: number;
}

const poses = new WeakMap<LifeStage, (id: number) => BattlePose | null>();

export function useBattlePoses(stage: LifeStage, fn: ((id: number) => BattlePose | null) | null): void {
  if (fn) poses.set(stage, fn);
  else poses.delete(stage);
}

/**
 * (Fighting 06b) Fleet command's ships out at sea (src/life/lights/fighting/fleet/fleet.show.ts): where the fleet's
 * rules have each ship she has given an order, asked after the battle's own. Let go, she glides to her berth.
 */
const fleetPoses = new WeakMap<LifeStage, (id: number) => BattlePose | null>();

export function useFleetPoses(stage: LifeStage, fn: ((id: number) => BattlePose | null) | null): void {
  if (fn) fleetPoses.set(stage, fn);
  else fleetPoses.delete(stage);
}

export function battlePose(stage: LifeStage, id: number): BattlePose | null {
  return fleetPoses.get(stage)?.(id) ?? poses.get(stage)?.(id) ?? null;
}
