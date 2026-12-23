// Where the player's ships lie in, and their way out and in (Sea order 06b). Owner: Sea. Pure: a pier (the home
// pier the quay is, or a yard's slip), the world's water and what lies there already; no stage, no clock.
//
// The one rule is src/empire/lights/sea/berths.ts: each idle ship lies alongside at her own berth, from the pier's
// end back toward the shore, never on the pier, never on another hull (the first boat, the trader's cog, a ship of
// hers): a place the world refuses is passed over (`berths`' `fits`). Casting off she steps out sideways into her
// side's fairway and runs out along it past the pier's end (`castOff`); coming in, the same backwards (`comeIn`);
// while another ship is under way in that side's lane she waits (`laneClear`).
//
// ./fleet.system.ts lies them where `harbourLies` says, sails the ways `wayOut` and `wayIn` give, and holds a ship
// at her berth while `laneClear` says no. ./harbour.test.ts walks a cast-off at the poses the fleet draws.

import type { ShipKind } from '@/empire/lights-api';
import { berths, castOff, comeIn, type BerthKind, type Lie, type Pier } from '@/empire/lights/sea/berths';
import { hullsWithin, hullOf, type HullBox, type Solid } from '@/empire/voyage/sailing';
import { depthIn, SOLID_TOL } from '@/empire/voyage/solid';
import type { Lane } from '@/empire/voyage/keepoff';
import type { YardGeo } from '@/life/town/chains/shipyard';

/** A ship's kind in the berth rule's words. */
export const berthKind = (kind: ShipKind): BerthKind => kind;

/** Water kept between a berthed hull and another lying there already (columns, edge to edge). */
export const LIE_GAP = 0.5;

/** A yard's slip as a pier: its land end's middle, the way out, its length; three wide with both side decks. */
export function pierOfYard(g: YardGeo): Pier {
  const w = g.right.length ? 3 : g.left.length ? 2 : 1;
  return { x: g.ox, z: g.oz, dx: g.sx, dz: g.sz, n: g.n, w };
}

/**
 * The home pier from the quay's head (the dock column her plank comes down on, world columns) back along the dock to
 * the shore: its land end, the way out, its length and how many columns across it is at the head. Null: no dock there.
 */
