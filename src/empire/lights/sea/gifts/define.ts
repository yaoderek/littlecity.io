// What a wonder's ship is by the rules (Fighting 31). Owner: Fighting. Pure data: one file a ship beside this one, gathered in
// ./index.ts, which every table of the ships reads (speed, lamp, hull, slots, prices): a new one is a file here and its drawing.

/** The ships the wonders give, one of each. */
export type GiftKind = 'bellship' | 'isleship' | 'greenship';

export interface GiftDef {
  /** The wonder that gives her (its slot on the chart: src/world/big/chart.ts). */
  wonder: string;
  /** Sunk, she is built again at a shipyard of this level for this gold, in these minutes. */
  slip: number;
  price: number;
  /** Blocks, besides (Home 33). */
  blocks: number;
  minutes: number;
  /** Columns a second and degrees a second at the helm. */
  top: number;
  turn: number;
  /** Columns past lit water her lamp carries her. */
  lamp: number;
  /** Hits her hull takes, her guns (both sides), the pieces from the Shop she carries. */
  hits: number;
  guns: number;
  slots: number;
  /** Columns of a pier's side she takes, and her length and beam as she lies. */
  berth: number;
  hull: { length: number; beam: number };
  /** Her weight in a kraken's arms or a serpent's coils (a skiff 1, a galleon 4). */
  weight: number;
}
