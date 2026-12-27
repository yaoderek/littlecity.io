// The chain of lighthouses (docs/studio/areas/lighthouses.md, "The chain"; order 02). Owner: Lighthouses.
//
// Ten dead lighthouses and the Great one, placed by one rule once everything else of the world is made
// (empire-world.ts calls it last, after the nations), so nothing placed earlier moves:
//
//   1        the dead beacon of chapter 3's finds, where it is (a headland)
//   6        the Red Sails' fort (not a find: it is lit by beating them)
//   5        the harbour mole of the second or third town, whichever lies farther from the fire
//   Great    the capital landmass's headland farthest from the fire
//   2 to 10  the rest, each by the pick: a headland of a wished-for landmass within reach of the fire or of
//            a lower number, as far from the fire and the others as the map allows (45, else 35, else 25)
//
// A stand is a dry column whose 3 × 3 is dry and of one landmass, STAND.edge from the map's edge, with
// STAND.sea open-sea columns (water OPEN_SEA from any land) within STAND.off, STAND.town from a town's middle,
// STAND.ruin from a ruin, outside every settled nation's waters. A landmass's headlands are, in each of eight
// directions from its middle, its stand with the most water within 4.2 columns.
//
// Pure and seeded: it reads the plan and the terrain and changes neither.

import { rand } from '@/core/rand';
import type { PlanLand, WorldPlan } from './empire-world';
import { distanceToLand } from './finds';

export type LighthouseKind = 'headland' | 'rock' | 'mole' | 'fort' | 'great' | 'wonder';

export interface WorldLighthouse {
  /** 1 to 10, and 11 for the Great one. */
  n: number;
  /** 'beacon' (number 1), 'beacon-2' … 'beacon-10', 'fort:red-sails' (number 6), 'great'. */
  id: string;
  /** Its column (land). */
  x: number;
  z: number;
  landmass: number;
  kind: LighthouseKind;
  /** An open-sea column within STAND.off of it, where a boat lies off it (the fort's landing if none is). */
  off: { x: number; z: number };
}

/** The Great one's number and id. */
export const GREAT_N = 11;
export const GREAT_ID = 'great';
/** What a stand keeps (columns): from the map's edge, open sea within `off`, from a town's middle, from a ruin. */
export const STAND = { edge: 14, off: 5, sea: 3, town: 15, ruin: 8 } as const;
/** Open sea: water at least this many columns from any land. */
export const OPEN_SEA = 3;
/** The pick's spacing, tried in turn: as far apart as the map allows, never nearer than the last. */
export const APART = [45, 35, 25] as const;
/** How far a lighthouse may lie from the fire or a lower number: the first three, then the rest. */
export const REACH = { near: 70, far: 105 } as const;

type P = { x: number; z: number };
type Wish = (l: PlanLand) => boolean;

