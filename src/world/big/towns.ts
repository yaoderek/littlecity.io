// The survivor towns of chapter 4, "Not alone" (design 5, 10; docs/lights/CONTRACTS.md, Stage 3). Owner: Towns.
//
// Placed by the world's generator (./empire-world.ts) after the finds, so nothing of chapter 3 moves. Each is
// a small island of its own (an island of generator 2 drawn 18 to 22 columns across) stamped onto the sea,
// with a whole town grown on it by the base game's town maker (src/townmaker: the town that "Grow a town"
// would grow on that island, square, chapel, cottages, a harbour or a jetty), moved onto the big map:
//
//   town-1   within a skiff's reach of home (its middle 24 to 28.5% of the way across, its berth inside the
//            skiff's band), so the boat of chapter 3 can sail to it; the trader of chapter 4 comes from here
//   town-2,3 further out, in the survivors' band (33 to 47%), for later stages: grown, asleep under mist
//
// Each has 30 to 60 house blocks and a pier (docks at the sea's level) with a berth (open water beside the
// dock's head) from which a boat can sail over open water to the player's cove. Nothing of a town lies within
// sight of the home light at the start, within reach of a find, or across the seaway to the beacon. Every
// building of it stands within TOWN_REACH of its middle (its own light's clearing, src/empire/light.ts).
//
// Names: from a seeded list of plain, old-sounding names. Pure and seeded.

import { CELL_H, key, keyX, keyY, keyZ, MAP_DEFAULT, setMapSize, SIZE_X, type CellKey } from '@/core/grid';
import { hash, rand, randRange } from '@/core/rand';
import { MAT, type Block, type Edit, type Terrain } from '@/core/world';
import { initialWorld } from '@/terrain/terrain';
import { applyEdits, withoutBuildGate } from '@/world/world';
import { distanceToLand, seaPath, SKIFF_BAND } from './finds';
import type { EdgeKind, FloorKind } from '@/core/kinds';
import { COMPOSED, ISLES_REACH, laidPoint, layNear, nearPlace, turnToward, type Laid, type LaidAt } from './near-places';

/** A good a town makes or wants (the rules' `Good`: src/empire/lights-api.ts; the world may not import it). */
export type Good = 'grain' | 'flour' | 'loaves' | 'fish' | 'apples' | 'wool' | 'herbs' | 'honey';
/** The town maker's characters (src/townmaker/character.ts). */
export type Character = 'harbour' | 'marble' | 'castle' | 'market' | 'river' | 'farming' | 'hill' | 'gardens';

/**
 * The base game's town maker (src/townmaker `planTown`): the edits of a whole town on a 48 island and its
 * character. The world may not import it (it is a later layer), so it is handed in: `setTownGrower`, done by
 * src/life/lights/towns/grow.ts (imported by the shell, src/app/lights.ts, and by the tests that make worlds).
 */
export type TownGrower = (terrain: Terrain, seed: number) => { edits: readonly Edit[]; character: string };
let grower: TownGrower | null = null;
export function setTownGrower(g: TownGrower | null): void {
  grower = g;
}
export function townGrower(): TownGrower {
  if (!grower) throw new Error('the empire world grows its towns with the town maker: import @/life/lights/towns/grow first');
  return grower;
}

/** A town's own light reaches this far from its middle (src/empire/light.ts TOWN_REACH; the test holds them equal). */
export const TOWN_REACH = 12;
/** Every building of a town stands within this of its middle (inside its clearing, a little in from the edge). */
const BUILT_WITHIN = TOWN_REACH - 0.5;
/** The first town's middle lies in this share of the way across (design: "within a skiff's reach of home"). */
export const FIRST_TOWN_SHARE: readonly [number, number] = [0.21, 0.29];
/** The later towns' middles: the survivors' band. */
const LATER_TOWN_SHARE: readonly [number, number] = [0.31, 0.5];
/** The first town's berth lies within this share of the way across (the skiff turns back from 0.275). */
const FIRST_BERTH_SHARE = 0.262;
/** House blocks a town has (design: "about 30 to 60"). */
export const TOWN_HOUSES: readonly [number, number] = [30, 60];
/** A trader's cog keeps this much open water about her (columns to the nearest land). */
export const TRADER_CLEAR = 2;

