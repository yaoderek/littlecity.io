// A raid's longship out of the mist (design 11.1; docs/lights/CONTRACTS.md, Stage 3). Owner: Defence.
//
// The base game's raid (src/life/raid/site.ts) brings its longship in from beyond the edge of the map.
// Empire's map is wide and the raiders come out of the mist: the rules say from where (`from`, a column
// beyond the edge of the player's light) and how soon they land (`landsIn` seconds). `outOfTheMist` re-plans
// the planned site's way in: from the open water nearest `from` to its turning point, cut to what can be
// sailed in the time (never shorter than MIN_WAY, so the sail is seen coming), and the seconds left over
// are the warning: the sail lies on the horizon that long first (`Raid.holdFor`). It leaves the way it came,
// back into the mist. Pure: the same site, field and column always give the same way.

import { SIZE_X, SIZE_Z } from '@/core/grid';
import type { RaidSite } from '@/life/raid/site';
import { chaikin, costAt, graphFrom, pathAt, pathClear, pathOf, routeTo, type Graph, type Path, type Pt, type SeaField } from '@/rules/life/ship-routes';
import { RAID } from '@/style/raid';

/** The shortest way in, cells: the sail is always seen coming. */
export const MIN_WAY = 10;

/** The angle from a to b, -π to π. */
const turnOf = (a: number, b: number): number => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

/**
 * Seconds from the start of a way in `length` cells long to the bow on the sand (src/life/raid/raid.ts
 * moveShip): sailing (and slowing over the last six cells), spinning about `spin` radians at the turning
 * point, rowing in `rowIn` cells.
 */
export function landingSeconds(length: number, spin: number, rowIn: number): number {
  return length / RAID.sail + 2.2 + Math.abs(spin) / RAID.spin + rowIn / RAID.row + 0.9;
}

/** The last `most` cells of a path (all of it if it is shorter). */
export function tailOf(p: Path, most: number): Path {
  if (p.length <= most) return p;
  const s = p.length - most;
  const a = pathAt(p, s);
  const pts: Pt[] = [[a.x, a.z]];
  p.points.forEach((q, i) => {
    if (p.cum[i]! > s + 1e-6) pts.push(q);
  });
  return pathOf(pts);
}

/** The open-water column nearest (x, z) that a hull can sail from to the graph's source; null if none. */
function nearestReachable(g: Graph, x: number, z: number): Pt | null {
  let best = -1, bd = Infinity;
  // (The graph holds the box it was searched in, not the map: ship-routes.ts `Graph`.)
  const at = (i: number): Pt => [g.x0 + (i % g.w) + 0.5, g.z0 + Math.floor(i / g.w) + 0.5];
  for (let i = 0; i < g.cost.length; i++) {
    if (g.cost[i] === Infinity) continue;
    const [cx, cz] = at(i);
    const d = (cx - x) ** 2 + (cz - z) ** 2;
    if (d < bd) [bd, best] = [d, i];
  }
  return best < 0 ? null : at(best);
}

/**
 * The site with its way in from the mist at `from`, landing in about `landsIn` seconds, and the seconds the
 * sail is held on the horizon first. A boats raid, or one with no way from the mist, is left as it was.
 * `seen` (Fighting 03b, a raid kept to its plan): the way in is cut to its last `seen` cells, off the landing
 * shore in sight, and `tail` is the seconds from its end to the keel on the sand (spinning about, rowing in).
 * `sees` (Fighting 48): whether she has a place in her sight now: the way in begins further out, out of it, as far as the
 * time there is lets it; it leaves all the way out.
 */
export function outOfTheMist(site: RaidSite, field: SeaField, from: { x: number; z: number }, landsIn: number, seen?: number, sees?: (x: number, z: number) => boolean): { site: RaidSite; hold: number; tail: number } {
  const turn = site.voyage.turn, beached = site.beached;
  if (site.kind !== 'landing' || !beached) return { site, hold: 0, tail: 0 };
  const r = site.hull.halfBeam + 0.22;
  const g = graphFrom(field, [turn.x, turn.z], r);
  const fx = Math.max(0, Math.min(SIZE_X - 1, from.x)), fz = Math.max(0, Math.min(SIZE_Z - 1, from.z));
  const start = costAt(g, Math.floor(fx), Math.floor(fz)) < Infinity ? ([Math.floor(fx) + 0.5, Math.floor(fz) + 0.5] as Pt) : nearestReachable(g, fx, fz);
  if (!start) return { site, hold: 0, tail: 0 };
  const route = routeTo(g, [turn.x, turn.z], start);
  if (!route || route.length < 2) return { site, hold: 0, tail: 0 };
  let way = pathOf([...route].reverse());
  // Rounded where the rounding stays clear of the land.
  const round = pathOf(chaikin(way.points, 2));
  if (pathClear(field, site.hull, round, 0.06, 0, Math.max(0, round.length - 1))) way = round;
  const rowIn = Math.hypot(beached.x - turn.x, beached.z - turn.z);
  const spin = turnOf(pathAt(way, way.length).yaw, beached.yaw);
  const most = Math.max(MIN_WAY, seen ?? (landsIn - landingSeconds(0, spin, rowIn)) * RAID.sail);
  const all = way, time = (landsIn - landingSeconds(0, spin, rowIn)) * RAID.sail;
  way = tailOf(all, most);
  for (let m = most + 3; sees && way.length < all.length && m <= time + 2; m += 3) {
    const [x, z] = way.points[0]!;
    if (!sees(x, z)) break;
    way = tailOf(all, Math.min(m, Math.max(most, time)));
  }
  const tail = landingSeconds(0, spin, rowIn) - 2.2;
  const hold = Math.max(0, landsIn - landingSeconds(way.length, spin, rowIn));
  // Away the way it came: back into the mist.
  const leave = pathOf([...(sees ? all : way).points].reverse());
  return { site: { ...site, voyage: { arrive: way, turn, leave } }, hold, tail };
}

/** (Platform 37) `outOfTheMist` clear of the wrecks too, where such a way is (`wrecks`: their columns); else as the land alone lets it. */
export function clearOfWrecks(site: RaidSite, field: (more: readonly number[]) => SeaField, wrecks: readonly number[], from: { x: number; z: number }, landsIn: number, seen?: number, sees?: (x: number, z: number) => boolean): ReturnType<typeof outOfTheMist> {
  const way = wrecks.length ? outOfTheMist(site, field(wrecks), from, landsIn, seen, sees) : null;
  return way && way.site !== site ? way : outOfTheMist(site, field([]), from, landsIn, seen, sees);
}
