// The Iron Fleet (World 13): the Iron City's navy, the last and strongest at sea, after the Grey Court's (../grey-navy,
// whose ways it keeps). Steam and sail, iron hulls (./iron-fleet.show.ts): ironclads, an armoured battery amidships and
// two funnels; and turret ships, a turret of two guns fore and aft. Pure.
//
// Squadrons. Each sails a route as the Grey Court's patrols do, in formation (an ironclad leads), every ship a foe
// (`claimFoes`) that the duel fires for and that it moves itself. `walls` steams round the city's outer wall, just
// outside it; `anchorage` runs up and down the water east of the Iron Hills. Their guns reach further than anything at sea (ironclad
// 21, turret ship 23; hers 15) and hit harder (`power`: hits a ball that strikes her), so she must bring her fleet.
//
// A fight. A squadron sees her when a ship of hers comes within FLEET.sight of one of its ships inside its waters;
// every ship takes a station round her weakest and fires its broadside (the ironclad from its battery, the turret ship
// its turrets) when it bears; the fight is over when she is gone from it. The city calls its walls' squadron to her when
// its guns first see her (`callIron`, the siege's: ../../iron-city).
//
// In pairs (Fighting 46). The walls' squadron comes out two at a time (PAIRED, FLEET.pair): the first pair steams round
// the walls, the others lie at the berth. When none of the pair is left in the line, sunk or steaming home, the next puts
// out; the gate fallen (`gateDown`), as soon as one of it is. She gone, it is one pair again. A ship of theirs
// that was beaten home is mended by half and no more: she finds it as she left it, or nearly. The gate fallen, they
// steam in through it after her (./by-gate.ts); over the wall neither side fires. They keep to the city's water: past FLEET.follow of its middle they let her go, so she can turn back to mend.
//
// Damage stays. Each ship's hits are saved; with FLEET.masts of them taken it loses a mast (its funnels keep it going,
// a little slower); at FLEET.withdraw of its hull left it steams home to its berth under the city's east wall, where it
// mends a hit every FLEET.mend seconds of play and comes back. Sunk, it is gone for good, its wreckage floats (gold and
// Blocks: ../../wreckage). So she chisels a squadron down over sorties.
//
// Its bag (`state.content['iron-fleet']`): the squadrons (route, berth, waters, leg, a call), each ship (kind, squadron,
// slot, where, bow, hits taken, sunk, what it is about), whether the world's were laid (and a scene's ask to lay them
// out of its way). A broken bag reads empty.

import { PAY } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { SEA_Y } from '@/core/grid';
import { goneOf, shipsSeen, type FoeArms, type FoeClaim, type SeenShip } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, headingOf, turnFrom } from '@/empire/voyage/sailing';
import { IRON_LOOK, rigOf } from '@/parts/actors/ships/rig';
import { hullLeft, liesStill } from '../../duel/duel.rules';
import { outOf, provoked, siegeOf, staysOut } from '../../siege/siege.rules';
import { leaveWreck } from '../../wreckage/wreckage.rules';
import { byGate, withinWall } from './by-gate';
import { aroundHer, helmsman, nearestTo } from '../helmsman';
import { MUSTER, moreFor, strengthOf } from '../muster';
import { mayBeLaid, pageOpens } from '../unseen';

export type IronKind = 'ironclad' | 'turret';
export const IRON_KINDS: readonly IronKind[] = ['ironclad', 'turret'];

interface KindDef {
  hits: number;
  arms: Required<FoeArms>;
  speed: number;
  turn: number;
  look: number;
  scale: number;
  /** Columns short of its reach it lies in a fight. */
  stand: number;
  wreck: { pieces: number; gold: number; blocks: number };
}

/** The city's middle on the chart (its slot's): the walls' squadron steams round it. */
const CITY = { x: 856, z: 440 } as const;
const round = (r: number, bearings: readonly number[]): [number, number][] => bearings.map((b) => [Math.round(CITY.x + Math.cos((b * Math.PI) / 180) * r), Math.round(CITY.z + Math.sin((b * Math.PI) / 180) * r)]);