export interface WorldTown {
  /** 'town-1' (the first, within a skiff's reach), 'town-2', 'town-3'. */
  id: string;
  name: string;
  /** Its middle (columns): where its light stands and its smoke rises. */
  x: number;
  z: number;
  /** The landmass it stands on (its own). */
  landmass: number;
  /** The town maker's seed for it (and the trader's deals'). */
  seed: number;
  makes: Good;
  wants: Good;
  /** The town maker's character for it (harbour, market, farming…). */
  character: Character;
  /** Where a boat lies at its pier: open water beside the dock's head. */
  berth: { x: number; z: number };
  /** Where its banner's pole stands: on its tallest roof near the middle, else its pier (world units: x, y its foot, z). */
  banner: { x: number; y: number; z: number };
  /** Its pieces' cells in the world (the town's own: never the player's). */
  cells: number;
  /** (World 21) A composed town's recipe and its islands', where each was laid. */
  laid?: LaidAt[];
  /** ...and the rounds of its light past its own clearing: its islands, lit with it and as much its own (src/empire/light.ts). */
  isles?: { x: number; z: number; r: number }[];
  /** ...and its lighthouse's lamp (world units), where its light is seen from far off. */
  lamp?: { x: number; y: number; z: number };
  /** ...and the head of its quay kept for the chain's harbour light. */
  mole?: { x: number; z: number };
  /** (World 26) A port of the far sea (./ports.ts): its own trader lies there always, and the gold it asks to join. */
  port?: true;
  joins?: number;
  trader?: { x: number; z: number; heading: number };
  deed?: { x: number; z: number };
}

/** A column of a town's own: near its middle, or on one of its islands (its piers, not hers). */
export const ofTown = (t: Pick<WorldTown, 'x' | 'z' | 'isles'>, x: number, z: number): boolean => Math.hypot(x - t.x, z - t.z) <= 14 || !!t.isles?.some((l) => Math.hypot(x - l.x, z - l.z) <= l.r);

/** Plain, old-sounding names for the towns (proper names: not translated). */
export const TOWN_NAMES: readonly string[] = [
  'Ashby', 'Thornwick', 'Holloway', 'Elmstead', 'Brackenford', 'Saltmarsh', 'Greyhaven', 'Millbrook', 'Oakhollow', 'Fernley',
  'Rookwood', 'Stillwater', 'Hartwell', 'Wickham', 'Dunmore', 'Alderney', 'Cobbleford', 'Marrow', 'Kestle', 'Wrenfield',
  'Barrowby', 'Hollin', 'Linden', 'Haverstock', 'Netherby', 'Coldharbour', 'Saltash', 'Penmarsh', 'Tidewell', 'Burnham',
  'Westering', 'Fallowfield', 'Ravensby', 'Hithe', 'Ebbsfleet', 'Calder', 'Morrow', 'Eastwick', 'Shingle', 'Bramble',
];

/** What a town of each character makes (the goods a trader of theirs sells; never what they want). */
const MAKES: Readonly<Record<Character, readonly Good[]>> = {
  harbour: ['fish'],
  farming: ['grain', 'flour'],
  castle: ['wool'],
  marble: ['herbs'],
  market: ['apples', 'loaves'],
  river: ['flour', 'fish'],
  hill: ['wool', 'honey'],
  gardens: ['apples', 'herbs', 'honey'],
};
const GOODS: readonly Good[] = ['grain', 'flour', 'loaves', 'fish', 'apples', 'wool', 'herbs', 'honey'];
/** What the first town is likeliest to want: what a young town of the player's makes first. */
const FIRST_WANTS: readonly Good[] = ['fish', 'apples', 'fish', 'loaves', 'grain'];

/** An island drawn at a size: its own w × d grid and its land's box (./empire-world.ts `Drawn`). */
export interface DrawnLand {
  w: number;
  d: number;
  height: Uint8Array;
  material: Uint8Array;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  area: number;
}
/** A landmass as the generator keeps it (./empire-world.ts `PlanLand`). */
export interface TownLand {
  id: number;
  band: string;
  share: number;
  x: number;
  z: number;
  box: [number, number, number, number];
  area: number;
  islet: boolean;
  holds: { kind: string; x: number; z: number; mood?: 'friendly' | 'wary' }[];
  /** (World 21) One of the first town's own islands: nothing of the world's is found or lit on it. */
  theirs?: true;
}

