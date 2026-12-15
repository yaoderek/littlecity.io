// What the nations' life needs to draw the Red Sails (CONTRACTS Stage 5a). Owner: Nations.
//
// The shell gives it with `useNations(stage, show)` (./start.ts); ./nations.system.ts draws from it. Free build and
// every scenario never have one, so nothing of theirs is drawn there.

import type { Nation, NationId } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import type { WorldNation } from '@/world/big/nations';
import type { Voyage } from './plan';

/** An assault under way: its longships from their berths to the hand-over, then the raid's. */
export interface FleetShow {
  /** The rules' assault id. */
  id: number;
  nation: NationId;
  voyage: Voyage;
  /** The berth each ship left from (index into the nation's berths). */
  from: number[];
  /** Ships the raid has taken over (no longer drawn here). */
  handed: Set<number>;
  /** (Neighbours 06) Her watcher, not an assault: at her way's end she lies to with her sail set, oars in. */
  watch?: boolean;
}

export interface NationsShow {
  nations: readonly WorldNation[];
  /** The rules' state of a nation now (read a few times a second), or null before the rules know it. */
  state(id: NationId): Nation | null;
  /** The moment of being noticed: seconds since it began, by nation (absent: none playing). */
  moment: Map<NationId, number>;
  /** Assaults under way. */
  fleets: FleetShow[];
  /** Ships the Battle owner has taken out of a harbour (drawn by them, from their berths: the first of them). */
  battleOut: Map<NationId, number>;
  /** The garrison is the Battle owner's to draw (the landing has begun): the lookouts and guards are not drawn here. */
  ashore: Set<NationId>;
  /** Seconds since a nation was beaten in this sitting (its beacon catching); Infinity when it was beaten before. */
  beatenAt: Map<NationId, number>;
  /** The player's colour (a palette index, RAMPS.wall): their banner run up over a taken fort. */
  colour(): number;
  /** (Neighbours 06) Berths a fleet came home to this frame (`<nation>:<berth>`): the harbour has her lying there at once, not rowing in again from the mouth. */
  landed?: Set<string>;
}

const shows = new WeakMap<LifeStage, NationsShow>();

export function useNations(stage: LifeStage, show: NationsShow | null): void {
  if (show) shows.set(stage, show);
  else shows.delete(stage);
}

export function nationsOf(stage: LifeStage): NationsShow | null {
  return shows.get(stage) ?? null;
}

/**
 * The fights' seam (the Red Fort's show, ../lighthouses/red-fort/): `n` of a nation's longships are theirs to draw
 * now (their sea fight: from the nation's berths, the first `n` that lie there), or 0 to give them back.
 */
export function setBattleShips(stage: LifeStage, nation: NationId, n: number): void {
  const s = shows.get(stage);
  if (!s) return;
  if (n > 0) s.battleOut.set(nation, n);
  else s.battleOut.delete(nation);
}

/** The Battle owner's seam: the fort's garrison is theirs to draw (the landing), or given back. */
export function setGarrisonAshore(stage: LifeStage, nation: NationId, on: boolean): void {
  const s = shows.get(stage);
  if (!s) return;
  if (on) s.ashore.add(nation);
  else s.ashore.delete(nation);
}