/** The places of the chain, numbers 1 to 10 and the Great one (11), in number order. */
export function placeLighthouses(seed: number, plan: WorldPlan, height: Uint8Array, owner: Int32Array = ownerOf(plan, height)): WorldLighthouse[] {
  const size = plan.size;
  const fire = plan.landing.fire;
  const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
  const dl = distanceToLand(height, size, OPEN_SEA + 1);
  const open = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && height[x + z * size] === 0 && dl[x + z * size]! >= OPEN_SEA;
  // Ruins: chapter 3's ruin finds and every landmass's ruins (the survivors' band holds them too).
  const ruins: P[] = [...plan.finds.filter((f) => f.kind === 'ruin'), ...plan.lands.flatMap((l) => l.holds.filter((h) => h.kind === 'ruins'))];
  const nations = plan.nations ?? [];
  const towns = plan.towns ?? [];
  const townLands = new Set<number>(towns.map((t) => t.landmass));
  for (const l of plan.lands) if (l.holds.some((h) => h.kind === 'survivor-town')) townLands.add(l.id);
  /** Never wished for: home's landmass, the capital's, a settled nation's fort's. */
  const barred = new Set<number>([plan.landing.land, plan.capital.land, ...nations.map((n) => n.landmass), ...plan.lands.filter((l) => l.theirs).map((l) => l.id)]);

  // ── the stands, with their water within 4.2 (a headland's score) ──
  interface Stand extends P {
    land: number;
    score: number;
    /** Not kept off a town: the town whose middle it lies within STAND.town of (only its own mole may use it). */
    byTown: number;
  }
  const stands: Stand[] = [];
  const ring: [number, number][] = [];
  for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) if (Math.hypot(dx, dz) <= 4.2) ring.push([dx, dz]);
  const offRing: [number, number][] = [];
  for (let dz = -STAND.off; dz <= STAND.off; dz++) for (let dx = -STAND.off; dx <= STAND.off; dx++) if (Math.hypot(dx, dz) <= STAND.off) offRing.push([dx, dz]);
  for (let z = STAND.edge; z < size - STAND.edge; z++) {
    for (let x = STAND.edge; x < size - STAND.edge; x++) {
      const c = x + z * size;
      const land = owner[c]!;
      if (land < 0 || height[c] === 0) continue;
      let dry = true;
      for (let dz = -1; dz <= 1 && dry; dz++) for (let dx = -1; dx <= 1 && dry; dx++) if (owner[c + dx + dz * size] !== land || height[c + dx + dz * size] === 0) dry = false;
      if (!dry) continue;
      let sea = 0;
      for (const [dx, dz] of offRing) if (open(x + dx, z + dz) && ++sea >= STAND.sea) break;
      if (sea < STAND.sea) continue;
      const p = { x, z };
      if (ruins.some((r) => dist(r, p) < STAND.ruin)) continue;
      if (nations.some((n) => dist(n.waters, p) <= n.waters.r)) continue;
      const near = towns.filter((t) => dist(t, p) < STAND.town);
      if (near.length > 1) continue;
      let wet = 0;
      for (const [dx, dz] of ring) if (height[c + dx + dz * size] === 0) wet++;
      stands.push({ x, z, land, score: wet / ring.length + rand(seed, 'lighthouse', c) * 0.04, byTown: near.length ? towns.indexOf(near[0]!) : -1 });
    }
  }
  const free = stands.filter((s) => s.byTown < 0 && !plan.lands[s.land]?.theirs);

  // ── each landmass's headlands: the best stand in each of eight directions from its middle ──
  const headlands = new Map<number, Stand[]>();
  {
    const best = new Map<number, (Stand | undefined)[]>();
    for (const s of free) {
      const l = plan.lands[s.land]!;
      const a = Math.atan2(s.z - l.z, s.x - l.x);
      const k = Math.floor((((a + Math.PI / 8) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 4)) % 8;
      let row = best.get(s.land);
      if (!row) best.set(s.land, (row = []));
      if (!row[k] || s.score > row[k]!.score) row[k] = s;
    }
    for (const [land, row] of best) headlands.set(land, row.filter((s): s is Stand => !!s));
  }

  // ── where a boat lies off a lighthouse: the open sea nearest it within STAND.off ──
  const offOf = (p: P): P | null => {
    let b: P | null = null, bd = Infinity;
    for (const [dx, dz] of offRing) {
      if (!open(p.x + dx, p.z + dz)) continue;
      const d = Math.hypot(dx, dz);
      if (d < bd) [bd, b] = [d, { x: p.x + dx, z: p.z + dz }];
    }
    return b;
  };

  const placed: WorldLighthouse[] = [];
  const put = (n: number, id: string, p: P, landmass: number, kind: LighthouseKind, off: P | null): void => {
    placed.push({ n, id, x: p.x, z: p.z, landmass, kind, off: off ?? offOf(p) ?? { x: p.x, z: p.z } });
  };
  const idOf = (n: number): string => (n === 1 ? 'beacon' : n === GREAT_N ? GREAT_ID : `beacon-${n}`);

  // 1: chapter 3's beacon, where it is.
  const beacon = plan.finds.find((f) => f.kind === 'beacon' && f.id === 'beacon') ?? plan.finds.find((f) => f.kind === 'beacon');
  if (beacon) put(1, beacon.id, beacon, beacon.landmass, 'headland', null);
  // 6: the Red Sails' fort.
  const red = nations.find((n) => n.id === 'red-sails');
  if (red) put(6, `fort:${red.id}`, red, red.landmass, 'fort', offOf(red) ?? red.landing);
  // 5: the mole of the farther of the towns after the first, the stand nearest its berth that is not crowding
  // number 1 or the fort (seed 30's farther town lies 21 from the beacon); else the nearer town's.
  const tooNear = (p: P): boolean => placed.some((q) => dist(p, q) < APART[APART.length - 1]);
  for (const t of towns.slice(1).sort((a, b) => Number(!!b.mole) - Number(!!a.mole) || dist(b, fire) - dist(a, fire))) {
    const ti = towns.indexOf(t);
    // (World 21: a composed town keeps the head of its quay for it, so it goes there first.)
    let m: Stand | null = t.mole && !tooNear(t.mole) ? { ...t.mole, land: t.landmass, score: 1, byTown: ti } : null;
    if (!m) for (const s of stands) if (s.land === t.landmass && (s.byTown < 0 || s.byTown === ti) && !tooNear(s) && (!m || dist(s, t.berth) < dist(m, t.berth))) m = s;
    if (m) {
      put(5, idOf(5), m, m.land, 'mole', null);
      break;
    }
  }
  // The Great one: the capital landmass's headland farthest from the fire (any of its stands if it has none).
  {
    const on = headlands.get(plan.capital.land) ?? free.filter((s) => s.land === plan.capital.land);
    let g: Stand | null = null;
    for (const s of on) if (!g || dist(s, fire) > dist(g, fire)) g = s;
    if (g) put(GREAT_N, GREAT_ID, g, g.land, 'great', null);
  }

  // ── the pick ──
  const nearestOf = (p: P): number => Math.min(dist(p, fire), ...placed.map((q) => dist(p, q)));
  const inReach = (p: P, n: number, r: number): boolean => dist(p, fire) <= r || placed.some((q) => q.n < n && dist(p, q) <= r);
  const pick = (n: number, r: number, wishes: readonly Wish[], kind: LighthouseKind): void => {
    for (const wish of wishes) {
      for (const apart of APART) {
        let b: Stand | null = null, bd = -1;
        for (const l of plan.lands) {
          if (barred.has(l.id) || !wish(l)) continue;
          for (const s of headlands.get(l.id) ?? []) {
            if (!inReach(s, n, r)) continue;
            const d = nearestOf(s);
            if (d >= apart && d > bd) [bd, b] = [d, s];
          }
        }
        if (b) return put(n, idOf(n), b, b.land, kind, null);
      }
    }
    // None wished for: any stand on any landmass within reach, the farthest from the rest.
    let b: Stand | null = null, bd = -1;
    for (const s of free) {
      if (!inReach(s, n, r)) continue;
      const d = nearestOf(s);
      if (d > bd) [bd, b] = [d, s];
    }
    // Nothing within reach at all (no seed of 1 to 40): the stand nearest the fire or a lower number.
    if (!b) {
      const reachOf = (p: P): number => Math.min(dist(p, fire), ...placed.filter((q) => q.n < n).map((q) => dist(p, q)));
      for (const s of free) if (!b || reachOf(s) < reachOf(b)) b = s;
    }
    if (b) put(n, idOf(n), b, b.land, kind, null);
  };
  const band = (...bs: string[]): Wish => (l) => bs.includes(l.band);
  const noTown: Wish = (l) => !townLands.has(l.id);
  const small: Wish = (l) => l.islet || l.area < 150;
  const share = (lo: number, hi = Infinity): Wish => (l) => l.share >= lo && l.share <= hi;
  const all = (...ws: Wish[]): Wish => (l) => ws.every((w) => w(l));
  const not = (w: Wish): Wish => (l) => !w(l);
  const any: Wish = () => true;
  const islet: Wish = (l) => l.islet;
  const landOf = (n: number): number => placed.find((q) => q.n === n)?.landmass ?? -1;

  const early = band('wilds', 'survivors');
  pick(2, REACH.near, [all(early, noTown, small), all(early, noTown), any], 'rock');
  pick(3, REACH.near, [all(early, noTown, not(small)), all(early, noTown, small), all(early, noTown), any], 'headland');
  pick(4, REACH.far, [all(share(0.3, 0.65), noTown, islet), all(share(0.3, 0.65), noTown), any], 'rock');
  if (!placed.some((q) => q.n === 5)) pick(5, REACH.far, [share(0.5, 0.65), any], 'headland');
  if (!placed.some((q) => q.n === 6)) pick(6, REACH.far, [share(0.5, 0.65), any], 'headland');
  const iron = band('iron-fleet');
  pick(7, REACH.far, [all(iron, not(islet)), iron, share(0.5)], 'headland');
  const seven = landOf(7);
  const other: Wish = (l) => l.id !== seven;
  pick(8, REACH.far, [all(iron, not(islet), other), all(iron, other), all(iron, not(islet)), iron, share(0.5)], 'headland');
  const grey = band('grey-court');
  const greyLands = plan.lands.filter((l) => grey(l) && !barred.has(l.id));
  const gate = (greyLands.some((l) => !l.islet) ? greyLands.filter((l) => !l.islet) : greyLands).sort((a, b) => dist(a, plan.capital) - dist(b, plan.capital))[0]?.id ?? -1;
  const nine = [all(grey, not(islet), (l: PlanLand) => l.id !== gate), all(grey, not(islet)), grey, share(0.5)];
  pick(9, REACH.far, nine, 'headland');
  pick(10, REACH.far, [(l) => l.id === gate, ...nine], 'headland');

  return placed.sort((a, b) => a.n - b.n);
}