/** What the generator gives to reserve the towns' islands (before the bands' landmasses fill the sea). */
export interface ReserveInput {
  seed: number;
  /** 0, or another try when the first left the finds no room. */
  variant: number;
  size: number;
  height: Uint8Array;
  /** An island of generator 2 drawn about `across` columns over its longer side, in one piece; null if not. */
  draw(islandSeed: number, across: number): DrawnLand | null;
  /** Stamps it with its land's middle near (cx, cz), keeping `margin` from the edges and the gap from other land. */
  stamp(dr: DrawnLand, cx: number, cz: number, margin: number): TownLand | null;
  /** Takes the last stamped landmass away again. */
  unstamp(land: TownLand): void;
  /** Sets a landmass's share and band from where it lies. */
  settle(land: TownLand): void;
  /** The share of the way across at a point. */
  share(x: number, z: number): number;
  /** The home landmass's middle and its radius (the way across starts at its shore), and the capital's distance. */
  home: { x: number; z: number; r: number; far: number };
  fire: { x: number; z: number };
  fireReach: number;
  /** Columns from the edges for the first town (the wilds') and the later ones. */
  margins: { near: number; far: number };
  /** (World 21) How many of the towns, the first first, are composed (./near-places.ts), each with the islands round it: none before landing 11. */
  composed?: number;
  /** (Platform 37, landing 15) The last town is looked for in more places before it is given up. */
  longer?: boolean;
  /** The towns grown by earlier tries at this world, by town seed: the same seed is the same island and the same town. */
  grown?: Map<number, ReturnType<typeof growOn>>;
}

/** A laid place's land as a drawn island (`stamp`). */
export function landOfLaid(l: Pick<Laid, 'w' | 'height' | 'material'>): DrawnLand {
  let x0 = l.w, z0 = l.w, x1 = 0, z1 = 0, area = 0;
  for (let z = 0; z < l.w; z++) {
    for (let x = 0; x < l.w; x++) {
      if (!l.height[x + z * l.w]) continue;
      area++;
      x0 = Math.min(x0, x);
      z0 = Math.min(z0, z);
      x1 = Math.max(x1, x + 1);
      z1 = Math.max(z1, z + 1);
    }
  }
  return { w: l.w, d: l.w, height: l.height, material: l.material, x0, z0, x1, z1, area };
}

/** A town's island stamped and its town grown, not yet moored nor laid in the world (`settleTowns`). */
export interface Reserved {
  i: number;
  land: TownLand;
  seed: number;
  character: Character;
  /** Its pieces, already on the big map's cells. */
  pieces: (readonly [CellKey, Block])[];
  /** The ground its planner levelled: [column index, height]. */
  levelled: [number, number][];
  /** (World 21) A composed town's floors and fences, on the big map's cells. */
  floors?: Laid['floors'];
  edges?: Laid['edges'];
  banner?: Laid['banner'];
  laid?: LaidAt[];
  /** (World 21) A composed town's islands. */
  isles?: Laid[];
  /** Its middle. */
  x: number;
  z: number;
}

/** What the generator gives once the finds are placed: where they lie, the seaway's start, the pieces of the world. */
export interface SettleInput {
  seed: number;
  size: number;
  height: Uint8Array;
  material: Uint8Array;
  share(x: number, z: number): number;
  fire: { x: number; z: number };
  seaway: readonly { x: number; z: number }[];
  blocks: Map<CellKey, Block>;
  floors: Map<CellKey, FloorKind>;
  edges: Map<number, EdgeKind>;
  nextSeq: number;
}

export interface TownsOut {
  towns: WorldTown[];
  nextSeq: number;
}

const HOUSEY = new Set(['house']);

