// The traders who sail round her other ports (Sea 54; Derek, 2026-12-27: "traders should also come to places besides just
// your home, to all ports you've conquered"). Pure. Owner: Towns.
//
//   ports     every town that joined, every wonder and fort she won, and a place she took where no port of hers is within
//             ROUNDS.apart. A trader lies off its shore in open water, clear of its piers (they are hers to moor at) and
//             outside a wonder's own walls; where no open water leads there, none calls
//   who       one trader for up to three ports, two for more: with home's own never more than three
//   rounds    she lies ROUNDS.stays seconds, then sails to the port she has been away from longest. With one port only she
//             lies off a town that has not joined between two calls. Her way is the fleet's way home (../../fighting/fleet:
//             round the land and off every gun that stands)
//   clear     she sets out for no port with a fight by it, leaves one where a fight comes, and lies still while one is
//             ahead of her. No enemy (`town`: nobody's), so nothing fires on her by itself; ROUNDS.hits of her own balls sink her
//
//   resident  (World 26) a port of the far sea has a trader of its own who never sails: she lies where the port says from the first,
//             joined or not, lays out her stall anew every RESIDENT.every seconds, and no other calls there
//
// Always sailed here, in view or not: a few sums a tick. Her stall is ../stall's, by the port's id. Drawn by ./rounds.show.ts.
// The bag keeps where each lies and when each port was last called at; ways are laid anew on loading.

import { enemy, foesOf } from '@/empire/lights/fighting/foes';
import { takenOf } from '@/empire/lights/places/taken';
import { ROVERS } from '@/empire/lights/fighting/hulls';
import { waterAt } from '@/empire/lights/sea/pay';
import type { Ctx } from '@/empire/lights/shared/context';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, headingOf, hullOf, turnFrom } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import type { Point } from '@/empire/voyage/way-home';
import { SLOTS } from '@/world/big/chart';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { homewardOf } from '../../fighting/fleet/homeward.rules';
import { siegeOf, SIEGE_WATER } from '../../fighting/siege/siege.rules';

export const ROUNDS = {
  /** Ports that want a second trader. */
  second: 4,
  /** Seconds she lies at a port, and columns a second she sails. */
  stays: 300,
  pace: 2,
  /** Degrees a second she turns; columns from a leg's end at which she turns onto the next. */
  turns: 40,
  turn: 3,
  /** A place she took is a port of its own only this far from every other (columns). */
  apart: 90,
  /** Open water round where she lies, and how far off a town's berth (columns). */
  room: 4,
  off: 5,
  /** A fight this near is one to keep clear of. */
  fight: 40,
  /** Her guns on one: hits that sink her, seconds she takes to go under, and seconds till another comes. */
  hits: 4,
  under: 5,
  mourns: 240,
} as const;

/** (World 26) A port's own trader lays out her stall anew this often (seconds of play). */
export const RESIDENT = { every: 900 } as const;

/** Wonders whose own walls stand in the water: she lies outside them. */
const WALLED: ReadonlySet<string> = new Set(['sea-wall', 'colossus', 'floating-isles', 'iron-city']);

export interface Port {
  /** `town:<id>`, a wonder's slot, `fort:<nation>` or `place:<id>`. */
  id: string;
  x: number;
  z: number;
  /** Half the box she keeps outside of (0: none). */
  half: number;
  /** Not hers: a town where she waits between two calls. */
  other?: true;
}
export interface Rover {
  x: number;
  z: number;
  heading: number;
  /** The port she lies at, and when she leaves it (seconds of play); or the one she sails to. */
  at: string | null;
  leaves: number;
  to: string | null;
  /** (2026-12-29) Hits on her, and when she was sunk (seconds of play): she goes under, and another comes in her time. Left out: none. */
  taken?: number;
  sunk?: number;
}
export interface RoundsBag {
  rovers: Rover[];
  /** By port: how many calls she has had, and when the last ended. */
  calls: Record<string, { n: number; last: number }>;
}
/** A trader lying at a port of hers now. */
export interface Lying {
  port: string;
  x: number;
  z: number;
  /** Seconds till she sails. */
  left: number;
}
/** What the shell knows of where towns and forts stand (their berths): asked for once. */
export interface PortsKnown {
  towns: readonly { id: string; x: number; z: number; trader?: { x: number; z: number; heading: number } }[];
  forts: readonly { id: string; x: number; z: number }[];
}

