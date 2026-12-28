// FROZEN CONTRACT (Stage 0). Do not edit; see docs/swarm/CONTRACTS.md.
// Empire (2026-12-09): the pieces owner added `cannon`, `flag` and `empireOnly` (docs/empire/CONTRACTS.md),
// and in Stage 4 of the Lights `monument` (docs/lights/requests/pieces.md), last, so every code stays.
//
// The one table every kind-specific behaviour reads (design sections 5 to 7).

/** A resolved block kind. */
export type Kind =
  | 'house'
  | 'tower'
  | 'lighthouse'
  | 'arch'
  | 'dock' // Auto can become these five
  | 'marble'
  | 'pillar'
  | 'stairs'
  | 'windmill'
  | 'tree'
  | 'fountain'
  | 'stall'
  | 'fence'
  | 'wall'
  | 'cannon'
  | 'flag' // Empire's own (empireOnly): never in Free build
  | 'monument' // Empire's own (Stage 4, pieces owner): never in Free build
  | 'brickworks' // Empire's own (Home 19): one building on 1 × 2 squares (./whole.ts)
  | 'factory' // Empire's own (Home 19): one building on 2 × 3 squares
  | 'sawpit' // Empire's own (Home 19b): an open saw shed on 1 × 2 squares
  | 'quarry' // Empire's own (Home 19b): the cutting gear at a rock face, on 1 × 2 squares
  | 'marketpost' // Empire's own (Home 30): the market's stall and scales, on 1 × 2 squares
  | 'greatmarket' // Empire's own (Home 30): out from the shore over 7 × 5 squares of water
  | 'drydock' // Empire's own (Home 30): out from the shore over 5 × 8 squares of water
  | 'seafort' // Empire's own (Home 30): 7 × 7 squares of open water
  | 'fishmarket' // Empire's own (Home 38): the five that earn, each on several squares
  | 'countinghouse'
  | 'glassworks'
  | 'exchange'
  | 'mint'
  | 'longgun' // Empire's own (Fighting 40): what a Cannon grows into (./guns.ts), and the Mortar
  | 'greatgun'
  | 'mortar'
  | 'greatmortar'
  | 'boatyard' // Empire's own (Sea 43): the light boats' yard at the shore, on 2 × 3 squares
  | 'rocketworks' // Empire's own (Sea 54): the Fireworks workshop and the Chart house, by a trader's plans
  | 'charthouse'
  | 'runway' // Empire's own (Fighting 48): the planes' hangar and strip, on 3 × 12 squares
  | 'goldblock'; // Empire's own, a playtester's (src/life/lights/home/gold-block)
/** What is stored in the save: a kind, or 'auto' ("decide for me"). */
export type PlacedKind = Kind | 'auto';
export type FloorKind = 'path' | 'plaza' | 'garden' | 'field';
export type EdgeKind = 'fence' | 'wall';
/**
 * What a Structure can be. Floor regions are structures of a FloorKind;
 * fence and wall runs (cell pieces and edge pieces together) are structures
 * of kind 'fence' or 'wall'.
 */
export type StructureKind = Kind | FloorKind;

export interface KindInfo {
  /** Can carry other blocks (design section 5, "Solid"). */
  solid: boolean;
  /** Counts as a building block for the Auto rules (section 5, "Building block"). */
  building: boolean;
  /** Auto can resolve to it; it is in the Change tool's cycle. */
  autoTarget: boolean;
  /**
   * How blocks of this kind merge into one structure (section 6 table):
   * 'vertical' = directly above/below; 'touching' = any shared face;
   * 'run' = the kind's own run rule (arch runs and tiers, stair flights,
   * fence and wall runs including edge pieces).
   */
  merge: 'none' | 'vertical' | 'touching' | 'run';
  /** Merging also needs equal colour. */
  mergeNeedsColor: boolean;
  /** May only be placed onto a walkable top (terrain top or the top of a solid block). */
  needsWalkableTop: boolean;
  /** May only be placed at y = 0 over open water. */
  waterOnly: boolean;
  /** A floor already in the cell stays when this is placed (arch: only if the cell below is solid). */
  keepsFloor: boolean;
  /** Placed on bare terrain or water it gets palette index hash(seed, cell) mod 8; otherwise index 0. */
  variedColor: boolean;
  /** Which palette ramp its colour index selects from (src/style/palette.ts). */
  ramp: 'wall' | 'stone' | 'wood' | 'none';
  /**
   * A piece of Empire only (design section 7): never on Free build's tray, never in its share code
   * (whose kind field has no room), never chosen by the town maker or a random edit. Left out of
   * ALL_KINDS; listed in EMPIRE_KINDS.
   */
  empireOnly: boolean;
}

const base: KindInfo = {
  solid: false,
  building: false,
  autoTarget: false,
  merge: 'none',
  mergeNeedsColor: false,
  needsWalkableTop: false,
  waterOnly: false,
  keepsFloor: false,
  variedColor: false,
  ramp: 'none',
  empireOnly: false,
};