/** A whole town grown on a drawn island laid in the middle of a 48 map: its world's pieces, or null if it does not suit. */
function growOn(dr: DrawnLand, seed: number): { terrain: Terrain; world: ReturnType<typeof applyEdits>['world']; ax: number; az: number; character: Character } | null {
  const N = MAP_DEFAULT;
  const bw = dr.x1 - dr.x0, bd = dr.z1 - dr.z0;
  if (bw > N - 8 || bd > N - 8) return null;
  // The drawn island's land box centred on the 48 map: drawn (x, z) → 48 (x + ax, z + az).
  const ax = Math.floor((N - bw) / 2) - dr.x0, az = Math.floor((N - bd) / 2) - dr.z0;
  const height = new Uint8Array(N * N), material = new Uint8Array(N * N);
  for (let z = 0; z < dr.d; z++) {
    for (let x = 0; x < dr.w; x++) {
      const tx = x + ax, tz = z + az;
      if (tx < 0 || tz < 0 || tx >= N || tz >= N) continue;
      height[tx + tz * N] = dr.height[x + z * dr.w]!;
      material[tx + tz * N] = dr.material[x + z * dr.w]!;
    }
  }
  const terrain: Terrain = { seed, height, material };
  const was = SIZE_X;
  setMapSize(N);
  try {
    // The town maker's own rules alone: never the Empire's light (a world made while an empire runs).
    const plan = withoutBuildGate(() => townGrower()(terrain, seed));
    const world = withoutBuildGate(() => applyEdits(initialWorld(seed, terrain, 2), terrain, plan.edits).world);
    const character = (MAKES as Record<string, unknown>)[plan.character] ? (plan.character as Character) : 'market';
    return { terrain, world, ax, az, character };
  } finally {
    setMapSize(was);
  }
}

/** Land a town of 30 to 60 house blocks is grown on (columns; measured on the town maker's towns). */
const TOWN_AREA: readonly [number, number] = [180, 240];
/** A drawn island a town of the right size can grow on: its area, and all its land within its clearing. */
function suits(dr: DrawnLand): boolean {
  if (dr.area < TOWN_AREA[0] || dr.area > TOWN_AREA[1]) return false;
  const mx = (dr.x0 + dr.x1) / 2 - 0.5, mz = (dr.z0 + dr.z1) / 2 - 0.5;
  for (let z = dr.z0; z < dr.z1; z++) for (let x = dr.x0; x < dr.x1; x++) if (dr.height[x + z * dr.w]! > 0 && Math.hypot(x - mx, z - mz) > BUILT_WITHIN + 0.5) return false;
  return true;
}

/** (World 21) Composed town `i` with its middle near (cx, cz), its front turned to home; null if it does not fit there. */
function composed(o: ReserveInput, i: number, cx: number, cz: number, margin: number, lo: number, hi: number, seed: number): Reserved | null {
  const { kind, character, isles: its } = COMPOSED[i]!, turn = turnToward(o.home.x - cx, o.home.z - cz);
  const here = layNear(kind, turn), dr = landOfLaid(here);
  const land = o.stamp(dr, cx, cz, margin);
  if (!land) return null;
  o.settle(land);
  const lx = Math.round(cx - (dr.x0 + dr.x1) / 2), lz = Math.round(cz - (dr.z0 + dr.z1) / 2);
  const x = here.middle.x + lx, z = here.middle.z + lz;
  const laid = layNear(kind, turn, lx, lz);
  const near = i > 0 || laid.blocks.some(([c, b]) => b.kind === 'dock' && o.share(keyX(c), keyZ(c)) <= FIRST_BERTH_SHARE);
  if (land.share < lo || land.share > hi || !near) {
    o.unstamp(land);
    return null;
  }
  land.holds.push({ kind: 'survivor-town', x, z, mood: 'friendly' });
  // Its islands, each as near its own place as the sea leaves room (none: that one is left out).
  const isles: Laid[] = [];
  for (const isle of its) {
    let done = false;
    for (let r = 0; r <= 14 && !done; r += 2) for (let k = 0; k < (r ? 8 : 1) && !done; k++) {
      const left = isle.left + Math.round(r * Math.cos((k * Math.PI) / 4)), back = isle.back + Math.round(r * Math.sin((k * Math.PI) / 4));
      const [dx, dz] = [[left, back], [-back, left], [-left, -back], [back, -left]][turn]!;
      const drawn = layNear(isle.kind, turn), d = landOfLaid(drawn), ix = x + dx!, iz = z + dz!;
      const at = o.stamp(d, ix, iz, o.margins.far);
      if (!at) continue;
      done = true;
      o.settle(at);
      at.theirs = true;
      isles.push(layNear(isle.kind, turn, Math.round(ix - (d.x0 + d.x1) / 2), Math.round(iz - (d.z0 + d.z1) / 2)));
    }
  }
  return { isles, laid: [laid.at, ...isles.map((l) => l.at)], banner: laid.banner, i, land, seed, character, pieces: [...laid.blocks], levelled: [], x, z, floors: laid.floors, edges: laid.edges };
}

