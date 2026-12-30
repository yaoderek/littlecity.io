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

/** (Fighting 48) A cloud that lifts her plane: where it hangs, how much of it there is (0 to 1), and how far it swells round her (0 to 1). */
export interface AirHelp { n: number; x: number; y: number; z: number; much: number; swell: number }
/** How large one is: half its length along the wind and its height over its middle, for whoever flies into it. */
export const HELP = { size: 15 } as const;
let helps: readonly AirHelp[] | null = null;
/** While she flies: the clouds that lift her, the only ones with body then, gold underneath. Null: she is down. */
export const setHelps = (l: readonly AirHelp[] | null): void => void (helps = l);
export const helpsNow = (): readonly AirHelp[] | null => helps;

/** (Fighting 53) Her ship at a helm, whose eye hangs high behind her: no cloud stays between the two. Null: nobody is at one. */
let seen: { x: number; y?: number; z: number } | null = null;
export const keepSeen = (at: { x: number; y?: number; z: number } | null): void => void (seen = at);
export const seenNow = (): { x: number; y?: number; z: number } | null => seen;

let told: AirTold | null = null;
export function setAir(a: AirTold | null): void {
  told = a;
  if (!a) hung = helps = seen = null;
}
export function airNow(): AirTold | null {
  return told;
}
