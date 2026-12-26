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

/** (Look 07) The one hung on a missile's line: a new one each launch (`n`), and where it stays. */
export interface AirHung { n: number; x: number; y: number; z: number }
let hung: AirHung | null = null;
export function hangCloud(at: { x: number; y: number; z: number }): void {
  hung = { n: (hung?.n ?? 0) + 1, x: at.x, y: at.y, z: at.z };
}
export const hungCloud = (): AirHung | null => hung;

let told: AirTold | null = null;
export function setAir(a: AirTold | null): void {
  told = a;
  if (!a) hung = null;
}
export function airNow(): AirTold | null {
  return told;
}