export const FLEET = {
  kinds: {
    ironclad: { hits: 295, arms: { reach: 26.25, volley: 3, lay: 2, wait: 9, reload: 8, power: 2, drilled: true, turns: 'iron' }, speed: 2.0, turn: 22, look: IRON_LOOK.ironclad, scale: 1, stand: 3, wreck: PAY.foes.ironclad },
    turret: { hits: 215, arms: { reach: 28.75, volley: 2, lay: 2.2, wait: 8, reload: 7, power: 3, drilled: true, turns: 'iron' }, speed: 2.4, turn: 30, look: IRON_LOOK.turret, scale: 1, stand: 3.75, wreck: PAY.foes.turret },
  } as Record<IronKind, KindDef>,
  sight: 40,
  lose: 56,
  water: 36,
  cruise: 0.7,
  withdraw: 0.25,
  mend: 4,
  /** (Fighting 46) Ships of the walls' squadron out at once, and the share of its hull one beaten home is mended to. */
  pair: 2,
  patched: 0.5,
  /**
   * (Fighting 46) The walls' ships' hits, of their kind's. And how far from the city's middle they follow her: past it they
   * let her go and hold their fire, unless she struck one in the last `stung` seconds.
   */
  lighter: 0.5,
  /** (Fighting 46) How much longer the walls' ships take to lay and load than their kind (and each ball of theirs does a hit less): the city's guns fire at her too. */
  slower: 1.25,
  follow: 84,
  stung: 8,
  /** (Fighting 46) The walls' ships' pace on their way to her once the city has called them, of their own. */
  steam: 1.6,
  /** Shares of its hits taken at which a mast is shot away, and the pace each costs (less than a sailing ship's: it steams). */
  masts: [0.45, 0.75],
  mastPace: 0.1,
  called: 150,
  arrive: 10,
  room: 1.2,
  station: 3,
  /**
   * Its ships' stations in a fight: degrees round her from the line toward its first ship, by slot. (Fighting 29) The line
   * holds her in front while the next two sail wide round her flanks, one a side: whichever way she turns, one of them
   * has its side to her.
   */
  fan: [0, -76, 76, 36, -36],
  /** (Fighting 29) Seconds its mates turn on the ship of hers nearest one that limps away, so it gets clear. */
  cover: 14,
  formation: [[-6, -7], [6, -7], [0, -15], [-7, -20]] as readonly (readonly [number, number])[],
  /** The world's squadrons: a route of points (a loop), a berth (where it mends), ships by kind. */
  squadrons: [
    { id: 'walls', route: round(60, [200, 250, 300, 340, 20, 70, 120, 160]), berth: [CITY.x + 57, CITY.z + 2], ships: ['ironclad', 'turret', 'ironclad', 'turret'] },
    // (World 26: it turned at 300, within gunshot of Saint Maren's quay.)
    { id: 'anchorage', route: [[978, 392], [978, 486]], berth: [CITY.x + 57, CITY.z + 2], ships: ['ironclad', 'turret', 'turret'] },
  ] as readonly { id: string; route: readonly (readonly [number, number])[]; berth: readonly [number, number]; ships: readonly IronKind[] }[],
} as const;

/** (Fighting 46) The squadron that comes out in pairs. */
export const PAIRED = 'walls';

export type IronMode = 'line' | 'home' | 'mend' | 'rejoin';

export interface IronShip {
  kind: IronKind;
  squadron: string;
  slot: number;
  x: number;
  z: number;
  heading: number;
  taken: number;
  sunk: boolean;
  mode: IronMode;
}

export interface Squadron {
  route: { x: number; z: number }[];
  berth: { x: number; z: number };
  water: { x: number; z: number; r: number };
  leg: number;
  called: { x: number; z: number; at: number } | null;
  /** In a fight now (not saved). */
  fight: boolean;
  /** (Fighting 29) The ship of its own it covers as it limps away, till when (seconds of play). Not saved. */
  cover?: { ship: string; till: number } | null;
  /** (Fighting 46) The gate has fallen (`gateDown`). Not saved. */
  eager?: boolean;
  /** (Fighting 46) The next pair is out though the first still fights. Not saved. */
  both?: boolean;
  /** (Fighting 46) The city has called it: while the siege lasts, whatever pair is out comes to her. Not saved. */
  roused?: boolean;
  /** (Fighting 46) When she last struck a ship of it (seconds of play). Not saved. */
  stung?: number;
}

export interface IronBag {
  laid: boolean;
  /** A prepared scene asked for the squadrons out of its way before they were laid: done when they are. */
  stand?: boolean;
  squadrons: Record<string, Squadron>;
  ships: Record<string, IronShip>;
}

export interface IronTold {
  what: 'seen' | 'first-seen' | 'withdraws' | 'mended' | 'sunk' | 'called' | 'puts-out';
  at: number;
  ship: string | null;
  squadron: string | null;
  x: number;
  z: number;
}

export interface IronView extends Readonly<IronShip> {
  id: string;
  of: number;
  masts: number;
  way: number;
}

export interface IronFleet {
  ships(): IronView[];
  ship(id: string): IronView | null;
  readonly squadrons: Readonly<Record<string, Readonly<Squadron>>>;
  /** The ships of the squadron in sight of (x, z), the nearest squadron's; none: []. */
  inSight(x: number, z: number): IronView[];
  readonly told: readonly IronTold[];
  /** A squadron's ships afloat and in all (null: no such squadron laid). */
  count(squadron: string): { afloat: number; of: number; at: { x: number; z: number } | null } | null;
  /** A prepared scene (and the tests): lays a squadron, its ships at their places. */
  lay(id: string, o: { route: { x: number; z: number }[]; berth: { x: number; z: number }; water?: { x: number; z: number; r: number }; ships: { kind: IronKind; x: number; z: number; heading: number; taken?: number; mode?: IronMode }[] }): void;
  /** Calls a squadron (the nearest free, or the one named) to (x, z): false if none is free. */
  call(x: number, z: number, squadron?: string): boolean;
  /** (Fighting 46) The gate has fallen: from now the walls' next pair puts out as soon as one of the first is beaten. */
  gateDown(): void;
  /** A prepared scene: the world's squadrons laid now (if not yet) and every ship sent to its berth's far side, out of the way. */
  stand(): void;
  readonly laid: boolean;
}

