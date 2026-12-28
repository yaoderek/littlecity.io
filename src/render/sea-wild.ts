// (Sea 30) A hostile sea as the Empire's sea is drawn: what its surface shader is told of the whirlpools and the rough
// water near the view (shaders/page-ground.ts `seaWild`, shaders/whirl.ts; inside SEA_DEPTH: compiled only into the Empire's materials).
// The sea (src/life/lights/sea/hostile) tells it once a frame; nothing told, nothing drawn. Free build never tells it.

/** How many patches of rough water the shader takes (the nearest first). */
export const SEA_ROUGHS = 4;

export interface SeaWild {
  /** The whirlpool near the view (its middle and its reach, columns), or null: the sea is open over it (./shaders/whirl.ts). */
  whirl: { x: number; z: number; r: number } | null;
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
