// The last ring's plan (World 24; docs/studio/areas/wonders/orders/03-the-last-battle.md): every number of the place of the
// last battle, pure, for its recipe (./great-lighthouse.ts), its drawing (./great-ring) and the battle. Owner: World.
//
// Places are said by bearing and radius from the middle: bearings in degrees as on the map (0 east, 90 south, 180 west,
// 270 north), radii in columns. `placeOf` gives the point on the chart; a block's column is its whole part. Levels are the
// blocks' (a level is CELL_H high); what is drawn may be taller than the 64 levels a world of blocks has.
//
//   outer ring   LAND under it, drawn stone over it (never breaks); real blocks: the gates' leaves with the winch on their
//                crown, the citadels' batteries, the bastions
//   the field    lanes, ruins (drawn on land: cover), ten outposts of real blocks each on its island
//   inner ring   as the outer; real blocks: its two gates, the bastions beside them
//   the lagoon   the generator, real blocks on its rock; then the island and the tower as they were

import { CELL_H } from '@/core/grid';
import { PHAROS } from '@/parts/lights/great/pharos';
import { slotBox, slotOf } from '@/world/big/chart';

const SLOT = slotOf('great-lighthouse')!;
/** The middle (a point of the chart, where the tower's axis is), the slot's width, and the chart's column its own map begins at. */
export const MID = { x: SLOT.x, z: SLOT.z } as const;
export const ACROSS = 216;
export const ORIGIN = { x: slotBox(SLOT)[0], z: slotBox(SLOT)[1] } as const;

export interface Spot {
  /** Degrees: 0 east, 90 south. */
  readonly bearing: number;
  readonly r: number;
}
export interface Point {
  readonly x: number;
  readonly z: number;
}
const RAD = Math.PI / 180;
/** Where a bearing and a radius lie on the chart. */
export const placeOf = (s: Spot): Point => ({ x: MID.x + Math.cos(s.bearing * RAD) * s.r, z: MID.z + Math.sin(s.bearing * RAD) * s.r });
/** A point of the chart by its bearing (0 to 360) and radius. */
export const spotOf = (x: number, z: number): Spot => ({ bearing: (Math.atan2(z - MID.z, x - MID.x) / RAD + 360) % 360, r: Math.hypot(x - MID.x, z - MID.z) });
/** Degrees from bearing `a` to `b`, -180 to 180. */
export const turnTo = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;
/** Columns along the circle through `s` from bearing `b` to it. */
export const alongOf = (s: Spot, b: number): number => turnTo(b, s.bearing) * RAD * s.r;

/** A sea wall all the way round: its foot's radii, the land under it, and the levels of its crest (drawn). */
export interface Wall {
  readonly in: number;
  readonly out: number;
  /** How far its two faces lean in from foot to crest (columns). */
  readonly lean: number;
  readonly land: number;
  readonly crest: number;
}
export const OUTER: Wall = { in: 88, out: 102, lean: 3, land: 16, crest: 28 };
export const INNER: Wall = { in: 38, out: 47, lean: 1.5, land: 16, crest: 52 };
/** Open water between the lagoon's two shores, and of the drowned field. */
export const FIELD = { in: 47, out: 88 } as const;
export const LAGOON = { in: 31, out: 38 } as const;

