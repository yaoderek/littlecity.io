// What a beaten giant's item is by the rules (Fighting 33). Owner: Fighting. Pure data: one file an item beside this one, gathered in
// ./index.ts, where the ships' pace and hull read it. What it does besides is its wonder's folder in
// src/life/lights/fighting/wonder-gifts; how it changes a ship's drawing, src/parts/actors/ships/items.

export interface ItemDef {
  /** The wonder whose giant drops it (its slot on the chart: src/world/big/chart.ts), or the beast (`kraken`, `serpent`); or (Sea 45) the treasure map it lies at the end of. */
  wonder?: string;
  map?: string;
  /** Its price: her pace, and the hits her hull takes, as shares of her own (left out: as they were). */
  pace?: number;
  hull?: number;
  /** Its price in guns: the share of a side she keeps (never her last one). */
  guns?: number;
}
