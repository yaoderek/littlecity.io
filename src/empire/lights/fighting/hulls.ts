// Every hull on the water, for whatever sails by itself (Sea 37, Derek 2026-12-22: "Raiders will also phase through
// other ships. This is unacceptable."). Owner: Fighting. Pure.
//
//   hullsOf(ctx)     each hull afloat now, as its rectangle: every foe claimed, her ships the foes see, and all the
//                    shell sees drawn that no rules know (`tellHulls`: her ships moored and on routes, a town's trader,
//                    callers at the quays, barges, raiders' boats)
//   hullsRound(…)    those near one that sails, the same as out of `hullsOf`, without listing every hull again
//   sailClear(…)     THE way a raider sails: toward a heading, round land, piers and hulls; never into one. Whatever
//                    moves a hull by rules calls this each tick and lies where it says.
//   mayLie(…)        the last word before a hull is moved some other way: may it lie there?
//   bumpsOf(ctx)     hulls that ran against each other just now (drawn: a splash and a shove, ./../../../life/lights/
//                    fighting/bump/bump.show.ts)
//
// A step is allowed where its hull keeps ROOM off every other, or comes no nearer one than it lies; so hulls laid closer
// only draw apart, and none ever goes through another whoever moves first. Held against one for STUCK seconds, it backs
// off astern and goes round the other side: it never lies there for good.

import type { Ctx } from '../shared/context';
import { directionOf, drawnHullOf, hullGap, hullsWithin, turnFrom, type Afloat, type HullBox } from '@/empire/voyage/sailing';
import { foeBy, foesOf, FOE_HULL, prizesOf, shipsSeen, type Foe, type SeenShip } from './foes';

/** Water kept between hulls (edge to edge, columns); seconds held before backing off, and backing. */
export const ROOM = 0.35;
const STUCK = 1.6, BACK = 1.4;
/** How far ahead its way is looked along (columns past its own bow). */
const AHEAD = [0.8, 2, 3.6, 5.6] as const;
/** Headings tried off the one wanted, the nearest first. */
const OFFS = [0, 14, 28, 42, 58, 76, 96, 120, 150, 180] as const;
/** A run against a hull is a bump from this pace (columns a second); one a hull every so many seconds. */
const BUMP = 0.7, BUMP_EACH = 2.5;
/** Seconds a hull is shoved back after a bump, and how fast at first. */
const SHOVE = 0.5, SHOVED = 1.1;

export interface Bump {
  x: number;
  z: number;
  /** Across the bow that struck (a unit vector): the water is thrown up to either side of it. */
  ax: number;
  az: number;
  /** When (seconds of play), and whose hulls. */
  at: number;
  what: string;
  other: string;
}

interface Way {
  veer: 1 | -1;
  held: number;
  back: number;
  bumped: number;
  /** Shoved: seconds left, and the way (a unit vector). */
  shove: number;
  sx: number;
  sz: number;
  seen: number;
}
interface Sea {
  told: (() => readonly Afloat[]) | null;
  /** The list as made at `t` (seconds of play): each entry moved in place as its hull is. */
  t: number;
  list: Afloat[];
  toldList: readonly Afloat[];
  /** (Platform 33) Every hull as `hullsRound` first saw them at `roughAt` (seconds of play), and who tells of each. */
  rough: readonly Afloat[];
  by: readonly string[];
  roughAt: number;
  ways: Map<string, Way>;
  bumps: Bump[];
}
const seas = new WeakMap<object, Sea>();
const seaOf = (ctx: Ctx): Sea => {
  let s = seas.get(ctx);
  if (!s) seas.set(ctx, (s = { told: null, t: NaN, list: [], toldList: [], rough: [], by: [], roughAt: NaN, ways: new Map(), bumps: [] }));
  return s;
};

/** The shell says how to see every hull drawn on the water (the voyage's `afloat()`); null: no more. */
export function tellHulls(ctx: Ctx, fn: (() => readonly Afloat[]) | null): void {
  seaOf(ctx).told = fn;
  seaOf(ctx).t = NaN;
}

