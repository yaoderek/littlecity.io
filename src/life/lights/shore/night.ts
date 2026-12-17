// The dead beacon nearest the landing (the shell's: WorldPlan.finds). Owner: Shore. (Platform 29: the first night's
// spars and the five things they brought to the edge of the light, the far light toward this beacon among them, are
// cut; the shell still says where the beacon is.)

import type { LifeStage } from '@/life/api';

export interface P2 {
  x: number;
  z: number;
}

// ── the dead beacon (the shell's: WorldPlan.finds) ──────────────────────

const beacons = new WeakMap<LifeStage, P2>();

/** The shell says where chapter 3's dead beacon is (WorldPlan.finds). */
export function setFarBeacon(stage: LifeStage, at: P2 | null): void {
  if (at) beacons.set(stage, { x: at.x, z: at.z });
  else beacons.delete(stage);
}

export function farBeaconOf(stage: LifeStage): P2 | null {
  return beacons.get(stage) ?? null;
}

/** The beacon of a world's finds nearest the fire, or null. */
export function nearestBeacon(finds: readonly { kind: string; x: number; z: number }[], fire: P2): P2 | null {
  let best: P2 | null = null, bd = Infinity;
  for (const f of finds) {
    if (f.kind !== 'beacon') continue;
    const d = Math.hypot(f.x - fire.x, f.z - fire.z);
    if (d < bd) {
      bd = d;
      best = { x: f.x, z: f.z };
    }
  }
  return best;
}
