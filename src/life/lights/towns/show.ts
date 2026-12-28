// What the town's life needs to draw the survivor towns of chapter 4 (CONTRACTS Stage 3). Owner: Towns.
//
// The shell gives it with `useTowns(stage, show)` (./start.ts); ./towns.system.ts draws from it. Free build and
// every scenario never have one, so nothing of the towns is drawn there.

import type { PierLife } from '@/empire/lights/neighbours/slots';
import type { LifeStage } from '@/life/api';
import type { BannerBand } from '@/parts/lights/towns';
import type { WorldTown } from '@/world/big/towns';
import type { AnyBerth } from './any-berth';
import type { SeaRoute, TraderBoat } from './trader';

export interface TownsShow {
  towns: readonly WorldTown[];
  /** Each town's banner now (null: not yet met, the bare pole). */
  banner(id: string): BannerBand | null;
  /** Each town's colour at the hoist. */
  own(id: string): string;
  /** (Neighbours 05) The player's Flag colour (the world's Flag's): a joined town's pole flies it. Null or left out: the gold band. */
  colour?(): number | null;
  /** A thin column of smoke over the mist where the town is (chapter 4 begun, not yet met). */
  smoke(id: string): boolean;
  /** The trader's boat (null: no route found for her yet; it is looked for again). */
  trader: {
    boat: TraderBoat;
    route: SeaRoute;
    town: WorldTown;
    /** Where her plank comes down at the player's shore (world units: a pier's deck, or the beach). */
    shore: { x: number; y: number; z: number };
    /** (Neighbours 04; Sea 53) Her berth along the player's Docks, her route's end. Null: the beach. */
    berth?: AnyBerth | null;
    /** (Neighbours 04) At her berth: where her town's pennant stands on the pier's end beside her (world units). */
    pennant?: { x: number; y: number; z: number } | null;
    /** Crates on her deck now (what she has to sell). */
    deck: number;
    /** (Sea 19c) Her way as laid round what is built is built across from shore to shore (towns.system.ts). */
    walled?: boolean;
  } | null;
  /** Things bought of her and not yet carried ashore by her crew, a crate each. */
  bought: number;
  /** Where her crew set the crates down; `y` and `along` (a unit step) when it is on a pier's deck. */
  pile: { x: number; z: number; y?: number; along?: { x: number; z: number } };
  /** (Neighbours 04) Her town's pier life by its stance now (crew on deck, her boats fishing); absent: neutral's. */
  pierLife?(): PierLife | null;
  /** (Neighbours 04) Where her town's two boats fish off the player's shore while it is friendly. */
  fishers?: { x: number; z: number; heading: number }[];
}

const shows = new WeakMap<LifeStage, TownsShow>();

export function useTowns(stage: LifeStage, show: TownsShow | null): void {
  if (show) shows.set(stage, show);
  else shows.delete(stage);
}

export function townsOf(stage: LifeStage): TownsShow | null {
  return shows.get(stage) ?? null;
}