/** Which landmass each column of land belongs to, from the plan's landmasses (each one piece of land). */
function ownerOf(plan: WorldPlan, height: Uint8Array): Int32Array {
  const size = plan.size;
  const owner = new Int32Array(size * size).fill(-1);
  for (const l of plan.lands) {
    // A column of its land nearest its middle, inside its box.
    let seed = -1, bd = Infinity;
    for (let z = l.box[1]; z < l.box[3]; z++) for (let x = l.box[0]; x < l.box[2]; x++) {
      const c = x + z * size;
      const d = Math.hypot(x - l.x, z - l.z);
      if (height[c]! > 0 && owner[c] < 0 && d < bd) [bd, seed] = [d, c];
    }
    if (seed < 0) continue;
    const q = [seed];
    owner[seed] = l.id;
    for (let h = 0; h < q.length; h++) {
      const c = q[h]!;
      const x = c % size;
      for (const m of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, c - size, c + size]) {
        if (m < 0 || m >= size * size || owner[m]! >= 0 || height[m] === 0) continue;
        owner[m] = l.id;
        q.push(m);
      }
    }
  }
  return owner;
}

/** (Slice 01c) The first wonder's number in the chain: the wonders' lights follow the Great one, in the chart's order. */
export const WONDER_N = 12;

