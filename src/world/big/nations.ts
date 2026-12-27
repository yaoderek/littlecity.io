// The Red Sails' part of the world (design 5, 11.2; docs/lights/CONTRACTS.md, Stage 5a). Owner: Nations.
//
// The first of the three nations holds a broken coast in its band of the map (50 to 65% of the way across):
// the generator's own landmasses of that band, rocky islets added round the one they hold, and on it
//
//   the fort      on a headland: a levelled yard ringed by a timber palisade (a ring of FORT_RADIUS round the
//                 fort's middle) with a gate toward a landing beach, a timber watchtower beside the gate, a
//                 longhouse and huts, and at its heart the old empire's great beacon, which they keep dark
//   the landing   a beach of sand at the water's edge with open water off it, and a walking way from it up to
//                 the gate (each step at most one terrace)
//   the harbour   below the fort: one or two timber piers with their longships'
//                 berths alongside, moorings further out, places on the shore where a ship is hauled out for
//                 repair, huts and drying racks; its mouth on open water from which a cog's way runs home
//   outposts      two or three small islets near by, each with a watchfire
//
// Placed after everything else of the world (the landing, the towns, the wilds' finds), so nothing made before it
// moves: an empire saved before this stage opens on the same home, towns and finds. Nothing here is a block of the
// world: everything of theirs is drawn by their own life (src/life/lights/nations, art src/parts/lights/nations.ts),
// in their own hand (the game's houses are the survivors' cottages, its docks call merchant ships, its towers wear
// blue roofs: none of them theirs). The world gives the places: here the ground is levelled and the islets stamped.
// The fort becomes the player's only when it is taken (the rules' great light, `fort:red-sails`).
//
// Points: fields documented "columns" are column indices; "points" are world units on the ground plane (a
// column's middle is its index + 0.5). Pure and seeded.

import { CELL_H, type CellKey } from '@/core/grid';
import { hash, rand, randRange } from '@/core/rand';
import { MAT, type Block } from '@/core/world';
import { distanceToLand, distanceToWater } from './finds';
import { traderWay, TOWN_REACH, type DrawnLand, type TownLand } from './towns';

/** The palisade's ring: world units from the fort's middle point. */
export const FORT_RADIUS = 5;
/** The levelled yard reaches a little past the ring. */
const YARD = FORT_RADIUS + 0.75;
/** Their waters reach this far past their land (columns): the rules' notice is measured from their edge. */
export const WATERS_PAST = 8;
/** The rules' notice: the player's light or an explored swath within this many columns of their waters. */
export const NOTICE_REACH = 40;
/** The fort's middle lies in this share of the way across (the Red Sails' band, a little in from its edges). */
export const FORT_SHARE: readonly [number, number] = [0.51, 0.64];
/** At least this far (columns) from a survivor town's middle. */
const FROM_TOWNS = TOWN_REACH + 22;
/** A pier's length (dock blocks out from the shore). */
const PIER = 4;
/** Their longships lie at most this many in harbour (the rules' full strength is five). */
export const HARBOUR_SHIPS = 6;

export type NationId = 'red-sails';


export interface WorldNation {
  id: NationId;
  /** The fort's middle (columns): its beacon stands here; `setNations` is given this. */
  x: number;
  z: number;
  /** The landmass the fort stands on. */
  landmass: number;
  /** The yard's terrace (terrain height): the palisade, the beacon and the garrison stand on it. */
  level: number;
  /** The palisade's ring (world units round the middle point x + 0.5, z + 0.5). */
  radius: number;
  /** The gate (a point on the ring), and the way out of it (a unit vector). */
  gate: { x: number; z: number; dx: number; dz: number };
  /** The landing beach (columns, sand at the water's edge), and the open water off it where boats come in (columns). */
  beach: { x: number; z: number };
  landing: { x: number; z: number };
  /** The walking way from the beach up to just outside the gate (columns, each a step from the last, at most one terrace). */
  way: { x: number; z: number }[];
  /** The timber watchtower (a point), beside the gate inside the ring, its ladder toward `yaw` (as a ship's yaw). */
  tower: { x: number; z: number; yaw: number };
  /** The longhouse (a point: its middle), long across the yard at the back, its door toward the gate (`yaw`). */
  longhouse: { x: number; z: number; yaw: number };
  /** The great beacon (world units: its foot). */
  beacon: { x: number; y: number; z: number };
  /** The piers: each one's first column out from the shore, the way out (unit, along x or z) and how many columns long. */
  piers: { x: number; z: number; dx: number; dz: number; n: number }[];
  /**
   * Where their longships lie, the best first (points; yaw as the raid's vessels: 0 faces +z, the bow along
   * (sin yaw, cos yaw)): alongside a pier (`pier`), else at a mooring. At least five.
   */
  berths: { x: number; z: number; yaw: number; pier: boolean }[];
  /** Where a ship is hauled out on the shore for repair (points; bow up the beach). */
  hauls: { x: number; z: number; yaw: number }[];
  /** Open water off the harbour (columns): their ships come out here, and a cog's way runs from it to the home cove. */
  mouth: { x: number; z: number };
  /** The outposts: each islet's landmass and its watchfire (columns). */
  outposts: { landmass: number; x: number; z: number }[];
  /** Huts (points: two in the yard, one or two by the harbour, doors toward `yaw`) and drying racks (points). */
  huts: { x: number; z: number; yaw: number }[];
  racks: { x: number; z: number; yaw: number }[];
  /** Their waters: a disc round all their land (columns). */
  waters: { x: number; z: number; r: number };
  /** Where the garrison stands: on the palisade's walk, then in the yard (points). */
  walls: { x: number; z: number }[];
  yard: { x: number; z: number }[];
}

