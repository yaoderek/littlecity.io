// What a light boat is by the rules (Sea 43). Owner: Sea. Pure data: one file a boat beside this one, gathered in ./index.ts, which
// every table of the ships reads (speed, lamp, hull, slots, prices), so a new boat is one file here and its drawing.

/** The light boats a shipyard builds beside the great ships. */
export type BoatKind = 'sloop' | 'smack' | 'catamaran' | 'whaler' | 'explorer' | 'steamer' | 'towboat' | 'salvager' | 'fireship' | 'submersible' | 'firecracker' | 'carrier';

export interface BoatDef {
  /** (Home 37) Gold, once, for her drawings; and gold for every one built after. */
  unlock: number;
  build: number;
  /** Blocks, besides (Home 33). */
  blocks: number;
  minutes: number;
  /** Columns a second and degrees a second at the helm. */
  top: number;
  turn: number;
  /** Columns past lit water her lamp carries her. */
  lamp: number;
  /** She rides rough water (else it slows her as it does a skiff). */
  rides: boolean;
  /** Hits her hull takes, her own guns, the pieces from the Shop she carries. */
  hits: number;
  guns: number;
  slots: number;
  /** Columns of a pier's side she takes, and her length and beam as she lies. */
  berth: number;
  hull: { length: number; beam: number };
  /** Her weight in a kraken's arms or a serpent's coils (a skiff 1, a galleon 4). */
  weight: number;
  /** In shallow water (the pale water by a shore) her pace is this share of it: over 1, she is quicker there. */
  shallows?: number;
  /** She sees this many times as wide through the mist as her lamp alone would show her, and her chart reaches as much further. */
  sees?: number;
  /** At sea and out of a fight she mends this many times as fast as another (Sea 48). */
  mends?: number;
  /** Great nets of her own: she fishes with nothing bought, at any pace, and hauls this many times as much. */
  nets?: number;
  /** A harpoon of her own at her bow, loaded in this share of the time a bought one takes. */
  harpoon?: number;
  /** An engine, no sails: full way at once ahead or astern, and she turns where she lies. */
  engine?: true;
  /** The share of a rough sea and of a whirlpool's pull she feels. */
  steady?: number;
  /** Wreckage she sails through is worth this many times as much. */
  wreckage?: number;
  /** (Fighting 44) Tubes of firework rockets on her deck, her own and free: how many, and the seconds one takes to fill again (src/life/lights/sea/firecracker). */
  /** (Fighting 48) A flight deck: her planes take off from her and land on her (src/life/lights/sky). */
  deck?: true;
  /** (Fighting 48) Seconds she takes to go down at her last hit (left out: every ship's, the duel's DUEL.down). */
  down?: number;
  tubes?: { rack: number; every: number };
}
