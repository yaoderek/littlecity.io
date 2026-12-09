// EMPIRE-REQUEST(town): a lighthouse's beam held on something (Little Empire, design 6.6: "a sound
// lighthouse on the island makes it 75 seconds, and its beam swings to the ship"). The raid system sets
// the target while a raid's sail lies on the horizon; the beam behaviour (beam.behaviour.ts) then shows
// at full strength whatever the time of day and turns to it instead of sweeping. Null: as always.

import type { LifeStage } from '../api';

const targets = new WeakMap<LifeStage, { x: number; z: number }>();

export function setBeamTarget(stage: LifeStage, at: { x: number; z: number } | null): void {
  if (at) targets.set(stage, at);
  else targets.delete(stage);
}

export function beamTargetOf(stage: LifeStage): { x: number; z: number } | null {
  return targets.get(stage) ?? null;
}