export function pierOfHead(head: { x: number; z: number }, dock: (x: number, z: number) => boolean, land: (x: number, z: number) => boolean): Pier | null {
  const hx = Math.floor(head.x), hz = Math.floor(head.z);
  if (!dock(hx, hz)) return null;
  // Toward the shore: the neighbour that runs on as dock and reaches land the soonest (a plain jetty has one).
  let best: { lx: number; lz: number; n: number } | null = null;
  for (const [lx, lz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    let n = 1;
    while (n < 40 && dock(hx + lx * n, hz + lz * n)) n++;
    if (!land(hx + lx * n, hz + lz * n)) continue;
    // The way out past the head must be open water (not the pier's own side).
    if (dock(hx - lx, hz - lz) || land(hx - lx, hz - lz)) continue;
    if (!best || n < best.n) best = { lx, lz, n };
  }
  if (!best) return null;
  const { lx, lz, n } = best;
  // Across at the head: the dock columns either side, contiguous.
  const ax = -lz, az = lx;
  let a = 0, b = 0;
  while (a < 3 && dock(hx + ax * (a + 1), hz + az * (a + 1))) a++;
  while (b < 3 && dock(hx - ax * (b + 1), hz - az * (b + 1))) b++;
  const mid = (a - b) / 2;
  const cx = hx + 0.5 + ax * mid, cz = hz + 0.5 + az * mid;
  return { x: cx + lx * (n - 0.5), z: cz + lz * (n - 0.5), dx: -lx || 0, dz: -lz || 0, n, w: 1 + a + b };
}

/** A hull at a lie, as the voyage's boxes have it (the drawn hull, never the rule's roomier one). */
export function boxOf(kind: ShipKind, x: number, z: number, yaw: number): HullBox {
  const [long, beam] = hullOf(kind);
  return { x, z, heading: headingOf(yaw), long, beam };
}

/**
 * Where each idle ship lies at this pier (in the order given; the ones in first keep the berths nearest the end):
 * never in anything solid (land, a pier, a quay), never within `gap` (LIE_GAP unless given) of a hull lying there
 * already (`others`), nor of one another, and (if given) only in the player's light.
 */
export function harbourLies<Id>(p: Pier, ships: readonly { id: Id; kind: ShipKind }[], solid: Solid | null, others: readonly HullBox[], lit: (x: number, z: number) => boolean = () => true, gap = LIE_GAP): Lie<Id>[] {
  const laid: HullBox[] = [];
  const kinds = new Map(ships.map((s) => [s.id, s.kind]));
  const out = berths(p, ships.map((s) => ({ id: s.id, kind: berthKind(s.kind) })), (l) => {
    const box = boxOf(kinds.get(l.id)!, l.x, l.z, l.yaw);
    if (solid && depthIn(solid, box) > SOLID_TOL) return false;
    if (!lit(l.x, l.z)) return false;
    for (const o of [...others, ...laid]) if (hullsWithin(box, o, gap)) return false;
    // (A place that fits is taken: `berths` lays them in order, so the next keeps off her.)
    laid.push(box);
    return true;
  });
  return out;
}

/** The place() yaw of a pose given in the helm's degrees, and back. */
export const headingOf = (yaw: number): number => ((((yaw * 180) / Math.PI + 180) % 360) + 360) % 360;

/** Her way out from her berth: off the berth sideways into the fairway, along it to the lane's end (points). */
export function wayOut(p: Pier, lie: Lie<unknown>): { x: number; z: number }[] {
  const out = castOff(p, lie);
  return lie.at === 'anchorage' ? [out(0)] : [out(0), out(0.25), out(1)];
}

/** Her way in to her berth from the lane's end: along the fairway abreast of her berth, then in sideways (points). */
export function wayIn(p: Pier, lie: Lie<unknown>): { x: number; z: number }[] {
  const back = comeIn(p, lie);
  return lie.at === 'anchorage' ? [back(1)] : [back(0), back(0.75), back(1)];
}

/** The lane's end (her first point under way out, her last before coming in): two columns past the pier's end. */
export const laneEnd = (p: Pier, lie: Lie<unknown>): { x: number; z: number } => castOff(p, lie)(1);


/**
 * A lane along points (the Keeper's: where at `s` columns along, her heading in the helm's degrees): along each piece
 * she faces the way it runs, but on a piece given a heading (`fixed[i]`) she keeps that one (stepping sideways off or
 * on to her berth, backing out along the fairway). Answers the lane, its length and where each point lies along it.
 */
export function lineLane(pts: readonly { x: number; z: number }[], fixed: readonly (number | null)[] = []): { lane: Lane; length: number; at: number[] } {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.z - pts[i - 1]!.z));
  const length = at[at.length - 1]!;
  const lane: Lane = (s) => {
    if (pts.length < 2) return { x: pts[0]?.x ?? 0, z: pts[0]?.z ?? 0, heading: fixed[0] ?? 0 };
    const d = Math.max(0, Math.min(length, s));
    let i = 1;
    while (i < at.length - 1 && at[i]! < d) i++;
    const a = pts[i - 1]!, b = pts[i]!;
    const seg = Math.max(1e-6, at[i]! - at[i - 1]!);
    const t = Math.min(1, (d - at[i - 1]!) / seg);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, heading: fixed[i - 1] ?? headingOf(Math.atan2(b.x - a.x, b.z - a.z)) };
  };
  return { lane, length, at };
}

/**
 * Her way in to her berth from where she is (`from`): to the lane's end, then along the fairway bow first and in
 * sideways, her heading kept. `laneFrom`: columns along it where her side's lane begins.
 */
export function berthWayIn(from: { x: number; z: number }, p: Pier, lie: Lie<unknown>): { lane: Lane; length: number; laneFrom: number } {
  const pts = [from, ...wayIn(p, lie)];
  const yaw = headingOf(lie.yaw);
  // (The last piece, abreast of her berth into it, is sideways: she keeps her heading.)
  const fixed = pts.map((_, i) => (i === pts.length - 2 && lie.at === 'berth' ? yaw : null));
  const w = lineLane(pts, fixed);
  return { lane: w.lane, length: w.length, laneFrom: w.at[1] ?? 0 };
}

/** Her way out from her berth: sideways into the fairway, then stern first along it to the lane's end, her heading kept. */
export function berthWayOut(p: Pier, lie: Lie<unknown>): { lane: Lane; length: number } {
  const pts = wayOut(p, lie);
  const yaw = headingOf(lie.yaw);
  const w = lineLane(pts, pts.map(() => yaw));
  return { lane: w.lane, length: w.length };
}