/** What the generator gives. */
export interface NationsInput {
  seed: number;
  size: number;
  height: Uint8Array;
  material: Uint8Array;
  owner: Int32Array;
  lands: readonly TownLand[];
  share(x: number, z: number): number;
  /** An island of generator 2 drawn about `across` columns over, in one piece; null if not. */
  draw(islandSeed: number, across: number): DrawnLand | null;
  /** Stamps it with its land's middle near (cx, cz), keeping the margin from the edges and the gap from other land. */
  stamp(dr: DrawnLand, cx: number, cz: number, islet: boolean): TownLand | null;
  /** The towns' middles, the finds' columns, and the seaway's start (open water off the home cove). */
  towns: readonly { x: number; z: number; landmass: number }[];
  finds: readonly { x: number; z: number }[];
  home: { x: number; z: number };
  seawayStart: { x: number; z: number };
  blocks: Map<CellKey, Block>;
  nextSeq: number;
  /** From landing 15: where the first look finds no place, a second, wider one. */
  longer?: boolean;
}

/** Fort, landing and harbour on one landmass, before anything is laid. */
interface Site {
  land: TownLand;
  fx: number;
  fz: number;
  level: number;
  score: number;
}

const DIR4: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Settles the Red Sails (see the header) on the generator's world, in place: the yard levelled, the outposts'
 * islets stamped, the pieces laid; the chosen landmass holds the `fort`, the band's other landmasses none. Never
 * throws: on a seed where no landmass of the band suits, an island of its own is stamped in the band.
 */
