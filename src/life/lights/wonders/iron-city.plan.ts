// The Iron City's plan (World 13): where its parts lie on its own map, pure, for its recipe (./iron-city.ts) and for
// the rules that fight it (../fighting/iron-city): which gun is which, where the boom lies, where the works' chimneys
// smoke. Owner: World.

/** The city's middle (own-map columns): the spire's middle column. */
export const MX = 62, MZ = 60;
/**
 * Radii from the middle (columns): the plateau's edge (the inner wall stands on it, INNER0 to INNER1), the lower
 * city's terraces (TER1, TER2, the quay to SHORE), the lagoon, the breakwater (MOLE0 to MOLE1) and its wall on it
 * (WALL0 to WALL1, the bastions centred on BASTION).
 */
export const R = { INNER0: 20.5, INNER1: 22.5, TER1: 25.5, TER2: 28.5, SHORE: 31.5, MOLE0: 44.6, WALL0: 45.6, WALL1: 47.6, BASTION: 46.6, MOLE1: 49.2 } as const;
/** The mouth: open water MOUTH * 2 columns wide (MZ - MOUTH to MZ + MOUTH - 1) on the west side; the boom's column (x). */
export const MOUTH = 4;
export const BOOM_X = MX - 48;
/** The gate towers' columns (x0..x1) and their top; the gun on each stands on that top. */
export const GATE_X = [MX - 50, MX - 45] as const, GATE_TOP = 21;
export const rOf = (x: number, z: number): number => Math.hypot(x - MX, z - MZ);
export const deg = (x: number, z: number): number => ((Math.atan2(z - MZ, x - MX) * 180) / Math.PI + 360) % 360;
export const inMouth = (x: number, z: number): boolean => x < MX && Math.abs(z - MZ) <= MOUTH - (z > MZ ? 1 : 0) && rOf(x, z) > R.SHORE + 4;
/** The four avenues up the terraces: three columns wide along the axes through the middle. */
export const onAvenue = (x: number, z: number): boolean => Math.abs(x - MX) <= 1 || Math.abs(z - MZ) <= 1;

/** Which of the city's guns stands at (x, z) of its own map: the gate towers', the outer wall's or the inner ring's. */
export function ironRing(x: number, z: number): 'gate' | 'wall' | 'inner' {
  const d = rOf(x, z);
  if (d < (R.INNER1 + R.SHORE) / 2) return 'inner';
  return x <= GATE_X[1] && Math.abs(z - MZ) <= MOUTH + 6 ? 'gate' : 'wall';
}

/** The boom across the mouth (own-map columns): where it lies; the siege blows these apart. */
export function boomCells(): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let z = MZ - MOUTH; z <= MZ + MOUTH - 1; z++) out.push({ x: BOOM_X, z });
  return out;
}

/** The works' chimneys (own-map columns and the level of each top): where the city's smoke rises. */
export function chimneys(): { x: number; z: number; top: number }[] {
  return CHIMNEYS.map(([b, r, h]) => {
    const a = (b * Math.PI) / 180;
    const x = Math.round(MX + Math.cos(a) * r), z = Math.round(MZ + Math.sin(a) * r);
    return { x, z, top: h };
  });
}
/** Bearing, radius and top level of each chimney (on the terraces, away from the avenues). */
const CHIMNEYS: readonly (readonly [number, number, number])[] = [
  [20, 24, 19],
  [62, 27, 16],
  [118, 24, 20],
  [152, 27, 16],
  [205, 24, 19],
  [242, 27, 15],
  [298, 24, 20],
  [332, 27, 16],
];

