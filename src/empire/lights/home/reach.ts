// People start from the first town (Home 03b): which homes the town's people can get to. Owner: Home.
//
// New people land only at the first town's pier: the landing beside the fire, where the boats come in (before
// a fire is lit, where trade lands: a pier, else the first producer, else the first home). A home is reached
// when a walk leads from there to its door over the town's walking graph (`nav.part`: bridges, docks and
// stairs count; water and cliffs do not). Its people may also come by boat: `embark` takes people with no
// home aboard at the pier, `land` sets them down somewhere, and every home within LANDED_REACH steps on foot
// of a place landed at counts as reached from then on.
//
// The town's people fill its reached homes in the order the homes were built; an unreached home stays empty
// and the people it would hold wait at the pier with no home (still the town's people, counted as before).
//
// Kept in Home's bag of the save (`s.content['@home'].reach`): who is carried and the places landed at. An
// old save (one with play behind it and no `reach`) keeps every person it had: at its first look with a
// walking graph, each lived-in home no walk reaches has its door counted as a place landed at. Without a
// walking graph (between an edit and its dressing) the last look's answer stands, and a home it did not see
// counts as reached until the dressing comes.

import { type CellKey, key, keyX, keyY, keyZ } from '@/core/grid';
import type { NavGraph } from '@/resolve/plan';
import type { Unreached } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { walkOut } from './hands';
import { HOME_BAG } from './ideas';
import type { Home } from './staff';
import { LANDED_REACH, LANDING_NEAR } from './tuning';


/** What the save keeps. `keep`: an old save, whose lived-in homes are kept at the next look with a walking graph. */
interface ReachBag {
  landed: CellKey[];
  carried: number;
  keep?: boolean;
}

export interface Reach {
  /** Whether the home is reached (a walk from the pier, or near a place landed at). */
  reached(home: Home): boolean;
  /** The homes lived in now: the reached ones, filled in order, by the people not aboard. */
  lived(): Home[];
  /** How many of each lived-in home's beds are taken, by home id. */
  filled(): Map<number, number>;
  unreached(): Unreached[];
  /** People of the town with no home (not aboard). */
  homeless(): number;
  carrying(): number;
  embark(n: number): number;
  land(n: number, at: CellKey): number;
}

/** How many levels above or below a door with no walk of its own its people may step out. */
const DOOR_LEVELS = 3;

/** As `nodeNear` (nearest column within r, then the lowest), by looking cells up rather than going through every node. */
function nodeNearBy(nav: NavGraph, x: number, z: number, r: number): number | null {
  let best: number | null = null;
  let bd = r * r + 1e-9;
  for (let dx = -r; dx <= r; dx++)
    for (let dz = -r; dz <= r; dz++) {
      const d = dx * dx + dz * dz;
      if (d > bd || x + dx < 0 || z + dz < 0) continue;
      for (let y = 0; y < 64; y++) {
        const n = nav.nodeAt.get(key(x + dx, y, z + dz));
        if (n === undefined) continue;
        if (d < bd || (best !== null && y < keyY(nav.nodes[best]!.cell))) {
          bd = d;
          best = n;
        }
        break;
      }
    }
  return best;
}