export const KINDS: Record<Kind, KindInfo> = {
  house: { ...base, solid: true, building: true, autoTarget: true, merge: 'touching', mergeNeedsColor: true, variedColor: true, ramp: 'wall' },
  tower: { ...base, solid: true, building: true, autoTarget: true, merge: 'vertical', mergeNeedsColor: true, variedColor: true, ramp: 'stone' },
  lighthouse: { ...base, solid: true, building: true, autoTarget: true, merge: 'vertical' },
  arch: { ...base, solid: true, autoTarget: true, merge: 'run', keepsFloor: true, ramp: 'stone' },
  dock: { ...base, solid: true, autoTarget: true, merge: 'touching', waterOnly: true, ramp: 'wood' },
  marble: { ...base, solid: true, building: true, merge: 'touching', mergeNeedsColor: true, ramp: 'stone' },
  pillar: { ...base, solid: true, merge: 'vertical', ramp: 'stone' },
  stairs: { ...base, merge: 'run', needsWalkableTop: true, ramp: 'stone' },
  windmill: { ...base, building: true, merge: 'vertical', needsWalkableTop: true },
  tree: { ...base, needsWalkableTop: true, keepsFloor: true },
  fountain: { ...base, needsWalkableTop: true, keepsFloor: true },
  stall: { ...base, needsWalkableTop: true, keepsFloor: true },
  fence: { ...base, merge: 'run', needsWalkableTop: true, keepsFloor: true },
  wall: { ...base, merge: 'run', needsWalkableTop: true, keepsFloor: true, ramp: 'stone' },
  // Empire's two (design 7): each stands alone on a walkable top, like a stall, and keeps the floor under it.
  cannon: { ...base, needsWalkableTop: true, keepsFloor: true, empireOnly: true },
  flag: { ...base, needsWalkableTop: true, keepsFloor: true, empireOnly: true },
  // Stage 4 (pieces owner): the Monument, a marble column on a stepped plinth, alone on a walkable top like the Flag.
  monument: { ...base, needsWalkableTop: true, keepsFloor: true, empireOnly: true },
  // Home 19: buildings on several squares, each one structure (./whole.ts). As a windmill: a building nothing stands on.
  brickworks: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  factory: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  sawpit: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  quarry: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  // Home 30: the market post, and the three that stand on the water. Nothing stands on them either.
  marketpost: { ...base, merge: 'run', needsWalkableTop: true, empireOnly: true },
  greatmarket: { ...base, merge: 'run', waterOnly: true, empireOnly: true },
  drydock: { ...base, merge: 'run', waterOnly: true, empireOnly: true },
  seafort: { ...base, merge: 'run', waterOnly: true, empireOnly: true },
  boatyard: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  goldblock: { ...base, needsWalkableTop: true, keepsFloor: true, empireOnly: true },
  // Home 38: the five that earn (last, so every older kind keeps its code). The Fish market stands on the water.
  fishmarket: { ...base, merge: 'run', waterOnly: true, empireOnly: true },
  countinghouse: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  glassworks: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  exchange: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  mint: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  // Fighting 40: the town's other guns (last, for the same reason), each alone on a walkable top like the Cannon.
  longgun: { ...base, needsWalkableTop: true, keepsFloor: true, empireOnly: true },
  greatgun: { ...base, needsWalkableTop: true, keepsFloor: true, empireOnly: true },
  mortar: { ...base, needsWalkableTop: true, keepsFloor: true, empireOnly: true },
  greatmortar: { ...base, needsWalkableTop: true, keepsFloor: true, empireOnly: true },
  // Fighting 48: the runway (last, for the same reason).
  runway: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  // Sea 54: the two built by a trader's plans (last, for the same reason).
  rocketworks: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
  charthouse: { ...base, building: true, merge: 'run', needsWalkableTop: true, empireOnly: true },
};

/** The same facts for an unresolved Auto block: solid, a building block, varied colour. */
export const AUTO_INFO: KindInfo = { ...base, solid: true, building: true, variedColor: true, ramp: 'wall' };

export function placedInfo(kind: PlacedKind): KindInfo {
  return kind === 'auto' ? AUTO_INFO : KINDS[kind];
}

/**
 * Free build's kinds, in the kind table's order (the fourteen of Stage 0). Everything that walks
 * this (the tray, the town maker, random edits, the codecs' tests, hashes and codes) sees exactly
 * what it always saw. Empire's own kinds are EMPIRE_KINDS; EVERY_KIND is both, Empire's last.
 */
export const ALL_KINDS = (Object.keys(KINDS) as Kind[]).filter((k) => !KINDS[k].empireOnly);
/** Empire's own kinds: Cannon, Flag, Monument, and the buildings laid whole. */
export const EMPIRE_KINDS = (Object.keys(KINDS) as Kind[]).filter((k) => KINDS[k].empireOnly);
/** Every kind: Free build's, then Empire's. Codes made from it keep Free build's codes as they were. */
export const EVERY_KIND: readonly Kind[] = [...ALL_KINDS, ...EMPIRE_KINDS];
/** A kind of Empire only (never on Free build's tray or in its share code). */
export function isEmpireKind(kind: PlacedKind | string): boolean {
  return kind === 'cannon' || kind === 'flag' || kind === 'monument' || kind === 'brickworks' || kind === 'factory' || kind === 'sawpit' || kind === 'quarry' || kind === 'marketpost' || kind === 'greatmarket' || kind === 'drydock' || kind === 'seafort' || kind === 'boatyard' || kind === 'goldblock' || kind === 'fishmarket' || kind === 'countinghouse' || kind === 'glassworks' || kind === 'exchange' || kind === 'mint' || kind === 'rocketworks' || kind === 'charthouse' || kind === 'longgun' || kind === 'greatgun' || kind === 'mortar' || kind === 'greatmortar' || kind === 'runway';
}
/** The kinds Auto can become, in Change-tool order (Auto → these → Auto). */
export const AUTO_KINDS: readonly Kind[] = ['house', 'tower', 'lighthouse', 'arch', 'dock'];
export const FLOOR_KINDS: readonly FloorKind[] = ['path', 'plaza', 'garden', 'field'];
export const EDGE_KINDS: readonly EdgeKind[] = ['fence', 'wall'];
/** Number of colours in every palette ramp; Block.color is 0 … PALETTE_SIZE − 1. */
export const PALETTE_SIZE = 8;

export function isFloorKind(k: StructureKind): k is FloorKind {
  return k === 'path' || k === 'plaza' || k === 'garden' || k === 'field';
}
