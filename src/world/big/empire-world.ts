// The world of "The lights went out" (design section 5; docs/lights/CONTRACTS.md, the world). Owner: Engine.
//
// One big map (EMPIRE_SIZE a side). The landing is near one corner: a small island with a cove, a
// stream running into it, woods, and the clearing where the fire is lit. The ruined capital with the
// Great Lighthouse is near the opposite corner. Between them, landmasses and islets, each in a BAND by
// how far it lies along the way from the landing to the capital (its "share": 0 at the landing, 1 at
// the capital), and each band holds what the design says it holds. Every landmass is an island from the
// island generator (generator 2, made on its own 48 map), drawn at its own size and stamped onto the sea.
//
// Pure and seeded. `plan` is plain data later stages read: the landing and its fire, every landmass with
// its band and what it holds (finds, towns and forts are placeholders here: a kind and a column), and
// the pairs of landmasses near enough to bridge.

import { key, MAP_DEFAULT, setMapSize, SIZE_X, type CellKey } from '@/core/grid';
import { hash, rand, randInt, randRange } from '@/core/rand';
import { MAT, type Block, type Terrain, type World } from '@/core/world';
import { generateTerrain } from '@/terrain/terrain';

/** The empire's map, columns a side. */
export const EMPIRE_SIZE = 256;

export type Band = 'landing' | 'wilds' | 'survivors' | 'red-sails' | 'iron-fleet' | 'grey-court' | 'capital';
/** Each band's share of the way across, from (inclusive) to (exclusive; the capital's to 1 and beyond). */
export const BANDS: readonly { band: Band; from: number; to: number }[] = [
  { band: 'landing', from: 0, to: 0.1 },
  { band: 'wilds', from: 0.1, to: 0.3 },
  { band: 'survivors', from: 0.3, to: 0.5 },
  { band: 'red-sails', from: 0.5, to: 0.65 },
  { band: 'iron-fleet', from: 0.65, to: 0.8 },
  { band: 'grey-court', from: 0.8, to: 0.95 },
  { band: 'capital', from: 0.95, to: Infinity },
];
export function bandOf(share: number): Band {
  return BANDS.find((b) => share < b.to)!.band;
}

export type HoldingKind = 'fire' | 'wreck' | 'ruins' | 'dead-beacon' | 'shoal' | 'woods' | 'river' | 'survivor-town' | 'fort' | 'capital' | 'great-lighthouse';
export interface Holding {
  kind: HoldingKind;
  x: number;
  z: number;
  /** A fort's or a town's nation, where it has one. */
  nation?: 'red-sails' | 'iron-fleet' | 'grey-court';
  /** A survivor town's mood. */
  mood?: 'friendly' | 'wary';
}

export interface PlanLand {
  id: number;
  band: Band;
  /** Its middle's share of the way from the landing to the capital. */
  share: number;
  /** The middle of its land (columns). */
  x: number;
  z: number;
  /** Its land's box: columns x0 ≤ x < x1, z0 ≤ z < z1. */
  box: [number, number, number, number];
  /** How many columns of land. */
  area: number;
  /** An islet (small, nobody on it). */
  islet: boolean;
  holds: Holding[];
}

export interface WorldPlan {
  size: number;
  /** The landing: the middle of its island, the fire's column, the cove's mouth, the stream's columns. */
  landing: { land: number; x: number; z: number; fire: { x: number; z: number }; cove: { x: number; z: number }; stream: number[] };
  /** The ruined capital's middle (the Great Lighthouse stands there). */
  capital: { land: number; x: number; z: number };
  lands: PlanLand[];
  /** Landmasses near enough to bridge: [a, b, columns of water between them at the narrowest]. */
  near: [number, number, number][];
}

export interface EmpireWorld {
  world: World;
  terrain: Terrain;
  plan: WorldPlan;
}

/** Runs fn on a map of `n` columns, then puts the map open before back. */
function onMap<T>(n: number, fn: () => T): T {
  const was = SIZE_X;
  setMapSize(n);
  try {
    return fn();
  } finally {
    setMapSize(was);
  }
}

