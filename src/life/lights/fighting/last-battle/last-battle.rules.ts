// The last battle (Fighting 52, 55; docs/studio/areas/wonders/orders/03-the-last-battle.md, 04-the-walled-city.md): what the walled city
// does about her, and how far she has come. Pure. Owner: Fighting. Every place in it is the city's (./city.ts, on World's plan).
//
//   one fight   that keeps getting worse, and no acts: what comes at her goes by where she is and by what still stands.
//   outside     the towers' guns, and the fleets of three nations (WAVES) one on the heels of another, each till it is sunk.
//   a way in    is any hole she makes; it is one for them too (./lanes.ts finds it, for them and for her).
//   the city    its ships lie asleep in its waters from the first (./city.ts BERTHS). Those she comes upon cast off, and while she has
//               breath to spare the next do, from another side each time; then what is left of the fleets outside. The ten
//               outposts each do their work till they fall (./last-field.ts), and the foundry sends out another gunboat a minute.
//   the shield  (../blast/shield.ts) lies over all within the inner wall till its generator, under the greatest dome, is rubble.
//   last stand  then the flagship in the lagoon casts off, if it has not, and the tower throws its own light at her. The flagship
//               sunk, it is over: the guns fall silent, what sails still turns away, and the light is hers.
//
// Never more of his ships at her than TIDE.most. None comes into being, or goes, where she sees it.
//
// The save (`broken`): every gun, ship, outpost by name, and `won`. None of it ever comes back: a gun that stands again though it is in
// the bag (the city laid anew by a later version) the drawing takes down quietly (`again`).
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
import { craftSea } from '@/empire/voyage/solid';
import type { WarshipKind } from '@/parts/actors/ships/warships/plan';
import { MID, ORIGIN, placeOf, spotOf } from '../../wonders/great-lighthouse.plan';
import { fromWall, INNER_LINE, LINE, POSTS } from '../../wonders/walled-city/whole';
import { raiseDome } from '../blast/shield';
import { navyOf, SENT, type NavyKind } from '../foes/grey-navy/grey-navy.rules';
import { BIG } from '../foes/squadrons/plan';
import { warshipsOf, type Sent, type War } from '../foes/squadrons/squadrons.rules';
import { claimSea } from '../mate/danger';
import type { Mark } from '../wonder-fights/fights';
import { beatenBefore, gunsAll, standingGuns, type WonderGun } from '../wonder-guns/wonder-guns.rules';
import { BERTHS, BUILDINGS, buildingAt, GENERATOR, isDown, onChart, SHIELD, sideAt, WATERS, type Water, waterOf } from './city';
import { Lanes, type Lane, type Spot } from './lanes';
import { isLastBox, LAST_WORKS, lastBox, quietGuns } from './last-guns';
import { fieldIn, type Field } from './last-field';

export const BATTLE = {
  /** Columns from the middle: a ship of hers this near is at the city; this far, she has left it. */
  on: 150,
  off: 215,
  /** Nobody moors nearer than this. */
  under: 114,
  /** The fleets' way round the walls (columns from the middle); how far round from her they come out (degrees), and how far out: the first place she does not see. */
  round: 122,
  from: [28, 100],
  far: [122, 132, 142, 154, 166],
} as const;
export const TIDE = {
  /** Seconds at the city before the first fleet comes; of breath before the next do, outside and in the city. */
  first: 7,
  rest: 5,
  breath: 9,
  /** What comes next comes while no more than so many are at her: outside, in the city. */
  few: [1, 2],
  /** At her: within so many columns. */
  near: 62,
  /** The most of his ships that sail at once, whatever wakes. */
  most: 9,
  /** Ships asleep see her this near over open water. */
  sees: 17,
  /** An outpost that strikes her is the thing to do while it is this near, and for so long; farther off, on is. */
  presses: 50,
  /** The foundry: seconds before its first, and between two. */
  foundry: [22, 60],
} as const;

/** The fleets outside the wall, in the order they come: the Red Sails', the Grey Court's, the Iron Fleet's. */
export const WAVES: readonly ({ side: 'red' | 'iron'; ships: readonly WarshipKind[] } | { side: 'grey'; ships: readonly NavyKind[] })[] = [
  { side: 'red', ships: ['firstrate', 'gunboat', 'gunboat', 'dart', 'dart'] },
  { side: 'grey', ships: ['line', 'frigate', 'frigate', 'line'] },
  { side: 'iron', ships: ['battleship', 'cruiser', 'gunboat', 'gunboat'] },
];
const waveName = (n: number, i: number): string => `wave-${n}-${i}`;
export const FLAGSHIP = 'guard-great';

