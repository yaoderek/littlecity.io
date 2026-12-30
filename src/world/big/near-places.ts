// The first town and its islands, composed (World 21; Derek, 2026-12-26: "make it like feel cohesive"). Owner: World.
//
// From landing 11 the first survivor town is not grown by the town maker but BUILT, by a recipe, as the chart's ordinary
// places are (./places.ts): a front to the water, a street up to a square, its church the highest thing. The islands
// round it are recipes of the same hand. The world may not import them (a later layer): src/life/lights/towns/haverstock
// hands them over with `setNearMaker`. An Empire begun before landing 11 keeps the town it was begun with.
//
// A recipe is drawn on a small map of its own, its front to the north (−z), and laid turned by quarters so that its
// front looks the way it is told. It holds no stairs (their turn is not followed here).

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import type { Block } from '@/core/world';
import { turnXZ, type Place } from './places';

/** A small thing of a town's or an island's that no block draws: a net on its poles, a rack of fish, the crane. Drawn by src/life/lights/towns/dress. */
export interface NearThing {
  kind: 'nets' | 'rack' | 'crane' | 'boat' | 'afloat' | 'smokehouse' | 'goods' | 'hay' | 'logs' | 'lamp' | 'stack';
  /** Where it stands on the recipe's own map (columns, halves for a column's middle), and the way it faces (0: south, +z). */
  x: number;
  z: number;
  yaw?: number;
  /** How long (bays), and which of its looks. */
  n?: number;
  look?: number;
}

export interface NearPlace extends Place {
  /** Its lighthouse's lamp (columns on its own map, y in world units): the light seen of it from far over the sea. */
  lamp?: { x: number; y: number; z: number };
  /** Where a harbour's great light stands, if the chain has one for it (./lighthouses.ts, the fifth): a column with stone all round it. */
  mole?: { x: number; z: number };
  /** Rounds of its own light: what of it lies past a town's own clearing (a rock over a footbridge), or a whole island. */
  lit?: readonly { x: number; z: number; r: number }[];
  things?: readonly NearThing[];
  /** Lamplight on the water by night: a road of light from (x, z) out to the north (or `south`), so long and so wide. */
  gleams?: readonly { x: number; z: number; long: number; wide: number; south?: true }[];
  /** Sheep, each about a column. */
  flock?: readonly (readonly [number, number])[];
  /** Where the shepherd stands among them. */
  shepherd?: { x: number; z: number };
  /** The warm light it lies in at dusk: over a column, so high (world units), so far. */
  glow?: { x: number; y: number; z: number; reach: number };
  /** Its middle on its own map (a town's light stands there). */
  middle: { x: number; z: number };
  /** (A town) Where its banner's pole stands: a column and the level of its foot. */
  banner?: { x: number; y: number; z: number };
  /** (World 26, a port of the far sea: ./ports.ts) Where a boat lies at its pier; and which of the game's five roof colours a temple's or a tower's tiles have, by its first piece. */
  berth?: { x: number; z: number };
  /** ...and where its own trader lies at anchor, always. */
  trader?: { x: number; z: number; heading: number };
  /** (World 26) Where on the water she lies for the one thing there is to do there (src/life/lights/towns/ports/deeds.rules.ts). */
  deed?: { x: number; z: number };
  /** (World 26) Set into a coast: 1 where its harbour is open water, whatever lay there (as `height` is indexed). */
  clear?: Uint8Array;
  roofs?: readonly (readonly [CellKey, number])[];
}

const makers = new Map<string, () => NearPlace>();
const made = new Map<string, NearPlace>();
export function setNearMaker(kind: string, make: () => NearPlace): void {
  makers.set(kind, make);
  made.delete(kind);
}
/** A recipe's place, built once a page. */
export function nearPlace(kind: string): NearPlace {
  let p = made.get(kind);
  if (!p) {
    const make = makers.get(kind);
    if (!make) throw new Error(`the near sea's ${kind} has no recipe: import @/life/lights/towns/grow first`);
    made.set(kind, (p = make()));
  }
  return p;
}

/**
 * The composed towns, the first town first: its recipe, what it is (its goods go by that), and the islands laid round it,
 * each where it is seen past the town from the water before it: columns to its left hand and behind it, as she sails in.
 */