/**
 * (Fighting 48) What is going down still lies in the way till it is under: no foe any more (nothing fires on it), but a
 * hull. Its owner lists them, read each time.
 */
const wrecks = new WeakMap<object, Map<string, () => readonly Afloat[]>>();
export function claimWrecks(ctx: Ctx, name: string, list: () => readonly Afloat[]): void {
  let m = wrecks.get(ctx);
  if (!m) wrecks.set(ctx, (m = new Map()));
  m.set(name, list);
}
export const wrecksOf = (ctx: Ctx): readonly Afloat[] => [...(wrecks.get(ctx)?.values() ?? [])].flatMap((f) => f());

/** A foe's hull as its rectangle. */
const foeBox = (f: Pick<Foe, 'x' | 'z' | 'r' | 'long' | 'beam' | 'heading'>): HullBox => {
  const r = f.r > 0 ? f.r : FOE_HULL;
  return { x: f.x, z: f.z, heading: f.heading ?? 0, long: f.long ?? 2 * r, beam: f.beam ?? Math.min(2 * r, 1.6) };
};
/** Her ship's name among the hulls (`first`, `ship:3`), as the voyage names it. */
export const hullWhat = (c: { kind: string; ship: number | null }): string => (c.kind === 'first' || c.kind === 'dinghy' ? c.kind : `ship:${c.ship ?? 0}`);

/** Who tells of a hull that is no foe's: her ships the foes see, and what the shell (or a prize's owner) says. */
const HERS = ' hers', TOLD = ' told';
/** (A town's own trader is told of by the shell; a merchant the Harpooners run down is a hull like any foe's.) */
const TRADERS = 'town-ships', FOE = 'foe:';
/** (2026-12-29) The harbour's callers and the traders on their rounds, as foes she may shoot: their hulls are told of by the shell already. */
export const CALLERS = 'callers', ROVERS = 'rovers';
const hullOfFoe = (f: Foe): string => (f.owner === TRADERS ? 'trader' : FOE + f.id);
const shipBox = (o: SeenShip): Afloat => {
  const [long, beam] = drawnHullOf(o.craft.kind as Parameters<typeof drawnHullOf>[0]);
  return { what: hullWhat(o.craft), x: o.x, z: o.z, heading: o.heading, long, beam };
};

/** Every hull on the water now (read only). A foe is `foe:<id>`; her ships `first`, `ship:<id>`. */
export const hullsOf = (ctx: Ctx): readonly Afloat[] => listHulls(ctx);
/** `by`: filled with who tells of each (a foe's owner, HERS, TOLD). */
function listHulls(ctx: Ctx, by: string[] = []): Afloat[] {
  const s = seaOf(ctx), t = ctx.s.played;
  if (s.t !== t) {
    s.t = t;
    try {
      s.toldList = s.told?.() ?? [];
    } catch {
      s.toldList = [];
    }
  }
  // (The rules' own hulls are read where they are this moment, for each moves in its turn within one tick.)
  const out: Afloat[] = [];
  const had = new Set<string>();
  for (const f of foesOf(ctx)) {
    if (!f.afloat || f.passes || f.owner === CALLERS || f.owner === ROVERS) continue;
    const what = hullOfFoe(f);
    if (what === 'trader' && s.toldList.some((o) => o.what === 'trader')) continue;
    had.add(what);
    out.push({ what, ...foeBox(f) });
    by.push(f.owner);
  }
  // (A beaten one lying still to be taken.)
  for (const p of prizesOf(ctx)) {
    if (had.has(`foe:${p.id}`)) continue;
    had.add(`foe:${p.id}`);
    out.push({ what: `foe:${p.id}`, ...foeBox({ r: FOE_HULL, ...p }) });
    by.push(TOLD);
  }
  for (const o of wrecksOf(ctx)) {
    out.push(o);
    by.push(TOLD);
  }
  for (const o of shipsSeen(ctx)) {
    const box = shipBox(o);
    had.add(box.what);
    out.push(box);
    by.push(HERS);
  }
  for (const o of s.toldList)
    if (!had.has(o.what) && !o.what.startsWith('foe:') && Number.isFinite(o.x) && Number.isFinite(o.z)) {
      out.push(o);
      by.push(TOLD);
    }
  return out;
}

