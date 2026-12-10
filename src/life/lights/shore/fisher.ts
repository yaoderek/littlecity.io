// The settler fishing from the landing's rocks, as the hands see him (discovery-a mend 2). Owner: Shore.
//
// He is one of the landing's own walkers (landfall.system.ts), not one of the crowd's people, so the jobs'
// hands (src/empire/jobs/hand.ts), which look for the crowd's people fishing, never found him. The landing
// says here where he stands while he fishes; the hands put their hand over him, and while the player fishes
// from his rock in his place he is not drawn (the eye stands where he stood).

import type { LifeStage } from '@/life/api';

/** Where the rock fisher's head is to be found: his feet (world units), and whether he stands fishing now. */
export interface RockFisher {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** On the rock with his line out (not walking to it, not hidden). */
  readonly fishing: boolean;
}

const fishers = new WeakMap<LifeStage, () => RockFisher | null>();

/** The landing says where its rock fisher is (null: it has none). */
export function setRockFisher(stage: LifeStage, at: (() => RockFisher | null) | null): void {
  if (at) fishers.set(stage, at);
  else fishers.delete(stage);
}

/** The landing's rock fisher now, if he is on his rock fishing. */
export function rockFisherOf(stage: LifeStage): RockFisher | null {
  const f = fishers.get(stage)?.() ?? null;
  return f && f.fishing ? f : null;
}
