// What the town's life needs to draw the survivor towns of chapter 4 (CONTRACTS Stage 3). Owner: Towns.
//
// The shell gives it with `useTowns(stage, show)` (./start.ts); ./towns.system.ts draws from it. Free build and
// every scenario never have one, so nothing of the towns is drawn there.

import type { CellKey } from '@/core/grid';
import type { Lie } from '@/empire/lights/sea/berths';
import type { PierLife } from '@/empire/lights/neighbours/slots';
import type { Gathering } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';
import type { BannerBand } from '@/parts/lights/towns';
import type { WorldTown } from '@/world/big/towns';
import type { SeaRoute, TraderBoat } from './trader';

/** A load bought by her: the player's people carry crates from the producer to her boat. */
export interface LoadToCarry {
  g: Gathering;
  /** Where the work is (the producer's cell: the gathering's first stop). */
  from: CellKey;
}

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
  /** The trader's boat (null: no route found for her). */
  trader: {
    boat: TraderBoat;
    route: SeaRoute;
    town: WorldTown;
    /** Where her plank comes down at the player's shore (world units: a pier's deck, or the beach). */
    shore: { x: number; y: number; z: number };
    /** (Neighbours 04) Where the player's people set a load's crates down for her: the pier's land end at her berth (their paths end on land); unset, at `shore`. */
    landAt?: { x: number; y: number; z: number } | null;
    /** She lies at a pier of the player's (else on the landing beach, her bow to the sand). */
    pier: boolean;
    /** (Neighbours 04) Her own berth at the player's pier (Sea's berth rule), her route's end: she lies there, alongside, her bow to the shore. Null: the old mooring (a beach, or no berth fits). */
    berth?: Lie<'trader'> | null;
    /** (Neighbours 04) At her berth: where her town's pennant stands on the pier's end beside her (world units). */
    pennant?: { x: number; y: number; z: number } | null;
    /** Crates on her deck now (her blocks for sale; the player's goods bought). */
    deck: number;
    /** (Sea 19c) Her way as laid round what is built is built across from shore to shore (towns.system.ts). */
    walled?: boolean;
  } | null;
  /** Loads bought and not yet taken by the town's people (the system takes them in turn). */
  loads: LoadToCarry[];
  /** Lots of blocks sold and not yet carried ashore by her crew. */
  sold: { blocks: number }[];
  /** Where the crates of blocks are put down: by the landing's fire. */
  /** Where her crew set the crates of blocks down; `y` and `along` (a unit step) when it is on a pier's deck. */
  pile: { x: number; z: number; y?: number; along?: { x: number; z: number } };
  /** The rules are told of each stop a load reaches (the gold and `traded` come at the last). */
  carried(id: number, stop: number): void;
  /** (Neighbours 04) Her town's pier life by its stance now (crew on deck, her boats fishing); absent: neutral's. */
  pierLife?(): PierLife | null;
  /** (Neighbours 04) Where her town's two boats fish off the player's shore while it is friendly. */
  fishers?: { x: number; z: number; heading: number }[];
  /** Her crew put a crate of blocks down by the fire (the Blocks cards fly). */
  landed?(n: number): void;
}

const shows = new WeakMap<LifeStage, TownsShow>();

export function useTowns(stage: LifeStage, show: TownsShow | null): void {
  if (show) shows.set(stage, show);
  else shows.delete(stage);
}

export function townsOf(stage: LifeStage): TownsShow | null {
  return shows.get(stage) ?? null;
}
