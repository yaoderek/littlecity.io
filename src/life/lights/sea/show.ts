// What the town's life needs to draw the boat of chapter 3 (CONTRACTS Stage 2). Owner: Voyage.
//
// The shell gives it with `useSea(stage, show)` (./start.ts); ./boat.system.ts draws from it. Free build
// and every scenario never have one, so nothing of the sea is drawn there.

import type { LifeStage } from '@/life/api';
import type { HelmLight } from '@/empire/jobs/helm';
import type { Voyage } from '@/empire/voyage/voyage';
import type { AreaMap } from '@/world/big/areas';
import type { WorldPlan } from '@/world/big/empire-world';
import type { LightPlace } from '@/world/big/near-lights';
import type { RescueRocks } from './rescue/lay';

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

/** A light as the helm's eye is drawn back to it (../lighthouses/lighting.show.ts; src/empire/jobs/helm.ts `showLight`). */
export type LightShown = HelmLight;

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
  /** Her masthead lamp lit (she is mended). Left out: lit. */
  lit?: boolean;
  /** (Lighthouses 10) The helm's eye drawn back once to a lighthouse as it is lit, and back to her (null: back now). False: no helm now. */
  showLight?(light: LightShown | null): boolean;
  /** (Lighthouses 11) The helm's view lifted this far at the least (degrees), as a film flies home to it. */
  lookUp?(degrees: number): void;
  /**
   * (Lighthouses 10, the Fallen Tower's power) At once to a lit light: may she (`go` false), or she does. 'ok'; 'fight':
   * not in a fight; null: not to that one, or not her power yet.
   */
  travel?(id: string, go: boolean): 'ok' | 'fight' | null;
  /** (Fighting 30) Her town attacked while she is far off at a helm: at once home, off its shore, her ships with her. As `travel`; null: no attack, or home already. */
  home?(go: boolean): 'ok' | 'fight' | null;
  /** (Look 12) The game is won: she is at her own pier, her ships by her, the helm left and the builder's view over her beach. */
  homecoming?(): void;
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
   * (Order 10) The pier beside her berth: a place on it (the dock or shore nearest her berth) and the seaward side, the way from it across her berth to open water (a unit vector). Null:
   * no dock or shore within reach of her berth.
   */
  pier?: SeaPier | null;
  /** (Fighting 10b) Where her hand aims at a helm: the middle of the cursor's circle on the water (the deck gun turns to it), or null: no circle now. */
  aim?: { x: number; z: number } | null;
  /** (Look 04) She is in a fight: a foe holds the view, or is near and firing. A phone puts everything else away. */
  fighting?: boolean;
  /** (Sea 46) The rocks off the harbour's tip with the shipwrecked on them (./rescue), and the way the Great Lighthouse is seen from them (a unit vector). Null: none in this world. */
  rocks?: { readonly find: RescueRocks; readonly way: { readonly x: number; readonly z: number } | null } | null;
  /** (World 22) The small lights' own islands and those in their view, where each was laid. Left out: none in this world. */
  lightPlaces?: readonly LightPlace[];
  /** (Sea 46) Lifts the mist round a place for good. */
  look?(x: number, z: number, r: number): void;
  /**
   * (Sea 49) The chart's areas (./areas): `open` takes the haze off these columns of the light field for good, `been`
   * whether she had sailed in one before (./areas/sailed.ts). Left out: none here.
   */
  areas?: { readonly map: AreaMap; open(columns: Uint32Array, a: number, b: number): void; been(i: number): boolean };
  /** (Sea 51) The ordinary islands, each with one thing on it (./ashore), and home's fire. Left out: none in this world. */
  isles?: { readonly list: NonNullable<WorldPlan['isles']>; readonly home: { x: number; z: number } };
  /** (Sea 49) A new area's name stands on the view: no film begins. */
  discovering?: boolean;
  /** (Platform 35) A find's words stand on the view for their few seconds (./wrecks): a new area's name waits for their end. */
  finding?: boolean;
  /** (Slice 06) A foe near her is firing now: no film begins (../films/calm.ts). */
  underFire?: boolean;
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
  /** (Sea 16j) The quay: the dry shore nearest that column, inshore of the berths,; null: none near. */
  quay?: { x: number; z: number } | null;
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