export interface Rounds {
  know(p: PortsKnown): void;
  /** Every port of hers a trader may call at. */
  ports(): readonly Port[];
  /** The traders on their rounds, wherever they are; `under way`: her pace now. */
  readonly rovers: readonly (Readonly<Rover> & { pace: number; /** Sunk: her share of the way under. */ under?: number })[];
  /** Those lying at a port of hers. */
  lying(): readonly Lying[];
  /** The number of the call at this port now, or null: no trader lies there. */
  call(port: string): number | null;
  /** The water a port lies in. */
  water(port: string): ReturnType<typeof waterAt>;
  /** Her card is open: she does not leave under it. */
  stays(port: string, seconds: number): void;
}

const byCtx = new WeakMap<object, Rounds>();
export const roundsOf = (ctx: object): Rounds | null => byCtx.get(ctx) ?? null;

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const port = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 && v.length < 64 ? v : null);

export function readRounds(saved: unknown): RoundsBag {
  const o = rec(saved), calls: RoundsBag['calls'] = {}, rovers: Rover[] = [];
  for (const v of Array.isArray(o.rovers) ? o.rovers.slice(0, 2) : []) {
    const r = rec(v);
    if (num(r.x) && num(r.z) && !num(r.sunk)) rovers.push({ x: r.x, z: r.z, heading: num(r.heading) ? r.heading : 0, at: port(r.at), leaves: num(r.leaves) ? r.leaves : 0, to: port(r.to) });
  }
  for (const [id, v] of Object.entries(rec(o.calls))) {
    const c = rec(v);
    if (num(c.n)) calls[id] = { n: c.n, last: num(c.last) ? c.last : 0 };
  }
  return { rovers, calls };
}

/**
 * Where a trader lies off a port: the open water nearest it, `room` columns of it all round, that leads out to sea. Outside
 * `half` columns of the port's middle (a wonder's walls), or `off` columns clear of a town's berth. Null: none near.
 */
export function mooringOf(sea: (x: number, z: number) => boolean, p: Port, room: number = ROUNDS.room, off: number = ROUNDS.off): Point | null {
  const cx = Math.floor(p.x), cz = Math.floor(p.z), most = p.half + 46;
  const clear = (x: number, z: number, r: number): boolean => {
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (!sea(x + a, z + b)) return false;
    return true;
  };
  /** The water there is no pond: it goes on for a thousand columns. */
  const leadsOut = (x: number, z: number): boolean => {
    const seen = new Set<number>([x + z * EMPIRE_SIZE]);
    for (const c of seen) {
      if (seen.size > 1000) return true;
      const a = c % EMPIRE_SIZE, b = (c - a) / EMPIRE_SIZE;
      for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (clear(a + i, b + k, 1)) seen.add(a + i + (b + k) * EMPIRE_SIZE);
    }
    return false;
  };
  // Ring by ring outward, the nearest of a ring first.
  for (let r = p.half ? p.half + 2 : off; r <= most; r++) {
    let best: Point | null = null, near = Infinity;
    for (let k = -r; k <= r; k++)
      for (const [dx, dz] of [[k, -r], [k, r], [-r, k], [r, k]] as const) {
        const d = Math.hypot(dx, dz);
        if (d < near && clear(cx + dx, cz + dz, room)) [near, best] = [d, { x: cx + dx + 0.5, z: cz + dz + 0.5 }];
      }
    if (best && leadsOut(Math.floor(best.x), Math.floor(best.z))) return best;
  }
  return null;
}