/** Those of `hulls` a hull at `me` could come to (within `r` columns past both their lengths), without itself and `but`. */
export const hullsNear = (hulls: readonly Afloat[], what: string, me: HullBox, r = 7, but?: (o: Afloat) => boolean): Afloat[] =>
  hulls.filter((o) => {
    const far = (me.long + o.long) / 2 + r;
    return o.what !== what && Math.abs(o.x - me.x) < far && Math.abs(o.z - me.z) < far && !but?.(o);
  });

/** Columns no hull moves in one tick, with room to spare. */
const MOVED = 3;
/**
 * (Platform 33) `hullsNear(hullsOf(ctx), …)`, for whatever sails: a score of raiders ask at every tick, and each had every
 * hull listed anew. The hulls are listed once a tick, to know which could be near; only of those is it asked again where
 * they lie this moment, of the one that tells of them.
 */
export function hullsRound(ctx: Ctx, what: string, me: HullBox, r = 7, but?: (o: Afloat) => boolean): Afloat[] {
  const s = seaOf(ctx), t = ctx.s.played;
  if (s.roughAt !== t) {
    const by: string[] = [];
    [s.rough, s.by, s.roughAt] = [listHulls(ctx, by), by, t];
  }
  const now: Afloat[] = [];
  let ships: Afloat[] | null = null;
  s.rough.forEach((o, i) => {
    const far = (me.long + o.long) / 2 + r + MOVED;
    if (o.what === what || Math.abs(o.x - me.x) >= far || Math.abs(o.z - me.z) >= far) return;
    const by = s.by[i]!;
    if (by === TOLD) now.push(o);
    else if (by === HERS) {
      const q = (ships ??= shipsSeen(ctx).map(shipBox)).find((w) => w.what === o.what);
      if (q) now.push(q);
    } else {
      const f = foeBy(ctx, by, by === TRADERS ? null : o.what.slice(FOE.length));
      if (f?.afloat && !f.passes && f.owner !== CALLERS && f.owner !== ROVERS) now.push({ what: o.what, ...foeBox(f) });
    }
  });
  return hullsNear(now, what, me, r, but);
}

/** May a hull go from `now` to `next`: `room` clear of every other, or no nearer one than it lies. */
export function mayLie(now: HullBox, next: HullBox, near: readonly HullBox[], room = ROOM): boolean {
  for (const o of near) {
    const far = (next.long + o.long + next.beam + o.beam) / 2 + room;
    if (Math.abs(o.x - next.x) > far || Math.abs(o.z - next.z) > far) continue;
    if (hullsWithin(next, o, room) && hullGap(next, o) < hullGap(now, o) - 1e-9) return false;
  }
  return true;
}

/** Hulls that ran against each other in the last few seconds of play. */
export const bumpsOf = (ctx: Ctx): readonly Bump[] => seaOf(ctx).bumps;

/** Tells of a bump (a hull stopped short against another), once every few seconds a hull. */
export function tellBump(ctx: Ctx, what: string, me: HullBox, o: Afloat): void {
  const s = seaOf(ctx), t = ctx.s.played;
  s.bumps = s.bumps.filter((b) => t - b.at < 6);
  if (s.bumps.some((b) => t - b.at < BUMP_EACH && (b.what === what || b.other === what))) return;
  // Where they met: a little short of the other's side, at its bow.
  const [dx, dz] = directionOf(me.heading);
  const bx = me.x + (dx * me.long) / 2, bz = me.z + (dz * me.long) / 2;
  const d = Math.hypot(o.x - bx, o.z - bz) || 1, k = Math.min(d, 0.1);
  s.bumps.push({ x: bx + ((o.x - bx) / d) * k, z: bz + ((o.z - bz) / d) * k, ax: -dz, az: dx, at: t, what, other: o.what });
}