export function settleNations(o: NationsInput): { nations: WorldNation[]; nextSeq: number } {
  const { size, height } = o;
  const at = (x: number, z: number): number => x + z * size;
  const inMap = (x: number, z: number): boolean => x >= 1 && z >= 1 && x < size - 1 && z < size - 1;
  // The band's landmasses lose the generator's placeholder fort; the one the Red Sails hold gets the real one.
  for (const l of o.lands) if (l.band === 'red-sails') l.holds = l.holds.filter((h) => h.kind !== 'fort');
  const byTown = new Set(o.towns.map((t) => t.landmass));
  const farFromTowns = (x: number, z: number): boolean => o.towns.every((t) => Math.hypot(t.x - x, t.z - z) >= FROM_TOWNS);
  const farFromFinds = (x: number, z: number): boolean => o.finds.every((f) => Math.hypot(f.x - x, f.z - z) >= FORT_RADIUS + 12);

  const dw = distanceToWater(height, size, 20);
  const sites = (lands: readonly TownLand[], steep = 2): Site[] => {
    const out: Site[] = [];
    for (const land of lands) {
      const [x0, z0, x1, z1] = land.box;
      for (let fz = z0; fz < z1; fz++) for (let fx = x0; fx < x1; fx++) {
        const c = at(fx, fz);
        if (o.owner[c] !== land.id || height[c] === 0) continue;
        // Not at the very edge of the land; the yard may be built out over a little water (a third at most).
        if (dw[c]! < 2) continue;
        const s = o.share(fx, fz);
        if (s < FORT_SHARE[0] || s > FORT_SHARE[1]) continue;
        if (!farFromTowns(fx, fz) || !farFromFinds(fx, fz)) continue;
        if (!inMap(fx - 14, fz - 14) || !inMap(fx + 14, fz + 14)) continue;
        const hs: number[] = [];
        let ok = true, wetIn = 0, n = 0;
        for (let dz = -6; dz <= 6 && ok; dz++) for (let dx = -6; dx <= 6 && ok; dx++) {
          if (Math.hypot(dx, dz) > YARD) continue;
          const m = at(fx + dx, fz + dz);
          n++;
          if (height[m] === 0 && o.owner[m] === -1) wetIn++;
          else if (o.owner[m] !== land.id) ok = false;
          else hs.push(height[m]!);
        }
        if (!ok || wetIn > n * 0.34) continue;
        hs.sort((a, b) => a - b);
        const rise = hs[hs.length - 1]! - hs[0]!;
        if (rise > steep) continue;
        // A headland: water on many sides of it a little way out.
        let wet = 0, all = 0;
        for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) {
          const r = Math.hypot(dx, dz);
          if (r < FORT_RADIUS + 2 || r > FORT_RADIUS + 7) continue;
          all++;
          if (height[at(fx + dx, fz + dz)] === 0) wet++;
        }
        const head = wet / all;
        if (head < 0.3) continue;
        const level = Math.max(1, Math.min(3, hs[Math.floor(hs.length / 2)]!));
        out.push({ land, fx, fz, level, score: head * 2 - Math.abs(s - 0.57) * 4 - (level - 1) * 0.15 - Math.max(0, rise - 2) * 0.5 + rand(o.seed, 'fort-site', fx, fz) * 0.05 });
      }
    }
    return out.sort((a, b) => b.score - a.score);
  };

  const band = o.lands.filter((l) => l.band === 'red-sails' && !l.islet && !byTown.has(l.id));
  let made: WorldNation | null = null;
  /**
   * (Landing 15) None yet, on about one start in four: the composed towns take the sea their own island was guessed for,
   * and the band's lands are hills. Looked for again: a yard cut into a slope, the gentlest first; then their own island
   * where the band's water is widest.
   */
  const lookAgain = (): WorldNation | null => {
    const on = (l: readonly TownLand[], steep: number): WorldNation | null => {
      for (const s of sites(l, steep).slice(0, 60)) {
        const f = tryFort(o, s);
        if (f) return f;
      }
      return null;
    };
    const cut = on(band, 3);
    if (cut) return cut;
    const open = distanceToLand(height, size, 40), spots: { x: number; z: number; d: number }[] = [];
    for (let z = 20; z < size - 20; z += 2) for (let x = 20; x < size - 20; x += 2) {
      const s = o.share(x, z), d = open[at(x, z)]!;
      if (d >= 14 && s >= FORT_SHARE[0] && s <= FORT_SHARE[1] && farFromTowns(x, z)) spots.push({ x, z, d });
    }
    spots.sort((a, b) => b.d - a.d || a.z - b.z || a.x - b.x);
    // (An island that proves to have no room for the harbour stays as an island; two more at the most are tried.)
    for (let k = 0, laid = 0; k < 12 && laid < 3; k++) {
      const dr = o.draw(hash(o.seed, 'rs-again', k) | 0, 30 - (k % 4) * 3);
      if (!dr) continue;
      let land: TownLand | null = null;
      for (let i = 0; !land && i < Math.min(60, spots.length); i++) land = o.stamp(dr, spots[i]!.x, spots[i]!.z, false);
      if (!land) continue;
      laid++;
      dw.set(distanceToWater(height, size, 20));
      const f = on([land], 4);
      if (f) return f;
    }
    return on(band, 4);
  };
  for (const s of sites(band).slice(0, 40)) {
    made = tryFort(o, s);
    if (made) break;
  }
  // No landmass of the band suits: an island of their own, stamped in the band.
  for (let k = 0; !made && k < 40; k++) {
    const s = randRange(FORT_SHARE[0] + 0.02, FORT_SHARE[1] - 0.03, o.seed, 'rs-own-s', k);
    const a = randRange(-0.3, Math.PI / 2 + 0.3, o.seed, 'rs-own-a', k);
    // The share grows with the distance from home: find the radius for this share by stepping out.
    let r = 40;
    while (r < size && o.share(o.home.x + Math.cos(a) * r, o.home.z + Math.sin(a) * r) < s) r += 2;
    const cx = o.home.x + Math.cos(a) * r, cz = o.home.z + Math.sin(a) * r;
    if (!inMap(cx - 20, cz - 20) || !inMap(cx + 20, cz + 20) || !farFromTowns(cx, cz)) continue;
    const dr = o.draw(hash(o.seed, 'rs-own', k) | 0, randRange(26, 32, o.seed, 'rs-own-across', k));
    if (!dr) continue;
    const land = o.stamp(dr, cx, cz, false);
    if (!land) continue;
    const dw2 = distanceToWater(height, size, 20);
    dw.set(dw2);
    for (const site of sites([land]).slice(0, 20)) {
      made = tryFort(o, site);
      if (made) break;
    }
  }
  if (!made && o.longer) made = lookAgain();
  if (!made) return { nations: [], nextSeq: o.nextSeq };
  const nation = made;
  const land = o.lands[nation.landmass]!;
  land.holds.push({ kind: 'fort', x: nation.x, z: nation.z, nation: 'red-sails' } as TownLand['holds'][number]);

  // ── the outposts: islets near the fort's land, each with a watchfire ──
  const outposts: WorldNation['outposts'] = [];
  const mid = { x: land.x, z: land.z };
  const R = Math.sqrt(land.area / Math.PI);
  const fortPt = { x: nation.x + 0.5, z: nation.z + 0.5 };
  // A few islet shapes drawn once (drawing an island is the dear part), each tried at the places that are free.
  const shapes: DrawnLand[] = [];
  for (let k = 0; shapes.length < 4 && k < 8; k++) {
    const dr = o.draw(hash(o.seed, 'outpost', k) | 0, randRange(7, 10, o.seed, 'outpost-across', k));
    if (dr) shapes.push(dr);
  }
  for (let k = 0; outposts.length < 3 && shapes.length && k < 160; k++) {
    const a = randRange(0, Math.PI * 2, o.seed, 'outpost-a', k);
    const r = R + randRange(7, 16, o.seed, 'outpost-r', k);
    const cx = mid.x + Math.cos(a) * r, cz = mid.z + Math.sin(a) * r;
    if (!inMap(cx - 8, cz - 8) || !inMap(cx + 8, cz + 8)) continue;
    if (!farFromTowns(cx, cz) || outposts.some((p) => Math.hypot(p.x - cx, p.z - cz) < 12) || Math.hypot(cx - fortPt.x, cz - fortPt.z) < FORT_RADIUS + 9) continue;
    // Never across the harbour's mouth or the landing.
    if (Math.hypot(cx - nation.mouth.x, cz - nation.mouth.z) < 9 || Math.hypot(cx - nation.landing.x, cz - nation.landing.z) < 9) continue;
    if (nation.berths.some((b) => Math.hypot(b.x - cx, b.z - cz) < 13) || nation.hauls.some((b) => Math.hypot(b.x - cx, b.z - cz) < 10)) continue;
    // Open sea round the aim (an islet keeps the gap from other land).
    let blocked = false;
    for (let dz = -8; dz <= 8 && !blocked; dz += 2) for (let dx = -8; dx <= 8 && !blocked; dx += 2) if (height[at(Math.round(cx + dx), Math.round(cz + dz))]! > 0) blocked = true;
    if (blocked) continue;
    const dr = shapes[k % shapes.length]!;
    const islet = o.stamp(dr, cx, cz, true);
    if (!islet) continue;
    // The watchfire on its highest, most inland column.
    let best = -1, bs = -Infinity;
    const [x0, z0, x1, z1] = islet.box;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const c = at(x, z);
      if (o.owner[c] !== islet.id || height[c] === 0) continue;
      let inland = 0;
      for (const [dx, dz] of DIR4) if (height[at(x + dx, z + dz)]! > 0) inland++;
      const sc = height[c]! * 2 + inland - Math.hypot(x - islet.x, z - islet.z) * 0.3;
      if (sc > bs) [bs, best] = [sc, c];
    }
    if (best < 0) continue;
    outposts.push({ landmass: islet.id, x: best % size, z: Math.floor(best / size) });
  }
  // Too few islets found room: a second headland of their land itself keeps a watchfire.
  if (outposts.length < 2) {
    const [x0, z0, x1, z1] = land.box;
    const cands: number[] = [];
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      const c = at(x, z);
      if (o.owner[c] !== land.id || height[c] === 0 || Math.hypot(x + 0.5 - fortPt.x, z + 0.5 - fortPt.z) < 11) continue;
      if (nation.way.some((p) => Math.hypot(p.x - x, p.z - z) < 3) || nation.huts.some((p) => Math.hypot(p.x - x - 0.5, p.z - z - 0.5) < 3)) continue;
      if ([...DIR4].some(([dx, dz]) => height[at(x + dx, z + dz)] === 0)) cands.push(c);
    }
    cands.sort((a, b) => Math.hypot((b % size) - nation.x, Math.floor(b / size) - nation.z) - Math.hypot((a % size) - nation.x, Math.floor(a / size) - nation.z) || a - b);
    for (const c of cands) {
      if (outposts.length >= 2) break;
      const x = c % size, z = Math.floor(c / size);
      if (outposts.some((p) => Math.hypot(p.x - x, p.z - z) < 10)) continue;
      outposts.push({ landmass: land.id, x, z });
    }
  }
  nation.outposts = outposts;

  // Their waters: round the fort's land and the outposts.
  let wr = 0;
  const [bx0, bz0, bx1, bz1] = land.box;
  for (let z = bz0; z < bz1; z++) for (let x = bx0; x < bx1; x++) if (o.owner[at(x, z)] === land.id && height[at(x, z)]! > 0) wr = Math.max(wr, Math.hypot(x - nation.x, z - nation.z));
  for (const p of [...outposts, ...nation.berths, nation.mouth]) wr = Math.max(wr, Math.hypot(p.x - nation.x, p.z - nation.z));
  nation.waters = { x: nation.x, z: nation.z, r: Math.ceil(wr + WATERS_PAST) };

  return { nations: [nation], nextSeq: o.nextSeq };
}

