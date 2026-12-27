// The finds of chapter 3, "Into the mist" (design 4, 5, 8; docs/lights/CONTRACTS.md, Stage 2). Owner: Voyage.
//
// Placed by the world's generator (./empire-world.ts) once the land is made, so a player who takes the
// repaired boat out along the coast comes upon them in order:
//
//   timber, hut    the home landmass's first-hour finds (the World owner's placeholders): the hut is now
//                  a real ruin (a small house at damage stage 3)
//   seaway         the way a boat goes from the cove to the dead beacon: open water at least SEAWAY_CLEAR
//                  columns off any land, inside the skiff's band, hugging the coast (cheapest where the
//                  land is 3 to 8 columns off). Not a rail: the player steers; finds lie within sight of it
//   beacon         a dead beacon on a headland of the nearest other landmass: a dry column with water on
//                  most sides, a place to lie off it within REACH, inside the skiff's band
//   wreck × 2      on reefs (a few rock columns stamped into the sea) a little off the seaway, at about
//                  two fifths and three quarters of the way
//   shoal × 1–2    open water just off the seaway
//   fragment       a chart fragment in a bottle, early on the way; it shows a far shape (the first
//                  survivor town's landmass) on the map
//   ruin × 2–3     a few broken buildings of the old empire (real marble and pillar blocks, blasted: damage
//                  stage 3, a pillar or two standing half-broken at 2) on the nearest
//                  wild landmasses, near enough their shore to be seen from the sea
//   rescue         (Sea 46, landing 9) the shipwrecked, on rocks off the very tip of the harbour's horn: the one thing in
//                  the home waters there. The wrecks and the bottle then lie CALM columns from the bay or further
//   islets         a wreck or a shoal beside each islet of the wilds inside the skiff's band
//
// None lies inside the home light, and none in the sea is seen from the start: they are found by sailing.
// Pure and seeded.

import { key, type CellKey } from '@/core/grid';
import { rand, randInt } from '@/core/rand';
import { MAT, type Block } from '@/core/world';
import type { RuinWhat } from './ruins';
import { packRuin } from '@/world/damage';

export type FindKind = 'wreck' | 'ruin' | 'beacon' | 'timber' | 'shoal' | 'fragment' | 'rescue';

export interface Find {
  /** Stable for the seed: 'timber', 'hut', 'beacon', 'wreck-1', 'ruin-3', 'shoal-1', 'fragment', 'islet-12'… */
  id: string;
  kind: FindKind;
  /** Its column (water for a wreck, a shoal or a bottle; land for the rest). */
  x: number;
  z: number;
  /** The landmass it is on or beside (WorldPlan.lands' id; the nearest one for a find at sea). */
  landmass: number;
  /** A ruin's blocks (real pieces at damage stage 3, in the world). */
  cells?: CellKey[];
  /** A chart fragment: the far shape it shows on the map (a landmass's middle) and that landmass. */
  shows?: { x: number; z: number; landmass: number };
  /** A wreck, the shipwrecked: the reef's rock columns. */
  reef?: { x: number; z: number }[];
  /** (Sea 46) The shipwrecked: the highest rock, and the way their broken hull lies along the reef (radians, its bow +z). */
  high?: { x: number; z: number };
  yaw?: number;
  /** (Home 35) A ruin worth mending: the building it was (./ruins.ts), and the way its door looks (radians from +Z toward +X). */
  what?: RuinWhat;
  face?: number;
}

/** A boat acts on a find (dives, lands, relights) with her middle within this many columns of it. */
export const FIND_REACH = 6;
/** The seaway keeps at least this many columns of water between it and any land. */
export const SEAWAY_CLEAR = 3;
/** The skiff turns back where the wilds band ends (design 8: "a skiff turns back past the 30% band"). */
export const SKIFF_BAND = 0.3;
/** The beacon lies a little inside it, so she is not turning back as she reaches it. */
const BEACON_BAND = 0.26;
/** Of a composed town's waters, the part kept clear even where the wrecks are short of room: its islands reach 32 columns out of 44. */
const OUTER_WATERS = 0.75;
/** (Sea 46) Columns round the harbour's bay with nothing to be found in them but the shipwrecked. */
export const CALM = 46;
/** ...and where the wrecks are short of room. */
const OUTER_CALM = 38;
/** (Platform 06.) Open sea enough for a way to start in: a pool smaller than this is shut in. */
const OPEN_SEA = 2000;

