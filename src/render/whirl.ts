// (Look 12) The shape of a whirlpool: how far its water stands under the sea's level. Pure. One sum, read by the shader
// (./shaders/whirl.ts: the sea open over it, its lines, what floats on it), by its funnel's mesh and by the ships that
// lean on its wall (src/life/lights/sea/hostile/whirlpool). Told by ./sea-wild.ts. Empire only. Owner: Look.

/** `deep`: how deep it goes, of its reach; `even`: how much of that is an even slope from the rim (the rest steepens to the throat). */
export const WHIRL = { deep: 0.74, even: 0.5, throat: 0.085, wind: 2.3, pace: 0.75 } as const;

/** The water's height against the sea's level, `d` columns from the middle of a whirlpool of reach `r` (0 past its rim). */
export function whirlDrop(d: number, r: number): number {
  const s = 1 - d / r;
  return s <= 0 ? 0 : -r * WHIRL.deep * s * (WHIRL.even + (1 - WHIRL.even) * s * s);
}
