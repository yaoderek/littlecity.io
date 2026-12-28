// (Sea 53) Where a trader's cog can lie at the player's Docks: along any side or end of any of them. Owner: Sea.
// Pure: the Docks, what is solid, the hulls lying there, the yards' slips, and the open sea she comes from.
//
// Every edge of a Dock with water beside it is looked at. She lies alongside it (EDGE off it), bow either way, where:
//   her hull is clear of everything solid (land, piers, quays, wrecks) and ROOM off every hull lying there
//   she is off every slip and the water a new ship runs out over (`slips`)
//   each of the player's ships there keeps a way out (`leaves`: one it had without her)
//   she can sail in: straight, or straight in at the end after a slant from further out, her whole hull clear all along
// The best of them first: near the fire, against a good length of Dock, along a side sooner than across an end, at a
// pier sooner than at a shipyard.

import { hullGap, hullOf, overlapOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';

/** Water between her side and the Dock's edge, and between her and another hull (columns). */
const EDGE = 0.5;
const ROOM = 0.8;
/** Water she keeps from other hulls as she comes in. */
const PASS = 0.35;
/** Docks further than this from the fire are not the landing's. */
const REACH = 60;
/** How far past a slip's end the water is kept open for a launch, and how much wider than the slip. */
const LAUNCH = 12;
const LAUNCH_SIDE = 0.35;
/** A ship's way out is looked at this far (columns). */
const LEAVE = 7;

export interface Slip {
  /** The middle of its land end, the way out (a unit step), its length and width. */
  x: number;
  z: number;
  dx: number;
  dz: number;
  n: number;
  w: number;
}

export interface AnyBerth {
  x: number;
  z: number;
  /** The place() heading of her bow. */
  yaw: number;
  /** From the Dock out to her (a unit step). */
  out: { x: number; z: number };
  /** The Dock column beside her middle (its middle, world units). */
  deck: { x: number; z: number };
  /** Her way's last points: where she turns in from open water, then to the berth. */
  run: { x: number; z: number }[];
}

export interface Shoreside {
  size: number;
  fire: { x: number; z: number };
  /** Sound Docks at the sea's level a visitor may lie at, and the yards' own among them. */
  docks: ReadonlySet<number>;
  yards: ReadonlySet<number>;
  lit(x: number, z: number): boolean;
  solid: Solid;
  /** Open water she reaches from the sea. */
  open(c: number): boolean;
  others: readonly HullBox[];
  slips: readonly Slip[];
}

const degrees = (yaw: number): number => ((((yaw * 180) / Math.PI + 180) % 360) + 360) % 360;
const [LONG, BEAM] = hullOf('cog');
const cog = (x: number, z: number, yaw: number): HullBox => ({ x, z, heading: degrees(yaw), long: LONG, beam: BEAM });

/** The water a slip's launches need: the slip and LAUNCH columns past its end. */
function launchWater(s: Slip): HullBox {
  const long = s.n + LAUNCH;
  return { x: s.x + (s.dx * long) / 2, z: s.z + (s.dz * long) / 2, heading: degrees(Math.atan2(s.dx, s.dz)), long, beam: s.w + 2 * LAUNCH_SIDE };
}

/** The ways out a ship lying there has: ahead, astern, or a step to either side and then either way. */
function leaves(o: HullBox, clear: (b: HullBox) => boolean): boolean[] {
  const a = (o.heading * Math.PI) / 180, fx = -Math.sin(a), fz = -Math.cos(a), step = o.beam + 0.6;
  return [0, 1, -1].flatMap((side) =>
    [1, -1].map((dir) => {
      const sx = o.x - fz * side * step, sz = o.z + fx * side * step;
      if (side !== 0 && !clear({ ...o, x: sx, z: sz })) return false;
      for (let d = 1; d <= LEAVE; d++) if (!clear({ ...o, x: sx + fx * dir * d, z: sz + fz * dir * d })) return false;
      return true;
    }),
  );
}

/** Whether she can still lie there: nothing built in it, no hull in it. */
export function standsClear(b: { x: number; z: number; yaw: number }, solid: Solid, others: readonly HullBox[]): boolean {
  const box = cog(b.x, b.z, b.yaw);
  return depthIn(solid, box) <= SOLID_TOL && others.every((o) => hullGap(box, o) >= PASS);
}

/** Her ways in, nearest the plainest first: (back along her line, out from the Dock) of each point, from the berth back. */
const RUNS: readonly (readonly [number, number])[][] = [
  ...[7, 9, 12, 16].map((r) => [[r, 0]] as [number, number][]),
  ...[4, 6, 9].flatMap((k) => [3.5, 6].map((s) => [[s, 0], [s + k, k * 0.6]] as [number, number][])),
  ...[4, 6, 9].map((k) => [[3.5, 0], [6, 1.8], [6 + k * 0.4, 1.8 + k]] as [number, number][]),
];

/** Every berth she could take and every way in to it, the best first (made as they are asked for: the first is usually all that is needed). */
export function* anyBerth(s: Shoreside): Generator<AnyBerth, void> {
  const { size, docks } = s;
  const has = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && docks.has(x + z * size);
  const launches = s.slips.map(launchWater);
  const tried: { x: number; z: number; ox: number; oz: number; score: number }[] = [];
  for (const c of docks) {
    const x = c % size, z = (c - x) / size, d = Math.hypot(x - s.fire.x, z - s.fire.z);
    if (d > REACH || !s.lit(x, z)) continue;
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (has(x + ox, z + oz) || s.solid(x + ox + 0.5, z + oz + 0.5)) continue;
      // How much of her side lies along Docks: five columns of it at most.
      let along = 0;
      for (let k = -2; k <= 2; k++) if (has(x + oz * k, z + ox * k) && !has(x + ox + oz * k, z + oz + ox * k)) along++;
      // Across an end: Docks run straight back from here further than they run along her.
      let deep = 1;
      while (deep < 5 && has(x - ox * deep, z - oz * deep)) deep++;
      tried.push({ x, z, ox, oz, score: d * 0.5 + (5 - along) * 1.2 + (deep > along ? 3 : 0) + (s.yards.has(c) ? 12 : 0) });
    }
  }
  tried.sort((a, b) => a.score - b.score || a.x - b.x || a.z - b.z || a.ox - b.ox);
  const free = (b: HullBox): boolean => depthIn(s.solid, b) <= SOLID_TOL;
  const near = new Map<HullBox, boolean[]>();
  for (const t of tried) {
    const off = 0.5 + EDGE + BEAM / 2, x = t.x + 0.5 + t.ox * off, z = t.z + 0.5 + t.oz * off;
    const side = cog(x, z, Math.atan2(t.oz, t.ox));
    if (!free(side) || s.others.some((o) => hullGap(side, o) < ROOM) || launches.some((l) => overlapOf(side, l) > 0)) continue;
    // None of the player's ships there is shut in.
    const shut = s.others.some((o) => {
      if (Math.hypot(o.x - x, o.z - z) > LEAVE + (o.long + LONG) / 2 + 3) return false;
      const rest = s.others.filter((q) => q !== o && Math.hypot(q.x - o.x, q.z - o.z) < LEAVE + (q.long + o.long) / 2 + 3);
      let had = near.get(o);
      if (!had) near.set(o, (had = leaves(o, (b) => free(b) && rest.every((q) => overlapOf(b, q) === 0))));
      if (!had.includes(true)) return false;
      const now = leaves(o, (b) => overlapOf(b, side) === 0);
      return !had.some((ok, i) => ok && now[i]);
    });
    if (shut) continue;
    // Bow to the shore if she can (the way Docks run back to it), else the other way about.
    const ways = [[t.oz, t.ox], [-t.oz, -t.ox]].map(([fx, fz]) => ({ fx: fx!, fz: fz!, d: Math.hypot(x + fx! * 4 - s.fire.x, z + fz! * 4 - s.fire.z) })).sort((a, b) => a.d - b.d);
    for (const run of RUNS) {
      for (const { fx, fz } of ways) {
        const pts = [[0, 0] as const, ...run].map(([b, o]) => ({ x: x - fx * b + t.ox * o, z: z - fz * b + t.oz * o })).reverse();
        const p0 = pts[0]!, cx = Math.floor(p0.x), cz = Math.floor(p0.z);
        if (cx < 1 || cz < 1 || cx >= size - 1 || cz >= size - 1 || !s.open(cx + cz * size)) continue;
        let clear = true;
        for (let i = 1; clear && i < pts.length; i++) {
          const a = pts[i - 1]!, b = pts[i]!, n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5), yaw = Math.atan2(b.x - a.x, b.z - a.z);
          for (let k = 0; clear && k <= n; k++) {
            const box = cog(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, yaw);
            clear = free(box) && s.others.every((o) => hullGap(box, o) >= PASS);
          }
        }
        if (!clear) continue;
        yield { x, z, yaw: Math.atan2(fx, fz), out: { x: t.ox, z: t.oz }, deck: { x: t.x + 0.5, z: t.z + 0.5 }, run: pts };
      }
    }
  }
}

/** From a Dock back over the Docks to the land: the columns, that Dock first and the land last (null: they touch none). */
export function backToLand(from: { x: number; z: number }, docks: ReadonlySet<number>, size: number, land: (c: number) => boolean): number[] | null {
  const start = Math.floor(from.x) + Math.floor(from.z) * size;
  const came = new Map<number, number>([[start, -1]]);
  for (const c of came.keys()) {
    if (land(c)) {
      const out: number[] = [];
      for (let q = c; q >= 0; q = came.get(q)!) out.push(q);
      return out.reverse();
    }
    const x = c % size;
    for (const m of [x > 0 ? c - 1 : -1, x < size - 1 ? c + 1 : -1, c - size, c + size]) if (m >= 0 && m < size * size && !came.has(m) && (docks.has(m) || land(m))) came.set(m, c);
  }
  return null;
}