interface Island {
  terrain: Terrain;
  bx0: number;
  bz0: number;
  bx1: number;
  bz1: number;
}
function islandFor(seed: number): Island {
  return onMap(MAP_DEFAULT, () => {
    const t = generateTerrain(seed, 2);
    let bx0 = 99, bz0 = 99, bx1 = -1, bz1 = -1;
    for (let z = 0; z < MAP_DEFAULT; z++) {
      for (let x = 0; x < MAP_DEFAULT; x++) {
        if (t.height[x + z * MAP_DEFAULT] === 0) continue;
        bx0 = Math.min(bx0, x);
        bz0 = Math.min(bz0, z);
        bx1 = Math.max(bx1, x);
        bz1 = Math.max(bz1, z);
      }
    }
    return { terrain: t, bx0, bz0, bx1, bz1 };
  });
}

/** Water kept between two landmasses' boxes (near enough to bridge), and from the map's edge. */
const GAP = 4;
const EDGE = 4;
/** Landmasses wanted in each band past the landing (the capital is one more), and islets in the wilds. */
const WANT: Partial<Record<Band, [number, number]>> = { wilds: [4, 5], survivors: [3, 4], 'red-sails': [2, 3], 'iron-fleet': [2, 3], 'grey-court': [2, 3] };
const ISLETS: [number, number] = [5, 8];
/** Water columns at most this far apart count as near enough to bridge. */
const BRIDGE = 12;

/**
 * The designed world for a seed. The map is opened at EMPIRE_SIZE while it is made and left open at
 * that size (the caller is about to play it).
 */