export interface Gate {
  readonly id: string;
  readonly ring: 'outer' | 'inner';
  readonly bearing: number;
  /** Open water when it is down: this many columns either side of its middle line. */
  readonly half: number;
  /** Its leaf of blocks: the radii it stands between, from the water to this level (its winch on that, WINCH levels). */
  readonly leaf: readonly [number, number];
  readonly top: number;
  /** The citadels whose guns hold it (the outer gates). */
  readonly citadels: readonly string[];
}
const HOME = 225;
/** The outer gates: toward home, and a third of the way round either side. She comes on 225. */
export const GATES: readonly Gate[] = [
  { id: 'gate-home', ring: 'outer', bearing: HOME, half: 7.5, leaf: [94.2, 95.8], top: 58, citadels: ['citadel-195', 'citadel-255'] },
  { id: 'gate-east', ring: 'outer', bearing: 345, half: 7.5, leaf: [94.2, 95.8], top: 58, citadels: ['citadel-315', 'citadel-15'] },
  { id: 'gate-south', ring: 'outer', bearing: 105, half: 7.5, leaf: [94.2, 95.8], top: 58, citadels: ['citadel-75', 'citadel-135'] },
  // (Neither is behind an outer gate: she must go round the field to it.)
  { id: 'inner-west', ring: 'inner', bearing: 165, half: 5, leaf: [41.7, 43.3], top: 50, citadels: [] },
  { id: 'inner-east', ring: 'inner', bearing: 345, half: 5, leaf: [41.7, 43.3], top: 50, citadels: [] },
];
/** An outer gate's winch house on its crown: this many columns either side of the middle, this many levels. */
export const WINCH = { half: 2.6, levels: 3 } as const;
/** Where a gate's winch stands: what a plane bombs. */
export const winchOf = (g: Gate): Point & { level: number } => ({ ...placeOf({ bearing: g.bearing, r: (g.leaf[0] + g.leaf[1]) / 2 }), level: g.top });

/** A round work of blocks with guns on it: `rad` columns wide of its middle, from the ground up to `top`; its guns' places. */
export interface Work extends Spot {
  readonly id: string;
  readonly rad: number;
  readonly top: number;
  /** The guns stand on `top`: bearing and radius of each. */
  readonly guns: readonly Spot[];
}
const beside = (s: Spot, along: number, out = 0): Spot => ({ bearing: s.bearing + along / (s.r * RAD), r: s.r + out });

/** The six citadels, one each sixty degrees, two to a gate. Each one's own skyline is drawn (`wide`: columns along the wall, `peak`: its highest level); its battery stands out of the wall's outer face. */
export interface Citadel extends Work {
  readonly gate: string;
  readonly wide: number;
  readonly peak: number;
}
export const CITADELS: readonly Citadel[] = ([[195, 'gate-home', 74], [255, 'gate-home', 66], [315, 'gate-east', 70], [15, 'gate-east', 62], [75, 'gate-south', 72], [135, 'gate-south', 64]] as const).map(([bearing, gate, peak]) => {
  const at = { bearing, r: 101.5 };
  return { id: `citadel-${bearing}`, gate, ...at, rad: 3.4, top: 26, guns: [beside(at, 0, 1.6), beside(at, -2.2, 0.2), beside(at, 2.2, 0.2)], wide: 28, peak };
});

/** The bastions between them, one gun each. */
export const BASTIONS: readonly Work[] = [210, 240, 270, 300, 330, 0, 30, 60, 90, 120, 150, 180].map((bearing) => ({ id: `bastion-${bearing}`, bearing, r: 101, rad: 2.3, top: 22, guns: [{ bearing, r: 101 }] }));

/** The stretches long fallen in (no way through: rubble and dead fleets): `half` degrees either side; the rubble's highest level. */
export const FALLEN: readonly { readonly id: string; readonly bearing: number; readonly half: number; readonly top: number }[] = [
  { id: 'fallen-north', bearing: 285, half: 10, top: 9 },
  { id: 'fallen-far', bearing: 45, half: 10, top: 9 },
];

