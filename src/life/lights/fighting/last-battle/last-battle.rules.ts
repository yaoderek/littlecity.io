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
//   act 2, field the ten outposts of the drowned field, in any order, and what each does while it stands: ./last-field.ts. A
//                battery or a prison is broken with its last gun; a mirror and the foundry by hits. The wall's guns look out to
//                sea: they are silent while she is inside; the inner ring's are till the field is hers.
//   act 3, ring  the inner ring's guns wake. A gate of it falls as the outer ones do, but for the winch. In the lagoon behind it the
//                generator (GENERATOR) holds the shield (../blast/shield.ts) over ring and tower.
//   act 4, stand the shield is broken: what stands of the ring's guns, its last squadron (WARDS) and the tower's own light.
//   the light    is lit at the tower's foot, and only once the last of them has fallen (`won`).
//
// `told` is for the drawing (./last-battle.show.ts).

import { CELL_H } from '@/core/grid';
import { rand } from '@/core/rand';
import type { World } from '@/core/world';
import { shipsSeen, type FoeClaim } from '@/empire/lights/fighting/foes';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import { inSight, mayGo, unseenSpot } from '@/empire/lights/shared/births';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { headingOf } from '@/empire/voyage/sailing';
import type { WarshipKind } from '@/parts/actors/ships/warships/plan';
import { GATES, GENERATOR, INNER, MID, OUTER, OUTPOSTS, placeOf, spotOf, turnTo, WINCH, winchOf, type Gate, type Outpost } from '../../wonders/great-lighthouse.plan';
import { navyOf, SENT, type NavyKind } from '../foes/grey-navy/grey-navy.rules';
import { warshipsOf } from '../foes/squadrons/squadrons.rules';
import { claimSea } from '../mate/danger';
import type { Mark } from '../wonder-fights/fights';
import { beatenBefore, gunsAll, shieldWith, standingGuns, type WonderGun } from '../wonder-guns/wonder-guns.rules';
import { raiseDome } from '../blast/shield';
import { GATE, gateFoe, holdersOf, INNER_GATES, leafOf, leafStands, OUTER_GATES, winchFoe } from './gate';
import { cellsOf, THINGS } from './things';
import { FIELD, fieldIn, hitsOfPost, outpostOf, type Field } from './last-field';
import { WALLED } from '../../wonders/walled-city/plan';
import { BERTHS, harbourOf, inHarbour } from './city-harbour';
import { isLastBox, LAST_WORKS, type LastWork, lastBox, quietGuns } from './last-guns';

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
  /** The generator: strikes it takes, and its foe's radius. */
  generator: 170,
  wide: 3,
  /** Seconds inside before the ring's own ships come. */
  ward: 6,
} as const;
/** (Fighting 54) Of the wall's fleets, how many come out while only a corner of the walled city stands. */
const CITY_WAVES = 1;
const SHIELD_FOE = 'last-shield-generator';

/** The fleets of the wall, in the order they come out: the Red Sails', the Grey Court's, the Iron Fleet's. */
export const WAVES: readonly ({ side: 'red' | 'iron'; ships: readonly WarshipKind[] } | { side: 'grey'; ships: readonly NavyKind[] })[] = [
  { side: 'red', ships: ['firstrate', 'gunboat', 'gunboat', 'dart', 'dart'] },
  { side: 'grey', ships: ['line', 'frigate', 'frigate', 'line'] },
  { side: 'iron', ships: ['battleship', 'cruiser', 'gunboat', 'gunboat'] },
];

/** What comes at her in the field from the inner ring: as she turns to its gates, and in the last stand. */
export const WARDS: readonly (readonly WarshipKind[])[] = [['cruiser', 'gunboat'], ['battleship', 'gunboat', 'gunboat']];

export { OUTER_GATES };

