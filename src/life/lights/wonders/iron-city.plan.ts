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

/**
 * The works' chimney stacks (own-map columns): each stands on its works' shed, whose top is level `foot`, and rises to
 * level `top`, where the city's smoke comes out. (World 13b: the stack is drawn, ../fighting/iron-city/iron-works.show.ts;
 * the shed's block under it is what a blast breaks.)
 */
export function chimneys(): { x: number; z: number; top: number; foot: number }[] {
  return CHIMNEYS.map(([b, r, h]) => {
    const a = (b * Math.PI) / 180;
    const x = Math.round(MX + Math.cos(a) * r), z = Math.round(MZ + Math.sin(a) * r);
    return { x, z, top: h, foot: (rOf(x, z) < R.TER1 ? TERRACE[0] : TERRACE[1]) + SHED };
  });
}
/** The two terraces' levels (the upper, the lower) and the quay's; a works' shed's height on them. */
export const TERRACE = [9, 5] as const, QUAY = 2, SHED = 2;
/** Bearing, radius and top level of each chimney (on the terraces, away from the avenues). */
const CHIMNEYS: readonly (readonly [number, number, number])[] = [
  [20, 24, 27],
  [62, 27, 21],
  [118, 24, 28],
  [152, 27, 20],
  [205, 24, 27],
  [242, 27, 21],
  [298, 24, 28],
  [332, 27, 20],
];

/**
 * (World 13b) The wharves' cranes (own-map columns): each stands on a stone plinth on the quay (its top level `foot`),
 * its jib out over the lagoon along `bearing` (degrees: 0 east, 90 south).
 */
export function cranes(): { x: number; z: number; foot: number; bearing: number }[] {
  return [15, 75, 110, 165, 195, 230, 290, 345].map((b) => {
    const a = (b * Math.PI) / 180, r = R.SHORE - 1.3;
    return { x: Math.round(MX + Math.cos(a) * r), z: Math.round(MZ + Math.sin(a) * r), foot: QUAY + 1, bearing: b };
  });
}

/**
 * (World 13b) The Iron Spire's great clock, a face on each side of its last stage, over every roof of the high city: the
 * level of its middle, the half-width of the stage it hangs on (columns), its radius.
 */
export const CLOCK = { level: 54.5, half: 1, r: 1.42 } as const;

/**
 * (World 13b) The sea gate between the gate towers: the middle of its bridge (own-map position: x, z in columns), the
 * level of its deck, its span (columns) and the two tower cells it is built into (rubble, it falls).
 */
export const SEA_GATE = {
  x: (GATE_X[0] + GATE_X[1] + 1) / 2,
  z: MZ,
  level: 13,
  span: MOUTH * 2,
  on: [[Math.floor((GATE_X[0] + GATE_X[1]) / 2), 13, MZ - MOUTH - 1], [Math.floor((GATE_X[0] + GATE_X[1]) / 2), 13, MZ + MOUTH]],
} as const;