export type OutpostKind = 'mirror' | 'flak' | 'mortar' | 'foundry' | 'prison';
export interface Outpost extends Spot {
  readonly id: string;
  readonly kind: OutpostKind;
  /** The way it faces (a bearing): a mirror at rest, a battery's guns, a dock's open side. */
  readonly facing: number;
  /** Its island's radius (columns) and level. */
  readonly island: number;
  readonly land: number;
  /** Its works' highest level: a mirror's lens has its middle there. */
  readonly top: number;
  /** Where its guns stand (on `gunLevel`). */
  readonly guns: readonly Spot[];
  readonly gunLevel: number;
  /** A foundry's or a prison's basin: where its ships lie (points on open water), and the way out to the lanes. */
  readonly berths: readonly Spot[];
}
const post = (kind: OutpostKind, n: number, bearing: number, r: number, facing: number): Outpost => {
  const s = { bearing, r }, ring = (k: number, rad: number, from = 0): Spot[] => Array.from({ length: k }, (_, i) => {
    const m = placeOf(s), a = (facing + from + (i * 360) / k) * RAD;
    return spotOf(m.x + Math.cos(a) * rad, m.z + Math.sin(a) * rad);
  });
  // (Off its middle by so far the way it faces.)
  const off = (far: number, side = 0): Spot => {
    const m = placeOf(s), a = facing * RAD;
    return spotOf(m.x + Math.cos(a) * far - Math.sin(a) * side, m.z + Math.sin(a) * far + Math.cos(a) * side);
  };
  const base = { id: `${kind}-${n}`, kind, bearing, r, facing, berths: [] as Spot[] };
  switch (kind) {
    case 'mirror': return { ...base, island: 6.5, land: 3, top: 40, guns: [], gunLevel: 40 };
    case 'flak': return { ...base, island: 7.5, land: 3, top: 14, guns: ring(4, 3, 45), gunLevel: 11 };
    case 'mortar': return { ...base, island: 7.5, land: 3, top: 7, guns: ring(3, 2.4), gunLevel: 4 };
    case 'foundry': return { ...base, island: 9, land: 3, top: 14, guns: [], gunLevel: 14, berths: [off(12)] };
    case 'prison': return { ...base, island: 10, land: 3, top: 9, guns: [off(-6.5, -4.5), off(-6.5, 4.5)], gunLevel: 9, berths: [off(1, -3.4), off(1, 0), off(1, 3.4)] };
  }
};
/** The ten outposts, 36 degrees apart, none straight before an outer gate. Each gun of the sky has its third; so has each mirror. */
export const OUTPOSTS: readonly Outpost[] = [
  post('flak', 1, 243, 67, 243),
  post('mirror', 1, 279, 70, 279),
  post('mortar', 1, 315, 66, 315),
  post('prison', 1, 0, 68, 180),
  post('flak', 2, 27, 67, 27),
  post('mirror', 2, 63, 70, 63),
  post('foundry', 1, 90, 67, 90),
  post('flak', 3, 135, 67, 135),
  post('mirror', 3, 171, 70, 171),
  post('mortar', 2, 207, 66, 207),
];

/** The drowned capital's tall ruins (drawn, never broken): cover from the beam. `rad`: columns; `top`: its level. */
export interface Ruin extends Spot {
  readonly id: string;
  readonly rad: number;
  readonly top: number;
}
export const RUINS: readonly Ruin[] = ([
  [225, 62, 3.4, 26], [261, 58, 2.6, 22], [262, 76, 3, 30], [297, 72, 3.6, 24], [298, 56, 2.4, 20], [333, 74, 3, 28], [334, 57, 2.8, 22], [17, 57, 2.4, 24], [15, 79, 2.6, 20],
  [45, 72, 3.4, 30], [46, 56, 2.4, 20], [77, 56, 2.8, 26], [76, 77, 2.8, 22], [112, 74, 3, 28], [114, 57, 2.6, 22], [153, 73, 3.4, 26], [152, 56, 2.4, 20], [189, 74, 3, 24], [190, 56, 2.8, 28],
] as const).map(([bearing, r, rad, top]) => ({ id: `ruin-${bearing}-${r}`, bearing, r, rad, top }));

/** The lanes a ship keeps to, as points in order: two rings right round the field, and the ways in through the gates. */
const ringLane = (r: number): Spot[] => Array.from({ length: 36 }, (_, i) => ({ bearing: i * 10, r }));
export const LANES: readonly { readonly id: string; readonly closed: boolean; readonly points: readonly Spot[] }[] = [
  { id: 'under-the-wall', closed: true, points: ringLane(83.5) },
  { id: 'under-the-inner-ring', closed: true, points: ringLane(51) },
  ...GATES.map((g) => ({ id: `through-${g.id}`, closed: false, points: (g.ring === 'outer' ? [106, 102, 95, 88, 83.5] : [51, 47, 42.5, 38, 34.5]).map((r) => ({ bearing: g.bearing, r })) })),
  // (From under the wall to under the inner ring, between two outposts.)
  ...[234, 270, 306, 342, 9.5, 36, 69.5, 104, 144, 180, 198].map((bearing) => ({ id: `across-${bearing}`, closed: false, points: [83.5, 75, 67, 59, 51].map((r) => ({ bearing, r })) })),
];