const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function reachOf(ctx: Ctx): Reach {
  const s = ctx.s;
  /**
   * Home's `reach`, read so that a missing or broken part never throws. Written into the save only when it first
   * matters (a look with a walking graph, or people carried), so a save that never got so far is left untouched.
   */
  let held: ReachBag | null = null;
  function read(): ReachBag {
    const b = s.content[HOME_BAG] as Record<string, unknown> | undefined;
    const r = (b && typeof b === 'object' && !Array.isArray(b) ? b.reach : undefined) as Partial<ReachBag> | undefined;
    if (r && typeof r === 'object' && Array.isArray(r.landed) && r.landed.every((c) => typeof c === 'number' && Number.isFinite(c)) && typeof r.carried === 'number') {
      if (r.carried > s.people || r.carried < 0 || !Number.isInteger(r.carried)) r.carried = Math.max(0, Math.min(s.people, Math.floor(num(r.carried, 0))));
      return r as ReachBag;
    }
    if (held) return held;
    const ok = r && typeof r === 'object';
    const landed = ok && Array.isArray(r.landed) ? r.landed.filter((c): c is CellKey => typeof c === 'number' && Number.isFinite(c)) : [];
    held = { landed, carried: Math.max(0, Math.min(s.people, Math.floor(num(ok ? r.carried : 0, 0)))) };
    // No `reach` at all: a new game (nothing played yet) starts clean; an old save keeps its homes.
    if ((!ok && s.played > 0) || (ok && (r as ReachBag).keep === true)) held.keep = true;
    return held;
  }
  /** The same, written into Home's bag of the save. */
  function bag(): ReachBag {
    const r = read();
    let b = s.content[HOME_BAG] as Record<string, unknown> | undefined;
    if (!b || typeof b !== 'object' || Array.isArray(b)) b = s.content[HOME_BAG] = {} as Record<string, unknown>;
    if (b.reach !== r) b.reach = r;
    held = null;
    return r;
  }

  /** The last answer: the walking graph it was found on, the landings it counted, and the home ids it reached. */
  let last: { nav: unknown; landed: number; fx: number | null; fz: number | null; homes: number; reached: Set<number>; seen: Set<number> } | null = null;
  /** filled()'s last answer, and what it was found from. */
  let fill: { reached: Set<number> | null; people: number; carried: number; beds: number; out: Map<number, number> } | null = null;

  /**
   * Where a home's people step out: its door's node, as the walks have it; a home whose door is on no walk (a
   * door against a wall or a slope) steps out wherever a walk comes within LANDING_NEAR columns of it.
   */
  function doorNodes(h: Home): number[] {
    const nav = ctx.walks.nav!;
    const d = ctx.walks.door.get(h.id) ?? nav.nodeAt.get(h.door);
    if (d !== undefined) return [d];
    // Within LANDING_NEAR columns and DOOR_LEVELS levels of the door.
    const x = keyX(h.door), y = keyY(h.door), z = keyZ(h.door);
    const out: number[] = [];
    for (let dy = -DOOR_LEVELS; dy <= DOOR_LEVELS; dy++) {
      if (y + dy < 0) continue;
      for (let dx = -LANDING_NEAR; dx <= LANDING_NEAR; dx++)
        for (let dz = -LANDING_NEAR; dz <= LANDING_NEAR; dz++) {
          const n = nav.nodeAt.get(key(x + dx, y + dy, z + dz));
          if (n !== undefined) out.push(n);
        }
    }
    return out;
  }

  function find(): Set<number> | null {
    const nav = ctx.walks.nav;
    if (!nav || nav.nodes.length === 0) return last?.reached ?? null;
    if (last && last.nav === nav && last.fx === s.fire.x && last.fz === s.fire.z && last.homes === ctx.homeList.length) {
      const r = read();
      if (!r.keep && r.landed.length === last.landed) return last.reached;
    }
    const b = bag();
    const homes = ctx.homeList;
    // From the pier: its node's connected part.
    let start: number | null = null;
    if (s.fire.x !== null && s.fire.z !== null) start = nodeNearBy(nav, s.fire.x, s.fire.z, LANDING_NEAR);
    else {
      const c = ctx.landingAt();
      if (c !== null) start = nav.nodeAt.get(c) ?? nodeNearBy(nav, keyX(c), keyZ(c), LANDING_NEAR);
    }
    const reached = new Set<number>();
    const doors = new Map<number, number[]>();
    for (const h of homes) doors.set(h.id, doorNodes(h));
    if (start === null) {
      // No pier and no fire: no walk can be judged; every home is reached (the town before its landing).
      for (const h of homes) reached.add(h.id);
    } else {
      const part = nav.part[start];
      for (const h of homes) if (doors.get(h.id)!.some((d) => nav.part[d] === part)) reached.add(h.id);
    }
    // An old save: each lived-in home no walk reaches is a place landed at (in the order homes fill).
    if (b.keep) {
      let left = Math.min(s.people - b.carried, ctx.homes);
      for (const h of homes) {
        if (left <= 0) break;
        left -= Math.min(left, h.cap);
        if (!reached.has(h.id) && !b.landed.includes(h.door)) b.landed.push(h.door);
      }
      delete b.keep;
    }
    // Near a place landed at.
    if (b.landed.length > 0) {
      const starts: number[] = [];
      for (const c of b.landed) {
        const n = nav.nodeAt.get(c) ?? nodeNearBy(nav, keyX(c), keyZ(c), LANDING_NEAR);
        if (n !== null) starts.push(n);
      }
      const near = walkOut(nav, starts, LANDED_REACH);
      for (const h of homes) if (doors.get(h.id)!.some((d) => near.has(d))) reached.add(h.id);
    }
    last = { nav, landed: b.landed.length, fx: s.fire.x, fz: s.fire.z, homes: homes.length, reached, seen: new Set(homes.map((h) => h.id)) };
    return reached;
  }

  function reached(h: Home): boolean {
    const r = find();
    if (!r) return true;
    // Without a walking graph, a home the last look did not see counts as reached until the dressing comes.
    if (!ctx.walks.nav && last && !last.seen.has(h.id)) return true;
    return r.has(h.id);
  }

  function filled(): Map<number, number> {
    const r = find();
    const carried = read().carried;
    if (fill && ctx.walks.nav && fill.reached === r && fill.people === s.people && fill.carried === carried && fill.beds === ctx.homes) return fill.out;
    const out = new Map<number, number>();
    let left = Math.max(0, Math.min(s.people - carried, ctx.homes));
    for (const h of ctx.homeList) {
      if (left <= 0) break;
      if (!reached(h)) continue;
      const k = Math.min(left, h.cap);
      out.set(h.id, k);
      left -= k;
    }
    fill = { reached: r, people: s.people, carried, beds: ctx.homes, out };
    return out;
  }

  function lived(): Home[] {
    const f = filled();
    return ctx.homeList.filter((h) => f.has(h.id));
  }

  function homeless(): number {
    let housed = 0;
    for (const k of filled().values()) housed += k;
    return Math.max(0, Math.min(s.people, ctx.homes) - read().carried - housed);
  }

  function unreached(): Unreached[] {
    return ctx.homeList.filter((h) => !reached(h)).map((h) => ({ home: h.id, at: h.door, why: 'no-walk' as const }));
  }

  function embark(n: number): number {
    const k = Math.max(0, Math.min(Math.floor(num(n, 0)), homeless()));
    if (k <= 0) return 0;
    bag().carried += k;
    ctx.restaff();
    ctx.emit('changed', null);
    return k;
  }

  function land(n: number, at: CellKey): number {
    const b = bag();
    const k = Math.max(0, Math.min(Math.floor(num(n, 0)), b.carried));
    if (k <= 0 || typeof at !== 'number' || !Number.isFinite(at)) return 0;
    // Ashore only where there is ground to stand on (judged once a walking graph is known).
    const nav = ctx.walks.nav;
    if (nav && nav.nodes.length > 0 && nav.nodeAt.get(at) === undefined && nodeNearBy(nav, keyX(at), keyZ(at), LANDING_NEAR) === null) return 0;
    b.carried -= k;
    // A place beside one already landed at adds nothing (so the list stays short).
    if (!b.landed.some((c) => Math.abs(keyX(c) - keyX(at)) + Math.abs(keyZ(c) - keyZ(at)) <= LANDING_NEAR)) b.landed.push(at);
    ctx.restaff();
    ctx.emit('changed', null);
    return k;
  }

  return { reached, lived, filled, unreached, homeless, carrying: () => read().carried, embark, land };
}