export interface LastBag {
  act: 1 | 2 | 3 | 4;
  broken: string[];
  hurt: Record<string, number>;
  waves: number;
  /** Of the ring's own ships: how many of WARDS are sunk. */
  wards: number;
  /** Of the next of them, the ships still afloat, once one is sunk: she meets no ship of the ring twice. */
  left?: WarshipKind[];
}
export interface LastTold {
  what: 'gate' | 'winch' | 'post' | 'shield' | 'out' | 'beaten';
  at: number;
  /** The gate, the outpost; the fleet's side. */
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
  /** A ship of hers under its walls, and its light not yet lit: nobody moors there. */
  readonly under: boolean;
  readonly won: boolean;
  /** The shield is up. */
  readonly shield: boolean;
  broken(id: string): boolean;
  /** What each outer gate has taken, whether her guns count on it yet, and whether it is down. */
  gates(): { gate: Gate; taken: number; of: number; open: boolean; down: boolean }[];
  /** The drowned field: what its outposts do, and how many of the ten are broken. */
  readonly field: Field;
  posts(): { n: number; of: number };
  /** What an outpost of blocks has taken (none: its guns are what is counted). */
  post(id: string): { taken: number; of: number };
  /** What to bring down now (../wonder-task marks each). */
  marks(from: { x: number; z: number }): readonly Mark[];
  /** Down in the save, and standing in the world. */
  again(): { guns: readonly WonderGun[]; things: readonly string[] };
  readonly told: readonly LastTold[];
  /** (Prepared scenes.) These are down. */
  down(ids: readonly string[]): void;
}

const NOTHING: FoeClaim[] = [];
const byCtx = new WeakMap<Ctx, LastBattle>();
export const lastBattleOf = (ctx: Ctx): LastBattle | null => byCtx.get(ctx) ?? null;
/** A gun's name in the save: its work's and its place there (`citadel-195-0`). */
export const gunName = (g: Pick<WonderGun, 'id'>): string => g.id.slice(`wgun-${lastBox('')}`.length);
const PATROL = `${SENT}-1`;
const actOf = (broken: (id: string) => boolean): LastBag['act'] => (broken(GENERATOR.id) ? 4 : OUTPOSTS.every((o) => broken(o.id)) ? 3 : OUTER_GATES.some((g) => broken(g.id)) ? 2 : 1);
/** The most a thing may have taken and stand. */
const mostOf = (id: string): number => { if (id === GENERATOR.id) return BATTLE.generator - 1; const o = OUTPOSTS.find((q) => q.id === id); return (o ? hitsOfPost(o) : GATE.hits) - 1; };