/**
 * (Slice 01c) The wonders' lights, dark until she lights them with E for gold (Slice 01's plan: `wonder-<id>`, kept
 * out of the chase and drawn without a beacon tower). Each built wonder has one, its number WONDER_N on in the
 * chart's order; but the Great Lighthouse's is the chain's Great one (World 04: GREAT_N, 'great', kind 'great', which
 * takes the place of the one on the capital's headland). It stands where she can come up beside it: the first open-sea column
 * (OPEN_SEA from land) out from its light toward the fire, on the line between them, so E is at the wonder's foot
 * on the side she sails in from. Pure: reads the wonders and the terrain.
 */
export function wonderLights(wonders: readonly { id: string; built: boolean; light?: { x: number; z: number } }[], height: Uint8Array, size: number, fire: P): WorldLighthouse[] {
  const dl = distanceToLand(height, size, OPEN_SEA + 1);
  const out: WorldLighthouse[] = [];
  let n = WONDER_N;
  for (const w of wonders) {
    // (World 04) The Great Lighthouse's light is the chain's Great one (GREAT_N), moved from the near sea to its foot.
    const great = w.id === 'great-lighthouse';
    const num = great ? GREAT_N : n++;
    if (!w.built || !w.light) continue;
    const { x: lx, z: lz } = w.light;
    const len = Math.hypot(fire.x - lx, fire.z - lz) || 1;
    const ux = (fire.x - lx) / len, uz = (fire.z - lz) / len;
    let foot: P | null = null;
    for (let r = 1; r < len && !foot; r++) {
      const x = Math.round(lx + ux * r), z = Math.round(lz + uz * r);
      if (x >= 0 && z >= 0 && x < size && z < size && dl[x + z * size]! >= OPEN_SEA) foot = { x, z };
    }
    if (foot) out.push({ n: num, id: great ? GREAT_ID : `wonder-${w.id}`, x: foot.x, z: foot.z, landmass: -1, kind: great ? 'great' : 'wonder', off: foot });
  }
  return out;
}