export interface FindsInput {
  seed: number;
  size: number;
  height: Uint8Array;
  material: Uint8Array;
  /** Which landmass each column of land belongs to (−1: none). */
  owner: Int32Array;
  lands: readonly { id: number; band: string; islet: boolean; theirs?: true; x: number; z: number; area: number; holds: readonly { kind: string; x: number; z: number }[] }[];
  home: number;
  /** The wild landmass nearest home (the beacon's), or null to pick the nearest by water. */
  next: number | null;
  fire: { x: number; z: number };
  cove: { x: number; z: number };
  /** The share of the way across at a point (0 at the home landmass's shore, 1 at the capital). */
  share(x: number, z: number): number;
  /** The first hour's finds on the home landmass (the World owner's). */
  timber: { x: number; z: number };
  hut: { x: number; z: number };
  /** Columns from the map's edge a find (and a reef) keeps. */
  margin: number;
  /** The home light's reach (nothing found inside it). */
  fireReach: number;
  /** The pieces of the world: ruins are added. */
  blocks: Map<CellKey, Block>;
  nextSeq: number;
  /**
   * (Platform 06.) Asked only when the world could be made no other way: the beacon and the wrecks fall
   * back to the best places there are rather than throw. A world that is made without it never sees it, so
   * no beacon or wreck that stands today moves.
   */
  lenient?: boolean;
  /** (World 21, landing 11) The composed towns' waters: no wreck, shoal or bottle lies in them, so nothing spoils the way in. */
  waters?: readonly { x: number; z: number; reach: number }[];
  /** (World 23) From landing 11: a wreck may lie in the outer part of those waters and of the bay's, clear of the town and its islands, where nowhere else has room (looked for last). */
  crowded?: boolean;
  /** (Sea 46) Landing 9: the harbour's bay, and where the Great Lighthouse lies: the shipwrecked are on the horn on that side. */
  bay?: { x: number; z: number; across: number; deep: number; out: { x: number; z: number } };
  great?: { x: number; z: number };
  /** Landing 10: water all round their rocks (a world begun on 9 keeps them where they are). */
  rocksClear?: boolean;
}

export interface FindsOut {
  finds: Find[];
  /** The way from the cove to the beacon, every few columns. */
  seaway: { x: number; z: number }[];
  nextSeq: number;
}

/** Chebyshev distance from every column to the nearest land, up to `cap`. */
export function distanceToLand(height: Uint8Array, size: number, cap = 40): Uint8Array {
  const d = new Uint8Array(size * size).fill(cap);
  const q: number[] = [];
  for (let i = 0; i < size * size; i++) if (height[i]! > 0) {
    d[i] = 0;
    q.push(i);
  }
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!;
    const x = c % size, z = (c - x) / size;
    const nd = d[c]! + 1;
    if (nd >= cap) continue;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, zz = z + dz;
      if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
      const m = xx + zz * size;
      if (d[m]! > nd) {
        d[m] = nd;
        q.push(m);
      }
    }
  }
  return d;
}

/**
 * (Platform 33) `distanceToLand` of a chart in play, kept while its heights are the same array: it reads the whole chart,
 * 15 ms of the frame a ship set out in. (Not while a world is being made: there the heights are still written to.)
 */
export function landDistance(height: Uint8Array, size: number, cap = 40): Uint8Array {
  let k = distances.get(cap);
  if (k?.height !== height) distances.set(cap, (k = { height, dl: distanceToLand(height, size, cap) }));
  return k.dl;
}
const distances = new Map<number, { height: Uint8Array; dl: Uint8Array }>();

/** Chebyshev distance from every column to the nearest water, up to `cap` (0 on water). */
export function distanceToWater(height: Uint8Array, size: number, cap = 40): Uint8Array {
  const wet = new Uint8Array(height.length);
  for (let i = 0; i < height.length; i++) wet[i] = height[i] === 0 ? 1 : 0;
  return distanceToLand(wet, size, cap);
}

/** A small binary heap of a cost and an index. (Platform 33: `cost` and `at` are its top, `pop` drops it; no pair made for each.) */
class Heap {
  private c: number[] = [];
  private i: number[] = [];
  get size(): number {
    return this.c.length;
  }
  get cost(): number {
    return this.c[0]!;
  }
  get at(): number {
    return this.i[0]!;
  }
  push(cost: number, idx: number): void {
    const c = this.c, i = this.i;
    let k = c.length;
    c.push(cost);
    i.push(idx);
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (c[p]! <= cost) break;
      c[k] = c[p]!;
      i[k] = i[p]!;
      k = p;
    }
    c[k] = cost;
    i[k] = idx;
  }
  pop(): void {
    const c = this.c, i = this.i;
    const cost = c.pop()!, idx = i.pop()!, n = c.length;
    if (!n) return;
    let k = 0;
    for (;;) {
      let m = 2 * k + 1;
      if (m >= n) break;
      if (m + 1 < n && c[m + 1]! < c[m]!) m++;
      if (c[m]! >= cost) break;
      c[k] = c[m]!;
      i[k] = i[m]!;
      k = m;
    }
    c[k] = cost;
    i[k] = idx;
  }
}

/**
 * The cheapest way over open water from `from` to any column `goal` says yes to, through columns `open`
 * says yes to; stepping where the land is 3 to 8 columns off is cheapest (a coast-hugging way). Columns
 * from the start, or null.
 */