const KEPT = 8;
export const IRON_PREFIX = 'iron-fleet-';
export const isIronShip = (fid: string): boolean => fid.startsWith(IRON_PREFIX);

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const rec = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const pt = (x: unknown): { x: number; z: number } | null => {
  const o = rec(x);
  return Number.isFinite(o.x) && Number.isFinite(o.z) ? { x: o.x as number, z: o.z as number } : null;
};
const MODES: readonly IronMode[] = ['line', 'home', 'mend', 'rejoin'];

/** A kind's hull as drawn (columns): length, beam, and how far ahead of its drawing's origin its middle lies. */
export function hullOfIron(kind: IronKind): { long: number; beam: number; mid: number } {
  const k = FLEET.kinds[kind], rig = rigOf('frigate', k.look);
  const bow = (rig.bow + 0.1) * k.scale, stern = (rig.stern - 0.17) * k.scale;
  return { long: bow - stern, beam: (2 * rig.halfBeam + 0.06) * k.scale, mid: (bow + stern) / 2 };
}

const slowed = (a: Required<FoeArms>): Required<FoeArms> => ({ ...a, wait: a.wait * FLEET.slower, reload: a.reload * FLEET.slower, power: a.power - 1 });
const WALL_ARMS: Record<IronKind, Required<FoeArms>> = { ironclad: slowed(FLEET.kinds.ironclad.arms), turret: slowed(FLEET.kinds.turret.arms) };
/** (Fighting 46) A ship's hits: the walls' are lighter built, for they come two and two. */
const hitsOf = (kind: IronKind, squadron: string): number => Math.round(FLEET.kinds[kind].hits * (squadron === PAIRED ? FLEET.lighter : 1));

export const ironMastsLost = (taken: number, of: number): number => FLEET.masts.filter((m) => taken >= of * m).length;

const fleets = new WeakMap<Ctx, IronFleet>();
/** The Iron Fleet on this context (the siege's rules read it), or null. */
export const ironFleetOf = (ctx: Ctx): IronFleet | null => fleets.get(ctx) ?? null;