/**
 * Reserves the towns' islands (see the header): each stamped in its band and a whole town grown on it, kept only
 * if the town suits (its houses, its pier, everything inside its clearing). Done before the bands' landmasses
 * are placed, so there is open sea for them; their land holds a `survivor-town` (the finds keep off it).
 */
export function reserveTowns(o: ReserveInput): Reserved[] {
  const { size, height } = o;
  const seed = o.variant ? hash(o.seed, 'towns-again', o.variant) | 0 : o.seed;
  const out: Reserved[] = [];
  const edge = (x: number, z: number): number => Math.min(x, z, size - 1 - x, size - 1 - z);
  for (let i = 0; i < 3; i++) {
    const first = i === 0;
    const [lo, hi] = first ? FIRST_TOWN_SHARE : LATER_TOWN_SHARE;
    const margin = first ? o.margins.near : o.margins.far;
    let made: Reserved | null = null;
    for (let k = 0, most = o.longer && i === 2 ? 4000 : 400; !made && k < most; k++) {
      const s = randRange(lo + 0.004, hi - 0.004, seed, 'town-s', i, k);
      const a = randRange(-0.45, Math.PI / 2 + 0.45, seed, 'town-a', i, k);
      const r = o.home.r + s * (o.home.far - o.home.r);
      const cx = o.home.x + Math.cos(a) * r, cz = o.home.z + Math.sin(a) * r;
      // Cheap refusals before an island is drawn: off the margin, seen from the home light, on land, by another town.
      if (edge(cx, cz) < margin + 12) continue;
      if (Math.hypot(cx - o.fire.x, cz - o.fire.z) < o.fireReach + 8 + TOWN_REACH + 6) continue;
      if (out.some((t) => Math.hypot(t.x - cx, t.z - cz) < 2 * TOWN_REACH + 16)) continue;
      let blocked = false;
      for (let dz = -12; dz <= 12 && !blocked; dz += 3) for (let dx = -12; dx <= 12 && !blocked; dx += 3) {
        const x = Math.round(cx + dx), z = Math.round(cz + dz);
        if (x >= 0 && z >= 0 && x < size && z < size && height[x + z * size]! > 0) blocked = true;
      }
      if (blocked) continue;
      if (i < (o.composed ?? 0)) {
        // (Room for its islands beside the other's, while there are places left to try.)
        if (k < 250 && out.some((t) => Math.hypot(t.x - cx, t.z - cz) < ISLES_REACH * 1.5)) continue;
        made = composed(o, i, cx, cz, margin, lo, hi, hash(seed, 'town', i, k) | 0);
        if (made) out.push(made);
        continue;
      }
      const dr = o.draw(hash(seed, 'town-island', i, k) | 0, randRange(18, 22, seed, 'town-across', i, k));
      if (!dr || !suits(dr)) continue;
      const land = o.stamp(dr, cx, cz, margin);
      if (!land) continue;
      o.settle(land);
      const townSeed = hash(seed, 'town', i, k) | 0;
      let grown: ReturnType<typeof growOn> = null;
      if (land.share >= lo && land.share <= hi) {
        const had = o.grown?.get(townSeed);
        grown = had !== undefined ? had : growOn(dr, townSeed);
        o.grown?.set(townSeed, grown);
      }
      if (!grown) {
        o.unstamp(land);
        continue;
      }
      // Drawn (x, z) lands at big (x + lx, z + lz): the stamp put the land's middle where it was asked.
      const lx = Math.round(cx - (dr.x0 + dr.x1) / 2), lz = Math.round(cz - (dr.z0 + dr.z1) / 2);
      const dx = lx - grown.ax, dz = lz - grown.az;
      // Its middle: the middle of its land's box, or the land nearest it (smoke rises from land, not a bay).
      let tx = Math.round((land.box[0] + (land.box[2] - land.box[0]) / 2 - 0.5) * 2) / 2, tz = Math.round((land.box[1] + (land.box[3] - land.box[1]) / 2 - 0.5) * 2) / 2;
      if (height[Math.round(tx) + Math.round(tz) * size] === 0) {
        let bd = Infinity, bx = tx, bz = tz;
        for (let z = land.box[1]; z < land.box[3]; z++) for (let x = land.box[0]; x < land.box[2]; x++) {
          const d = Math.hypot(x - tx, z - tz);
          if (height[x + z * size]! > 0 && d < bd) [bd, bx, bz] = [d, x, z];
        }
        [tx, tz] = [bx, bz];
      }
      // Its pieces on the big map; what reaches out over the water past its clearing (a jetty's far end) is left off.
      const pieces = [...grown.world.blocks]
        .sort((p, q) => p[1].seq - q[1].seq)
        .map(([c, b]) => [key(keyX(c) + dx, keyY(c), keyZ(c) + dz), b] as const)
        .filter(([c]) => height[keyX(c) + keyZ(c) * size]! > 0 || Math.hypot(keyX(c) - tx, keyZ(c) - tz) <= BUILT_WITHIN);
      // What it has: 30 to 60 house blocks, docks at the sea's level, every building inside its clearing.
      const houses = pieces.filter(([, b]) => HOUSEY.has(b.kind)).length;
      const docks = pieces.filter(([c, b]) => b.kind === 'dock' && keyY(c) === 0).length;
      const wide = pieces.some(([c, b]) => b.kind !== 'tree' && Math.hypot(keyX(c) - tx, keyZ(c) - tz) > TOWN_REACH);
      const offMap = pieces.some(([c]) => keyX(c) < 1 || keyZ(c) < 1 || keyX(c) >= size - 1 || keyZ(c) >= size - 1);
      // The first town's pier on its near side: the boat of chapter 3 can lie there inside the skiff's band.
      const near = !first || pieces.some(([c, b]) => b.kind === 'dock' && keyY(c) === 0 && o.share(keyX(c), keyZ(c)) <= FIRST_BERTH_SHARE);
      if (houses < TOWN_HOUSES[0] || houses > TOWN_HOUSES[1] || docks < 2 || wide || offMap || !near) {
        o.unstamp(land);
        continue;
      }
      const levelled: [number, number][] = [];
      for (const [li, h] of grown.world.terrainEdits ?? []) {
        const x = (li % MAP_DEFAULT) + dx, z = Math.floor(li / MAP_DEFAULT) + dz;
        if (x >= 0 && z >= 0 && x < size && z < size) levelled.push([x + z * size, h]);
      }
      land.holds.push({ kind: 'survivor-town', x: Math.round(tx), z: Math.round(tz), mood: first ? 'friendly' : rand(seed, 'town-mood', i) < 0.6 ? 'friendly' : 'wary' });
      made = { i, land, seed: townSeed, character: grown.character, pieces, levelled, x: tx, z: tz };
      out.push(made);
    }
  }
  return out;
}

