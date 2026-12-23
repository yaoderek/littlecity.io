// What the nations' life needs to draw the Red Sails (CONTRACTS Stage 5a). Owner: Nations.
//
// The shell gives it with `useNations(stage, show)` (./start.ts); ./nations.system.ts draws from it. Free build and
// every scenario never have one, so nothing of theirs is drawn there.

import type { Nation, NationId } from '@/empire/lights-api';
import type { Afloat } from '@/empire/voyage/sailing';
import type { LifeStage } from '@/life/api';
import { LONGSHIP } from '@/parts/raid/longship';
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

/** (Sea 37) The name of fleet `f`'s ship `k` among the hulls on the water. */
export const fleetHull = (f: FleetShow, k: number): string => `fleet:${f.id}:${k}`;

/** (Sea 37) The longships under way from a harbour (an assault's till the raid has them, a watcher), as hulls every craft keeps off. */
export function fleetHulls(stage: LifeStage): Afloat[] {
  const out: Afloat[] = [];
  for (const f of shows.get(stage)?.fleets ?? [])
    for (let k = 0; k < f.voyage.ships; k++) {
      if (f.handed.has(k) || f.voyage.d[k]! <= 0) continue;
      const p = f.voyage.ship(k), mid = (LONGSHIP.bow + LONGSHIP.stern) / 2;
      out.push({ what: fleetHull(f, k), x: p.x + Math.sin(p.yaw) * mid, z: p.z + Math.cos(p.yaw) * mid, heading: ((((p.yaw * 180) / Math.PI + 180) % 360) + 360) % 360, long: LONGSHIP.bow - LONGSHIP.stern, beam: 2 * LONGSHIP.halfBeam });
    }
  return out;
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