export interface LastBag {
  /** The city's own save (Fighting 55); an older one is read into it. */
  v: 2;
  broken: string[];
  won?: true;
}
export interface LastTold {
  what: 'post' | 'shield' | 'out' | 'won';
  at: number;
  /** The outpost; the fleet's side. */
  id: string;
}
/** The one thing to do now: a line of ./last-battle.lines.ts. */
export type LastWord = 'wall' | 'through' | 'inner' | 'mirror' | 'mortar' | 'foundry' | 'shield' | 'flagship';
export interface LastBattle {
  /** The city stands in this world, its light not yet lit. */
  readonly there: boolean;
  /** A ship of hers is at it. */
  readonly on: boolean;
  /** A ship of hers under its walls: nobody moors there. */
  readonly under: boolean;
  readonly won: boolean;
  /** The shield is up. */
  readonly shield: boolean;
  /** How far in the ship she steers is: 0 outside, 1 in the city, 2 within the inner wall. */
  readonly side: number;
  /** His ships that sail now. */
  readonly awake: number;
  broken(id: string): boolean;
  readonly field: Field;
  readonly lanes: Lanes;
  /** The one thing to do now, and where. */
  now(from: Spot): { word: LastWord; mark: Mark | null };
  /** Down in the save, and standing in the world. */
  again(): readonly WonderGun[];
  /** Blows on an outpost, to be blasted. */
  readonly blasts: readonly { x: number; y: number; z: number; at: number }[];
  readonly told: readonly LastTold[];
  /** (Prepared scenes.) These are down. */
  down(ids: readonly string[]): void;
}

const byCtx = new WeakMap<Ctx, LastBattle>();
export const lastBattleOf = (ctx: Ctx): LastBattle | null => byCtx.get(ctx) ?? null;
/** A gun's name in the save: its work's and its place there (`tower-12-0`). */
export const gunName = (g: Pick<WonderGun, 'id'>): string => g.id.slice(`wgun-${lastBox('')}`.length);
const gunsOf = (work: string): string[] => LAST_WORKS.find((w) => w.id === work)?.guns.map((_, i) => `${work}-${i}`) ?? [];
const KEEPS = LAST_WORKS.filter((w) => w.part === 'keep').map((w) => w.id);
const PATROL = `${SENT}-1`, OWNER = 'last-city';
/** Water by the generator, and in the city: where a way in must lead. */
const LAGOON = onChart({ x: 152, z: 128 }), WITHIN = WATERS.filter((w) => w !== 'guard').map((w) => BERTHS[w][0]!);

/** (v208 to v217: a bag of the ring's, and of the city's first days.) What was shot of the city's guns and harbour, the fleets sunk, and that it was won. */
function older(o: Record<string, unknown>, broken: string[]): LastBag {
  const names = broken.filter((q) => /^(tower|keep|flak|mortar|prison)-\d+-\d+$/.test(q) || q.startsWith('harbour-'));
  const waves = typeof o.waves === 'number' && o.waves > 0 ? Math.min(WAVES.length, Math.floor(o.waves)) : 0;
  for (let n = 0; n < waves; n++) names.push(...WAVES[n]!.ships.map((_, i) => waveName(n, i)));
  const won = (o.act === 4 && typeof o.wards === 'number' && o.wards >= 2) || KEEPS.every((k) => gunsOf(k).every((g) => names.includes(g)));
  return { v: 2, broken: names, ...(won ? { won } : {}) };
}