function readShip(v: unknown): IronShip | null {
  const o = rec(v);
  const kind = o.kind === 'ironclad' || o.kind === 'turret' ? o.kind : null;
  if (!kind || typeof o.squadron !== 'string' || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return null;
  const sunk = o.sunk === true, of = hitsOf(kind, o.squadron);
  return {
    kind,
    squadron: o.squadron,
    slot: Math.max(0, Math.floor(num(o.slot, 0))),
    x: o.x as number,
    z: o.z as number,
    heading: num(o.heading, 0),
    taken: sunk ? of : Math.max(0, Math.min(of - 1, Math.floor(num(o.taken, 0)))),
    sunk,
    mode: MODES.includes(o.mode as IronMode) ? (o.mode as IronMode) : 'line',
  };
}

function readSquadron(v: unknown): Squadron | null {
  const o = rec(v);
  const route = (Array.isArray(o.route) ? o.route : []).map(pt).filter((p): p is { x: number; z: number } => !!p);
  const berth = pt(o.berth), w = rec(o.water), c = rec(o.called);
  if (!route.length || !berth || !Number.isFinite(w.x) || !Number.isFinite(w.z)) return null;
  return {
    route,
    berth,
    water: { x: w.x as number, z: w.z as number, r: Math.max(10, num(w.r, 100)) },
    leg: Math.max(0, Math.floor(num(o.leg, 0))) % route.length,
    called: Number.isFinite(c.x) && Number.isFinite(c.z) ? { x: c.x as number, z: c.z as number, at: num(c.at, 0) } : null,
    fight: false,
  };
}

function watersOf(route: readonly { x: number; z: number }[], berth: { x: number; z: number }): { x: number; z: number; r: number } {
  const all = [...route, berth];
  const x = all.reduce((a, p) => a + p.x, 0) / all.length, z = all.reduce((a, p) => a + p.z, 0) / all.length;
  return { x, z, r: Math.max(...all.map((p) => Math.hypot(p.x - x, p.z - z))) + FLEET.water };
}

export default defineRules<IronBag, IronFleet>({
  name: 'iron-fleet',
  read(saved) {
    const o = rec(saved);
    const squadrons: Record<string, Squadron> = {};
    for (const [id, p] of Object.entries(rec(o.squadrons))) {
      const r = readSquadron(p);
      if (r) squadrons[id] = r;
    }
    const ships: Record<string, IronShip> = {};
    for (const [id, s] of Object.entries(rec(o.ships))) {
      const r = readShip(s);
      if (r && squadrons[r.squadron]) ships[id] = r;
    }
    return { laid: o.laid === true, squadrons, ships, ...(o.stand === true ? { stand: true } : {}) };
  },
  install({ ctx, bag, seed }) {
    pageOpens(ctx);
    const s = ctx.s;
    let told: IronTold[] = [];
    let claims: FoeClaim[] = [];
    let mends = 0, mustered = -Infinity;
    let firstSeen = Object.values(bag.squadrons).length > 0 && Object.values(bag.ships).some((sh) => sh.taken > 0 || sh.sunk);
    const tell = (what: IronTold['what'], ship: string | null, squadron: string | null, x: number, z: number): void => {
      told.push({ what, at: s.played, ship, squadron, x, z });
    };
    const dims = { ironclad: hullOfIron('ironclad'), turret: hullOfIron('turret') };
    /** (Fighting 46) Not the city's own squadron in its own siege: that of another place, it keeps out of. */
    const outside = (squadron: string): boolean => !(squadron === PAIRED && siegeOf(ctx)?.place === 'iron-city');
    /** (Fighting 47) The city is hers: its walls' squadron has struck, lies at its berth and is nobody's enemy. */
    const struckColours = (squadron: string): boolean => squadron === PAIRED && ctx.lighthouseLit('wonder-iron-city');
    const ofHits = (sh: IronShip): number => hitsOf(sh.kind, sh.squadron);
    const all = (squadron: string): IronShip[] => Object.values(bag.ships).filter((sh) => sh.squadron === squadron);
    const afloat = (): [string, IronShip][] => Object.entries(bag.ships).filter(([, sh]) => !sh.sunk);

    const helm = helmsman<IronKind>(ctx, dims, FLEET.room, (id) => IRON_PREFIX + id);
    const { wet, fits, openNear, ways } = helm;

    /** (Fighting 46) The hits a ship is mended to at its berth. */
    const mendedTo = (sh: IronShip): number => (sh.squadron === PAIRED ? Math.floor(ofHits(sh) * (1 - FLEET.patched)) : 0);
    /** The next pair, lying ready at the berth. */
    const ready = (): [string, IronShip][] => afloat().filter(([, sh]) => sh.squadron === PAIRED && sh.mode === 'mend' && sh.taken <= mendedTo(sh)).sort((a, b) => a[1].slot - b[1].slot).slice(0, FLEET.pair);
    const putOut = (): boolean => {
      const next = ready();
      for (const [, sh] of next) sh.mode = 'rejoin';
      if (next.length) tell('puts-out', next[0]![0], PAIRED, next[0]![1].x, next[0]![1].z);
      return next.length > 0;
    };

    const layOne = (id: string, route: { x: number; z: number }[], berth: { x: number; z: number }, water: { x: number; z: number; r: number } | null, ships: { kind: IronKind; x: number; z: number; heading: number; taken?: number; mode?: IronMode }[]): void => {
      for (const k of Object.keys(bag.ships)) if (bag.ships[k]!.squadron === id) delete bag.ships[k];
      bag.squadrons[id] = { route, berth, water: water ?? watersOf(route, berth), leg: route.length > 1 ? 1 : 0, called: null, fight: false };
      ships.forEach((sh, slot) => {
        const of = hitsOf(sh.kind, id);
        bag.ships[`${id}-${slot}`] = { kind: sh.kind, squadron: id, slot, x: sh.x, z: sh.z, heading: sh.heading, taken: Math.max(0, Math.min(of - 1, Math.floor(sh.taken ?? 0))), sunk: false, mode: sh.mode ?? 'line' };
      });
      ctx.emit('changed', null);
    };

    const stationOf = (lead: { x: number; z: number }, h: number, slot: number): { x: number; z: number } => {
      const [ac, al] = FLEET.formation[Math.min(FLEET.formation.length, Math.max(1, slot)) - 1]!;
      const [fx, fz] = directionOf(h);
      return { x: lead.x + fx * al - fz * ac, z: lead.z + fz * al + fx * ac };
    };

    const layWorld = (): void => {
      if (bag.laid || !helm.known()) return;
      const p0 = FLEET.squadrons[0]!;
      if (!wet(p0.route[0]![0], p0.route[0]![1]) || !wet(p0.berth[0], p0.berth[1])) return;
      // (Fighting 48) Never before her eyes: they wait.
      if (!bag.stand && FLEET.squadrons.some((p) => !mayBeLaid(ctx, p.route[0]![0], p.route[0]![1], 8) || !mayBeLaid(ctx, p.berth[0], p.berth[1], 8))) return;
      bag.laid = true;
      for (const p of FLEET.squadrons) {
        if (bag.squadrons[p.id]) continue;
        const route = p.route.map(([x, z]) => openNear(x, z)).filter((q): q is { x: number; z: number } => !!q);
        const berth = openNear(p.berth[0], p.berth[1], 4);
        if (!route.length || !berth) continue;
        const lead = route[0]!, next = route[1 % route.length]!;
        const h = headingOf(next.x - lead.x, next.z - lead.z);
        layOne(p.id, route, berth, null, p.ships.map((kind, slot) => {
          if (p.id === PAIRED && slot >= FLEET.pair) {
            const [bx, bz] = directionOf(slot * 90), b = openNear(berth.x + bx * slot * 4, berth.z + bz * slot * 4, 4) ?? berth;
            return { kind, x: b.x, z: b.z, heading: h, mode: 'mend' as const };
          }
          const at = slot === 0 ? lead : stationOf(lead, h, slot);
          const q = fits(kind, at.x, at.z, h) ? at : (openNear(at.x, at.z, 3) ?? lead);
          return { kind, x: q.x, z: q.z, heading: h };
        }));
      }
      ctx.emit('changed', null);
    };

    const paceOf = (sh: IronShip): number => FLEET.kinds[sh.kind].speed * (1 - FLEET.mastPace * ironMastsLost(sh.taken, ofHits(sh)));
    const steer = (id: string, sh: IronShip, want: number, pace: number, dt: number): void => helm.steer(id, sh, want, pace, FLEET.kinds[sh.kind].turn, dt);
    const sailTo = (id: string, sh: IronShip, to: { x: number; z: number }, pace: number, dt: number): number => {
      const way = sh.squadron === PAIRED ? byGate(sh, to) : null;
      if (!way) return helm.sailTo(id, sh, to, pace, FLEET.kinds[sh.kind].turn, dt);
      helm.sailTo(id, sh, way, pace, FLEET.kinds[sh.kind].turn, dt);
      return Math.hypot(to.x - sh.x, to.z - sh.z);
    };
    /** (Fighting 46) A ship of hers on its own side of the wall, within its reach: over the wall neither fires. */
    const bears = (sh: IronShip): boolean => shipsSeen(ctx).some((o) => withinWall(o.x, o.z) === withinWall(sh.x, sh.z) && Math.hypot(o.x - sh.x, o.z - sh.z) <= FLEET.kinds[sh.kind].arms.reach + 2);

    const weakest = (ships: readonly SeenShip[], x: number, z: number): SeenShip | null => {
      let best: SeenShip | null = null, left = Infinity, d = Infinity;
      for (const o of ships) {
        const dd = Math.hypot(o.x - x, o.z - z);
        const h = hullLeft(ctx, o.craft);
        // (Fighting 29) Her ship staying in one place is everybody's mark before any other.
        const l = (h ? h.of - h.hits : 1) - (liesStill(ctx, o.key) ? 1000 : 0);
        if (l < left - 1e-9 || (Math.abs(l - left) < 1e-9 && dd < d)) [best, left, d] = [o, l, dd];
      }
      return best;
    };
    const inWater = (p: Squadron, x: number, z: number): boolean => {
      // (Fighting 46) One within the wall is not the walls' squadron's till the gate has fallen: then it goes in after her.
      if (p === bag.squadrons[PAIRED] && withinWall(x, z)) return !!p.eager;
      const r = p === bag.squadrons[PAIRED] && s.played - (p.stung ?? -Infinity) > FLEET.stung ? Math.min(p.water.r, FLEET.follow) : p.water.r;
      return Math.hypot(x - p.water.x, z - p.water.z) <= r;
    };

    const fightStation = (id: string, sh: IronShip, target: SeenShip, from: { x: number; z: number }, n: number, dt: number): void => {
      const k = FLEET.kinds[sh.kind];
      // (Fighting 46) The wall or the island between: through the gate, along the lagoon. In the lagoon it lies side on, near her.
      if (sh.squadron === PAIRED && byGate(sh, target)) {
        sailTo(id, sh, target, paceOf(sh) * FLEET.steam, dt);
        return;
      }
      if (sh.squadron === PAIRED && withinWall(sh.x, sh.z)) {
        const b = headingOf(target.x - sh.x, target.z - sh.z), a = (b + 90) % 360, c = (b + 270) % 360;
        steer(id, sh, Math.abs(turnFrom(sh.heading, a)) <= Math.abs(turnFrom(sh.heading, c)) ? a : c, paceOf(sh) * 0.15, dt);
        return;
      }
      const stand = k.arms.reach - k.stand;
      const base = headingOf(from.x - target.x, from.z - target.z);
      const fan = FLEET.fan[n % FLEET.fan.length]!;
      const [dx, dz] = directionOf(base + fan);
      const at = { x: target.x + dx * stand, z: target.z + dz * stand };
      const d = Math.hypot(at.x - sh.x, at.z - sh.z);
      const pace = paceOf(sh);
      // (Fighting 29) The first of the line never backs away: come in under its guns and it stands there, its side to her.
      const stands = n === 0 && Math.hypot(target.x - sh.x, target.z - sh.z) <= stand + FLEET.station;
      if (d > FLEET.station && !stands) {
        steer(id, sh, aroundHer(sh, target, at, stand), pace, dt);
        return;
      }
      const b = headingOf(target.x - sh.x, target.z - sh.z);
      const a = (b + 90) % 360, c = (b + 270) % 360;
      const side = Math.abs(turnFrom(sh.heading, a)) <= Math.abs(turnFrom(sh.heading, c)) ? a : c;
      const off = Math.hypot(target.x - sh.x, target.z - sh.z) - stand;
      const bend = Math.max(stands ? 0 : -30, Math.min(30, off * 15));
      steer(id, sh, (side + Math.sign(turnFrom(side, b)) * bend + 360) % 360, pace * 0.4, dt);
    };

    const struck = (fid: string): void => {
      const id = fid.slice(IRON_PREFIX.length), sh = bag.ships[id];
      if (!sh || sh.sunk) return;
      sh.taken++;
      if (sh.squadron === PAIRED && bag.squadrons[PAIRED]) bag.squadrons[PAIRED]!.stung = s.played;
      if (outside(sh.squadron) && bag.squadrons[sh.squadron]?.fight === false && provoked(ctx, sh.squadron, sh.x, sh.z)) bag.squadrons[sh.squadron]!.fight = true;
      if (sh.taken >= ofHits(sh)) {
        sh.sunk = true;
        sh.taken = ofHits(sh);
        const w = FLEET.kinds[sh.kind].wreck;
        for (let i = 0; i < w.pieces; i++) {
          const a = rand(seed, 'iron-fleet', id, i) * Math.PI * 2 + (i * Math.PI * 2) / w.pieces;
          let x = sh.x + Math.cos(a) * (i === 0 ? 0.4 : 1.7), z = sh.z + Math.sin(a) * (i === 0 ? 0.4 : 1.7);
          if (!wet(x, z)) [x, z] = [sh.x, sh.z];
          leaveWreck(ctx, x, z, { gold: w.gold, blocks: w.blocks }, 'foe', i === 0 && sh.kind === 'ironclad' ? 'warship' : undefined);
        }
        tell('sunk', id, sh.squadron, sh.x, sh.z);
      }
      ctx.emit('changed', null);
    };

    const view = (id: string, sh: IronShip): IronView => ({ ...sh, id, of: ofHits(sh), masts: ironMastsLost(sh.taken, ofHits(sh)), way: ways.get(id) ?? 0 });

    const claimOf = (id: string, sh: IronShip, prefer: string | null): FoeClaim => {
      const k = FLEET.kinds[sh.kind], p = bag.squadrons[sh.squadron];
      return {
        id: IRON_PREFIX + id,
        x: sh.x,
        z: sh.z,
        heading: sh.heading,
        r: dims[sh.kind].beam * 0.75,
        long: dims[sh.kind].long,
        beam: dims[sh.kind].beam,
        hits: ofHits(sh),
        taken: sh.taken,
        afloat: true,
        ...(struckColours(sh.squadron) ? { town: 'iron-city' } : (sh.squadron === PAIRED ? p?.fight && bears(sh) : !p || p.fight || !outside(sh.squadron) || !staysOut(ctx, sh.x, sh.z)) ? { armed: sh.squadron === PAIRED ? WALL_ARMS[sh.kind] : k.arms } : {}),
        moves: 'drift',
        home: p?.water ?? null,
        muzzle: SEA_Y + 0.6 * k.scale,
        prefer,
      };
    };
    const targets = new Map<string, string | null>();
    const rebuild = (): void => {
      claims = afloat().map(([id, sh]) => claimOf(id, sh, sh.mode === 'line' ? (targets.get(sh.squadron) ?? null) : null));
    };

    ctx.claimFoes('iron-fleet', () => claims, struck, {
      moved(fid, x, z, heading) {
        const sh = bag.ships[fid.slice(IRON_PREFIX.length)];
        if (sh && !sh.sunk) Object.assign(sh, { x, z, heading });
      },
    });
    rebuild();

    const api: IronFleet = {
      ships: () => Object.entries(bag.ships).map(([id, sh]) => view(id, sh)),
      ship: (id) => (bag.ships[id] ? view(id, bag.ships[id]!) : null),
      get squadrons() {
        return bag.squadrons;
      },
      inSight(x, z) {
        let best: string | null = null, d = Infinity;
        for (const [, sh] of afloat()) {
          const dd = Math.hypot(sh.x - x, sh.z - z);
          if (dd <= FLEET.sight + 14 && dd < d) [best, d] = [sh.squadron, dd];
        }
        return best === null ? [] : Object.entries(bag.ships).filter(([, sh]) => sh.squadron === best).sort((a, b) => a[1].slot - b[1].slot).map(([id, sh]) => view(id, sh));
      },
      get told() {
        return told;
      },
      count(squadron) {
        if (!bag.squadrons[squadron]) return null;
        const mine = Object.values(bag.ships).filter((sh) => sh.squadron === squadron);
        const up = mine.filter((sh) => !sh.sunk).sort((a, b) => a.slot - b.slot);
        return { afloat: up.length, of: mine.length, at: up[0] ? { x: up[0].x, z: up[0].z } : null };
      },
      lay(id, o) {
        layOne(id, o.route.map((p) => ({ x: p.x, z: p.z })), { ...o.berth }, o.water ?? null, o.ships);
        rebuild();
      },
      call(x, z, squadron) {
        let best: Squadron | null = null, bestId = '', d = Infinity;
        for (const [pid, p] of Object.entries(bag.squadrons)) {
          if (p.fight || struckColours(pid) || (squadron && pid !== squadron)) continue;
          const lead = afloat().filter(([, sh]) => sh.squadron === pid && sh.mode === 'line').sort((a, b) => a[1].slot - b[1].slot)[0]?.[1];
          if (!lead) continue;
          const dd = Math.hypot(lead.x - x, lead.z - z);
          if (dd < d) [best, bestId, d] = [p, pid, dd];
        }
        if (!best) return false;
        best.called = { x, z, at: s.played };
        best.roused = true;
        tell('called', null, bestId, x, z);
        ctx.emit('changed', null);
        return true;
      },
      gateDown() {
        const p = bag.squadrons[PAIRED];
        if (p) p.eager = true;
      },
      stand() {
        layWorld();
        // (Not laid yet: the world's water is not known; done the moment they are laid.)
        if (!bag.laid) {
          bag.stand = true;
          return;
        }
        // Every squadron at its route's far point from her start (the scene's own business is then in front of her).
        for (const [id, p] of Object.entries(bag.squadrons)) {
          const far = p.route[Math.floor(p.route.length / 2)] ?? p.route[0]!;
          for (const sh of Object.values(bag.ships)) {
            if (sh.squadron !== id || sh.mode === 'mend') continue;
            const q = openNear(far.x + sh.slot * 4, far.z, 6) ?? far;
            Object.assign(sh, { x: q.x, z: q.z });
          }
          p.leg = (Math.floor(p.route.length / 2) + 1) % p.route.length;
        }
        rebuild();
      },
      get laid() {
        return bag.laid;
      },
    };
    fleets.set(ctx, api);

    return {
      api,
      tick(dt) {
        const t = s.played;
        let changed = false;
        if (!bag.laid) {
          layWorld();
          if (bag.laid && bag.stand) {
            delete bag.stand;
            api.stand();
          }
        }
        if (told.length && told[0]!.at < t - KEPT) told = told.filter((x) => x.at >= t - KEPT);
        const ships = afloat();
        if (!ships.length) {
          if (claims.length) rebuild();
          return false;
        }
        const seen = shipsSeen(ctx).filter((o) => !goneOf(ctx, o.craft));
        mends += dt;
        const mendNow = mends >= FLEET.mend;
        if (mendNow) mends -= FLEET.mend;
        targets.clear();
        // (Fighting 29) A squadron at peace is as strong as her fleet asks for: a turret ship more puts out of its berth.
        const muster = t - mustered >= MUSTER.every ? moreFor(MUSTER.iron, strengthOf(ctx)) : 0;
        if (t - mustered >= MUSTER.every) mustered = t;
        for (const [pid, p] of Object.entries(bag.squadrons)) {
          const mine = ships.filter(([, sh]) => sh.squadron === pid).sort((a, b) => a[1].slot - b[1].slot);
          if (!mine.length) continue;
          const given = struckColours(pid);
          if (given) {
            p.fight = p.both = p.roused = false;
            p.called = null;
            for (const [, sh] of mine) if (sh.mode === 'line' || sh.mode === 'rejoin') [sh.mode, changed] = ['home', true];
          }
          // (Fighting 46) In pairs: the next puts out when none of the last is left; at peace one pair is out, the others lie at the berth.
          if (pid === PAIRED && !given) {
            const out = mine.filter(([, sh]) => sh.mode === 'line' || sh.mode === 'rejoin');
            if (siegeOf(ctx)?.place !== 'iron-city') p.both = p.roused = false;
            const to = p.roused && !p.fight && out.length ? nearestTo(seen.filter((o) => p.eager || !withinWall(o.x, o.z)), out[0]![1]) : null;
            if (to) p.called = { x: to.x, z: to.z, at: t };
            if (!out.length) changed = putOut() || changed;
            else if (p.eager && out.length < FLEET.pair && siegeOf(ctx)?.place === 'iron-city' && putOut()) p.both = changed = true;
            else if (!p.both && (!p.fight || !siegeOf(ctx)) && out.length > FLEET.pair) {
              for (const [, sh] of out.slice(FLEET.pair)) sh.mode = 'home';
              changed = true;
            }
          }
          const inLine = mine.filter(([, sh]) => sh.mode === 'line');
          // (The siege of another place, or this city's and not its own squadron: it keeps out of it.)
          const off = !p.fight && outside(pid) && staysOut(ctx, (inLine[0] ?? mine[0]!)[1].x, (inLine[0] ?? mine[0]!)[1].z);
          const near = (r: number): SeenShip[] => seen.filter((o) => inWater(p, o.x, o.z) && ((pid === PAIRED && withinWall(o.x, o.z)) || inLine.some(([, sh]) => Math.hypot(o.x - sh.x, o.z - sh.z) <= r)));
          if (!p.fight && !off && inLine.length && near(FLEET.sight).length) {
            p.fight = true;
            p.called = null;
            const lead = inLine[0]![1];
            tell('seen', null, pid, lead.x, lead.z);
            if (!firstSeen) {
              firstSeen = true;
              tell('first-seen', null, pid, lead.x, lead.z);
            }
            changed = true;
          } else if (p.fight && (!inLine.length || !near(FLEET.lose).length)) {
            p.fight = false;
            const lead = (inLine[0] ?? mine[0]!)[1];
            let best = 0, bd = Infinity;
            p.route.forEach((q, i) => {
              const dd = Math.hypot(q.x - lead.x, q.z - lead.z);
              if (dd < bd) [best, bd] = [i, dd];
            });
            p.leg = best;
          }
          const centre = inLine.length ? { x: inLine.reduce((a, [, sh]) => a + sh.x, 0) / inLine.length, z: inLine.reduce((a, [, sh]) => a + sh.z, 0) / inLine.length } : mine[0]![1];
          // (Fighting 29) A ship of its own limping away is covered: their guns turn on the ship of hers nearest it.
          const hurt = p.fight && p.cover && t < p.cover.till ? bag.ships[p.cover.ship] : undefined;
          const target = !p.fight ? null : ((hurt && !hurt.sunk ? nearestTo(near(FLEET.lose), hurt) : null) ?? weakest(near(FLEET.lose), centre.x, centre.z));
          targets.set(pid, target?.key ?? null);
          if (muster > 0 && pid !== PAIRED && !p.fight && FLEET.squadrons.some((q) => q.id === pid && all(pid).length < q.ships.length + muster) && all(pid).every((sh) => !sh.sunk) && !near(MUSTER.off).length) {
            const slot = all(pid).length, out = openNear(p.berth.x, p.berth.z, 3);
            // (Fighting 48: and never before her eyes.)
            if (out && mayBeLaid(ctx, out.x, out.z, 4) && !seen.some((o) => Math.hypot(o.x - out.x, o.z - out.z) < MUSTER.off)) {
              const l = inLine[0]?.[1] ?? out;
              bag.ships[`${pid}-${slot}`] = { kind: 'turret', squadron: pid, slot, x: out.x, z: out.z, heading: headingOf(l.x - out.x, l.z - out.z), taken: 0, sunk: false, mode: 'rejoin' };
              changed = true;
            }
          }
          const lead = inLine[0];
          const cruise = Math.min(...inLine.map(([, sh]) => paceOf(sh))) * FLEET.cruise;
          let escort = 0;
          for (const [id, sh] of mine) {
            const of = ofHits(sh);
            if (sh.mode === 'line' && of - sh.taken <= of * FLEET.withdraw) {
              sh.mode = 'home';
              p.cover = { ship: id, till: t + FLEET.cover };
              tell('withdraws', id, pid, sh.x, sh.z);
              changed = true;
            } else if (sh.mode === 'home' && Math.hypot(p.berth.x - sh.x, p.berth.z - sh.z) <= 4 + sh.slot * 4) {
              sh.mode = 'mend';
              changed = true;
            } else if (sh.mode === 'mend' && mendNow) {
              if (pid === PAIRED && sh.taken <= mendedTo(sh)) {
                ways.set(id, 0);
                continue;
              }
              sh.taken = Math.max(0, sh.taken - 1);
              if (sh.taken === 0 && pid !== PAIRED) {
                sh.mode = 'rejoin';
                tell('mended', id, pid, sh.x, sh.z);
              }
              changed = true;
            } else if (sh.mode === 'rejoin') {
              const l = lead && lead[0] !== id ? lead[1] : null;
              if (!l || Math.hypot(l.x - sh.x, l.z - sh.z) <= 12) {
                sh.mode = 'line';
                changed = true;
              }
            }
            if (sh.mode === 'mend') {
              ways.set(id, 0);
              continue;
            }
            if (sh.mode === 'home') {
              const [hx, hz] = directionOf(sh.slot * 90);
              const berth = { x: p.berth.x + hx * sh.slot * 4, z: p.berth.z + hz * sh.slot * 4 };
              sailTo(id, sh, wet(berth.x, berth.z) ? berth : p.berth, paceOf(sh), dt);
              continue;
            }
            if (sh.mode === 'rejoin') {
              const l = lead && lead[0] !== id ? lead[1] : null;
              sailTo(id, sh, l ?? p.route[p.leg]!, paceOf(sh), dt);
              continue;
            }
            if (target) {
              fightStation(id, sh, target, lead![1], lead![0] === id ? 0 : ++escort, dt);
              continue;
            }
            if (lead && lead[0] !== id) {
              escort++;
              const at = stationOf(lead[1], lead[1].heading, escort);
              const d = Math.hypot(at.x - sh.x, at.z - sh.z);
              const pace = Math.min(paceOf(sh), cruise + d * 0.25) * (p.roused && p.called ? FLEET.steam : 1);
              if (d > FLEET.station) sailTo(id, sh, at, pace, dt);
              else steer(id, sh, lead[1].heading, pace, dt);
              continue;
            }
            if (p.called && (t - p.called.at > FLEET.called || Math.hypot(p.called.x - sh.x, p.called.z - sh.z) <= FLEET.arrive)) p.called = null;
            const goal = off ? outOf(ctx, [p.berth, ...p.route]) : (p.called ?? p.route[p.leg]!);
            const d = sailTo(id, sh, goal, p.roused && p.called ? paceOf(sh) * FLEET.steam : off || p.called ? paceOf(sh) : cruise, dt);
            if (!off && !p.called && d <= 6) p.leg = (p.leg + 1) % p.route.length;
          }
        }
        rebuild();
        return changed;
      },
    };
  },
});