/** The fort at a site, its landing and its harbour; null if they do not fit. Levels the yard only on success. */
function tryFort(o: NationsInput, s: Site): WorldNation | null {
  const { size, height, material } = o;
  const at = (x: number, z: number): number => x + z * size;
  const H = (x: number, z: number): number => height[at(x, z)]!;
  const { fx, fz, level, land } = s;
  const cx = fx + 0.5, cz = fz + 0.5;
  const inYard = (x: number, z: number): boolean => Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= YARD;
  /** The height a column will have once the yard is levelled. */
  const HL = (x: number, z: number): number => (inYard(x, z) ? level : H(x, z));
  const dl = distanceToLand(height, size, 12);
  const water = (x: number, z: number): boolean => H(x, z) === 0 && o.owner[at(x, z)] === -1 && !inYard(x, z);

  // ── the landing beach: sand at the water's edge, open water off it, walked to from the gate ──
  // Walking out from just outside the ring, every step at most one terrace, never into the yard.
  const ring = FORT_RADIUS + 1.2;
  let bestBeach: { x: number; z: number; wx: number; wz: number; way: number[]; gx: number; gz: number } | null = null;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const gx = Math.floor(cx + Math.cos(a) * ring), gz = Math.floor(cz + Math.sin(a) * ring);
    if (inYard(gx, gz) || H(gx, gz) === 0 || o.owner[at(gx, gz)] !== land.id || Math.abs(H(gx, gz) - level) > 1) continue;
    // Breadth first over land outside the yard.
    const prev = new Map<number, number>();
    const start = at(gx, gz);
    prev.set(start, -1);
    const q = [start];
    let found = -1, wet = -1;
    for (let h = 0; h < q.length && found < 0; h++) {
      const c = q[h]!;
      const x = c % size, z = (c - x) / size;
      // A beach: terrace 1, open water beside it (boats come in), far enough from the ring.
      if (H(x, z) === 1 && Math.hypot(x + 0.5 - cx, z + 0.5 - cz) >= FORT_RADIUS + 2.5) {
        for (const [dx, dz] of DIR4) {
          const wx = x + dx, wz = z + dz;
          if (water(wx, wz) && dl[at(wx + dx, wz + dz)]! >= 2 && water(wx + dx, wz + dz)) {
            found = c;
            wet = at(wx, wz);
            break;
          }
        }
      }
      if (found >= 0 || q.length > 400) break;
      for (const [dx, dz] of DIR4) {
        const xx = x + dx, zz = z + dz, m = at(xx, zz);
        if (prev.has(m) || H(xx, zz) === 0 || inYard(xx, zz) || Math.abs(HL(xx, zz) - HL(x, z)) > 1) continue;
        if (Math.hypot(xx + 0.5 - cx, zz + 0.5 - cz) > FORT_RADIUS + 13) continue;
        prev.set(m, c);
        q.push(m);
      }
    }
    if (found < 0) continue;
    const way: number[] = [];
    for (let c = found; c >= 0; c = prev.get(c)!) way.push(c);
    if (!bestBeach || way.length < bestBeach.way.length) bestBeach = { x: found % size, z: Math.floor(found / size), wx: wet % size, wz: Math.floor(wet / size), way, gx, gz };
  }
  if (!bestBeach) return null;
  const beach = bestBeach;
  // The gate: on the ring, toward the first step of the way out.
  const ga = Math.atan2(beach.gz + 0.5 - cz, beach.gx + 0.5 - cx);
  const gate = { x: cx + Math.cos(ga) * FORT_RADIUS, z: cz + Math.sin(ga) * FORT_RADIUS, dx: Math.cos(ga), dz: Math.sin(ga) };

  // ── the harbour: piers out from the shore below the fort, their berths alongside ──
  const taken = new Set<number>(beach.way);
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) taken.add(at(beach.wx + dx, beach.wz + dz));
  interface Harbour { piers: WorldNation['piers']; berths: WorldNation['berths']; score: number; land: { x: number; z: number } }
  let harbour: Harbour | null = null;
  const stripClear = (px: number, pz: number, dx: number, dz: number, from: number, to: number, long: number): boolean => {
    const ax = -dz, az = dx;
    for (let i = 1; i <= long; i++) for (let k = from; k <= to; k++) {
      const x = px + dx * i + ax * k, z = pz + dz * i + az * k;
      if (!water(x, z) || taken.has(at(x, z))) return false;
    }
    return true;
  };
  for (let pz = fz - FORT_RADIUS - 10; pz <= fz + FORT_RADIUS + 10; pz++) for (let px = fx - FORT_RADIUS - 10; px <= fx + FORT_RADIUS + 10; px++) {
    if (H(px, pz) === 0 || inYard(px, pz) || o.owner[at(px, pz)] !== land.id) continue;
    const d = Math.hypot(px + 0.5 - cx, pz + 0.5 - cz);
    if (d < FORT_RADIUS + 1.5 || d > FORT_RADIUS + 9) continue;
    if (Math.hypot(px - beach.x, pz - beach.z) < 5) continue;
    for (const [dx, dz] of DIR4) {
      if (!stripClear(px, pz, dx, dz, -2, 2, PIER + 3)) continue;
      const ax = -dz, az = dx;
      // A second pier four columns along the shore, if its land end is land and the water between is open.
      let two = 0;
      for (const side of [1, -1]) {
        const qx = px + ax * 4 * side, qz = pz + az * 4 * side;
        if (H(qx, qz) > 0 && !inYard(qx, qz) && stripClear(qx, qz, dx, dz, side > 0 ? 0 : -2, side > 0 ? 2 : 0, PIER + 3) && stripClear(px, pz, dx, dz, side > 0 ? 0 : -4, side > 0 ? 4 : 0, PIER + 3)) {
          two = side;
          break;
        }
      }
      const piers: WorldNation['piers'] = [{ x: px + dx, z: pz + dz, dx, dz, n: PIER }];
      if (two) piers.push({ x: px + ax * 4 * two + dx, z: pz + az * 4 * two + dz, dx, dz, n: PIER });
      // Bow out to sea, alongside: centred 3.4 out from the shore column's middle, 1.55 off the pier's line.
      const yaw = Math.atan2(dx, dz);
      const along = 3.6;
      const berths: WorldNation['berths'] = [];
      const off = two ? [-1.55 * two, 2 * two, 5.55 * two] : [-1.55, 1.55];
      for (const k of off) berths.push({ x: px + 0.5 + dx * along + ax * k, z: pz + 0.5 + dz * along + az * k, yaw, pier: true });
      const score = berths.length * 2 - d * 0.2 - Math.abs(H(px, pz) - 1) + rand(o.seed, 'harbour', px, pz, dx, dz) * 0.1;
      if (!harbour || score > harbour.score) harbour = { piers, berths, score, land: { x: px, z: pz } };
    }
  }
  if (!harbour) return null;
  const hb = harbour;
  const p0 = hb.piers[0]!;
  const out = { x: p0.dx, z: p0.dz };
  // Moorings further out, off the piers' ends: open water with room for a longship round it.
  const end = { x: p0.x + p0.dx * (PIER + 2) + 0.5, z: p0.z + p0.dz * (PIER + 2) + 0.5 };
  const moorings: WorldNation['berths'] = [];
  for (let r = 3; r <= 14 && hb.berths.length + moorings.length < HARBOUR_SHIPS; r++) {
    for (let k = -r; k <= r && hb.berths.length + moorings.length < HARBOUR_SHIPS; k += 2) {
      const x = end.x + out.x * r - out.z * k, z = end.z + out.z * r + out.x * k;
      const cxm = Math.floor(x), czm = Math.floor(z);
      if (cxm < 2 || czm < 2 || cxm >= size - 2 || czm >= size - 2 || !water(cxm, czm) || dl[at(cxm, czm)]! < 3) continue;
      if ([...hb.berths, ...moorings].some((b) => Math.hypot(b.x - x, b.z - z) < 5)) continue;
      if (Math.hypot(x - beach.wx, z - beach.wz) < 5) continue;
      // Riding to her anchor, bow toward the harbour, a little askew: open water the length of her and round her.
      const yaw = Math.atan2(-out.x, -out.z) + randRange(-0.5, 0.5, o.seed, 'moor', moorings.length);
      let clear = true;
      for (let t = -3.2; t <= 3.2 && clear; t += 0.4) for (const side of [-1, 0, 1]) {
        const hx = Math.floor(x + Math.sin(yaw) * t + Math.cos(yaw) * side), hz = Math.floor(z + Math.cos(yaw) * t - Math.sin(yaw) * side);
        if (!water(hx, hz)) clear = false;
      }
      if (!clear) continue;
      moorings.push({ x, z, yaw, pier: false });
    }
  }
  const berths = [...hb.berths, ...moorings];
  if (berths.length < 5) return null;
  // The mouth: open water well clear of the land, out past the moorings.
  let mouth: { x: number; z: number } | null = null;
  for (let r = 6; r <= 30 && !mouth; r++) {
    for (let k = 0; k <= r && !mouth; k++) for (const sgn of [1, -1]) {
      const x = Math.floor(end.x + out.x * r - out.z * k * sgn), z = Math.floor(end.z + out.z * r + out.x * k * sgn);
      if (x < 8 || z < 8 || x >= size - 8 || z >= size - 8) continue;
      if (water(x, z) && dl[at(x, z)]! >= 4 && moorings.every((m) => Math.hypot(m.x - x, m.z - z) > 3)) {
        mouth = { x, z };
        break;
      }
    }
  }
  if (!mouth) return null;
  // A cog's way home from the mouth, and from the landing's water to the mouth.
  const atSea = new Set<number>();
  for (const p of hb.piers) for (let i = 0; i < p.n; i++) atSea.add(at(p.x + p.dx * i, p.z + p.dz * i));
  if (!traderWay(height, size, atSea, at(mouth.x, mouth.z), at(o.seawayStart.x, o.seawayStart.z))) return null;
  if (!coastWay(o, at(beach.wx, beach.wz), at(mouth.x, mouth.z), atSea)) return null;

  // ── it fits: level the yard, lay out the huts and the tower ──
  for (let z = fz - 7; z <= fz + 7; z++) for (let x = fx - 7; x <= fx + 7; x++) {
    if (!inYard(x, z)) continue;
    height[at(x, z)] = level;
    material[at(x, z)] = MAT.grass;
    o.owner[at(x, z)] = land.id;
  }
  // The beach and the shore beside it: sand.
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (H(beach.x + dx, beach.z + dz) === 1) material[at(beach.x + dx, beach.z + dz)] = MAT.sand;
  // Along the gate's line (u, outward) and across it (v), inside the yard.
  const ux = gate.dx, uz = gate.dz, vx = -uz, vz = ux;
  const pt = (along: number, across: number): { x: number; z: number } => ({ x: cx + ux * along + vx * across, z: cz + uz * along + vz * across });
  const toward = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(to.x - from.x, to.z - from.z);
  // The watchtower inside the ring beside the gate (its legs clear of the fighting walk), its ladder toward the
  // yard's middle.
  const tp = pt(FORT_RADIUS - 2.0, 2.1);
  const tower = { ...tp, yaw: toward(tp, { x: cx, z: cz }) };
  // The longhouse at the back, long across the yard, its door toward the gate; two huts at the sides, doors inward.
  const longhouse = { ...pt(-2.9, 0), yaw: Math.atan2(ux, uz) };
  const inside: WorldNation['huts'] = [1, -1].map((s2) => {
    const h = pt(-0.3, s2 * 3.0);
    return { ...h, yaw: toward(h, { x: cx, z: cz }) };
  });
  // By the harbour: a hut or two at the piers' land ends, on land outside the yard.
  const shoreHuts: { x: number; z: number }[] = [];
  const pl = hb.land;
  for (const [dx, dz] of [[-p0.dx, -p0.dz], [-p0.dz, p0.dx], [p0.dz, -p0.dx], [-p0.dx - p0.dz, -p0.dz + p0.dx], [-p0.dx + p0.dz, -p0.dz - p0.dx]] as const) {
    if (shoreHuts.length >= 2) break;
    const x = pl.x + dx * 2, z = pl.z + dz * 2;
    if (H(x, z) === 0 || inYard(x, z) || taken.has(at(x, z)) || o.owner[at(x, z)] !== land.id) continue;
    if (hb.piers.some((p) => p.x - p.dx === x && p.z - p.dz === z)) continue;
    shoreHuts.push({ x, z });
  }
  // Drying racks on the shore by the piers.
  const racks: WorldNation['racks'] = [];
  for (const p of hb.piers) {
    const ax = -p.dz, az = p.dx;
    for (const k of [-1.6, 1.6]) {
      const x = p.x - p.dx + 0.5 + ax * k, z = p.z - p.dz + 0.5 + az * k;
      const c = at(Math.floor(x), Math.floor(z));
      if (height[c] === 0 || inYard(Math.floor(x), Math.floor(z)) || shoreHuts.some((h) => h.x === Math.floor(x) && h.z === Math.floor(z))) continue;
      racks.push({ x, z, yaw: Math.atan2(ax, az) });
    }
  }
  // Ships hauled out: on sand or low shore by the harbour, bow up the beach.
  const hauls: WorldNation['hauls'] = [];
  for (let r = 2; r <= 9 && hauls.length < 2; r++) for (let dz = -r; dz <= r && hauls.length < 2; dz++) for (let dx = -r; dx <= r && hauls.length < 2; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const x = pl.x + dx, z = pl.z + dz;
    if (H(x, z) !== 1 || inYard(x, z) || taken.has(at(x, z)) || shoreHuts.some((h) => h.x === x && h.z === z)) continue;
    for (const [wx, wz] of DIR4) {
      if (!water(x + wx, z + wz) || !water(x + wx * 3, z + wz * 3) || hb.piers.some((p) => Math.abs(p.x + p.dx - x - wx) + Math.abs(p.z + p.dz - z - wz) < 3)) continue;
      const yaw = Math.atan2(-wx, -wz);
      const hx = x + 0.5 + wx * 1.4, hz = z + 0.5 + wz * 1.4;
      if (hauls.some((h) => Math.hypot(h.x - hx, h.z - hz) < 3) || berths.some((b) => Math.hypot(b.x - hx, b.z - hz) < 3)) continue;
      hauls.push({ x: hx, z: hz, yaw });
      break;
    }
  }
  // The garrison: on the palisade's walk (inside the ring, every few paces, not in the gate), then in the yard.
  const walls: { x: number; z: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const a = ga + Math.PI / 7 + (i / 14) * Math.PI * 2 * 0.86;
    walls.push({ x: cx + Math.cos(a) * (FORT_RADIUS - 0.55), z: cz + Math.sin(a) * (FORT_RADIUS - 0.55) });
  }
  const yard: { x: number; z: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const a = ga + (i / 12) * Math.PI * 2 + 0.26;
    // (The one straight behind the beacon stands nearer: the longhouse's door is there.)
    const r = i === 6 ? 1.7 : i % 2 ? 1.6 : 2.4;
    yard.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  const way = beach.way.map((c) => ({ x: c % size, z: Math.floor(c / size) }));
  return {
    id: 'red-sails',
    x: fx,
    z: fz,
    landmass: land.id,
    level,
    radius: FORT_RADIUS,
    gate,
    beach: { x: beach.x, z: beach.z },
    landing: { x: beach.wx, z: beach.wz },
    way,
    tower,
    beacon: { x: cx, y: level * CELL_H, z: cz },
    piers: hb.piers,
    berths,
    hauls,
    mouth,
    outposts: [],
    longhouse,
    huts: [...inside, ...shoreHuts.map((h) => ({ x: h.x + 0.5, z: h.z + 0.5, yaw: toward({ x: h.x + 0.5, z: h.z + 0.5 }, { x: pl.x + 0.5, z: pl.z + 0.5 }) }))],
    racks,
    waters: { x: fx, z: fz, r: 0 },
    walls,
    yard,
  };
}