export default defineRules<LastBag, LastBattle>({
  name: 'last-battle',
  read(saved) {
    const o = (saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) as Record<string, unknown>;
    const broken = Array.isArray(o.broken) ? [...new Set(o.broken.filter((x): x is string => typeof x === 'string'))] : [];
    return o.v === 2 ? { v: 2, broken, ...(o.won === true ? { won: true as const } : {}) } : older(o, broken);
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    const broken = new Set(bag.broken), before = new Set(bag.broken);
    beatenBefore(ctx, (g) => isLastBox(g.wonder) && before.has(gunName(g)));
    let told: LastTold[] = [];
    const tell = (what: LastTold['what'], id: string): void => void told.push({ what, id, at: s.played });
    const breaks = (id: string): void => {
      if (broken.has(id)) return;
      broken.add(id);
      bag.broken = [...broken];
      ctx.emit('changed', null);
    };
    const lit = (): boolean => ctx.lighthouseLit(GREAT.id);
    const stands = (): boolean => gunsAll(ctx).some((g) => isLastBox(g.wonder)) && !lit();
    const won = (): boolean => bag.won === true || lit();

    // ── what has fallen ──
    let lookedIn: World | null = null, guns = 0;
    const look = (): void => {
      const w = ctx.world ?? null, found = gunsAll(ctx);
      if (!w || (w === lookedIn && guns === found.length)) return;
      [lookedIn, guns] = [w, found.length];
      const up = new Set(standingGuns(ctx));
      for (const g of found) if (isLastBox(g.wonder) && !up.has(g)) breaks(gunName(g));
      for (const p of POSTS) if (p.guns.length && !broken.has(p.id) && gunsOf(p.id).every((g) => broken.has(g))) falls(p.id);
      for (const b of BUILDINGS) if (!broken.has(b.id) && isDown(w, b)) falls(b.id);
    };
    const falls = (id: string): void => {
      breaks(id);
      tell('post', id);
      if (id !== GENERATOR.id) return;
      raiseDome(null);
      tell('shield', id);
    };

    // ── the ways through its water ──
    const lanes = new Lanes(), laneOf = new Map<string, { at: number; lane: Lane }>();
    const round: Sent['round'] = {
      x: MID.x, z: MID.z, r: BATTLE.round, water: BATTLE.off,
      lane(p) {
        const had = laneOf.get(p.id);
        if (had && s.played - had.at < 0.4 && s.played >= had.at) return had.lane;
        const lane = lanes.toHer(p, BIG.has(p.kind) ? 'great' : 'small');
        laneOf.set(p.id, { at: s.played, lane });
        return lane;
      },
    };

    const field = fieldIn({ ctx, seed, lanes, broken: (id) => broken.has(id) });

    // ── what of it has no guns, as something to shoot at: a blow on it is a blast there, no more ──
    let blasts: { x: number; y: number; z: number; at: number }[] = [], claims: FoeClaim[] = [], blows = 0;
    const foeOf = (id: string): string => `${OWNER}-${id}`;
    ctx.claimFoes(OWNER, () => claims, (id) => {
      const b = BUILDINGS.find((q) => foeOf(q.id) === id);
      if (!b) return;
      const her = shipsSeen(ctx).reduce<Spot | null>((a, q) => (!a || Math.hypot(q.x - b.x, q.z - b.z) < Math.hypot(a.x - b.x, a.z - b.z) ? q : a), null);
      const a = Math.atan2((her?.z ?? b.z) - b.z, (her?.x ?? b.x) - b.x) + (rand(seed, 'side', ++blows) - 0.5) * 1.7, r = b.r * (0.55 + 0.35 * rand(seed, 'in', blows));
      // (Low: it is what bears that is to go.)
      blasts.push({ x: b.x + Math.cos(a) * r, y: (b.land + 1 + (b.top - b.land) * 0.3 * rand(seed, 'up', blows)) * CELL_H, z: b.z + Math.sin(a) * r, at: s.played });
    }, { blow: () => {} });
    const reclaim = (ships: readonly Spot[]): void => {
      claims = ships.length ? BUILDINGS.filter((b) => !broken.has(b.id) && ships.some((q) => sideAt(q.x, q.z) >= (b.id === GENERATOR.id ? 2 : 1) && Math.hypot(q.x - b.x, q.z - b.z) < 42)).map((b): FoeClaim => ({ id: foeOf(b.id), x: b.x, z: b.z, r: b.r * 0.6, hits: 999, taken: 0, afloat: true, moves: 'drift' })) : [];
    };

    /** The outpost that struck her last. */
    let pressed: { id: string; word: LastWord; at: number } | null = null;

    // ── his ships ──
    const sails = (p: War): boolean => p.phase !== 'sunk' && p.phase !== 'run';
    const navyShips = () => navyOf(ctx)?.ships().filter((q) => q.patrol === PATROL) ?? [];
    let awake = 0, engaged = 0, quiet = 0, tryIn = 0, laid = false, due: number = TIDE.foundry[0], last: number | null = null, greys: Map<string, string> | null = null;
    /** What sank is gone for good. */
    const reckon = (ships: readonly Spot[]): void => {
      const war = warshipsOf(ctx)?.now?.ships ?? [], grey = navyShips();
      for (const p of war) if (p.phase === 'sunk' && p.berth && waterOf(p.berth) !== 'foundry') breaks(p.berth);
      if (greys) for (const q of grey) if (q.sunk && greys.has(q.id)) breaks(greys.get(q.id)!);
      const up: Spot[] = [...war.filter(sails), ...grey.filter((q) => !q.sunk)];
      awake = up.length;
      engaged = up.filter((p) => ships.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < TIDE.near)).length;
    };
    /** A place for the first of a fleet, out of her sight round the walls from her; its course toward her. */
    const place = (her: Spot): (Spot & { heading: number; way: number }) | null => {
      const b = spotOf(her.x, her.z).bearing, first = rand(seed, 'last', broken.size, Math.floor(s.played)) < 0.5 ? -1 : 1;
      for (let a = BATTLE.from[0]; a <= BATTLE.from[1]; a += 6) for (const r of BATTLE.far) for (const side of [first, -first]) {
        const p = placeOf({ bearing: b + side * a, r }), ahead = placeOf({ bearing: b + side * (a - 6), r: Math.max(BATTLE.round, r - 8) });
        if (!ctx.isWater?.(Math.floor(p.x), Math.floor(p.z)) || inSight(ctx, p.x, p.z, 6, 14)) continue;
        return { ...p, heading: headingOf(ahead.x - p.x, ahead.z - p.z), way: -side };
      }
      // (Her eye sees all the way round it, from high up: from beside her or behind, then.)
      const out = (b * Math.PI) / 180, luck = rand(seed, 'last-beside', broken.size, Math.floor(s.played));
      const p = unseenSpot(ctx, { x: her.x, z: her.z, near: 45, far: 110, way: out + first * 1.2, luck, tall: 6, wide: 14, ok: (x, z) => spotOf(x, z).r > BATTLE.round && spotOf(x, z).r < BATTLE.off - 10 && [-8, 0, 8].every((dx) => [-8, 0, 8].every((dz) => !!ctx.isWater?.(Math.floor(x + dx), Math.floor(z + dz)))) });
      return p && { ...p, heading: headingOf(her.x - p.x, her.z - p.z), way: first };
    };
    const left = (n: number): number[] => WAVES[n]!.ships.map((_, i) => i).filter((i) => !broken.has(waveName(n, i)));
    /** It sails now, or has been asked for. */
    const out = (n: number): boolean => (n === 1 ? navyShips().some((q) => !q.sunk) : !!warshipsOf(ctx)?.now?.ships.some((p) => p.phase !== 'sunk' && p.berth?.startsWith(`wave-${n}-`)));
    /** The next fleet from outside, if there is one and it may come. */
    const waveComes = (her: Spot): boolean => {
      const n = WAVES.findIndex((_, i) => left(i).length > 0 && !out(i)), war = warshipsOf(ctx);
      if (n < 0 || !war || awake + left(n).length > TIDE.most) return false;
      const w = WAVES[n]!, at = place(her);
      if (!at) return false;
      if (w.side === 'grey') {
        const navy = navyOf(ctx), from = spotOf(at.x, at.z);
        if (!navy) return false;
        const mine = left(n);
        navy.clear(PATROL);
        navy.lay(PATROL, {
          route: Array.from({ length: 12 }, (_, i) => placeOf({ bearing: from.bearing + at.way * i * 30, r: BATTLE.round })), harbour: placeOf({ bearing: from.bearing, r: 150 }), water: { x: MID.x, z: MID.z, r: BATTLE.off },
          ships: mine.map((q, i) => ({ kind: w.ships[q]!, ...placeOf({ bearing: from.bearing - (at.way * i * 9 * 180) / Math.PI / from.r, r: from.r }), heading: at.heading })),
        });
        const ids = navyShips().map((q) => q.id);
        greys = new Map(ids.map((id, i) => [id, waveName(n, mine[i] ?? 0)]));
      } else if (!war.join({ side: w.side, ships: left(n).map((i) => w.ships[i]!), names: left(n).map((i) => waveName(n, i)), x: at.x, z: at.z, heading: at.heading, round })) return false;
      tell('out', w.side);
      return true;
    };
    /** The city's ships asleep at one of its waters. */
    const asleep = (w: Water): readonly War[] => warshipsOf(ctx)?.asleep.filter((p) => p.with === w) ?? [];
    const wakes = (w: Water): void => {
      const p = asleep(w)[0];
      if (!p) return;
      warshipsOf(ctx)!.wake(w);
      const her = shipsSeen(ctx).find((q) => q.helm);
      if (her) last = Math.atan2(p.z - her.z, p.x - her.x);
      tell('out', p.side);
    };
    /** Of those not yet out, the nearest that is on another side of her than the last. */
    const cityComes = (her: Spot): boolean => {
      let best: Water | null = null, bd = Infinity;
      for (const w of WATERS) {
        const all = asleep(w), p = all[0];
        if (!p || w === 'guard' || w === 'foundry' || awake + all.length > TIDE.most) continue;
        const a = Math.atan2(p.z - her.z, p.x - her.x), off = last === null ? Math.PI : Math.abs(Math.atan2(Math.sin(a - last), Math.cos(a - last))), d = Math.hypot(p.x - her.x, p.z - her.z) + 60 * (1 - off / Math.PI);
        if (d < bd) [best, bd] = [w, d];
      }
      if (best) wakes(best);
      return best !== null;
    };
    const berths = (d: number): void => {
      const war = warshipsOf(ctx)!, sailing = (id: string): boolean => !!war.now?.ships.some((p) => p.berth === id && p.phase !== 'sunk');
      if (!laid && d <= BATTLE.off) {
        laid = true;
        war.berth(WATERS.flatMap((w) => BERTHS[w]).filter((b) => !broken.has(b.id) && !sailing(b.id) && (waterOf(b.id) !== 'foundry' || !broken.has('foundry-1'))), round);
      }
      if (d > BATTLE.off && !war.now) laid = false;
    };
    const foundry = (dt: number, inCity: boolean): void => {
      const war = warshipsOf(ctx)!, slip = BERTHS.foundry[0]!;
      if (broken.has('foundry-1') || !inCity) return;
      if (asleep('foundry').length) {
        if ((due -= dt) > 0 || awake + 1 > TIDE.most - 2) return;
        wakes('foundry');
        due = TIDE.foundry[1];
        pressed ??= { id: 'foundry-1', word: 'foundry', at: s.played };
      } else if (due < TIDE.foundry[1] - 12 || !war.now) {
        // (The next is laid down while nobody looks.)
        if (mayGo(ctx, slip.x, slip.z, 4) && !war.now?.ships.some((p) => p.phase !== 'sunk' && Math.hypot(p.x - slip.x, p.z - slip.z) < 9)) war.moor(slip);
        else due -= dt;
      } else due -= dt;
    };
    const tide = (dt: number, her: Spot, ships: readonly Spot[], side: number): void => {
      // (They cast off for one they see, and for her within the inner wall, or the shield gone, the flagship does.)
      for (const w of WATERS) {
        const all = asleep(w);
        if (!all.length || w === 'foundry') continue;
        if (w === 'guard' ? broken.has(GENERATOR.id) || ships.some((o) => sideAt(o.x, o.z) === 2) : awake + all.length <= TIDE.most + 1 && ships.some((o) => all.some((p) => Math.hypot(o.x - p.x, o.z - p.z) < TIDE.sees && lanes.clear(o, p, 1)))) {
          wakes(w);
          awake += all.length;
        }
      }
      const inCity = side > 0;
      foundry(dt, inCity);
      const few = TIDE.few[inCity ? 1 : 0]!, wait = inCity ? TIDE.breath : bag.broken.length ? TIDE.rest : TIDE.first;
      quiet = engaged <= few ? quiet + dt : 0;
      if (quiet < wait || (tryIn -= dt) > 0) return;
      tryIn = 1;
      if ((inCity && cityComes(her)) || waveComes(her)) quiet = 0;
    };

    // ── the one thing to do now ──
    const heard = new WeakSet<object>();
    /** What last struck her is what she is told to break, till it is down or she has gone by. */
    const presses = (her: Spot): void => {
      for (const t of field.told) {
        if (heard.has(t)) continue;
        heard.add(t);
        const p = t.her && t.by ? POSTS.find((q) => q.id === t.by) : undefined;
        if (p && (p.kind === 'mirror' || p.kind === 'mortar') && !broken.has(p.id)) pressed = { id: p.id, word: p.kind, at: s.played };
      }
      if (!pressed) return;
      const p = onChart(POSTS.find((q) => q.id === pressed!.id)!);
      if (broken.has(pressed.id) || s.played - pressed.at > 50 || Math.hypot(p.x - her.x, p.z - her.z) > TIDE.presses) pressed = null;
    };
    const walls: Record<'outer' | 'inner', Spot[] | null> = { outer: null, inner: null };
    /** Places along a wall with water before it and behind. */
    const alongWall = (ring: 'outer' | 'inner'): readonly Spot[] => {
      if (walls[ring]) return walls[ring]!;
      if (!lanes.known) return [];
      const list = ring === 'outer' ? LINE : INNER_LINE, at: Spot[] = [];
      list.forEach((a, i) => {
        const b = list[(i + 1) % list.length]!, long = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(long / 5)), nx = -(b.z - a.z) / long, nz = (b.x - a.x) / long;
        for (let k = 0; k < n; k++) {
          const p = onChart({ x: a.x + ((b.x - a.x) * (k + 0.5)) / n, z: a.z + ((b.z - a.z) * (k + 0.5)) / n });
          // (And no isle before it, to run onto on the way there.)
          const out = sideAt(p.x + nx * 5.5, p.z + nz * 5.5) < sideAt(p.x - nx * 5.5, p.z - nz * 5.5) ? 1 : -1;
          if ([-5.5, 5.5].every((d) => lanes.roomAt(p.x + nx * d, p.z + nz * d) >= 1.7) && [8, 12].every((d) => lanes.roomAt(p.x + nx * d * out, p.z + nz * d * out) >= 3)) at.push(p);
        }
      });
      return (walls[ring] = at);
    };
    let aim: { ring: string; at: Spot } | null = null;
    const wallNear = (ring: 'outer' | 'inner', from: Spot): Spot | null => {
      const cost = (p: Spot): number => Math.hypot(p.x - from.x, p.z - from.z) + (ring === 'inner' ? 0.5 * Math.hypot(p.x - GENERATOR.x, p.z - GENERATOR.z) : 0);
      const best = alongWall(ring).reduce<Spot | null>((a, p) => (!a || cost(p) < cost(a) ? p : a), null);
      // (It stays where it is while that is about as near.)
      if (best && (aim?.ring !== ring || cost(aim.at) > cost(best) + 8)) aim = { ring, at: best };
      return aim?.ring === ring ? aim.at : best;
    };
    const flagship = (): War | undefined => [...(warshipsOf(ctx)?.now?.ships ?? []), ...(warshipsOf(ctx)?.asleep ?? [])].find((p) => p.berth === FLAGSHIP && p.phase !== 'sunk');
    const markAt = (id: string, p: Spot | null, y: number): Mark | null => p && { id: `last-${id}`, x: p.x, y, z: p.z };
    let within = 0;
    /** How far in she is, for what she is told: in a wall's hole she counts as through it till she is well out again (turning there, it would say one thing and the other). */
    const sideFor = (p: Spot): number => {
      const at = sideAt(p.x, p.z);
      if (at < within && fromWall(within === 2 ? 'inner' : 'outer', Math.floor(p.x) - ORIGIN.x, Math.floor(p.z) - ORIGIN.z) < 10) return within;
      return (within = at);
    };
    const nowFor = (from: Spot): { word: LastWord; mark: Mark | null } => {
      const core = markAt('generator', GENERATOR, (GENERATOR.top + 1) * CELL_H);
      if (broken.has(GENERATOR.id)) return { word: 'flagship', mark: markAt('flagship', flagship() ?? null, 9) };
      const side = sideFor(from);
      if (side === 2) return { word: 'shield', mark: core };
      if (pressed) {
        const p = POSTS.find((q) => q.id === pressed!.id)!;
        return { word: pressed.word, mark: markAt(p.id, onChart(p), ((buildingAt(p.id)?.top ?? p.gunLevel + 2) + 1) * CELL_H) };
      }
      const hole = lanes.crossing(LAGOON) ?? (side ? null : (WITHIN.map((w) => lanes.crossing(w)).find((q) => q !== null) ?? null));
      if (hole) return { word: 'through', mark: markAt('hole', hole, 6) };
      return side ? { word: 'inner', mark: markAt('inner', wallNear('inner', from), 11 * CELL_H) } : { word: 'wall', mark: markAt('wall', wallNear('outer', from), 8 * CELL_H) };
    };

    let on = false, under = false, side = 0, clear = false, looked = 0;
    const api: LastBattle = {
      get there() {
        return stands();
      },
      get on() {
        return on;
      },
      get under() {
        return under && !lit();
      },
      get won() {
        // (No city in this world, an old save's: nothing holds the light.)
        return won() || (looked > 8 && !gunsAll(ctx).some((g) => isLastBox(g.wonder)));
      },
      get shield() {
        return stands() && !won() && !broken.has(GENERATOR.id);
      },
      get side() {
        return side;
      },
      get awake() {
        return awake;
      },
      broken: (id) => broken.has(id),
      field,
      lanes,
      now: nowFor,
      again: () => standingGuns(ctx).filter((g) => isLastBox(g.wonder) && broken.has(gunName(g))),
      get blasts() {
        return blasts;
      },
      get told() {
        return told;
      },
      down(ids) {
        for (const id of ids) {
          before.add(id);
          breaks(id);
        }
        lookedIn = null;
      },
    };
    byCtx.set(ctx, api);
    claimSea(ctx, () => on && !won());
    ctx.claimLighthouse({ n: GREAT.n, name: 'last-battle', won: () => api.won });

    let swept = false;
    return {
      api,
      tick(dt) {
        if (told.length && told[0]!.at < s.played - 12) told = told.filter((x) => x.at >= s.played - 12);
        if (blasts.length && blasts[0]!.at < s.played - 3) blasts = blasts.filter((b) => b.at >= s.played - 3);
        // (A fight is not saved: what an old one left on the sea goes.)
        if (!swept) {
          swept = true;
          if (navyOf(ctx)?.patrols[PATROL]) navyOf(ctx)!.clear(PATROL);
        }
        look();
        if (lookedIn) looked += dt;
        const war = warshipsOf(ctx);
        raiseDome(api.shield ? SHIELD : null);
        if (!war || !stands() || won()) {
          if (!clear) {
            clear = true;
            war?.berth([], round);
            quietGuns(ctx, won());
            field.tick(dt, null);
            claims = [];
          }
          on = under = laid = false;
          if (navyOf(ctx)?.patrols[PATROL] && navyShips().every((q) => q.sunk || mayGo(ctx, q.x, q.z, 5))) navyOf(ctx)!.clear(PATROL);
          return false;
        }
        clear = false;
        const ships = shipsSeen(ctx), far = (o: Spot): number => Math.hypot(o.x - MID.x, o.z - MID.z), d = Math.min(Infinity, ...ships.map(far));
        on = d <= (on ? BATTLE.off : BATTLE.on);
        under = d <= BATTLE.under;
        berths(d);
        const her = on ? (ships.find((o) => o.helm) ?? ships.reduce((a, o) => (far(o) < far(a) ? o : a))) : null;
        reckon(ships);
        side = her ? sideAt(her.x, her.z) : 0;
        reclaim(on ? ships : []);
        field.tick(dt, on ? { in: ships.some((o) => sideAt(o.x, o.z) > 0), lamp: broken.has(GENERATOR.id) } : null);
        if (her) {
          lanes.step(craftSea(ctx.isWater, ctx.world), her, s.played);
          if (navyShips().some((q) => !q.sunk)) navyOf(ctx)!.chase(PATROL, her.x, her.z);
          tide(dt, her, ships, side);
          presses(her);
        } else {
          quiet = 0;
          // (Asked for, and she is gone before it came.)
          if (!war.now) war.send(null);
          if (navyShips().length && navyShips().every((q) => q.sunk || mayGo(ctx, q.x, q.z, 5))) navyOf(ctx)!.clear(PATROL);
        }
        if (broken.has(GENERATOR.id) && broken.has(FLAGSHIP)) {
          bag.won = true;
          war.yields();
          tell('won', FLAGSHIP);
          ctx.emit('changed', null);
        }
        return false;
      },
    };
  },
});