export function seaPath(size: number, dl: Uint8Array, open: (i: number) => boolean, from: number, goal: (i: number) => boolean): number[] | null {
  // (Platform 33) New arrays are all zeros and take no memory where they are not written: `by` is the column before, plus
  // one (0: not come to, its cost not to be read; −1: the start), so neither need be filled for the whole chart first.
  const cost = new Float64Array(size * size);
  const by = new Int32Array(size * size);
  const h = new Heap();
  by[from] = -1;
  h.push(0, from);
  while (h.size) {
    const c0 = h.cost, c = h.at;
    h.pop();
    if (c0 > cost[c]!) continue;
    if (goal(c)) {
      const out = [c];
      for (let k = by[c]!; k > 0; k = by[k - 1]!) out.push(k - 1);
      return out.reverse();
    }
    const x = c % size, z = (c - x) / size;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const xx = x + dx, zz = z + dz;
      if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
      const m = xx + zz * size;
      if (!open(m)) continue;
      const far = dl[m]!;
      const step = (dx && dz ? Math.SQRT2 : 1) * (far > 8 ? 1 + (far - 8) * 0.12 : 1);
      const nc = c0 + step;
      if (by[m] === 0 || nc < cost[m]!) {
        cost[m] = nc;
        by[m] = c + 1;
        h.push(nc, m);
      }
    }
  }
  return null;
}

/**
 * (Sea 46) The shipwrecked: a reef of rock stamped just off the very tip of the harbour's horn (the one on the side the Great
 * Lighthouse lies), out of the mouth's channel: five rocks along the way out's flank and three deep, one of them higher.
 */
function placeRescue(o: FindsInput, bay: NonNullable<FindsInput['bay']>): Find | null {
  const { size, height, material } = o;
  const { out } = bay, side = { x: -out.z, z: out.x };
  const at = (u: number, v: number): { x: number; z: number } => ({ x: bay.x + out.x * u + side.x * v, z: bay.z + out.z * u + side.z * v });
  const land = (u: number, v: number): boolean => {
    const p = at(u, v);
    return height[p.x + p.z * size]! > 0;
  };
  const want = o.great && (o.great.x - bay.x) * side.x + (o.great.z - bay.z) * side.z < 0 ? -1 : 1;
  for (const s of [want, -want]) {
    // The horn's furthest columns out, and of those within two of the furthest the one nearest the mouth.
    let far = -Infinity;
    for (let v = 3; v <= 20; v++) for (let u = Math.round(bay.deep * 0.7); u <= bay.deep + 18; u++) if (land(u, v * s)) far = Math.max(far, u);
    if (far === -Infinity) continue;
    for (let v = 3; v <= 20; v++) {
      const tip = [far, far - 1, far - 2].find((u) => land(u, v * s));
      if (tip === undefined) continue;
      // (Water all round them: rocks that touched the shore were drawn as one with its cliff. Further out where they must be.)
      const rocks = (u: number): { x: number; z: number }[] => {
        const r = [];
        for (let du = -1; du <= 1; du++) for (let dv = -2; dv <= 2; dv++) if (!(du && Math.abs(dv) === 2)) r.push(at(u + du, (v + 2) * s + dv));
        return r;
      };
      const dry = (p: { x: number; z: number }): boolean => {
        const r = o.rocksClear ? 1 : 0;
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (height[p.x + dx + (p.z + dz) * size]! > 0) return true;
        return false;
      };
      const u = (o.rocksClear ? [3, 4, 5] : [3]).map((k) => tip + k).find((k) => !rocks(k).some(dry));
      if (u === undefined) continue;
      const c = { u, v: (v + 2) * s }, reef = rocks(u);
      for (const p of reef) {
        height[p.x + p.z * size] = 1;
        material[p.x + p.z * size] = MAT.rock;
      }
      // The highest: at the end nearest the channel, where a light is seen from the whole bay.
      const high = at(c.u, c.v - 2 * s), mid = at(c.u, c.v);
      return { id: 'rescue', kind: 'rescue', x: mid.x, z: mid.z, landmass: o.home, reef, high, yaw: Math.atan2(-side.x * s, -side.z * s) };
    }
  }
  return null;
}