/** Her ports now, by what she has won. */
export function portsNow(ctx: Ctx, known: PortsKnown): Port[] {
  const s = ctx.s, won = rec(s.content.conquest).won, out: Port[] = [];
  for (const t of known.towns) if (!t.trader && s.towns[t.id]?.joined) out.push({ id: `town:${t.id}`, x: t.x, z: t.z, half: 0 });
  for (const q of SLOTS) if (Array.isArray(won) && won.includes(q.id)) out.push({ id: q.id, x: q.x, z: q.z, half: WALLED.has(q.id) ? Math.ceil(q.across / 2) : 0 });
  for (const f of known.forts) if (s.nations[f.id as keyof typeof s.nations]?.beaten) out.push({ id: `fort:${f.id}`, x: f.x, z: f.z, half: 0 });
  for (const p of takenOf(ctx)) if (!out.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < ROUNDS.apart)) out.push({ id: `place:${p.id}`, x: p.x, z: p.z, half: 0 });
  // (Her own town's harbour is home's trader's.)
  return out.filter((q) => s.fire.x === null || s.fire.z === null || Math.hypot(q.x - s.fire.x, q.z - s.fire.z) >= ROUNDS.apart / 2);
}

export default defineRules<RoundsBag, Rounds>({
  name: 'rounds',
  read: readRounds,
  install({ ctx, bag }) {
    const s = ctx.s;
    const [long, beam] = hullOf('cog');
    let known: PortsKnown = { towns: [], forts: [] };
    let ports: Port[] = [], since = Infinity;
    /** (Not saved) By trader: her way there, or the search for it; her pace; and ports no water leads to, till when. */
    const ways = new Map<Rover, { legs: Point[] | null; i: number; more: (() => Point[] | null | undefined) | null; end: Point }>();
    const paces = new Map<Rover, number>();
    const barred = new Map<string, number>();
    let hers: Rounds['rovers'] = [];
    /** Her name among the foes; and till when no other comes after one was sunk. */
    const names = new Map<Rover, string>();
    let mourns = 0, named = 0;
    const nameOf = (r: Rover): string => names.get(r) ?? (names.set(r, `rover-${++named}`), names.get(r)!);
    // (Derek: "You should be able to shoot anything".) No enemy: nothing fires on her by itself.
    const target = (id: string, r: { x: number; z: number; heading: number; taken?: number }) => ({ id, x: r.x, z: r.z, heading: r.heading, hits: ROUNDS.hits, taken: r.taken ?? 0, afloat: true, long, beam, r: beam / 2, town: '' });
    ctx.claimFoes(ROVERS, () => [...residents.filter(here).map((r) => target(r.port, r)), ...bag.rovers.filter((r) => r.sunk === undefined).map((r) => target(nameOf(r), r))], (id) => {
      const own = residentAt(id);
      if (own) {
        if (here(own) && ++own.taken >= ROUNDS.hits) own.sunk = s.played;
        return ctx.emit('changed', null);
      }
      const r = bag.rovers.find((q) => names.get(q) === id && q.sunk === undefined);
      if (!r) return;
      if ((r.taken = (r.taken ?? 0) + 1) >= ROUNDS.hits) {
        [r.sunk, r.at, r.to] = [s.played, null, null];
        ways.delete(r);
        paces.set(r, 0);
        mourns = s.played + ROUNDS.mourns;
      }
      ctx.emit('changed', null);
    });

    /** A fight at (x, z), or one it is no time to come to. */
    const hot = (x: number, z: number, r: number): boolean => {
      const w = siegeOf(ctx);
      if (w && Math.hypot(x - w.x, z - w.z) <= w.r + SIEGE_WATER.clear) return true;
      return foesOf(ctx).some((f) => f.armed && f.afloat && enemy(f) && f.taken < f.hits && Math.hypot(f.x - x, f.z - z) <= r);
    };
    /** Where she may go: her ports, and with one alone a town besides. */
    const stops = (): Port[] => {
      if (ports.length !== 1) return ports;
      const p = ports[0]!, o = known.towns.filter((t) => !t.trader && !s.towns[t.id]?.joined).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      return o ? [p, { id: `town:${o.id}`, x: o.x, z: o.z, half: 0, other: true }] : ports;
    };
    const portOf = (id: string | null): Port | undefined => (id === null ? undefined : stops().find((p) => p.id === id));
    const lastOf = (p: Port): number => bag.calls[p.id]?.last ?? (p.other ? 0 : -1);

    /** The port she sails to next: the one left alone longest, no other trader's, no fight by it. */
    const next = (r: Rover): Port | null => {
      const free = stops().filter((p) => p.id !== r.at && (barred.get(p.id) ?? 0) <= s.played && !bag.rovers.some((q) => q !== r && (q.at === p.id || q.to === p.id)) && !hot(p.x, p.z, ROUNDS.fight + p.half));
      return free.sort((a, b) => lastOf(a) - lastOf(b) || Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))[0] ?? null;
    };
    const setOut = (r: Rover): void => {
      const p = next(r), sea = craftSea(ctx.isWater, ctx.world), h = homewardOf(ctx);
      if (!p || !sea || !h) return;
      const end = mooringOf(sea, p);
      if (!end) return void barred.set(p.id, s.played + 600);
      if (r.at !== null) (bag.calls[r.at] ??= { n: 0, last: 0 }).last = s.played;
      [r.at, r.to] = [null, p.id];
      ways.set(r, { legs: null, i: 0, more: h.way(r, end, beam), end });
    };
    /** A trader newly come sets out from a town that has not joined (or lies at her port as she is first seen there). */
    const come = (): void => {
      const p = next({ x: 0, z: 0, heading: 0, at: null, leaves: 0, to: null }), sea = craftSea(ctx.isWater, ctx.world);
      if (!p || !sea) return;
      const from = known.towns.filter((t) => !t.trader && `town:${t.id}` !== p.id && Math.hypot(t.x - p.x, t.z - p.z) > ROUNDS.apart).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      const q = (from && mooringOf(sea, { id: '', x: from.x, z: from.z, half: 0 })) ?? mooringOf(sea, p);
      if (!q) return void barred.set(p.id, s.played + 600);
      bag.rovers.push({ x: q.x, z: q.z, heading: 0, at: null, leaves: 0, to: null });
    };

    const sail = (r: Rover, dt: number): void => {
      const w = ways.get(r);
      let pace = paces.get(r) ?? 0;
      const ease = (to: number): void => void (pace += Math.sign(to - pace) * Math.min(Math.abs(to - pace), dt * 0.8));
      if (!w) {
        // (Loaded on her way: her way is laid again from where she is.)
        r.to = null;
        return setOut(r);
      }
      if (w.more) {
        const got = w.more();
        if (got === undefined) return;
        w.more = null;
        if (!got) {
          barred.set(r.to!, s.played + 600);
          ways.delete(r);
          r.to = null;
          return;
        }
        w.legs = [...got, w.end];
      }
      const legs = w.legs!;
      let mark = legs[w.i]!;
      while (w.i < legs.length - 1 && Math.hypot(mark.x - r.x, mark.z - r.z) < ROUNDS.turn) mark = legs[++w.i]!;
      const d = Math.hypot(mark.x - r.x, mark.z - r.z), last = w.i === legs.length - 1;
      if (last && d < 1.2) {
        const p = portOf(r.to);
        [r.at, r.to, r.leaves] = [r.to, null, s.played + ROUNDS.stays];
        ways.delete(r);
        paces.set(r, 0);
        if (p && !p.other) (bag.calls[p.id] ??= { n: 0, last: 0 }).n++;
        ctx.emit('changed', null);
        return;
      }
      const by = turnFrom(r.heading, headingOf(mark.x - r.x, mark.z - r.z));
      const [fx, fz] = directionOf(r.heading);
      const blocked = hot(r.x + fx * 14, r.z + fz * 14, 16) || shipAhead(r, fx, fz);
      // (Slower into a turn, and as she comes to where she will lie.)
      ease(blocked ? 0 : ROUNDS.pace * Math.max(0.2, 1 - Math.abs(by) / 100) * (last ? Math.min(1, 0.25 + d / 12) : 1));
      if (pace > 0.05) r.heading = (((r.heading + Math.sign(by) * Math.min(Math.abs(by), ROUNDS.turns * dt * Math.min(1, 0.3 + pace / ROUNDS.pace))) % 360) + 360) % 360;
      const [gx, gz] = directionOf(r.heading);
      r.x += gx * pace * dt;
      r.z += gz * pace * dt;
      paces.set(r, pace);
    };
    /** Another trader close ahead: the one behind waits. */
    const shipAhead = (r: Rover, fx: number, fz: number): boolean => bag.rovers.some((q) => q !== r && q.at === null && (q.x - r.x) * fx + (q.z - r.z) * fz > 0 && Math.hypot(q.x - r.x, q.z - r.z) < 6 && bag.rovers.indexOf(q) < bag.rovers.indexOf(r));

    // (World 26) The ports' own traders: hits on each and when she was sunk (not saved: she is there again as the game opens); the call her open card holds.
    interface Resident {
      port: string;
      x: number;
      z: number;
      heading: number;
      taken: number;
      sunk: number | null;
      held: { n: number; till: number } | null;
    }
    let residents: Resident[] = [];
    const residentAt = (id: string): Resident | undefined => residents.find((r) => r.port === id);
    const here = (r: Resident): boolean => r.sunk === null;
    const callOf = (r: Resident): number => (r.held && r.held.till > s.played ? r.held.n : 1 + Math.floor(s.played / RESIDENT.every));
    const drawnNow = (): Rounds['rovers'] => [
      ...residents.map((r) => ({ x: r.x, z: r.z, heading: r.heading, at: r.port, leaves: 0, to: null, pace: 0, ...(r.sunk === null ? {} : { sunk: r.sunk, under: Math.min(1, (s.played - r.sunk) / ROUNDS.under) }) })),
      ...bag.rovers.map((r) => ({ ...r, pace: paces.get(r) ?? 0, ...(r.sunk === undefined ? {} : { under: Math.min(1, (s.played - r.sunk) / ROUNDS.under) }) })),
    ];

    const api: Rounds = {
      know(p) {
        [known, since] = [p, Infinity];
        residents = p.towns.flatMap((t) => (t.trader ? [{ port: `town:${t.id}`, ...t.trader, taken: 0, sunk: null, held: null }] : []));
        hers = drawnNow();
      },
      ports: () => ports,
      get rovers() {
        return hers;
      },
      lying: () => [...residents.filter(here).map((r) => ({ port: r.port, x: r.x, z: r.z, left: RESIDENT.every - (s.played % RESIDENT.every) })), ...bag.rovers.filter((r) => r.at !== null && ports.some((p) => p.id === r.at)).map((r) => ({ port: r.at!, x: r.x, z: r.z, left: Math.max(0, r.leaves - s.played) }))],
      call(id) {
        const own = residentAt(id);
        if (own) return here(own) ? callOf(own) : null;
        return ports.some((p) => p.id === id) && bag.rovers.some((r) => r.at === id) ? (bag.calls[id]?.n ?? 1) : null;
      },
      water(id) {
        const p = ports.find((q) => q.id === id) ?? residentAt(id);
        return !p || s.fire.x === null || s.fire.z === null ? 1 : waterAt(Math.hypot(p.x - s.fire.x, p.z - s.fire.z));
      },
      stays(id, seconds) {
        const own = residentAt(id);
        if (own) own.held = { n: callOf(own), till: s.played + seconds };
        const r = bag.rovers.find((q) => q.at === id);
        if (r) r.leaves = Math.max(r.leaves, s.played + seconds);
      },
    };
    byCtx.set(ctx, api);
    return {
      api,
      tick(dt) {
        if ((since += dt) >= 1) {
          since = 0;
          ports = portsNow(ctx, known);
          const want = ports.length === 0 ? 0 : ports.length >= ROUNDS.second ? 2 : 1;
          if (bag.rovers.length < want && s.played >= mourns) come();
          for (const r of bag.rovers) {
            if (r.sunk !== undefined) continue;
            // At a port: she leaves at her time, or as a fight comes to it; where there is nowhere to go she lies on.
            if (r.to === null && (r.at === null || r.leaves <= s.played || hot(r.x, r.z, ROUNDS.fight / 2))) setOut(r);
          }
        }
        const under = bag.rovers.findIndex((r) => r.sunk !== undefined && s.played - r.sunk > ROUNDS.under);
        if (under >= 0) names.delete(bag.rovers.splice(under, 1)[0]!);
        for (const r of bag.rovers) if (r.to !== null) sail(r, Math.min(dt, 0.5));
        // (Another comes for one that was sunk.)
        for (const r of residents) if (r.sunk !== null && s.played - r.sunk >= ROUNDS.mourns) [r.sunk, r.taken] = [null, 0];
        hers = drawnNow();
        return false;
      },
    };
  },
});