export function generateEmpireWorld(seed: number): EmpireWorld {
  const size = EMPIRE_SIZE;
  const height = new Uint8Array(size * size);
  const material = new Uint8Array(size * size);
  const owner = new Int32Array(size * size).fill(-1);
  const boxes: [number, number, number, number][] = [];
  const lands: PlanLand[] = [];
  // The landing near one corner, the capital near the opposite one.
  const L = { x: 22, z: 22 }, C = { x: size - 30, z: size - 30 };
  const D = Math.hypot(C.x - L.x, C.z - L.z);
  const shareOf = (x: number, z: number): number => Math.hypot(x - L.x, z - L.z) / D;

  /** Stamps an island at scale `scale` with its land's middle at (cx, cz), if its box keeps clear of the rest. */
  const stamp = (islandSeed: number, scale: number, cx: number, cz: number, islet: boolean): PlanLand | null => {
    const isl = islandFor(islandSeed);
    if (isl.bx1 < 0) return null;
    const w = Math.ceil((isl.bx1 - isl.bx0 + 1) * scale), d = Math.ceil((isl.bz1 - isl.bz0 + 1) * scale);
    const lx = Math.round(cx - w / 2), lz = Math.round(cz - d / 2);
    if (lx < EDGE || lz < EDGE || lx + w > size - EDGE || lz + d > size - EDGE) return null;
    if (boxes.some(([a, b, c, e]) => lx < c + GAP && lx + w + GAP > a && lz < e + GAP && lz + d + GAP > b)) return null;
    const id = lands.length;
    let area = 0, sx = 0, sz = 0;
    let bx0 = size, bz0 = size, bx1 = 0, bz1 = 0;
    for (let tz = lz; tz < lz + d; tz++) {
      for (let tx = lx; tx < lx + w; tx++) {
        const ix = isl.bx0 + Math.floor((tx - lx) / scale), iz = isl.bz0 + Math.floor((tz - lz) / scale);
        if (ix > isl.bx1 || iz > isl.bz1) continue;
        const h = isl.terrain.height[ix + iz * MAP_DEFAULT]!;
        if (h === 0) continue;
        const c = tx + tz * size;
        height[c] = h;
        material[c] = isl.terrain.material[ix + iz * MAP_DEFAULT]!;
        owner[c] = id;
        area++;
        sx += tx;
        sz += tz;
        bx0 = Math.min(bx0, tx);
        bz0 = Math.min(bz0, tz);
        bx1 = Math.max(bx1, tx + 1);
        bz1 = Math.max(bz1, tz + 1);
      }
    }
    if (area === 0) return null;
    boxes.push([lx, lz, lx + w, lz + d]);
    const mx = Math.round(sx / area), mz = Math.round(sz / area);
    const share = shareOf(mx, mz);
    const land: PlanLand = { id, band: bandOf(share), share, x: mx, z: mz, box: [bx0, bz0, bx1, bz1], area, islet, holds: [] };
    lands.push(land);
    return land;
  };

  const unstamp = (land: PlanLand): void => {
    for (let i = 0; i < owner.length; i++) {
      if (owner[i] !== land.id) continue;
      owner[i] = -1;
      height[i] = 0;
      material[i] = MAT.water;
    }
    lands.pop();
    boxes.pop();
  };
  // The landing: a small island, its middle at L.
  let landing: PlanLand | null = null;
  for (let k = 0; !landing && k < 40; k++) {
    landing = stamp(hash(seed, 'landing', k) | 0, randRange(0.5, 0.6, seed, 'landing-scale', k), L.x, L.z, false);
    // Room for a cove, a stream and woods round the fire.
    if (landing && landing.area < 260) {
      unstamp(landing);
      landing = null;
    }
  }
  // The capital, near the far corner.
  let capital: PlanLand | null = null;
  for (let k = 0; !capital && k < 40; k++) capital = stamp(hash(seed, 'capital', k) | 0, 0.95, C.x + randInt(-3, 3, seed, 'cx', k), C.z + randInt(-3, 3, seed, 'cz', k), false);
  // The bands between: positions at a share inside each band, at an angle into the map.
  const place = (band: Band, n: number, scale: [number, number], islet: boolean, tag: string): void => {
    const b = BANDS.find((x) => x.band === band)!;
    for (let i = 0, made = 0; made < n && i < n * 60; i++) {
      const s = randRange(b.from + 0.015, Math.min(b.to, 1) - 0.015, seed, tag, 's', i);
      const a = randRange(0.08, Math.PI / 2 - 0.08, seed, tag, 'a', i);
      const x = L.x + Math.cos(a) * s * D, z = L.z + Math.sin(a) * s * D;
      const land = stamp(hash(seed, tag, i) | 0, randRange(scale[0], scale[1], seed, tag, 'k', i), x, z, islet);
      if (!land) continue;
      // A drawn island's middle can fall a little outside the band it was aimed at: keep it only inside.
      if (land.band !== band) {
        unstamp(land);
        continue;
      }
      made++;
    }
  };
  for (const band of ['wilds', 'survivors', 'red-sails', 'iron-fleet', 'grey-court'] as const) {
    const [lo, hi] = WANT[band]!;
    place(band, randInt(lo, hi, seed, 'want', band), band === 'wilds' ? [0.45, 0.8] : [0.55, 0.9], false, band);
  }
  const islets = randInt(ISLETS[0], ISLETS[1], seed, 'islets');
  place('wilds', Math.ceil(islets / 2), [0.2, 0.3], true, 'islet');
  place('survivors', Math.floor(islets / 2), [0.2, 0.3], true, 'islet-far');

  // The landing's cove, stream, woods and fire.
  const lp = landing!;
  const landingPlan = shapeLanding(seed, lp, height, material, owner, size);
  const terrain: Terrain = { seed, height, material };

  // What each landmass holds (placeholders: a kind and a column).
  const landCols = (land: PlanLand): number[] => {
    const out: number[] = [];
    for (let z = land.box[1]; z < land.box[3]; z++) for (let x = land.box[0]; x < land.box[2]; x++) if (owner[x + z * size] === land.id && height[x + z * size]! > 0) out.push(x + z * size);
    return out;
  };
  const waterBeside = (land: PlanLand, k: number): { x: number; z: number } => {
    const shore = landCols(land).filter((c) => [c - 1, c + 1, c - size, c + size].some((n) => height[n] === 0));
    const c = shore[Math.floor(rand(seed, 'shore', land.id, k) * shore.length)] ?? land.x + land.z * size;
    const n = [c - 1, c + 1, c - size, c + size].find((m) => height[m] === 0) ?? c;
    return { x: n % size, z: Math.floor(n / size) };
  };
  const onLand = (land: PlanLand, k: number): { x: number; z: number } => {
    const cols = landCols(land);
    const c = cols[Math.floor(rand(seed, 'on', land.id, k) * cols.length)]!;
    return { x: c % size, z: Math.floor(c / size) };
  };
  const nationOf: Partial<Record<Band, Holding['nation']>> = { 'red-sails': 'red-sails', 'iron-fleet': 'iron-fleet', 'grey-court': 'grey-court' };
  let survivors = 0;
  for (const land of lands) {
    const h = land.holds;
    if (land === lp) {
      h.push({ kind: 'fire', ...landingPlan.fire }, { kind: 'woods', ...landingPlan.woods }, { kind: 'river', ...landingPlan.cove });
      continue;
    }
    if (land === capital) {
      h.push({ kind: 'capital', x: land.x, z: land.z }, { kind: 'great-lighthouse', x: land.x, z: land.z });
      continue;
    }
    if (land.islet) {
      h.push({ kind: rand(seed, 'islet', land.id) < 0.5 ? 'wreck' : 'shoal', ...waterBeside(land, 0) });
      continue;
    }
    switch (land.band) {
      case 'wilds':
        h.push({ kind: 'ruins', ...onLand(land, 0) }, { kind: 'dead-beacon', ...onLand(land, 1) }, { kind: 'wreck', ...waterBeside(land, 2) }, { kind: 'woods', ...onLand(land, 3) });
        if (rand(seed, 'shoal', land.id) < 0.5) h.push({ kind: 'shoal', ...waterBeside(land, 4) });
        break;
      case 'survivors':
        if (survivors++ < 3) h.push({ kind: 'survivor-town', ...onLand(land, 0), mood: rand(seed, 'mood', land.id) < 0.6 ? 'friendly' : 'wary' });
        h.push({ kind: 'ruins', ...onLand(land, 1) });
        break;
      case 'iron-fleet':
        h.push({ kind: 'survivor-town', ...onLand(land, 0), mood: 'wary', nation: 'iron-fleet' }, { kind: 'fort', ...onLand(land, 1), nation: 'iron-fleet' });
        break;
      default:
        h.push({ kind: 'fort', ...onLand(land, 0), nation: nationOf[land.band] });
    }
  }

  // Pairs near enough to bridge: the narrowest water between their land (searched within BRIDGE).
  const near: [number, number, number][] = [];
  for (let a = 0; a < lands.length; a++) {
    for (let b = a + 1; b < lands.length; b++) {
      const A = lands[a]!, B = lands[b]!;
      if (A.box[0] - BRIDGE > B.box[2] || B.box[0] - BRIDGE > A.box[2] || A.box[1] - BRIDGE > B.box[3] || B.box[1] - BRIDGE > A.box[3]) continue;
      let best = Infinity;
      const bCols = landCols(B);
      for (const c of landCols(A)) {
        const x = c % size, z = Math.floor(c / size);
        for (const d of bCols) {
          const g = Math.max(Math.abs((d % size) - x), Math.abs(Math.floor(d / size) - z)) - 1;
          if (g < best) best = g;
        }
      }
      if (best <= BRIDGE) near.push([a, b, best]);
    }
  }

  // The landing's woods are the only pieces at the start.
  const blocks = new Map<CellKey, Block>();
  let seq = 1;
  for (const c of landingPlan.trees) blocks.set(key(c % size, height[c]!, Math.floor(c / size)), { kind: 'tree', color: 0, rot: 0, seq: seq++ });
  const world: World = { version: 1, seed, terrainGen: 2, nextSeq: seq, blocks, floors: new Map(), edges: new Map() };
  setMapSize(size);
  return {
    world,
    terrain,
    plan: {
      size,
      landing: { land: lp.id, x: lp.x, z: lp.z, fire: landingPlan.fire, cove: landingPlan.cove, stream: landingPlan.stream },
      capital: { land: capital!.id, x: capital!.x, z: capital!.z },
      lands,
      near,
    },
  };
}