/**
 * Settles the reserved towns once the finds are placed: their levelled ground made land, each one's berth (open
 * water beside a dock's head), its name and goods, its banner's place; their pieces laid in the world.
 */
export function settleTowns(o: SettleInput, reserved: readonly Reserved[]): TownsOut {
  const { seed, size, height, material } = o;
  let seq = o.nextSeq;
  for (const r of reserved) for (const [c, h] of r.levelled) {
    height[c] = h;
    if (h === 0) material[c] = MAT.water;
  }
  const atSea = new Set<number>();
  for (const r of reserved) for (const [c, b] of r.pieces) if (b.kind === 'dock' && keyY(c) === 0) atSea.add(keyX(c) + keyZ(c) * size);
  const dl = distanceToLand(height, size);
  const edge = (x: number, z: number): number => Math.min(x, z, size - 1 - x, size - 1 - z);
  const open = (c: number): boolean => height[c] === 0 && dl[c]! >= TRADER_CLEAR && !atSea.has(c) && edge(c % size, Math.floor(c / size)) >= 6;
  // Where the boat of chapter 3 can sail (from the seaway's start, never leaving the skiff's band): the first
  // town's berth is chosen beside it.
  const start = o.seaway[0]!;
  const skiff = new Uint8Array(size * size);
  {
    const sea = (c: number): boolean => height[c] === 0 && !atSea.has(c) && edge(c % size, Math.floor(c / size)) >= 8 && o.share(c % size, Math.floor(c / size)) <= SKIFF_BAND - 0.02;
    const q = [start.x + start.z * size];
    skiff[q[0]!] = 1;
    for (let h = 0; h < q.length; h++) {
      const c = q[h]!;
      const x = c % size;
      for (const m of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, c - size, c + size, x > 0 ? c - size - 1 : -1, x < size - 1 ? c - size + 1 : -1, x > 0 ? c + size - 1 : -1, x < size - 1 ? c + size + 1 : -1]) {
        if (m < 0 || m >= size * size || skiff[m] || !sea(m)) continue;
        skiff[m] = 1;
        q.push(m);
      }
    }
  }
  const skiffNear = (x: number, z: number): boolean => {
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
      const xx = x + dx, zz = z + dz;
      if (Math.hypot(dx, dz) <= 4 && xx >= 0 && zz >= 0 && xx < size && zz < size && skiff[xx + zz * size]) return true;
    }
    return false;
  };
  const usedNames = new Set<string>();
  const towns: WorldTown[] = [];
  for (const r of reserved) {
    const { i } = r;
    const docks = r.pieces.filter(([c, b]) => b.kind === 'dock' && keyY(c) === 0).map(([c]) => c);
    // The berth: open water beside a dock, as far off the land as may be, inside its clearing, toward home.
    let berth = -1, bestScore = -Infinity;
    for (const d of docks) {
      const x = keyX(d), z = keyZ(d);
      for (let oz = -3; oz <= 3; oz++) for (let ox = -3; ox <= 3; ox++) {
        const c = x + ox + (z + oz) * size;
        if ((!ox && !oz) || !open(c)) continue;
        const beside = Math.abs(ox) + Math.abs(oz) === 1 ? 0 : 3 + Math.hypot(ox, oz);
        const far = r.i === 0 ? Math.max(0, o.share(x + ox, z + oz) - FIRST_BERTH_SHARE) * 400 + (skiffNear(x + ox, z + oz) ? 0 : 1000) : 0;
        const score = Math.min(4, dl[c]!) * 2 - beside - Math.hypot(x + ox - o.fire.x, z + oz - o.fire.z) * 0.05 - (Math.hypot(x + ox - r.x, z + oz - r.z) > TOWN_REACH ? 100 : 0) - far;
        if (score > bestScore) [bestScore, berth] = [score, c];
      }
    }
    if (berth < 0) {
      // No open water beside a dock: the open water nearest the pier.
      let bd = Infinity;
      for (const d of docks) for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
        const c = keyX(d) + dx + (keyZ(d) + dz) * size;
        const dd = Math.hypot(dx, dz);
        if (open(c) && dd < bd) [bd, berth] = [dd, c];
      }
    }
    // The banner: on the town's tallest roof near its middle (a house or a tower), seen from the sea.
    const root = docks.slice().sort((a, b) => Math.hypot(keyX(a) - r.x, keyZ(a) - r.z) - Math.hypot(keyX(b) - r.x, keyZ(b) - r.z) || a - b)[0]!;
    let roof: CellKey | null = null;
    for (const [c, b] of r.pieces) {
      if ((b.kind !== 'house' && b.kind !== 'tower') || Math.hypot(keyX(c) - r.x, keyZ(c) - r.z) > 7) continue;
      if (r.pieces.some(([o]) => o === key(keyX(c), keyY(c) + 1, keyZ(c)))) continue;
      if (roof === null || keyY(c) > keyY(roof) || (keyY(c) === keyY(roof) && Math.hypot(keyX(c) - r.x, keyZ(c) - r.z) < Math.hypot(keyX(roof) - r.x, keyZ(roof) - r.z))) roof = c;
    }
    for (const [c, b] of r.pieces) if (!o.blocks.has(c)) o.blocks.set(c, { ...b, seq: seq++ });
    for (const l of r.isles ?? []) {
      for (const [c, b] of l.blocks) if (!o.blocks.has(c)) o.blocks.set(c, { ...b, seq: seq++ });
      for (const [c, f] of l.floors) o.floors.set(c, f);
      for (const [e, k] of l.edges) o.edges.set(e, k);
    }
    for (const [c, f] of r.floors ?? []) o.floors.set(c, f);
    for (const [e, k] of r.edges ?? []) o.edges.set(e, k);
    let name = TOWN_NAMES[Math.floor(rand(seed, 'town-name', i) * TOWN_NAMES.length)]!;
    for (let n = 1; usedNames.has(name); n++) name = TOWN_NAMES[Math.floor(rand(seed, 'town-name', i, n) * TOWN_NAMES.length)]!;
    usedNames.add(name);
    const makesOf = MAKES[r.character];
    const makes = makesOf[Math.floor(rand(seed, 'town-makes', i) * makesOf.length)]!;
    const pool = (i === 0 ? FIRST_WANTS : GOODS).filter((g) => !makesOf.includes(g));
    const wants = pool[Math.floor(rand(seed, 'town-wants', i) * pool.length)] ?? 'fish';
    towns.push({
      id: `town-${i + 1}`,
      name,
      x: r.x,
      z: r.z,
      landmass: r.land.id,
      seed: r.seed,
      makes,
      wants,
      character: r.character,
      berth: berth >= 0 ? { x: berth % size, z: Math.floor(berth / size) } : { x: keyX(root), z: keyZ(root) },
      banner: r.banner ? { x: r.banner.x + 0.5, y: r.banner.y * CELL_H, z: r.banner.z + 0.5 } : roof !== null ? { x: keyX(roof) + 0.5, y: (keyY(roof) + 1) * CELL_H + 0.25, z: keyZ(roof) + 0.5 } : { x: keyX(root) + 0.5, y: CELL_H, z: keyZ(root) + 0.5 },
      cells: r.pieces.length,
      ...(r.laid ? { laid: r.laid, isles: r.laid.flatMap((at) => (nearPlace(at.kind).lit ?? []).map((l) => ({ ...laidPoint(at, l.x, l.z), r: l.r }))), ...lampOf(r.laid[0]!), ...moleOf(r.laid[0]!) } : {}),
    });
  }
  return { towns, nextSeq: seq };
}

