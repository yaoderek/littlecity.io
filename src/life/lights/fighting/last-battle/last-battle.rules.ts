// The last battle (Fighting 52; docs/studio/areas/wonders/orders/03-the-last-battle.md): how far she has come, and what the
// ring does about it. Pure. Owner: Fighting. Every place in it is the plan's (../../wonders/great-lighthouse.plan.ts, World's).
//
//   the save     `broken`: every gun and gate she has brought down, by the plan's names; `hurt`: what each gate has taken; `waves`:
//                how many fleets of the wall's are sunk; `act`: the farthest act reached. None of it ever comes back: what stands
//                again in the world though it is in the bag (the ring laid anew by a later version) the drawing takes down
//                quietly (`again`).
//   act 1, wall  the guns wake as she comes (./last-guns.ts, the guns' own rules). The fleets of three nations come out
//                round the wall in line (WAVES), one after another, each till it is sunk or she is gone (while she is outside the wall, a gate down or not).
//   a gate       falls by one of three ways:
//                  its two citadels silenced, and her guns on it (till then her balls ring off it, and her fleet leaves it be);
//                  a mortar's shells on it, whatever still fires;
//                  a bomb from a plane on the winch house on its crown: at once.
//                A ball cracks it high up and never opens it at the waterline before it falls (`shieldWith`).
//   the light    is lit at the tower's foot, under the inner ring, and only once the battle is won (`won`). Pieces 2 and 3
//                put the field and the inner ring between: till then an open gate is enough.
//
// `told` is for the drawing (./last-battle.show.ts).

import { CELL_H } from '@/core/grid';
import { rand } from '@/core/rand';
import type { World } from '@/core/world';
import { shipsSeen, type FoeClaim } from '@/empire/lights/fighting/foes';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import { inSight, mayGo } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { headingOf } from '@/empire/voyage/sailing';
import type { WarshipKind } from '@/parts/actors/ships/warships/plan';
import { GATES, MID, OUTER, placeOf, spotOf, turnTo, WINCH, winchOf, type Gate } from '../../wonders/great-lighthouse.plan';
import { navyOf, SENT, type NavyKind } from '../foes/grey-navy/grey-navy.rules';
import { warshipsOf } from '../foes/squadrons/squadrons.rules';
import { claimSea } from '../mate/danger';
import type { Mark } from '../wonder-fights/fights';
import { beatenBefore, gunsAll, shieldWith, standingGuns, type WonderGun } from '../wonder-guns/wonder-guns.rules';
import { GATE, gateFoe, leafOf, leafStands, winchFoe } from './gate';
import { isLastBox, lastBox } from './last-guns';

export const BATTLE = {
  /** Columns from the middle: a ship of hers this near is at the ring; this far, she has left it. */
  on: 150,
  off: 215,
  /** Seconds at the ring before the first fleet comes out; of quiet between one sunk and the next. */
  first: 7,
  rest: 14,
  /** The fleets' way round the wall (columns from the middle); how far round from her they come out (degrees), and how far out: the first place she does not see. */
  round: 118,
  from: [28, 100],
  far: [118, 130, 142, 154, 166],
  /** The Great Lighthouse is lit from this near its middle: at the foot of the inner ring. */
  foot: 58,
} as const;

/** The fleets of the wall, in the order they come out: the Red Sails', the Grey Court's, the Iron Fleet's. */
export const WAVES: readonly ({ side: 'red' | 'iron'; ships: readonly WarshipKind[] } | { side: 'grey'; ships: readonly NavyKind[] })[] = [
  { side: 'red', ships: ['firstrate', 'gunboat', 'gunboat', 'dart', 'dart'] },
  { side: 'grey', ships: ['line', 'frigate', 'frigate', 'line'] },
  { side: 'iron', ships: ['battleship', 'cruiser', 'gunboat', 'gunboat'] },
];

export const OUTER_GATES: readonly Gate[] = GATES.filter((g) => g.ring === 'outer');

export interface LastBag {
  act: 1 | 2;
  broken: string[];
  hurt: Record<string, number>;
  waves: number;
}
export interface LastTold {
  what: 'gate' | 'winch' | 'out' | 'beaten';
  at: number;
  /** The gate; the fleet's side. */
  id: string;
  /** Where she lay (a gate falls away from her). */
  from?: { x: number; z: number };
}
export interface LastBattle {
  /** This world has the ring: its gates were laid in it. */
  readonly there: boolean;
  readonly act: number;
  readonly waves: number;
  /** A ship of hers is at the ring. */
  readonly on: boolean;
  readonly won: boolean;
  broken(id: string): boolean;
  /** What each outer gate has taken, whether her guns count on it yet, and whether it is down. */
  gates(): { gate: Gate; taken: number; of: number; open: boolean; down: boolean }[];
  /** What to bring down now (../wonder-task marks each). */
  marks(from: { x: number; z: number }): readonly Mark[];
  /** Down in the save, and standing in the world. */
  again(): { guns: readonly WonderGun[]; gates: readonly Gate[] };
  readonly told: readonly LastTold[];
  /** (Prepared scenes.) These are down. */
  down(ids: readonly string[]): void;
}