const wayOf = (ctx: Ctx, what: string): Way => {
  const s = seaOf(ctx), t = ctx.s.played;
  let w = s.ways.get(what);
  if (!w) {
    if (s.ways.size > 200) for (const [k, q] of s.ways) if (t - q.seen > 60) s.ways.delete(k);
    s.ways.set(what, (w = { veer: 1, held: 0, back: 0, bumped: -99, shove: 0, sx: 0, sz: 0, seen: t }));
  }
  w.seen = t;
  return w;
};
const shove = (w: Way, me: HullBox, from: HullBox): void => {
  const d = Math.hypot(me.x - from.x, me.z - from.z) || 1;
  [w.shove, w.sx, w.sz] = [SHOVE, (me.x - from.x) / d, (me.z - from.z) / d];
};
/** How far a hull shoved by a bump is carried this tick (dying away over half a second), or null: it is not. */
export function shoved(ctx: Ctx, what: string, dt: number): { x: number; z: number } | null {
  const w = seaOf(ctx).ways.get(what);
  if (!w || w.shove <= 0) return null;
  const v = SHOVED * (w.shove / SHOVE) * dt;
  w.shove -= dt;
  return { x: w.sx * v, z: w.sz * v };
}
/** A ship of hers under way at (vx, vz) columns a second: come up against a foe's hull, both bump, and it is shoved off her. */
export function ram(ctx: Ctx, what: string, me: HullBox, vx: number, vz: number): void {
  if (Math.hypot(vx, vz) < BUMP) return;
  const t = ctx.s.played;
  for (const o of hullsRound(ctx, what, me, 1)) {
    if (!o.what.startsWith('foe:') || hullGap(me, o) > 0.2 || (o.x - me.x) * vx + (o.z - me.z) * vz <= 0) continue;
    const w = wayOf(ctx, o.what);
    if (t - w.bumped <= BUMP_EACH) continue;
    w.bumped = t;
    tellBump(ctx, what, me, o);
    shove(w, o, me);
  }
}

export interface SailAsk {
  /** Its name among the hulls (`foe:<id>` for a foe: what `hullsOf` calls it), left out of what it keeps off. */
  what: string;
  /** Where it lies, its hull. */
  me: HullBox;
  /** The heading it would take (degrees), its pace (columns a second), its turn (degrees a second). */
  want: number;
  pace: number;
  turn: number;
  dt: number;
  /** Its hull may lie there: on water, clear of land and piers. */
  fits: (x: number, z: number, heading: number) => boolean;
  /** Water kept off hulls (left out: ROOM); hulls it may come alongside (`but`: not kept off at all, the caller's own). */
  room?: number;
  but?: (o: Afloat) => boolean;
}

/** Where it lies after the tick, the way it made (columns a second), and whether a hull or the shore held it. */
export interface Sailed {
  x: number;
  z: number;
  heading: number;
  way: number;
  held: boolean;
}

/** The heading nearest `want` whose way ahead lies clear of land and `near` (the side last veered to first), or the one clear the longest. */
export function clearHeading(me: HullBox, want: number, near: readonly HullBox[], fits: SailAsk['fits'], room: number, veer: 1 | -1): { heading: number; side: 0 | 1 | -1; clear: boolean } {
  /** How many of the looks ahead lie clear at a heading, on water and off every hull. */
  const looks = (h: number): number => {
    const [dx, dz] = directionOf(h);
    let k = 0;
    for (const f of AHEAD) {
      const x = me.x + dx * f, z = me.z + dz * f;
      if (!fits(x, z, h)) break;
      const b: HullBox = { x, z, heading: h, long: me.long, beam: me.beam };
      if (near.some((o) => hullsWithin(b, o, room))) break;
      k++;
    }
    return k;
  };
  let heading = want, best = -1, side: 0 | 1 | -1 = 0;
  for (const off of OFFS) {
    for (const s of off === 0 || off === 180 ? [1 as const] : [veer, -veer as 1 | -1]) {
      const h = (want + off * s + 720) % 360, k = looks(h);
      if (k > best) [best, heading, side] = [k, h, off ? s : 0];
      if (best === AHEAD.length) return { heading, side, clear: true };
    }
  }
  return { heading, side, clear: false };
}

