// (Look 12) The shape of a whirlpool: how far its water stands under the sea's level. Pure. One sum, read by the shader
// (./shaders/whirl.ts: the sea open over it, its lines, what floats on it), by its funnel's mesh and by the ships that
// lean on its wall (src/life/lights/sea/hostile/whirlpool). Told by ./sea-wild.ts. Empire only. Owner: Look.
//
// The sea bends down toward the rim from `out` reaches off (by `dip` of the reach at the rim itself, where the pull
// begins), and goes over it into the wall at the same slope: no edge anywhere but where the lip breaks.

/** `wall`: how much steeper the wall grows toward the throat. `wind`: how the water's paths wind in; `pace`: how fast it goes down them. */
export const WHIRL = { out: 1.45, dip: 0.05, wall: 0.5, throat: 0.085, wind: 2.3, pace: 0.75 } as const;
/** The wall's slope at the rim: the sea's own there. */
export const WHIRL_EVEN = (2 * WHIRL.dip) / (WHIRL.out - 1);

/** The water's height against the sea's level, `d` columns from the middle of a whirlpool of reach `r` (0 where the sea lies flat). */
export function whirlDrop(d: number, r: number): number {
  const s = 1 - d / r;
  if (s >= 0) return -r * (WHIRL.dip + WHIRL_EVEN * s + WHIRL.wall * s * s);
  const q = 1 + s / (WHIRL.out - 1);
  return q <= 0 ? 0 : -r * WHIRL.dip * q * q;
}