const byCtx = new WeakMap<Ctx, LastBattle>();
export const lastBattleOf = (ctx: Ctx): LastBattle | null => byCtx.get(ctx) ?? null;
/** A gun's name in the save: its work's and its place there (`citadel-195-0`). */
export const gunName = (g: Pick<WonderGun, 'id'>): string => g.id.slice(`wgun-${lastBox('')}`.length);
const PATROL = `${SENT}-1`;

export default defineRules<LastBag, LastBattle>({
  name: 'last-battle',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const hurt: Record<string, number> = {};
    if (o.hurt && typeof o.hurt === 'object') for (const [k, v] of Object.entries(o.hurt)) if (typeof v === 'number' && v > 0 && Number.isFinite(v)) hurt[k] = Math.min(GATE.hits - 1, Math.floor(v));
    const broken = Array.isArray(o.broken) ? [...new Set(o.broken.filter((x): x is string => typeof x === 'string'))] : [];
    const waves = typeof o.waves === 'number' && o.waves > 0 ? Math.min(WAVES.length, Math.floor(o.waves)) : 0;
    return { act: o.act === 2 || broken.some((b) => OUTER_GATES.some((g) => g.id === b)) ? 2 : 1, broken, hurt, waves };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const broken = new Set(bag.broken), before = new Set(bag.broken);
    beatenBefore(ctx, (g) => isLastBox(g.wonder) && before.has(gunName(g)));
    let told: LastTold[] = [];
    const tell = (what: LastTold['what'], id: string, from?: { x: number; z: number }): void => void told.push({ what, id, at: s.played, ...(from ? { from } : {}) });

    // ── what stands ──
    let lookedIn: World | null = null, guns = 0, there = false, up = new Set<string>();
    const look = (): void => {
      const w = ctx.world ?? null;
      if (w === lookedIn) return;
      lookedIn = w;
      up = new Set(w ? OUTER_GATES.filter((g) => leafStands(w, g)).map((g) => g.id) : []);
      there ||= up.size > 0;
    };
    const down = (g: Gate): boolean => broken.has(g.id);
    const breaks = (id: string): void => {
      if (broken.has(id)) return;
      broken.add(id);
      bag.broken = [...broken];
      ctx.emit('changed', null);
    };
    /** Its two citadels fire no more. */
    const silenced = (g: Gate): boolean => g.citadels.every((c) => {
      const all = gunsAll(ctx).filter((q) => q.wonder === lastBox(c));
      return all.length > 0 && all.every((q) => broken.has(gunName(q)));
    });
    const falls = (g: Gate, by: 'gate' | 'winch'): void => {
      if (down(g)) return;
      const l = leafOf(g), her = shipsSeen(ctx).reduce<{ x: number; z: number } | null>((b, o) => (!b || Math.hypot(o.x - l.x, o.z - l.z) < Math.hypot(b.x - l.x, b.z - l.z) ? { x: o.x, z: o.z } : b), null);
      delete bag.hurt[g.id];
      breaks(g.id);
      bag.act = 2;
      if (by === 'winch') tell('winch', g.id);
      tell('gate', g.id, her ?? undefined);
    };

    // ── a gate, struck ──
    const hit = (g: Gate, n: number): void => {
      if (down(g) || !(n > 0)) return;
      const taken = (bag.hurt[g.id] ?? 0) + n;
      if (taken >= GATE.hits) return falls(g, 'gate');
      bag.hurt[g.id] = taken;
      ctx.emit('changed', null);
    };
    let near: Gate[] = [], claims: FoeClaim[] = [], open = new Set<string>();
    const reclaim = (): void => {
      claims = near.flatMap((g): FoeClaim[] => {
        const l = leafOf(g), w = winchOf(g);
        return [
          { id: gateFoe(g), x: l.x, z: l.z, r: 1, hits: GATE.hits, taken: Math.floor(bag.hurt[g.id] ?? 0), afloat: true, heading: l.heading, long: l.long, beam: l.beam, moves: 'drift', ...(open.has(g.id) ? {} : { waits: true }) },
          { id: winchFoe(g), x: w.x, z: w.z, r: WINCH.half, hits: 1, taken: 0, afloat: true, passes: true, waits: true },
        ];
      });
    };
    const gateOf = (foe: string): Gate | undefined => OUTER_GATES.find((g) => foe === gateFoe(g) || foe === winchFoe(g));
    ctx.claimFoes(GATE.owner, () => claims, (id) => {
      const g = gateOf(id);
      if (g && id === gateFoe(g) && open.has(g.id)) {
        hit(g, 1);
        reclaim();
      }
    }, {
      blow(id, n) {
        const g = gateOf(id);
        if (!g) return;
        if (id === gateFoe(g)) hit(g, n);
        else falls(g, 'winch');
        reclaim();
      },
    });
    shieldWith(ctx, (x, z) => {
      const p = spotOf(x, z);
      const g = p.r > 105 || p.r < 36 ? undefined : GATES.find((q) => Math.abs(p.r - (q.leaf[0] + q.leaf[1]) / 2) < 3 && Math.abs(turnTo(q.bearing, p.bearing)) * (Math.PI / 180) * p.r <= q.half + 1.5);
      if (!g || down(g)) return null;
      // (Up its face over where she struck: it cracks there; nothing at the water gives.)
      const face = placeOf({ bearing: p.bearing, r: p.r >= 95 || (g.ring === 'inner' && p.r >= 42.5) ? g.leaf[1] + 0.2 : g.leaf[0] - 0.2 });
      return { x: face.x, y: (9 + 26 * rand(seed, Math.floor(x * 7), Math.floor(z * 7), Math.floor(s.played))) * CELL_H, z: face.z, power: open.has(g.id) ? 0.7 : 0.3 };
    });

    // ── the fleets ──
    let on = false, since = 0, quiet = 0, out: { n: number; side: 'red' | 'grey' | 'iron'; came: boolean } | null = null, tryIn = 0;
    /** A place for the first of a fleet, out of her sight round the ring from her; its course toward her. */
    const place = (her: { x: number; z: number }): { x: number; z: number; heading: number; way: number } | null => {
      const b = spotOf(her.x, her.z).bearing, first = rand(seed, 'last', bag.waves, Math.floor(s.played)) < 0.5 ? -1 : 1;
      for (let a = BATTLE.from[0]; a <= BATTLE.from[1]; a += 5) for (const r of BATTLE.far) for (const side of [first, -first]) {
        const at = { bearing: b + side * a, r }, p = placeOf(at), ahead = placeOf({ bearing: at.bearing - side * 6, r: Math.max(BATTLE.round, r - 8) });
        if (!ctx.isWater?.(Math.floor(p.x), Math.floor(p.z)) || inSight(ctx, p.x, p.z, 6, 14)) continue;
        return { ...p, heading: headingOf(ahead.x - p.x, ahead.z - p.z), way: -side };
      }
      return null;
    };
    const comes = (her: { x: number; z: number }): void => {
      const w = WAVES[bag.waves]!, at = place(her);
      if (!at) return;
      if (w.side === 'grey') {
        const navy = navyOf(ctx), b = spotOf(at.x, at.z).bearing;
        if (!navy) return void bag.waves++;
        const ring = Array.from({ length: 12 }, (_, i) => placeOf({ bearing: b + at.way * i * 30, r: BATTLE.round }));
        navy.lay(PATROL, {
          route: ring, harbour: placeOf({ bearing: b, r: 150 }), water: { x: MID.x, z: MID.z, r: BATTLE.off },
          ships: w.ships.map((kind, i) => {
            const r = spotOf(at.x, at.z).r, q = placeOf({ bearing: b - (at.way * i * 9 * 180) / Math.PI / r, r });
            return { kind, x: q.x, z: q.z, heading: at.heading };
          }),
        });
      } else warshipsOf(ctx)?.send({ side: w.side, ships: w.ships, x: at.x, z: at.z, heading: at.heading, round: { x: MID.x, z: MID.z, r: BATTLE.round, water: BATTLE.off } });
      out = { n: bag.waves, side: w.side, came: false };
      tell('out', w.side);
    };
    const fleets = (her: { x: number; z: number } | null, dt: number): void => {
      const war = warshipsOf(ctx), navy = navyOf(ctx);
      if (out) {
        const o = out;
        if (o.side === 'grey') {
          const left = navy?.ships().filter((q) => q.patrol === PATROL && !q.sunk) ?? [];
          if (left.length) {
            if (her) navy!.chase(PATROL, her.x, her.z);
            if (!her && left.every((q) => mayGo(ctx, q.x, q.z, 5))) {
              navy!.clear(PATROL);
              out = null;
            }
            return;
          }
          // (Its last ship goes under on the page first.)
          if ((quiet += dt) < 9) return;
          navy?.clear(PATROL);
        } else {
          const h = war?.now?.sent ? war.now : null;
          if (h) o.came = true;
          if (h && h.ending !== 'won') return void (!her && h.ending === null && war?.send(null));
          if (!h && !o.came) {
            // (Asked for, and something else still holds the sea.)
            if (!her) {
              war?.send(null);
              out = null;
            }
            return;
          }
          if (!h) return void (out = null);
          if (war!.now === h && h.t - h.endAt < 1) return;
        }
        bag.waves = Math.max(bag.waves, o.n + 1);
        out = null;
        quiet = 0;
        tell('beaten', o.side);
        ctx.emit('changed', null);
        return;
      }
      if (!her || spotOf(her.x, her.z).r < OUTER.out || bag.waves >= WAVES.length || !ctx.lightsLit().awake || war?.now) return void (quiet = 0);
      if ((quiet += dt) < (bag.waves === 0 ? BATTLE.first : BATTLE.rest) || (tryIn -= dt) > 0) return;
      tryIn = 1;
      comes(her);
      if (out) quiet = 0;
    };

    const api: LastBattle = {
      get there() {
        look();
        return there;
      },
      get act() {
        return bag.act;
      },
      get waves() {
        return bag.waves;
      },
      get on() {
        return on;
      },
      get won() {
        look();
        return !there || bag.act > 1;
      },
      broken: (id) => broken.has(id),
      gates: () => OUTER_GATES.map((gate) => ({ gate, taken: bag.hurt[gate.id] ?? 0, of: GATE.hits, open: open.has(gate.id), down: down(gate) })),
      marks(from) {
        if (api.won) return [];
        const g = OUTER_GATES.filter((q) => !down(q)).reduce((a, q) => (Math.hypot(leafOf(q).x - from.x, leafOf(q).z - from.z) < Math.hypot(leafOf(a).x - from.x, leafOf(a).z - from.z) ? q : a)), l = leafOf(g);
        const left = standingGuns(ctx).filter((q) => g.citadels.some((c) => q.wonder === lastBox(c))).map((q) => ({ id: q.id, x: q.x, y: q.muzzle + 0.6, z: q.z }));
        return left.length ? left : [{ id: gateFoe(g), x: l.x + l.out[0] * 1.5, y: 8, z: l.z + l.out[1] * 1.5 }];
      },
      again() {
        look();
        return { guns: standingGuns(ctx).filter((g) => isLastBox(g.wonder) && broken.has(gunName(g))), gates: OUTER_GATES.filter((g) => down(g) && up.has(g.id)) };
      },
      get told() {
        return told;
      },
      down(ids) {
        for (const id of ids) {
          before.add(id);
          breaks(id);
        }
        if (OUTER_GATES.some(down)) bag.act = 2;
      },
    };
    byCtx.set(ctx, api);
    claimSea(ctx, () => on && !ctx.lighthouseLit(GREAT.id));
    ctx.claimLighthouse({ n: GREAT.n, name: 'last-battle', won: () => api.won });

    let swept = false;
    return {
      api,
      tick(dt) {
        look();
        if (told.length && told[0]!.at < s.played - 12) told = told.filter((x) => x.at >= s.played - 12);
        // (A fight is not saved: what an old one left on the sea goes.)
        if (!swept) {
          swept = true;
          if (navyOf(ctx)?.patrols[PATROL]) navyOf(ctx)!.clear(PATROL);
        }
        if (!there) return false;
        const ships = shipsSeen(ctx), far = (o: { x: number; z: number }): number => Math.hypot(o.x - MID.x, o.z - MID.z), d = Math.min(Infinity, ...ships.map(far));
        on = d <= (on ? BATTLE.off : BATTLE.on);
        since = on ? since + dt : 0;
        // Every gun that fell is down for good.
        const found = gunsAll(ctx);
        if (on || guns !== found.length) {
          guns = found.length;
          const standing = new Set(standingGuns(ctx));
          for (const g of found) if (isLastBox(g.wonder) && !standing.has(g)) breaks(gunName(g));
        }
        const was = near.length ? open : null;
        near = on ? OUTER_GATES.filter((g) => !down(g) && up.has(g.id) && ships.some((o) => Math.hypot(o.x - leafOf(g).x, o.z - leafOf(g).z) <= GATE.near)) : [];
        open = new Set(OUTER_GATES.filter((g) => !down(g) && (was?.has(g.id) || silenced(g))).map((g) => g.id));
        reclaim();
        const her = on ? (ships.find((o) => o.helm) ?? ships.reduce((a, o) => (far(o) < far(a) ? o : a))) : null;
        fleets(her, dt);
        return false;
      },
    };
  },
});