/** A tick of sailing toward a heading, round land, piers and every hull on the water: never into one, never stopped for good. */
export function sailClear(ctx: Ctx, a: SailAsk): Sailed {
  const { me, fits, dt } = a, t = ctx.s.played, room = a.room ?? ROOM;
  const w = wayOf(ctx, a.what);
  const near = hullsRound(ctx, a.what, me, Math.max(7, a.pace * 2.5 + 3), a.but);
  const at = (x: number, z: number, heading: number): HullBox => ({ x, z, heading, long: me.long, beam: me.beam });
  const free = (x: number, z: number, h: number): boolean => (fits(x, z, h) || !fits(me.x, me.z, me.heading)) && mayLie(me, at(x, z, h), near, room);

  const c = clearHeading(me, a.want, near, fits, room, w.veer), go = c.heading;
  if (c.side && c.clear) w.veer = c.side;

  let { x, z, heading } = me;
  let way = 0, held = false;
  const off = shoved(ctx, a.what, dt);
  if (off) {
    if (free(x + off.x, z + off.z, heading)) [x, z] = [x + off.x, z + off.z];
    return { x, z, heading, way: 0, held: true };
  }
  const turned = (toward: number): number => {
    const q = turnFrom(heading, toward);
    return (heading + Math.sign(q) * Math.min(Math.abs(q), a.turn * dt) + 360) % 360;
  };
  // ── backing off, held too long ──
  if (w.back > 0) {
    w.back -= dt;
    const [dx, dz] = directionOf(heading);
    const v = Math.max(0.5, a.pace * 0.45);
    for (const [ux, uz] of [[-dx, -dz], [-dz * w.veer, dx * w.veer], [dz * w.veer, -dx * w.veer]] as const) {
      const nx = x + ux * v * dt, nz = z + uz * v * dt;
      if (!free(nx, nz, heading)) continue;
      [x, z, way] = [nx, nz, -v];
      break;
    }
    const h = turned(go);
    if (mayLie(at(x, z, heading), at(x, z, h), near, room) && fits(x, z, h)) heading = h;
    return { x, z, heading, way, held: way === 0 };
  }
  const h = turned(go);
  if (h !== heading && free(x, z, h)) heading = h;
  if (a.pace > 0) {
    const [dx, dz] = directionOf(heading);
    // (Slower while its bow comes round to a way that is not ahead of it, and into the last of the room.)
    const off = Math.abs(turnFrom(heading, go));
    const pace = a.pace * (off > 100 ? 0.45 : off > 55 ? 0.7 : 1);
    for (const share of [1, 0.5, 0.2]) {
      const nx = x + dx * pace * share * dt, nz = z + dz * pace * share * dt;
      if (!free(nx, nz, heading)) continue;
      [x, z, way] = [nx, nz, pace * share];
      break;
    }
    if (way === 0) {
      held = true;
      const b = at(x + dx * 0.25, z + dz * 0.25, heading);
      const hit = near.find((o) => hullGap(b, o) < Math.min(room, 0.2));
      if (hit && a.pace >= BUMP && t - w.bumped > BUMP_EACH) {
        w.bumped = t;
        tellBump(ctx, a.what, me, hit);
        shove(w, me, hit);
      }
    }
    w.held = way > a.pace * 0.15 || !held ? 0 : w.held + dt;
    if (w.held >= STUCK) [w.held, w.back, w.veer] = [0, BACK, -w.veer as 1 | -1];
  }
  return { x, z, heading, way, held };
}
