// (Sea 30) A hostile sea as the Empire's sea is drawn: what its surface shader is told of the whirlpools and the rough
// water near the view (shaders/surface.ts `seaWild`, inside SEA_DEPTH: compiled only into the Empire's materials).
// The sea (src/life/lights/sea/hostile) tells it once a frame; nothing told, nothing drawn. Free build never tells it.

/** How many of each the shader takes (the nearest first). */
export const SEA_SWIRLS = 4;
export const SEA_ROUGHS = 4;

export interface SeaWild {
  /** Whirlpools: eye (columns), reach (columns), and which way round (1 anticlockwise from above, -1 clockwise). */
  swirls: readonly { x: number; z: number; r: number; turn: number }[];
  /** Rough water: middle and radius (columns) and how rough at its heart (0 to 1); a storm's water is a patch too. */
  rough: readonly { x: number; z: number; r: number; k: number }[];
}

let told: SeaWild | null = null;

export function setSeaWild(w: SeaWild | null): void {
  told = w;
}

/** What the sea last told (null: nothing). */
export function seaWild(): SeaWild | null {
  return told;
}