/** Water joins the landing's to the harbour's mouth (boats row round the coast): a flood within a box. */
function coastWay(o: NationsInput, from: number, to: number, atSea: ReadonlySet<number>): boolean {
  const { size, height } = o;
  const tx = to % size, tz = Math.floor(to / size);
  const fx = from % size, fz = Math.floor(from / size);
  const x0 = Math.min(fx, tx) - 24, x1 = Math.max(fx, tx) + 24, z0 = Math.min(fz, tz) - 24, z1 = Math.max(fz, tz) + 24;
  const seen = new Set<number>([from]);
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!;
    if (c === to) return true;
    const x = c % size, z = (c - x) / size;
    for (const [dx, dz] of DIR4) {
      const xx = x + dx, zz = z + dz, m = xx + zz * size;
      if (xx < x0 || zz < z0 || xx > x1 || zz > z1 || xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
      if (seen.has(m) || height[m] !== 0 || atSea.has(m)) continue;
      seen.add(m);
      q.push(m);
    }
  }
  return false;
}

/** The nation whose waters hold a column, or null. */
export function nationAt(nations: readonly Pick<WorldNation, 'waters'>[], x: number, z: number): number {
  for (let i = 0; i < nations.length; i++) {
    const w = nations[i]!.waters;
    if (Math.hypot(w.x - x, w.z - z) <= w.r) return i;
  }
  return -1;
}