/**
 * The way over open water a trader's cog sails (columns to the nearest land at least TRADER_CLEAR, docks kept off).
 * (Platform 33) `dl`: the distances, where they are kept (./finds.ts `landDistance`: a chart in play).
 */
export function traderSea(height: Uint8Array, size: number, atSea: ReadonlySet<number>, dl: Uint8Array = distanceToLand(height, size)): { dl: Uint8Array; open: (c: number) => boolean } {
  const edge = (x: number, z: number): number => Math.min(x, z, size - 1 - x, size - 1 - z);
  return { dl, open: (c) => height[c] === 0 && dl[c]! >= TRADER_CLEAR && !atSea.has(c) && edge(c % size, Math.floor(c / size)) >= 6 };
}

/** The way from one column of open water to another (columns), or null. */
export function traderWay(height: Uint8Array, size: number, atSea: ReadonlySet<number>, from: number, to: number, kept?: Uint8Array): number[] | null {
  const { dl, open } = traderSea(height, size, atSea, kept);
  const sails = (c: number): boolean => c === from || c === to || open(c);
  // (Platform 33) No way to a berth in a pool of its own is found out from the berth's side, not by searching the whole sea.
  const pool = new Set([to]);
  let shut = from !== to;
  // (A Set is walked in the order it is added to, what is added on the way too.)
  for (const c of pool) {
    if (c === from || pool.size > POOL) {
      shut = false;
      break;
    }
    const x = c % size, z = (c - x) / size;
    for (let zz = Math.max(0, z - 1); zz <= Math.min(size - 1, z + 1); zz++) for (let xx = Math.max(0, x - 1); xx <= Math.min(size - 1, x + 1); xx++) if (sails(xx + zz * size)) pool.add(xx + zz * size);
  }
  return shut ? null : seaPath(size, dl, sails, from, (c) => c === to);
}
/** Open water of more columns than this round a berth is the sea, or as good as. */
const POOL = 600;

/** (World 21) A composed town's lighthouse lamp in the world, where its recipe has one. */
function lampOf(at: LaidAt): { lamp?: { x: number; y: number; z: number } } {
  const l = nearPlace(at.kind).lamp;
  return l ? { lamp: { ...laidPoint(at, l.x, l.z), y: l.y } } : {};
}

/** (World 21) The column its recipe keeps for the harbour light. */
function moleOf(at: LaidAt): { mole?: { x: number; z: number } } {
  const m = nearPlace(at.kind).mole, p = m && laidPoint(at, m.x + 0.5, m.z + 0.5);
  return p ? { mole: { x: Math.floor(p.x), z: Math.floor(p.z) } } : {};
}

/** The town whose clearing holds a column, or null (a column of a survivor town is theirs, never the player's). */
export function townAt(towns: readonly Pick<WorldTown, 'x' | 'z'>[], x: number, z: number): number {
  for (let i = 0; i < towns.length; i++) if (Math.hypot(towns[i]!.x - x, towns[i]!.z - z) <= TOWN_REACH) return i;
  return -1;
}