/** Places chapter 3's finds (see the header). Adds reefs to the terrain and ruins to the blocks. */
export function placeFinds(o: FindsInput): FindsOut {
  const { seed, size, height, material, owner } = o;
  const xz = (c: number): { x: number; z: number } => ({ x: c % size, z: Math.floor(c / size) });
  const dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
  const edge = (x: number, z: number): number => Math.min(x, z, size - 1 - x, size - 1 - z);
  /** Not seen from the start: past the fire's light and the land's sight round it. */
  const unseenAtStart = (x: number, z: number): boolean => Math.hypot(x - o.fire.x, z - o.fire.z) > o.fireReach + 8 + 2;
  const rescue = o.bay ? placeRescue(o, o.bay) : null;
  if (o.bay && !rescue) throw new Error('finds: no rocks off the harbour for the shipwrecked');
  /** (Sea 46) In the home waters, where nothing else is found. */
  const calm = (p: { x: number; z: number }, within = CALM): boolean => !!o.bay && Math.hypot(p.x - o.bay.x, p.z - o.bay.z) < within;
  let dl = distanceToLand(height, size);
  const inBand = (c: number, band: number): boolean => {
    const p = xz(c);
    return o.share(p.x, p.z) <= band;
  };
  const sea = (c: number): boolean => {
    const p = xz(c);
    return height[c] === 0 && dl[c]! >= SEAWAY_CLEAR && edge(p.x, p.z) >= 8 && inBand(c, SKIFF_BAND - 0.01);
  };
  /** The nearest landmass to a column (by its land's middle; land columns say their own). */
  const nearestLand = (x: number, z: number): number => {
    const own = owner[x + z * size]!;
    if (own >= 0) return own;
    let best = o.home, bd = Infinity;
    for (let r = 1; r <= 30; r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const xx = x + dx, zz = z + dz;
        if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
        const w = owner[xx + zz * size]!;
        if (w >= 0 && Math.hypot(dx, dz) < bd) [bd, best] = [Math.hypot(dx, dz), w];
      }
      if (bd < Infinity) break;
    }
    return best;
  };

  // ── the start of the seaway: open water nearest the cove ──
  const coveC = o.cove.x + o.cove.z * size;
  let start = -1;
  {
    const seen = new Uint8Array(size * size);
    const q = [coveC];
    seen[coveC] = 1;
    for (let h = 0; h < q.length && start < 0; h++) {
      const c = q[h]!;
      if (sea(c)) start = c;
      const x = c % size;
      for (const m of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, c - size, c + size]) {
        if (m < 0 || m >= size * size || seen[m] || height[m]! > 0) continue;
        seen[m] = 1;
        q.push(m);
      }
    }
  }
  if (start < 0) throw new Error('finds: no open water off the cove');

  // ── the beacon: a headland of the nearest wild landmass ──
  // (Towns, Stage 3: a survivor town's island is theirs: no beacon, ruin or wreck of the player's on or by it.)
  const townsAt = o.lands.flatMap((l) => l.holds.filter((h) => h.kind === 'survivor-town'));
  const kept = o.lenient ? [] : (o.waters ?? []);
  const inWaters = (p: { x: number; z: number }, by = 1): boolean => kept.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < w.reach * by);
  const byTown = (p: { x: number; z: number }): boolean => townsAt.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 15) || inWaters(p);
  const wild = o.lands.filter((l) => l.band === 'wilds' && !l.islet && !l.theirs && !l.holds.some((h) => h.kind === 'survivor-town'));
  // The wild landmasses by the water between them and home, nearest first (the generator's `next` among
  // the nearest when it ties).
  const gapTo = new Map<number, number>();
  {
    const dh = new Uint8Array(size * size).fill(255);
    const q: number[] = [];
    for (let i = 0; i < size * size; i++) if (owner[i] === o.home && height[i]! > 0) {
      dh[i] = 0;
      q.push(i);
    }
    for (let h = 0; h < q.length; h++) {
      const c = q[h]!;
      const x = c % size, z = (c - x) / size;
      const nd = dh[c]! + 1;
      if (nd > 60) continue;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, zz = z + dz;
        if (xx < 0 || zz < 0 || xx >= size || zz >= size) continue;
        const m = xx + zz * size;
        if (dh[m]! <= nd) continue;
        const w = owner[m]!;
        if (w >= 0 && w !== o.home && height[m]! > 0) {
          if (!gapTo.has(w)) gapTo.set(w, nd - 1);
          continue;
        }
        if (height[m]! > 0) continue;
        dh[m] = nd;
        q.push(m);
      }
    }
  }
  const byGap = wild.slice().sort((a, b) => (gapTo.get(a.id) ?? 999) - (gapTo.get(b.id) ?? 999) || (a.id === o.next ? -1 : b.id === o.next ? 1 : 0));
  /** Columns from which a boat may lie off a land column: open sea within FIND_REACH − 1 of it. */
  const lieOff = (x: number, z: number): number[] => {
    const out: number[] = [];
    const r = FIND_REACH - 1;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const xx = x + dx, zz = z + dz;
      if (xx < 0 || zz < 0 || xx >= size || zz >= size || Math.hypot(dx, dz) > r) continue;
      if (sea(xx + zz * size)) out.push(xx + zz * size);
    }
    return out;
  };
  // Every column the seaway may reach from the start.
  let reach = new Uint8Array(size * size);
  const fill = (into: Uint8Array, from: number): number => {
    const q = [from];
    into[from] = 1;
    for (let h = 0; h < q.length; h++) {
      const c = q[h]!;
      const x = c % size;
      for (const m of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, c - size, c + size]) {
        if (m < 0 || m >= size * size || into[m] || !sea(m)) continue;
        into[m] = 1;
        q.push(m);
      }
    }
    return q.length;
  };
  const reached = fill(reach, start);
  // (Platform 06.) The open water nearest the cove may be a pool shut in by land: then the way starts at
  // the nearest open sea that is not (through the cove's water), or the widest there is.
  if (o.lenient && reached < OPEN_SEA) {
    const tried = new Uint8Array(size * size);
    const seen = new Uint8Array(size * size);
    const q = [coveC];
    seen[coveC] = 1;
    let best = { at: start, n: reached, reach };
    for (let h = 0; h < q.length && best.n < OPEN_SEA; h++) {
      const c = q[h]!;
      if (sea(c) && !tried[c]) {
        const into = new Uint8Array(size * size);
        const n = fill(into, c);
        for (let i = 0; i < into.length; i++) if (into[i]) tried[i] = 1;
        if (n > best.n) best = { at: c, n, reach: into };
      }
      const x = c % size;
      for (const m of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, c - size, c + size]) {
        if (m < 0 || m >= size * size || seen[m] || height[m]! > 0) continue;
        seen[m] = 1;
        q.push(m);
      }
    }
    start = best.at;
    reach = best.reach;
  }
  let nextId = -1;
  const dryStand = (x: number, z: number): boolean => {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (owner[x + dx + (z + dz) * size] !== nextId || height[x + dx + (z + dz) * size] === 0) return false;
    return true;
  };
  let beacon: { x: number; z: number; score: number } | null = null;
  for (const cand of byGap) {
  if (beacon) break;
  nextId = cand.id;
  for (let c = 0; c < size * size; c++) {
    if (owner[c] !== nextId || height[c] === 0) continue;
    const { x, z } = xz(c);
    if (!dryStand(x, z) || o.share(x, z) > BEACON_BAND || !unseenAtStart(x, z)) continue;
    // A headland: water on most sides within 4.
    let wet = 0, all = 0;
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
      if (Math.hypot(dx, dz) > 4.2) continue;
      all++;
      if (height[x + dx + (z + dz) * size] === 0) wet++;
    }
    const ways = lieOff(x, z).filter((m) => reach[m]);
    if (ways.length < 3) continue;
    const score = wet / all + rand(seed, 'beacon', c) * 0.04;
    if (!beacon || score > beacon.score) beacon = { x, z, score };
  }
  }
  // (Platform 06.) No headland as the beacon asks for: the best there is, asking a little less each time:
  // any wild landmass's ground anywhere on the way; then any other landmass's, a town's island too; then a
  // single column of sea to lie off.
  if (!beacon && o.lenient) {
    const tiers: [readonly typeof o.lands[number][], number][] = [
      [byGap, 3],
      [o.lands.filter((l) => l.id !== o.home).slice().sort((a, b) => (gapTo.get(a.id) ?? 999) - (gapTo.get(b.id) ?? 999) || a.id - b.id), 3],
      [o.lands.filter((l) => l.id !== o.home).slice().sort((a, b) => (gapTo.get(a.id) ?? 999) - (gapTo.get(b.id) ?? 999) || a.id - b.id), 1],
    ];
    for (const [lands, need] of tiers) {
      for (const cand of lands) {
        if (beacon) break;
        nextId = cand.id;
        for (let c = 0; c < size * size; c++) {
          if (owner[c] !== nextId || height[c] === 0) continue;
          const { x, z } = xz(c);
          if (!dryStand(x, z)) continue;
          const ways = lieOff(x, z).filter((m) => reach[m]);
          if (ways.length < need) continue;
          let wet = 0, all = 0;
          for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
            if (Math.hypot(dx, dz) > 4.2) continue;
            all++;
            if (height[x + dx + (z + dz) * size] === 0) wet++;
          }
          // Unseen from the start counts for most; then the headland.
          const score = (unseenAtStart(x, z) ? 1 : 0) + (o.share(x, z) <= BEACON_BAND ? 0.5 : 0) + wet / all + rand(seed, 'beacon', c) * 0.04;
          if (!beacon || score > beacon.score) beacon = { x, z, score };
        }
      }
      if (beacon) break;
    }
  }
  if (!beacon) throw new Error('finds: no headland for the beacon');
  const B = beacon;
  const ends = new Set(lieOff(B.x, B.z).filter((m) => reach[m]));
  const path = seaPath(size, dl, sea, start, (i) => ends.has(i))!;

  // ── wrecks on reefs along the way ──
  const finds: Find[] = rescue ? [rescue] : [];
  const taken: { x: number; z: number }[] = [B];
  const farFromTaken = (p: { x: number; z: number }, d: number): boolean => taken.every((q) => dist(p, q) >= d);
  const along = (f: number): { p: { x: number; z: number }; dir: { x: number; z: number } } => {
    const k = Math.max(2, Math.min(path.length - 3, Math.round(f * (path.length - 1))));
    const a = xz(path[k - 2]!), b = xz(path[k + 2]!);
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { p: xz(path[k]!), dir: { x: (b.x - a.x) / l, z: (b.z - a.z) / l } };
  };
  let wrecks = 0;
  for (const target of o.bay ? [0.6, 0.85] : [0.4, 0.75]) {
    let made = false;
    // (Towns: kept off a survivor town's island if there is room, else anywhere on the way.)
    for (let t = 0; t < (o.crowded ? 120 : 80) && !made; t++) {
      const spare = t >= 40, last = t >= 80;
      const f = target + (t % 2 ? 1 : -1) * Math.ceil((t % 40) / 2) * 0.015;
      if (f < 0.12 || f > 0.92) continue;
      const { p, dir } = along(f);
      for (const side of rand(seed, 'reef-side', target, t) < 0.5 ? [1, -1] : [-1, 1]) {
        if (made) break;
        const nx = -dir.z * side, nz = dir.x * side;
        for (const off of [7, 8, 6, 9]) {
          const rc = { x: Math.round(p.x + nx * off), z: Math.round(p.z + nz * off) };
          const rcC = rc.x + rc.z * size;
          // Open water, well off land and the map's edge, not seen at the start, apart from other finds.
          if (height[rcC] !== 0 || dl[rcC]! < 5 || edge(rc.x, rc.z) < o.margin || !unseenAtStart(rc.x, rc.z) || calm(rc, last ? OUTER_CALM : CALM) || !farFromTaken(rc, last ? 11 : 14) || (!spare && byTown(rc)) || inWaters(rc, last ? OUTER_WATERS : 1)) continue;
          // The reef: its middle and one to three rock columns beside it.
          const reef = [rc];
          const n = randInt(1, 3, seed, 'reef-n', target, t);
          const steps = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1]] as const;
          for (let k = 0; reef.length < n + 1 && k < steps.length; k++) {
            const [dx, dz] = steps[(k + randInt(0, 5, seed, 'reef-k', target, t)) % steps.length]!;
            const q = { x: rc.x + dx, z: rc.z + dz };
            // Only seaward of the reef's middle or beside it: the way stays clear.
            if ((q.x - p.x) * nx + (q.z - p.z) * nz < off - 0.5) continue;
            reef.push(q);
          }
          // The wreck: in the water on the way's side of the reef.
          const w = { x: Math.round(rc.x - nx * 1.6), z: Math.round(rc.z - nz * 1.6) };
          if (height[w.x + w.z * size] !== 0 || reef.some((q) => q.x === w.x && q.z === w.z)) continue;
          for (const q of reef) {
            height[q.x + q.z * size] = 1;
            material[q.x + q.z * size] = MAT.rock;
          }
          wrecks++;
          finds.push({ id: `wreck-${wrecks}`, kind: 'wreck', x: w.x, z: w.z, landmass: nearestLand(w.x, w.z), reef });
          taken.push(w);
          made = true;
          break;
        }
      }
    }
  }
  // (Platform 06.) No room as the wrecks ask for: the best there is, nearer the way and the land, seen
  // or not, anywhere along it (a wreck that lies apart from the others first).
  for (let k = 0; o.lenient && wrecks < 2 && k < 2; k++) {
    let made = false;
    for (let t = 0; t < 200 && !made; t++) {
      const f = 0.08 + ((t * 0.37 + k * 0.5) % 0.88);
      const { p, dir } = along(f);
      for (const side of [1, -1]) {
        if (made) break;
        const nx = -dir.z * side, nz = dir.x * side;
        for (const off of [5, 6, 7, 8, 9, 4, 10, 3]) {
          const rc = { x: Math.round(p.x + nx * off), z: Math.round(p.z + nz * off) };
          if (edge(rc.x, rc.z) < 2) continue;
          const rcC = rc.x + rc.z * size;
          if (height[rcC] !== 0 || dl[rcC]! < 2 || !farFromTaken(rc, t < 100 ? 8 : 4)) continue;
          const w = { x: Math.round(rc.x - nx * 1.6), z: Math.round(rc.z - nz * 1.6) };
          if (height[w.x + w.z * size] !== 0 || (w.x === rc.x && w.z === rc.z)) continue;
          height[rcC] = 1;
          material[rcC] = MAT.rock;
          wrecks++;
          finds.push({ id: `wreck-${wrecks}`, kind: 'wreck', x: w.x, z: w.z, landmass: nearestLand(w.x, w.z), reef: [rc] });
          taken.push(w);
          made = true;
          break;
        }
      }
    }
  }
  if (wrecks < 2) throw new Error('finds: no room for the wrecks');
  dl = distanceToLand(height, size);

  // ── the beacon itself ──
  finds.push({ id: 'beacon', kind: 'beacon', x: B.x, z: B.z, landmass: nextId });

  // ── shoals and the bottle, just off the way ──
  const offWay = (f: number, tag: string, offs: readonly number[]): { x: number; z: number } | null => {
    for (let t = 0; t < 30; t++) {
      const ff = f + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * 0.02;
      if (ff < 0.08 || ff > 0.95) continue;
      const { p, dir } = along(ff);
      for (const side of rand(seed, tag, t) < 0.5 ? [1, -1] : [-1, 1]) {
        for (const off of offs) {
          const q = { x: Math.round(p.x - dir.z * side * off), z: Math.round(p.z + dir.x * side * off) };
          const c = q.x + q.z * size;
          if (height[c] !== 0 || dl[c]! < 3 || edge(q.x, q.z) < o.margin || !unseenAtStart(q.x, q.z) || (tag.startsWith('bottle') && calm(q)) || !farFromTaken(q, 10) || byTown(q)) continue;
          return q;
        }
      }
    }
    return null;
  };
  const shoals = randInt(1, 2, seed, 'shoals');
  for (let k = 0; k < shoals; k++) {
    const q = offWay(k === 0 ? 0.55 : 0.25, `shoal-${k}`, [3, 4, 2, 5]);
    if (!q) continue;
    finds.push({ id: `shoal-${k + 1}`, kind: 'shoal', x: q.x, z: q.z, landmass: nearestLand(q.x, q.z) });
    taken.push(q);
  }
  const bottle = offWay(o.bay ? 0.7 : 0.15, 'bottle', [2, 3, 1, 4]) ?? offWay(0.5, 'bottle-2', [2, 3, 1, 4, 5]);
  if (bottle) {
    // It shows the first survivor town's landmass (else the nearest land past the wilds).
    const far = o.lands.filter((l) => l.band === 'survivors' && !l.islet);
    const town = far.find((l) => l.holds.some((h) => h.kind === 'survivor-town')) ?? far[0] ?? o.lands.filter((l) => l.band !== 'landing' && l.band !== 'wilds')[0];
    finds.push({ id: 'fragment', kind: 'fragment', x: bottle.x, z: bottle.z, landmass: nearestLand(bottle.x, bottle.z), ...(town ? { shows: { x: town.x, z: town.z, landmass: town.id } } : {}) });
    taken.push(bottle);
  }

  // ── ruins: a few broken buildings on the nearest wild landmasses, near their shore ──
  let seq = o.nextSeq;
  const free = (x: number, z: number, land: number): boolean => owner[x + z * size] === land && height[x + z * size]! > 0 && material[x + z * size] === MAT.grass;
  /**
   * Lays a building's blocks on flat grass, broken: the old empire's stone (marble and pillars) blasted and
   * fallen in, never burnt (a burnt house reads as the player's own); the hut a wooden house fallen in.
   * Each column stands to its own broken height (at least one level). Null if it does not fit.
   */
  const lay = (x0: number, z0: number, w: number, d: number, levels: number, kind: 'house' | 'marble' | 'pillar', land: number, tag: string): CellKey[] | null => {
    const h = height[x0 + z0 * size]!;
    for (let z = z0 - 1; z <= z0 + d; z++) for (let x = x0 - 1; x <= x0 + w; x++) {
      const inside = x >= x0 && x < x0 + w && z >= z0 && z < z0 + d;
      if (inside && (!free(x, z, land) || height[x + z * size] !== h)) return null;
      // A column of ground round it, nothing standing there.
      if (o.blocks.has(key(x, height[x + z * size]!, z))) return null;
    }
    const cells: CellKey[] = [];
    for (let z = z0; z < z0 + d; z++) for (let x = x0; x < x0 + w; x++) {
      const stands = levels > 1 ? 1 + Math.floor(rand(seed, tag, 'lv', x, z) * levels) : 1;
      for (let y = 0; y < stands; y++) {
        const k = key(x, h + y, z);
        cells.push(k);
        // Pillars here and there still stand half-broken (stage 2); the rest is rubble and shells (3).
        const stage = kind === 'pillar' && rand(seed, tag, 'st', x, z) < 0.5 ? 2 : 3;
        o.blocks.set(k, { kind, color: kind === 'house' ? randInt(0, 7, seed, tag, 'c') : 0, rot: 0, seq: seq++, ruin: packRuin({ stage, cause: 'blast' }) });
      }
    }
    return cells;
  };
  /** A site of two or three broken buildings round (x, z); its blocks, or null. */
  const site = (x: number, z: number, land: number, tag: string, small: boolean): CellKey[] | null => {
    // A hall of the old empire, a colonnade beside it, and a fallen outbuilding.
    const plan: [number, number, number, number, number, 'house' | 'marble' | 'pillar'][] = small
      ? [[0, 0, 2, 1, 1, 'house']]
      : [
          [0, 0, 2, 2, 2, 'marble'],
          [3, 0, 1, 1, 3, 'pillar'],
          [3, 2, 1, 1, 2, 'pillar'],
          [0, 3, 2, 1, 1, 'marble'],
        ];
    const cells: CellKey[] = [];
    for (const [dx, dz, w, d, lv, kind] of plan) {
      const got = lay(x + dx, z + dz, w, d, lv, kind, land, `${tag}-${dx}-${dz}`);
      if (got) cells.push(...got);
      else if (cells.length === 0) return null;
    }
    return cells.length ? cells : null;
  };
  // The hut (the World owner's placeholder): a small ruined house where it stands, or beside it.
  {
    let done = false;
    for (let r = 0; r <= 3 && !done; r++) {
      for (let dz = -r; dz <= r && !done; dz++) for (let dx = -r; dx <= r && !done; dx++) {
        const cells = site(o.hut.x + dx, o.hut.z + dz, o.home, 'hut', true);
        if (cells) {
          finds.push({ id: 'hut', kind: 'ruin', x: o.hut.x, z: o.hut.z, landmass: o.home, cells });
          done = true;
        }
      }
    }
    if (!done) finds.push({ id: 'hut', kind: 'ruin', x: o.hut.x, z: o.hut.z, landmass: o.home });
  }
  finds.push({ id: 'timber', kind: 'timber', x: o.timber.x, z: o.timber.z, landmass: o.home });
  const dw = distanceToWater(height, size);
  const ruinFrom = [o.lands[nextId]!, ...wild.filter((l) => l.id !== nextId).sort((a, b) => dist(a, B) - dist(b, B))], ashore = ruinFrom.filter((l) => o.share(l.x, l.z) < SKIFF_BAND);
  // (World 21, landing 11: with a town's isles among them the first three may have no room for one, and the next land takes it.)
  const past = o.lands.filter((l) => l.band === 'survivors' && !l.islet && !l.theirs && !l.holds.some((h) => h.kind === 'survivor-town')).sort((a, b) => dist(a, B) - dist(b, B));
  const ruinLands = o.waters ? [...ashore, ...ruinFrom.filter((l) => !ashore.includes(l)), ...past] : ashore.slice(0, 3);
  let ruins = 0;
  // (World 21: with two towns' isles there are fewer such lands. What is still wanting is looked for once more, all over each, so one may hold two well apart;
  // then on the Red Sails' bare lands, and last at home, as far off as it goes.)
  const last = [...o.lands.filter((l) => l.band === 'red-sails' && !l.islet && !l.theirs && !l.holds.length).sort((a, b) => dist(a, B) - dist(b, B)), o.lands[o.home]!, o.lands[o.home]!];
  for (const [land, again] of [...ruinLands.map((l) => [l, false] as const), ...(o.waters ? [...ruinLands, ...last] : []).map((l) => [l, true] as const)]) {
    if (ruins === 3) break;
    const laid = again ? finds.filter((f) => f.kind === 'ruin') : [];
    // Near its shore (seen from the sea within 14) on the side facing home, apart from the beacon.
    const cands: { x: number; z: number; s: number }[] = [];
    for (let c = 0; c < size * size; c++) {
      if (owner[c] !== land.id || material[c] !== MAT.grass) continue;
      const p = xz(c);
      const fromSea = dw[c]!;
      if (fromSea < 2 || fromSea > 7 || dist(p, B) < 9 || edge(p.x, p.z) < o.margin + 4 || !unseenAtStart(p.x, p.z) || laid.some((f) => dist(p, f) < 14)) continue;
      cands.push({ ...p, s: dist(p, o.lands[o.home]!) * (land.id === o.home ? -1 : 1) + rand(seed, 'ruin-at', c) * 20 });
    }
    cands.sort((a, b) => a.s - b.s);
    for (const p of again ? cands : cands.slice(0, 60)) {
      const cells = site(p.x, p.z, land.id, `ruin-${land.id}${again ? '-again' : ''}`, false);
      if (!cells) continue;
      ruins++;
      finds.push({ id: `ruin-${ruins}`, kind: 'ruin', x: p.x, z: p.z, landmass: land.id, cells });
      break;
    }
  }

  // ── a wreck or a shoal by each islet of the wilds inside the skiff's band ──
  for (const l of o.lands) {
    if (!l.islet || l.band !== 'wilds') continue;
    const h = l.holds.find((x) => x.kind === 'wreck' || x.kind === 'shoal');
    if (!h || o.share(h.x, h.z) > SKIFF_BAND - 0.02 || height[h.x + h.z * size] !== 0 || byTown(h)) continue;
    // Not beside another find (two wrecks five columns apart read as one muddle).
    if (finds.some((f) => Math.hypot(f.x - h.x, f.z - h.z) < 12)) continue;
    finds.push({ id: `islet-${l.id}`, kind: h.kind as 'wreck' | 'shoal', x: h.x, z: h.z, landmass: l.id });
  }

  const seaway: { x: number; z: number }[] = [];
  for (let k = 0; k < path.length; k += 4) seaway.push(xz(path[k]!));
  seaway.push(xz(path[path.length - 1]!));
  return { finds, seaway, nextSeq: seq };
}