/**
 * The landing island's cove (water cut into its shore on the side facing the open map), the stream
 * running into it from the middle, the woods inland and the fire's clearing beside the cove.
 */
function shapeLanding(seed: number, land: PlanLand, height: Uint8Array, material: Uint8Array, owner: Int32Array, size: number): {
  fire: { x: number; z: number };
  cove: { x: number; z: number };
  woods: { x: number; z: number };
  stream: number[];
  trees: number[];
} {
  const own = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && owner[x + z * size] === land.id && height[x + z * size]! > 0;
  // The cove: on the shore facing the open map (toward the far corner), cut three columns square.
  let ox = land.x, oz = land.z, nearest = Infinity;
  let cove = { x: land.x, z: land.z }, far = -Infinity;
  for (let z = land.box[1]; z < land.box[3]; z++) {
    for (let x = land.box[0]; x < land.box[2]; x++) {
      if (!own(x, z)) continue;
      const d = Math.hypot(x - land.x, z - land.z);
      if (d < nearest) [nearest, ox, oz] = [d, x, z];
      const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => height[x + a! + (z + b!) * size] === 0);
      if (shore && x + z > far) [far, cove] = [x + z, { x, z }];
    }
  }
  const wet = (x: number, z: number): void => {
    if (x < 0 || z < 0 || x >= size || z >= size) return;
    height[x + z * size] = 0;
    material[x + z * size] = MAT.water;
  };
  // The stream: from the cove in toward the middle, over the land, up to seven columns.
  const len = Math.hypot(ox - cove.x, oz - cove.z) || 1;
  const run = (dx: number, dz: number): number[] => {
    const out: number[] = [];
    // (It may cross a river's water on the way in: it joins it.)
    for (let k = 2; k <= 9 && out.length < 7; k++) {
      const x = Math.round(cove.x + dx * k), z = Math.round(cove.z + dz * k);
      if (x < 0 || z < 0 || x >= size || z >= size || (owner[x + z * size] !== land.id && height[x + z * size] !== 0)) break;
      if (own(x, z) && !out.includes(x + z * size)) out.push(x + z * size);
    }
    return out;
  };
  // Toward the middle; if that is too short, whichever way inland is longest.
  let [dx, dz] = [(ox - cove.x) / len, (oz - cove.z) / len];
  let stream = run(dx, dz);
  for (const [wx, wz] of [[-1, 0], [0, -1], [-Math.SQRT1_2, -Math.SQRT1_2], [1, 0], [0, 1]] as const) {
    if (stream.length >= 3) break;
    const r = run(wx, wz);
    if (r.length > stream.length) [stream, dx, dz] = [r, wx, wz];
  }
  for (let z = cove.z - 1; z <= cove.z + 1; z++) for (let x = cove.x - 1; x <= cove.x + 1; x++) wet(x, z);
  for (const c of stream) wet(c % size, Math.floor(c / size));
  // Sand where land meets the new water at the lowest level.
  for (let z = land.box[1]; z < land.box[3]; z++) {
    for (let x = land.box[0]; x < land.box[2]; x++) {
      const c = x + z * size;
      if (!own(x, z) || height[c] !== 1) continue;
      if ([c - 1, c + 1, c - size, c + size].some((n) => height[n] === 0)) material[c] = MAT.sand;
    }
  }
  // The fire: the grass column nearest the cove that is not by the water.
  const grass = (x: number, z: number): boolean => own(x, z) && material[x + z * size] === MAT.grass && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => height[x + a! + (z + b!) * size]! > 0);
  let fire = { x: land.x, z: land.z }, best = Infinity;
  for (let z = land.box[1]; z < land.box[3]; z++) {
    for (let x = land.box[0]; x < land.box[2]; x++) {
      if (!grass(x, z)) continue;
      const d = Math.hypot(x - cove.x, z - cove.z);
      if (d < best && d >= 3) {
        best = d;
        fire = { x, z };
      }
    }
  }
  // The woods: a clump on grass well away from the fire, on the far side of the middle.
  const woods = { x: Math.round(ox + dx * 4), z: Math.round(oz + dz * 4) };
  const trees: number[] = [];
  const want = randInt(14, 20, seed, 'woods');
  for (let i = 0; i < 400 && trees.length < want; i++) {
    const x = woods.x + randInt(-5, 5, seed, 'tx', i), z = woods.z + randInt(-5, 5, seed, 'tz', i);
    const c = x + z * size;
    if (!grass(x, z) || Math.hypot(x - fire.x, z - fire.z) < 4 || trees.includes(c) || stream.includes(c)) continue;
    trees.push(c);
  }
  // Too little grass there: anywhere on the island's grass away from the fire.
  for (let i = 0; i < 2000 && trees.length < 12; i++) {
    const x = land.box[0] + randInt(0, land.box[2] - land.box[0] - 1, seed, 'ux', i), z = land.box[1] + randInt(0, land.box[3] - land.box[1] - 1, seed, 'uz', i);
    const c = x + z * size;
    if (grass(x, z) && Math.hypot(x - fire.x, z - fire.z) >= 4 && !trees.includes(c)) trees.push(c);
  }
  return { fire, cove, woods, stream, trees };
}
