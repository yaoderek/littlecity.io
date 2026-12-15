// What the town's life needs to draw the boat of chapter 3 (CONTRACTS Stage 2). Owner: Voyage.
//
// The shell gives it with `useSea(stage, show)` (./start.ts); ./boat.system.ts draws from it. Free build
// and every scenario never have one, so nothing of the sea is drawn there.

import type { LifeStage } from '@/life/api';
import type { Voyage } from '@/empire/voyage/voyage';

export interface WreckPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  /** (Sea 16) Floated round to her pier: she lies at her berth, still broken, low in the water. */
  afloat?: boolean;
}

export interface SeaShow {
  voyage: Voyage;
  /** Where the wreck lay on the beach (src/life/lights/beach.ts): the mended boat is launched from there. */
  wreck: WreckPose | null;
  /** (Sea 16) Where the menders come from and stand when she is mended afloat at her pier (world units), or null. */
  mend?: { from: { x: number; y: number; z: number }; spots: { x: number; y: number; z: number }[] } | null;
  /** The helm's own eyes: her sail is drawn brailed up so the bow and the horizon show. */
  brailed: boolean;
  /** (03b) Whether a place on the water has been explored (the mist's field): the sea's own marks lie only there. Left out: everywhere. */
  seen?: (x: number, z: number) => boolean;
  /** (Sea, order 04) The kit as it is seen aboard: a piece shows once its crate has been carried aboard. Left out: lit, nothing else. */
  kit?: Record<KitPiece, boolean>;
  /** The kit's crates on the pier beside her berth (./kit.show.ts draws them), each until it is bought. */
  crates?: KitCrate[];
  /** The landings of the relit lighthouses and the pennant planted at each (`pennant`: 0 not yet, rising to 1 planted; ./landfall.show.ts). */
  landings?: { id: string; x: number; y: number; z: number; yaw: number; pennant: number }[];
  /** Each lighthouse's landing in sight (order 04): steps down into the water and a ring bolt, where to lie. `yaw`: the way the steps go down. */
  steps?: { x: number; y: number; z: number; yaw: number }[];
  /**
   * (Order 10; Platform 13) A show says a line: a passing line (../tag/passing.ts `passLine`, its key the line's
   * `ui`), at a job just above the keys line, in the town view the toast; never a pill on the water. It passes
   * after its seconds and one more (a line held a minute or more passes in the usual time). Returned: takes it
   * back at once.
   */
  say?(line: SeaLine): () => void;
  /** (Order 10) Are the sea's pills over the town and her pier hidden now (the interface put away, a job or its glide, an eye in the sky, map zoom)? */
  hidden?(): boolean;
  /**
   * (Order 10) The pier beside her berth: a place on it (the dock or shore nearest her berth, where the kit's
   * crates stand) and the seaward side, the way from it across her berth to open water (a unit vector). Null:
   * no dock or shore within reach of her berth.
   */
  pier?: SeaPier | null;
  /** (Fighting 10b) Where her hand aims at a helm: the middle of the cursor's circle on the water (the deck gun turns to it), or null: no circle now. */
  aim?: { x: number; z: number } | null;
}

/** A line a show says (./show.ts `say`). */
export interface SeaLine {
  /** Its key (one line a key): the same key again while it shows replaces it. */
  ui: string;
  text: string;
  /** @deprecated (Platform 13) A line is said at the bottom, not over a place: read by nothing. */
  x: number;
  /** @deprecated (Platform 13) Read by nothing. */
  y: number;
  /** @deprecated (Platform 13) Read by nothing. */
  z: number;
  /** Seconds it is shown (left out: SAID). */
  life?: number;
  /** @deprecated (Platform 13) Every line is a passing line: read by nothing. */
  name?: boolean;
  /**
   * @deprecated (Platform 13) Read by nothing. The ship it rides with (Sea 11): asked each frame for her place, the line keeps where it was said from her
   * (x, y, z less her place then), so a line said over a ship under way stays over her. Null when she is gone:
   * the line stays where she was last.
   */
  follow?: () => { x: number; y: number; z: number } | null;
}

/** Seconds a show's line is shown when it does not say. */
export const SAID = 2.2;

export interface SeaPier {
  x: number;
  z: number;
  seaward: { x: number; z: number };
  /** (Sea 16j) The quay: the dry shore nearest that column, inshore of the berths, where a load's casks stand (../lighthouses/price.ts `pierSpot`); null: none near. */
  quay?: { x: number; z: number } | null;
}

export type KitPiece = 'oil' | 'glass' | 'grapnel';

/** A crate's hop when she is clicked with no oil aboard: seconds, and how high. */
export const HOP = { seconds: 0.5, high: 0.32 } as const;

export interface KitCrate {
  piece: KitPiece;
  /** Where it stands (world units: its foot). */
  x: number;
  y: number;
  z: number;
  /** Seconds into its hop (a click on her with no oil aboard), or null. */
  hop: number | null;
  /** Seconds since it was bought (a settler carries it aboard), or null: it stands on the pier. */
  carried: number | null;
}

const shows = new WeakMap<LifeStage, SeaShow>();
/** The sea in use (one to a page): a show with no stage at hand speaks through it (`sayAtSea`). */
let inUse: { stage: LifeStage; show: SeaShow } | null = null;

export function useSea(stage: LifeStage, show: SeaShow | null): void {
  if (show) {
    shows.set(stage, show);
    inUse = { stage, show };
  } else {
    shows.delete(stage);
    if (inUse?.stage === stage) inUse = null;
  }
}

/** A show says a line at sea (`SeaShow.say`). Returned: takes it back at once. No sea (Free build, a test with none): nothing is said. */
export function sayAtSea(line: SeaLine, stage?: LifeStage): () => void {
  const show = stage ? shows.get(stage) : inUse?.show;
  return show?.say?.(line) ?? (() => {});
}

export function seaOf(stage: LifeStage): SeaShow | null {
  return shows.get(stage) ?? null;
}