/** The bastions beside the inner gates: the closest guns, and the hardest. */
export const INNER_BASTIONS: readonly Work[] = GATES.filter((g) => g.ring === 'inner').flatMap((g) => [-10, 10].map((along) => {
  const at = beside({ bearing: g.bearing, r: 47 }, along);
  return { id: `${g.id}-${along < 0 ? 'a' : 'b'}`, ...at, rad: 2.3, top: 22, guns: [at] };
}));

/** The shield's generator: its rock in the lagoon, its works of blocks to `top`, and the dome it holds (from the middle: over the ring and the tower). */
export const GENERATOR = { id: 'generator', bearing: 75, r: 33.6, rad: 2.8, land: 2, top: 26, dome: { r: 52, high: 118 } } as const;

/** The tower in the middle: its foot's level, and its lamp (world units: where the last stand's beam comes from). */
export const TOWER = { foot: 16, lamp: 16 * CELL_H + PHAROS.lamp } as const;

/** The land's level at a point of the chart, all but the island in the middle (its recipe's own): the rings, the islands, the ruins' feet. */
export function ringLand(x: number, z: number): number {
  const s = spotOf(x, z);
  if (s.r < LAGOON.in) return 0;
  const near = (o: Spot, rad: number): boolean => { const p = placeOf(o); return Math.hypot(x - p.x, z - p.z) <= rad; };
  if (near(GENERATOR, GENERATOR.rad + 0.9)) return GENERATOR.land;
  for (const g of GATES) {
    const w = g.ring === 'outer' ? OUTER : INNER;
    if (s.r < w.in - 6 || s.r > w.out + 6) continue;
    const along = Math.abs(alongOf(s, g.bearing));
      // (Its land keeps well inside its gatehouses' drawn sides.)
    if (along <= g.half + JAMB) return 0;
    // (Its gatehouses stand out of the wall either side: no hull goes into them.)
    if (along < g.half + HOUSE[g.ring] - 1.1 && s.r > w.in - 0.4 && s.r < w.out + 0.4 && (s.r < w.in + 3.4 || s.r > w.out - 4.2 || along < g.half + 2.6)) return FOOT;
  }
  for (const b of [...CITADELS, ...BASTIONS, ...INNER_BASTIONS]) if (near(b, b.rad)) return WORK_LAND;
  // (The wall's drawn faces lean in over the land: it keeps well within them, but for a low foot that stops a hull.)
  for (const w of [OUTER, INNER]) if (s.r > w.in + 3.4 && s.r < w.out - 4.2) {
    const f = w === OUTER ? FALLEN.find((q) => Math.abs(turnTo(q.bearing, s.bearing)) < q.half) : undefined;
    return f ? 2 + Math.round((f.top - 4) * (0.5 + 0.5 * Math.sin(s.bearing * 1.9) * Math.sin(s.r * 0.7 + s.bearing))) : w.land;
  }
  for (const w of [OUTER, INNER]) if (s.r > w.in + 1.1 && s.r < w.out - 1.1) return FOOT;
  for (const o of OUTPOSTS) {
    if (!near(o, o.island)) continue;
    if (basin(o, x, z)) return 0;
    return near(o, o.island - 1.2) ? o.land : 1;
  }
  for (const u of RUINS) if (near(u, u.rad * 0.85)) return 1;
  return 0;
}
/** The land in a drawn wall's foot; how far a gate's opening is cut into its gatehouses, and how wide each of those is along the wall (columns). */
export const FOOT = 1, JAMB = 1.7, HOUSE = { outer: 9, inner: 4 } as const;
/** The ground a citadel's battery and a bastion are built up from. */
export const WORK_LAND = 10;
/** A dock's own water: a slip cut into its island from the side it faces (the foundry's one, the prison's three ships wide). */
export function basin(o: Outpost, x: number, z: number): boolean {
  if (o.kind !== 'foundry' && o.kind !== 'prison') return false;
  const m = placeOf(o), a = o.facing * RAD, dx = x - m.x, dz = z - m.z, along = dx * Math.cos(a) + dz * Math.sin(a), side = Math.abs(dz * Math.cos(a) - dx * Math.sin(a));
  return o.kind === 'foundry' ? along > 1 && side < 2.6 : along > -4 && side < 6;
}
