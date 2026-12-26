// (Look 07) What the clouds in the world are told (drawn by ./air-clouds.ts): told once by src/life/lights/air, an Empire's
// only. Nothing told, nothing drawn: Free build never tells it.

export interface AirTold {
  /** What stands so high that wisps hang about its head: its middle, the height they hang at, how far round it. */
  heads: readonly { x: number; z: number; y: number; r: number }[];
  /** Less moves: slower, and no rush where the eye is in one. */
  calm: boolean;
  /** Fewer of them (a phone, a slow machine). */
  few: boolean;
  /** (For tools/air-look.mjs --cost) Drawn so many times over, so what they take can be told from the rest. */
  again?: number;
}

let told: AirTold | null = null;
export function setAir(a: AirTold | null): void {
  told = a;
}
export function airNow(): AirTold | null {
  return told;
}