export const COMPOSED: readonly { kind: string; character: 'harbour' | 'farming'; isles: readonly { kind: string; left: number; back: number }[] }[] = [
  {
    kind: 'haverstock', character: 'harbour',
    isles: [
      { kind: 'reef', left: -20, back: -11 },
      { kind: 'fisher', left: 23, back: -8 },
      { kind: 'wood', left: 21, back: 17 },
      { kind: 'shepherd', left: -26, back: 9 },
      { kind: 'hall', left: -2, back: 29 },
    ],
  },
  {
    kind: 'penmarsh', character: 'farming',
    isles: [
      { kind: 'old-mill', left: 21, back: -9 },
      { kind: 'marsh', left: -25, back: 1 },
      { kind: 'orchard', left: 20, back: 17 },
    ],
  },
];
/** No island but its own lies within this of a composed town's middle. */
export const ISLES_REACH = 44;

/** The quarter turns that bring a place's front (north on its own map) nearest the way (dx, dz). */
export function turnToward(dx: number, dz: number): number {
  return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0;
}

/** Where a recipe was laid: what the town's life needs to find its things again (./towns.ts `WorldTown.laid`). */
export interface LaidAt {
  kind: string;
  turn: number;
  /** Where its own column 0, 0 lies. */
  x: number;
  z: number;
}
/** A point of a recipe's own map (columns, not whole) on the big map. */
export function laidPoint(at: LaidAt, x: number, z: number): { x: number; z: number } {
  const A = nearPlace(at.kind).across;
  let a = x, b = z;
  for (let q = 0; q < at.turn; q++) [a, b] = [A - b, a];
  return { x: a + at.x, z: b + at.z };
}

/** A place turned: its land on its own map as it will lie, and how its cells and edges move onto the big map. */
export interface Laid {
  kind: string;
  at: LaidAt;
  w: number;
  height: Uint8Array;
  material: Uint8Array;
  middle: { x: number; z: number };
  banner?: { x: number; y: number; z: number };
  blocks: (readonly [CellKey, Block])[];
  floors: (readonly [CellKey, FloorKind])[];
  edges: (readonly [number, EdgeKind])[];
}

/** The place turned, its pieces' cells moved by (lx, lz) onto the big map (`lx`, `lz`: where its own column 0, 0 lies). */
export function layNear(kind: string, turn: number, lx = 0, lz = 0): Laid {
  const p = nearPlace(kind), A = p.across;
  const at = (x: number, z: number): [number, number] => turnXZ(x, z, A, turn, false);
  const height = new Uint8Array(A * A), material = new Uint8Array(A * A);
  for (let z = 0; z < A; z++) {
    for (let x = 0; x < A; x++) {
      const [a, b] = at(x, z);
      height[a + b * A] = p.height[x + z * A]!;
      material[a + b * A] = p.material[x + z * A]!;
    }
  }
  const [mx, mz] = at(p.middle.x, p.middle.z);
  const move = (c: CellKey): CellKey => {
    const [x, z] = at(keyX(c), keyZ(c));
    return key(x + lx, keyY(c), z + lz);
  };
  return {
    kind,
    at: { kind, turn, x: lx, z: lz },
    w: A,
    height,
    material,
    middle: { x: mx, z: mz },
    ...(p.banner ? { banner: { x: at(p.banner.x, p.banner.z)[0] + lx, y: p.banner.y, z: at(p.banner.x, p.banner.z)[1] + lz } } : {}),
    blocks: p.blocks.map(([c, b]) => [move(c), b] as const),
    floors: p.floors.map(([c, f]) => [move(c), f] as const),
    // An edge lies between its cell and the one east (side 0) or south (1) of it (./places.ts `stampPlaces`).
    edges: p.edges.map(([e, k]) => {
      const c = e >> 1, y = keyY(c);
      const [ax, az] = at(keyX(c), keyZ(c));
      const [bx, bz] = e & 1 ? at(keyX(c), keyZ(c) + 1) : at(keyX(c) + 1, keyZ(c));
      return [ax !== bx ? key(Math.min(ax, bx) + lx, y, az + lz) * 2 : key(ax + lx, y, Math.min(az, bz) + lz) * 2 + 1, k] as const;
    }),
  };
}