export default defineRules<LastBag, LastBattle>({
  name: 'last-battle',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const hurt: Record<string, number> = {};
    if (o.hurt && typeof o.hurt === 'object') for (const [k, v] of Object.entries(o.hurt)) if (typeof v === 'number' && v > 0 && Number.isFinite(v)) {
      if (mostOf(k) > 0) hurt[k] = Math.min(mostOf(k), Math.floor(v));
    }
    const broken = Array.isArray(o.broken) ? [...new Set(o.broken.filter((x): x is string => typeof x === 'string'))] : [];
    const waves = typeof o.waves === 'number' && o.waves > 0 ? Math.min(WAVES.length, Math.floor(o.waves)) : 0;
    const wards = typeof o.wards === 'number' && o.wards > 0 ? Math.min(WARDS.length, Math.floor(o.wards)) : 0;
    const left = Array.isArray(o.left) && wards < WARDS.length ? WARDS[wards]!.filter((k, i, all) => (o.left as unknown[]).filter((q) => q === k).length > all.slice(0, i).filter((q) => q === k).length) : [];
    return { act: Math.max(o.act === 2 ? 2 : 1, actOf((id) => broken.includes(id))) as LastBag['act'], broken, hurt, waves, wards, ...(left.length ? { left } : {}) };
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
      // (World 25) The walled city has no gate: the battle on it is fitted to it once its corner is agreed.
      up = new Set(w && !WALLED ? GATES.filter((g) => leafStands(w, g)).map((g) => g.id) : []);
      there ||= OUTER_GATES.some((g) => up.has(g.id));
      // (What is down in the save and stands: looked for then alone.)
      if (w) for (const o of [...OUTPOSTS, GENERATOR]) if (broken.has(o.id) && cellsOf(w, o.id).length) up.add(o.id);
    };
    const down = (g: Gate): boolean => broken.has(g.id);
    const breaks = (id: string): void => {
      if (broken.has(id)) return;
      broken.add(id);
      bag.broken = [...broken];
      ctx.emit('changed', null);
    };
    /** The two works that hold it fire no more. */
    const silenced = (g: Gate): boolean => holdersOf(g).every((c) => {
      const all = gunsAll(ctx).filter((q) => q.wonder === lastBox(c));
      return all.length > 0 && all.every((q) => broken.has(gunName(q)));
    });
    const falls = (g: Gate, by: 'gate' | 'winch'): void => {
      if (down(g)) return;
      const l = leafOf(g), her = shipsSeen(ctx).reduce<{ x: number; z: number } | null>((b, o) => (!b || Math.hypot(o.x - l.x, o.z - l.z) < Math.hypot(b.x - l.x, b.z - l.z) ? { x: o.x, z: o.z } : b), null);
      delete bag.hurt[g.id];
      breaks(g.id);
      bag.act = actOf((id) => broken.has(id));
      if (by === 'winch') tell('winch', g.id);
      tell('gate', g.id, her ?? undefined);
    };

    const posts = (): number => OUTPOSTS.filter((o) => broken.has(o.id)).length;
    const postFalls = (o: Outpost): void => {
      if (broken.has(o.id)) return;
      const at = placeOf(o), her = shipsSeen(ctx).find((q) => q.helm) ?? shipsSeen(ctx)[0];
      delete bag.hurt[o.id];
      breaks(o.id);
      bag.act = actOf((id) => broken.has(id));
      tell('post', o.id, her && Math.hypot(her.x - at.x, her.z - at.z) < 60 ? { x: her.x, z: her.z } : undefined);
    };
    // ── the shield ──
    let core: FoeClaim[] = [];
    const inward = (): boolean => bag.act === 3 && INNER_GATES.some(down);
    const shieldUp = (): boolean => there && !broken.has(GENERATOR.id) && !ctx.lighthouseLit(GREAT.id);
    const hitCore = (n: number): void => {
      if (!inward() || !(n > 0)) return;
      const taken = (bag.hurt[GENERATOR.id] ?? 0) + n;
      if (taken < BATTLE.generator) bag.hurt[GENERATOR.id] = taken;
      else {
        const at = placeOf(GENERATOR), her = shipsSeen(ctx).find((q) => q.helm);
        delete bag.hurt[GENERATOR.id];
        breaks(GENERATOR.id);
        bag.act = 4;
        raiseDome(null);
        tell('post', GENERATOR.id, her && Math.hypot(her.x - at.x, her.z - at.z) < 60 ? { x: her.x, z: her.z } : undefined);
        tell('shield', GENERATOR.id);
      }
      ctx.emit('changed', null);
      reclaimCore();
    };
    const reclaimCore = (): void => {
      core = !inward() ? [] : [{ id: SHIELD_FOE, ...placeOf(GENERATOR), r: BATTLE.wide, hits: BATTLE.generator, taken: Math.floor(bag.hurt[GENERATOR.id] ?? 0), afloat: true, moves: 'drift' }];
    };
    ctx.claimFoes('last-shield', () => core, (id) => void (id === SHIELD_FOE && hitCore(1)), { blow: (id, n) => void (id === SHIELD_FOE && hitCore(n)) });
    shieldWith(ctx, (x, z) => {
      const p = placeOf(GENERATOR);
      if (broken.has(GENERATOR.id) || Math.hypot(p.x - x, p.z - z) > GENERATOR.rad + 1.2) return null;
      const her = shipsSeen(ctx)[0], a = Math.atan2((her?.z ?? z) - p.z, (her?.x ?? x) - p.x) + (rand(seed, Math.floor(x * 7), Math.floor(s.played * 3)) - 0.5) * 1.4;
      return { x: p.x + Math.cos(a) * GENERATOR.rad, y: (GENERATOR.land + 3 + (GENERATOR.top - GENERATOR.land - 4) * rand(seed, Math.floor(z * 7), Math.floor(s.played * 5))) * CELL_H, z: p.z + Math.sin(a) * GENERATOR.rad, power: 0.5 };
    });
    const field = fieldIn({ ctx, seed, broken: (id) => broken.has(id), taken: (id) => bag.hurt[id] ?? 0 });
    let inField: FoeClaim[] = [];
    const hitPost = (o: Outpost, n: number): void => {
      if (broken.has(o.id) || !(n > 0)) return;
      const taken = (bag.hurt[o.id] ?? 0) + n;
      if (taken >= hitsOfPost(o, posts())) postFalls(o);
      else {
        bag.hurt[o.id] = taken;
        ctx.emit('changed', null);
      }
      inField = field.claims();
    };
    ctx.claimFoes(FIELD.owner, () => inField, (id) => {
      const o = outpostOf(id);
      if (o) hitPost(o, 1);
    }, { blow: (id, n) => { const o = outpostOf(id); if (o) hitPost(o, n); } });
    shieldWith(ctx, (x, z) => {
      const o = OUTPOSTS.find((q) => hitsOfPost(q) > 0 && !broken.has(q.id) && Math.hypot(placeOf(q).x - x, placeOf(q).z - z) <= q.island);
      if (!o) return null;
      const p = placeOf(o), her = shipsSeen(ctx)[0], a = Math.atan2((her?.z ?? z) - p.z, (her?.x ?? x) - p.x) + (rand(seed, Math.floor(x * 7), Math.floor(s.played * 3)) - 0.5) * 1.2, r = o.kind === 'mirror' ? 2.7 : o.island - 1.2;
      return { x: p.x + Math.cos(a) * r, y: (o.land + 2 + (o.top - o.land - 3) * rand(seed, Math.floor(z * 7), Math.floor(s.played * 5))) * CELL_H, z: p.z + Math.sin(a) * r, power: 0.55 };
    });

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
          ...(g.ring === 'outer' ? [{ id: winchFoe(g), x: w.x, z: w.z, r: WINCH.half, hits: 1, taken: 0, afloat: true, passes: true, waits: true }] : []),
        ];
      });
    };
    const gateOf = (foe: string): Gate | undefined => GATES.find((g) => foe === gateFoe(g) || foe === winchFoe(g));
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
    let on = false, walls = false, since = 0, quiet = 0, out: { n: number; side: 'red' | 'grey' | 'iron'; came: boolean } | null = null, tryIn = 0;
    /** A place for the first of a fleet, out of her sight round the ring from her; its course toward her. */
    const place = (her: { x: number; z: number }): { x: number; z: number; heading: number; way: number } | null => {
      const b = spotOf(her.x, her.z).bearing, first = rand(seed, 'last', bag.waves, Math.floor(s.played)) < 0.5 ? -1 : 1;
      for (let a = BATTLE.from[0]; a <= BATTLE.from[1]; a += 5) for (const r of BATTLE.far) for (const side of [first, -first]) {
        const at = { bearing: b + side * a, r }, p = placeOf(at), ahead = placeOf({ bearing: at.bearing - side * 6, r: Math.max(BATTLE.round, r - 8) });
        if (!ctx.isWater?.(Math.floor(p.x), Math.floor(p.z)) || inSight(ctx, p.x, p.z, 6, 14)) continue;
        return { ...p, heading: headingOf(ahead.x - p.x, ahead.z - p.z), way: -side };
      }
      // (Fighting 54: no high ring hides the far side of the walled city, and her eye sees all the way round it: from beside her or behind, then.)
      if (!WALLED) return null;
      const out = (b * Math.PI) / 180, luck = rand(seed, 'last-beside', bag.waves, Math.floor(s.played));
      const p = unseenSpot(ctx, { x: her.x, z: her.z, near: 45, far: 100, way: out + first * 1.2, luck, tall: 6, wide: 14, ok: (x, z) => spotOf(x, z).r > BATTLE.round && spotOf(x, z).r < BATTLE.off - 10 && [-8, 0, 8].every((dx) => [-8, 0, 8].every((dz) => !!ctx.isWater?.(Math.floor(x + dx), Math.floor(z + dz)))) });
      if (p) return { ...p, heading: headingOf(her.x - p.x, her.z - p.z), way: first };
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
      if (!her || spotOf(her.x, her.z).r < OUTER.out || bag.waves >= (WALLED ? CITY_WAVES : WAVES.length) || !ctx.lightsLit().awake || war?.now) return void (quiet = 0);
      if ((quiet += dt) < (bag.waves === 0 ? BATTLE.first : BATTLE.rest) || (tryIn -= dt) > 0) return;
      tryIn = 1;
      comes(her);
      if (out) quiet = 0;
    };

    // The inner ring's own, in the field: one squadron as she turns to its gates, one in the last stand.
    let ward: { n: number; came: boolean } | null = null, wardIn = 0;
    const wards = (her: { x: number; z: number } | null, dt: number): void => {
      // (Never two squadrons at once: what is left of the gates' own is met before the last stand's.)
      const war = warshipsOf(ctx), want = Math.min(bag.act - 3, bag.wards);
      if (!war) return;
      if (ward) {
        const h = war.now?.sent ? war.now : null;
        if (h) {
          ward.came = true;
          const left = h.ships.filter((p) => p.phase !== 'sunk').map((p) => p.kind);
          if (left.length && left.length < (bag.left ?? WARDS[ward.n]!).length) bag.left = left;
        }
        if (h && h.ending !== 'won') return void (!her && war.recall() && (ward = null));
        if (!h) {
          if (!her || ward.came) {
            war.send(null);
            ward = null;
          }
          return;
        }
        if (h.t - h.endAt < 1) return;
        bag.wards = Math.max(bag.wards, ward.n + 1);
        delete bag.left;
        ward = null;
        tell('beaten', 'ward');
        ctx.emit('changed', null);
        return;
      }
      if (!her || want < 0 || bag.wards > want || spotOf(her.x, her.z).r > OUTER.in || war.now || out) return void (wardIn = 0);
      if ((wardIn += dt) < BATTLE.ward) return;
      wardIn = BATTLE.ward - 1;
      const b = spotOf(her.x, her.z).bearing, first = rand(seed, 'ward', want, Math.floor(s.played)) < 0.5 ? -1 : 1;
      for (let a = 36; a <= 170; a += 6) for (const side of [first, -first]) {
        const p = placeOf({ bearing: b + side * a, r: FIELD.lane }), to = placeOf({ bearing: b + side * (a - 6), r: FIELD.lane });
        if (!ctx.isWater?.(Math.floor(p.x), Math.floor(p.z)) || inSight(ctx, p.x, p.z, 6, 14)) continue;
        war.send({ side: 'iron', ships: bag.left ?? WARDS[want]!, ...p, heading: headingOf(to.x - p.x, to.z - p.z), round: { x: MID.x, z: MID.z, r: FIELD.lane, water: BATTLE.off } });
        ward = { n: want, came: false };
        return void tell('out', 'ward');
      }
    };
    /** What to bring down of the inner ring: a gate's guns and the gate, the generator, and what makes the last stand. */
    const inner = (from: { x: number; z: number }): Mark[] => {
      const off = (p: { x: number; z: number }): number => Math.hypot(p.x - from.x, p.z - from.z), at = spotOf(from.x, from.z);
      const gunsAt = (ids: readonly string[]): Mark[] => standingGuns(ctx).filter((q) => ids.some((c) => q.wonder === lastBox(c))).map((q) => ({ id: q.id, x: q.x, y: q.muzzle + 0.6, z: q.z }));
      if (bag.act > 3) return [...gunsAt(INNER_GATES.flatMap(holdersOf)), ...(ward ? (warshipsOf(ctx)?.now?.ships ?? []).filter((p) => p.phase !== 'sunk').map((p) => ({ id: p.id, x: p.x, y: 4, z: p.z })) : [])];
      const g = INNER_GATES.filter((q) => down(q) || !INNER_GATES.some(down)).reduce((a, q) => (off(leafOf(q)) < off(leafOf(a)) ? q : a)), l = leafOf(g);
      if (down(g) && at.r < INNER.out) return [{ id: SHIELD_FOE, ...placeOf(GENERATOR), y: GENERATOR.top * CELL_H + 2 }];
      const left = down(g) ? [] : gunsAt(holdersOf(g));
      return left.length ? left : [{ id: gateFoe(g), x: l.x + l.out[0] * 1.5, y: 8, z: l.z + l.out[1] * 1.5 }];
    };
    const lastGuns = (): boolean => LAST_WORKS.every((w) => w.part !== 'inner' || w.guns.every((_, i) => broken.has(`${w.id}-${i}`)));

    /** (World 25) The guns on the walled city's towers that still stand. */
    const cityGuns = (): readonly WonderGun[] => standingGuns(ctx).filter((g) => isLastBox(g.wonder));
    /** (From the save: a cannon blown away is not among the guns found at the next start.) */
    const silent = (w: LastWork): boolean => w.guns.every((_, i) => broken.has(`${w.id}-${i}`));

    /** (World 27) The inner wall's towers: what holds the light. */
    const keep = LAST_WORKS.filter((w) => w.part === 'keep');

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
      get under() {
        return walls && !ctx.lighthouseLit(GREAT.id);
      },
      get won() {
        look();
        // (2026-12-29: the walled city holds the light till every gun on its inner wall's towers is silent.)
        // (A game that had won the battle before keeps it won.)
        if (WALLED) return ctx.lighthouseLit(GREAT.id) || (bag.act > 3 && bag.wards >= WARDS.length) || keep.every(silent);
        return !there || (bag.act > 3 && bag.wards >= WARDS.length && lastGuns());
      },
      get shield() {
        look();
        return shieldUp();
      },
      broken: (id) => broken.has(id),
      gates: () => GATES.map((gate) => ({ gate, taken: bag.hurt[gate.id] ?? 0, of: GATE.hits, open: open.has(gate.id), down: down(gate) })),
      field,
      posts: () => (WALLED ? { n: keep.filter(silent).length, of: keep.length } : { n: posts(), of: OUTPOSTS.length }),
      post(id) {
        const o = OUTPOSTS.find((q) => q.id === id);
        if (id === GENERATOR.id) return { taken: bag.hurt[id] ?? 0, of: BATTLE.generator };
        const of = o ? hitsOfPost(o, posts()) : 0;
        return { taken: Math.min(bag.hurt[id] ?? 0, Math.max(0, of - 1)), of };
      },
      marks(from) {
        if (api.won) return [];
        if (WALLED) return cityGuns().filter((q) => q.wonder.startsWith(lastBox('keep-'))).map((q) => ({ id: q.id, x: q.x, y: q.muzzle + 0.6, z: q.z }));
        if (bag.act > 1) {
          // (Outside the wall: the way in. In the field: the nearest's guns, and each other that stands.)
          if (spotOf(from.x, from.z).r > OUTER.out) {
            const g = OUTER_GATES.filter(down).reduce((a, q) => (Math.hypot(leafOf(q).x - from.x, leafOf(q).z - from.z) < Math.hypot(leafOf(a).x - from.x, leafOf(a).z - from.z) ? q : a)), l = leafOf(g);
            return [{ id: gateFoe(g), x: l.x, y: 6, z: l.z }];
          }
          if (bag.act > 2) return inner(from);
          const far = (o: Outpost): number => Math.hypot(placeOf(o).x - from.x, placeOf(o).z - from.z), left = OUTPOSTS.filter((o) => !broken.has(o.id)).sort((a, b) => far(a) - far(b));
          const guns = left[0] ? standingGuns(ctx).filter((q) => q.wonder === lastBox(left[0]!.id)).map((q) => ({ id: q.id, x: q.x, y: q.muzzle + 0.6, z: q.z })) : [];
          // (Not those behind the inner ring: an arrow on its wall points at nothing.)
          const b = spotOf(from.x, from.z).bearing;
          return [...guns, ...left.slice(guns.length ? 1 : 0).filter((o, i) => i === 0 || Math.abs(turnTo(b, o.bearing)) < 75).map((o) => field.markOf(o))];
        }
        const g = OUTER_GATES.filter((q) => !down(q)).reduce((a, q) => (Math.hypot(leafOf(q).x - from.x, leafOf(q).z - from.z) < Math.hypot(leafOf(a).x - from.x, leafOf(a).z - from.z) ? q : a)), l = leafOf(g);
        const left = standingGuns(ctx).filter((q) => g.citadels.some((c) => q.wonder === lastBox(c))).map((q) => ({ id: q.id, x: q.x, y: q.muzzle + 0.6, z: q.z }));
        return left.length ? left : [{ id: gateFoe(g), x: l.x + l.out[0] * 1.5, y: 8, z: l.z + l.out[1] * 1.5 }];
      },
      again() {
        look();
        return { guns: standingGuns(ctx).filter((g) => isLastBox(g.wonder) && broken.has(gunName(g))), things: THINGS.filter((g) => broken.has(g.id) && up.has(g.id)).map((g) => g.id) };
      },
      get told() {
        return told;
      },
      down(ids) {
        for (const id of ids) {
          before.add(id);
          breaks(id);
        }
        bag.act = Math.max(bag.act, actOf((id) => broken.has(id))) as LastBag['act'];
        lookedIn = null;
      },
    };
    byCtx.set(ctx, api);
    claimSea(ctx, () => on && !ctx.lighthouseLit(GREAT.id));
    ctx.claimLighthouse({ n: GREAT.n, name: 'last-battle', won: () => api.won });

    // ── the walled city (Fighting 54): a fleet of the wall's outside, and the ships in its harbour, asleep till she is in or strikes one ──
    let laid = false;
    const city = (dt: number): void => {
      const up = new Set(standingGuns(ctx));
      for (const g of gunsAll(ctx)) if (isLastBox(g.wonder) && !up.has(g)) breaks(gunName(g));
      const war = warshipsOf(ctx), stands = gunsAll(ctx).some((g) => isLastBox(g.wonder));
      if (!war || !stands || ctx.lighthouseLit(GREAT.id)) {
        if (laid) war?.berth([], harbourOf());
        return void (laid = on = walls = false);
      }
      const ships = shipsSeen(ctx), far = (o: { x: number; z: number }): number => Math.hypot(o.x - MID.x, o.z - MID.z), d = Math.min(Infinity, ...ships.map(far));
      on = d <= (on ? BATTLE.off : BATTLE.on);
      walls = d <= OUTER.out + 10;
      for (const p of war.now?.ships ?? []) if (p.berth && p.phase === 'sunk') breaks(p.berth);
      if (!laid && d <= BATTLE.off && !war.now?.ships.some((p) => p.berth)) {
        laid = true;
        war.berth(BERTHS.filter((b) => !broken.has(b.id)), harbourOf());
      }
      if (d > BATTLE.off && !war.now) laid = false;
      if (ships.some((o) => inHarbour(o.x, o.z))) war.wake();
      const her = on ? (ships.find((o) => o.helm) ?? ships.reduce((a, o) => (far(o) < far(a) ? o : a))) : null;
      // (While the harbour's own are out, no other comes.)
      fleets(her, dt);
    };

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
        if (!there) {
          raiseDome(null);
          if (WALLED) city(dt);
          return false;
        }
        const ships = shipsSeen(ctx), far = (o: { x: number; z: number }): number => Math.hypot(o.x - MID.x, o.z - MID.z), d = Math.min(Infinity, ...ships.map(far));
        on = d <= (on ? BATTLE.off : BATTLE.on);
        walls = d <= OUTER.out + 10;
        since = on ? since + dt : 0;
        // Every gun that fell is down for good.
        const found = gunsAll(ctx);
        if (on || guns !== found.length) {
          guns = found.length;
          const standing = new Set(standingGuns(ctx));
          for (const g of found) if (isLastBox(g.wonder) && !standing.has(g)) breaks(gunName(g));
          for (const o of OUTPOSTS) if (o.guns.length && !broken.has(o.id) && o.guns.every((_, i) => broken.has(`${o.id}-${i}`))) postFalls(o);
        }
        const was = near.length ? open : null;
        near = on ? GATES.filter((g) => (g.ring === 'outer' || bag.act > 2) && !down(g) && up.has(g.id) && ships.some((o) => Math.hypot(o.x - leafOf(g).x, o.z - leafOf(g).z) <= GATE.near)) : [];
        open = new Set(GATES.filter((g) => !down(g) && (was?.has(g.id) || silenced(g))).map((g) => g.id));
        reclaim();
        const her = on ? (ships.find((o) => o.helm) ?? ships.reduce((a, o) => (far(o) < far(a) ? o : a))) : null;
        quietGuns(ctx, { wall: !!her && far(her) < OUTER.in, inner: bag.act < 3 });
        fleets(her, dt);
        const dark = !ctx.lighthouseLit(GREAT.id);
        wards(dark ? her : null, dt);
        field.tick(dt, on && bag.act > 1 && dark, bag.act > 3 && !api.won);
        raiseDome(shieldUp() ? { x: MID.x, z: MID.z, ...GENERATOR.dome } : null);
        reclaimCore();
        inField = on && bag.act > 1 ? field.claims() : NOTHING;
        return false;
      },
    };
  },
});
