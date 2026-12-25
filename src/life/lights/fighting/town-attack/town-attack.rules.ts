// Attacks from the sea on her town (Fighting 30). Pure. Derek, 2026-12-22: "there should be more attacks on your hometown
// like the raids, but actually scary, that can affect your production + require mending". A landing (../../raid) burns a
// house on the shore; these break what earns:
//
//   shelling   Red Sails brigs lie off the harbour and fire on what earns, building after building, till they are sunk,
//              driven off or have fired all they carry. The answer: Cannons, towers, armed ships in harbour, her own guns.
//   night      black sloops out of a fog bank after dark, seen late, that throw fire. A Tower sees them sooner.
//   siege      now and then, on a great town: brigs in waves, and at the last the armada's great ship. It breaks off when
//              the great ship is sunk or badly hurt.
//
// Told in time: they heave to in sight, drums beating, and come in after `lead` seconds: longer while she is far off (the
// town holds till she can be home), and soon once she is there. Every ball that breaks something is decided here, by the
// town as it stands (./town.ts): which building, whether a wall took it, what the town's own guns hit. The drawing
// (./town-attack.show.ts) plays it and does the damage in the world. Her gun and her fleet fire on them as on any foe.
//
// Fair: at most a share of her buildings and never more than half of what she earns is broken; nothing is taken; nothing
// built is erased. When one comes is the raids' own clock (src/empire/lights/fighting/rules.ts `raidTick`): one at a
// time, only while the game is played.
//
// Its bag (`state.content['town-attack']`): how many have come, the last siege, when her town was first armed, the next
// kind a scene asked for. An attack under way is not saved: a save made in one is closed by the raids' rules, and comes again.

import type { CellKey } from '@/core/grid';
import { hyp } from '@/core/hyp';
import { rand } from '@/core/rand';
import { atHelmOf, craftKey, type FoeClaim } from '@/empire/lights/fighting/foes';
import { claimSeaAttacks } from '@/empire/lights/fighting/raids';
import { defineRules } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { helmsman, type Steered } from '../foes/helmsman';
import { leaveWreck } from '../wreckage/wreckage.rules';
import { fleetGuns, stationsOff, topOf, townSeen, wallOnWay, type GunKind, type Station, type Target, type TownGun, type TownSeen } from './town';

export type AttackKind = 'shelling' | 'night' | 'siege';
export type AttackerKind = 'brig' | 'sloop' | 'great';

/** Their ships: hull (columns), hits, pace, a shot every `reload` seconds, how often it hits what it is laid on, shots carried. */
export const SHIPS = {
  brig: { long: 4.8, beam: 1.5, hits: 7, pace: 1.8, turn: 40, reload: 6.5, hit: 0.44, shots: 11, balls: 1 },
  sloop: { long: 4, beam: 1.2, hits: 4, pace: 2.2, turn: 60, reload: 7, hit: 0.55, shots: 8, balls: 1 },
  great: { long: 8.6, beam: 2.8, hits: 26, pace: 1.1, turn: 24, reload: 5, hit: 0.5, shots: 22, balls: 2 },
} as const satisfies Record<AttackerKind, object>;

export const ATTACK = {
  /** Seconds of play from her first tower, castle or Cannon to the first; with none, after this many raids; and the buildings a town has first. */
  armedFor: 420,
  unarmedAfter: 4,
  least: 6,
  /** Of the attacks due while she is home by day, this share is from the sea (the rest land). */
  share: 0.6,
  /** A siege: a town of this many buildings, after this many attacks from the sea, and this many between two. */
  siege: { town: 16, after: 3, between: 4 },
  /** Seconds they heave to in sight before they come in: she is home, or away; and once she is home, no longer than `home`. A tower's watch adds `watch`. */
  lead: { shelling: { home: 32, away: 120 }, night: { home: 12, away: 100 }, siege: { home: 50, away: 150 } },
  watch: 14,
  /** Columns their guns reach. */
  reach: 32.5,
  /** And how much further one held up by a hull in its way fires, over it. */
  over: 7.5,
  /** Under way it hits this much less often. */
  underWay: 0.4,
  /** Hits that break a building, and a wall. */
  breaks: 3,
  wall: 4,
  /** Most of her buildings one attack breaks: a share of them, never over `most`; and of what she earns a second. */
  broken: { share: 0.3, most: { shelling: 4, night: 4, siege: 8 }, rate: 0.5 },
  /** Hit by her own hand, or her fleet with her at its head, a ship leaves the town be this long (seconds). */
  turned: 7,
  /** Seconds between two hits of her moored ships that tell on one of them, while she is at no helm or gun by her town. */
  moored: 2.4,
  /** They break off once this share of them is sunk; a great ship once it has this share of its hits. */
  breakOff: 0.6,
  greatOff: 0.85,
  /** Seconds between a siege's waves at the most (sooner once a wave is beaten). */
  wave: 40,
  /** Seconds of play between the end of one attack and the next. */
  every: [480, 660],
  /** Seconds an attack can last at the very most. */
  most: 480,
  prize: { brig: { gold: 60, blocks: 3 }, sloop: { gold: 45, blocks: 3 }, great: { gold: 500, blocks: 20 } },
} as const;

/** What the town fires back with by itself: reach, seconds a shot, how often it hits. */
export const GUNS: Record<GunKind, { reach: number; reload: number; hit: number }> = {
  cannon: { reach: 26.25, reload: 3.4, hit: 0.56 },
  tower: { reach: 25, reload: 4.2, hit: 0.44 },
  keep: { reach: 26.25, reload: 4, hit: 0.5 },
};

export type AttackerMode = 'waits' | 'comes' | 'fires' | 'leaves' | 'sunk';
export interface Attacker extends Steered<AttackerKind> {
  id: string;
  wave: number;
  mode: AttackerMode;
  hits: number;
  taken: number;
  shots: number;
  load: number;
  /** Seconds it still leaves the town be, and since it left or sank. */
  turned: number;
  t: number;
  way: number;
  /** Seconds it has been held up on its way in. */
  held: number;
  /** Seconds before another hit of her moored fleet's tells on it. */
  spared: number;
  /** Columns its guns reach. */
  reach: number;
  at: Station;
}

/** A ball in the air, of theirs or of the town's. */
export interface AttackBall {
  id: number;
  by: 'them' | GunKind;
  fire: boolean;
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
  age: number;
  flight: number;
  /** What it was laid on: a ship, a building, a wall. */
  ship: string | null;
  cell: CellKey | null;
  hit: boolean;
  /** The gun of the town's that fired. */
  gun: CellKey | null;
}
/** Where a ball came down: `breaks` a building or a wall (its cell). */
export interface AttackFall {
  /** Counted as they come down. */
  n: number;
  by: AttackBall['by'];
  x: number;
  y: number;
  z: number;
  on: 'ship' | 'building' | 'wall' | 'miss';
  cell: CellKey | null;
  breaks: boolean;
  fire: boolean;
}
export interface Broken {
  cell: CellKey;
  kind: string;
  rate: number;
}
export type AttackEnd = 'beaten' | 'over';
export interface Attack {
  id: number;
  kind: AttackKind;
  /** Seconds since it was seen; before they come in, seconds left. */
  t: number;
  lead: number;
  ships: Attacker[];
  waves: number;
  wave: number;
  broken: Broken[];
  sunk: number;
  /** Walls that took balls meant for a building. */
  spared: number;
  /** Hits the town's own guns landed. */
  town: number;
  /** They have opened fire. */
  fired: boolean;
  over: AttackEnd | null;
}

export interface TownAttackBag {
  n: number;
  siege: number;
  armed: number | null;
  next: AttackKind | null;
}
export interface TownAttack {
  readonly now: Readonly<Attack> | null;
  readonly balls: readonly AttackBall[];
  readonly falls: readonly AttackFall[];
  /** The last one ended, and how many have (the interface says each once). */
  readonly last: Readonly<Attack> | null;
  readonly ended: number;
  /** The middle of her town, while one is on. */
  readonly town: { x: number; z: number } | null;
  /** Open water off her town, clear of them, where she comes in when she is called home; null: none on. */
  readonly haven: Station | null;
  /** The next is of this kind (a scene); saved till it comes. */
  next(kind: AttackKind): void;
  /** One now (scenes, tests), in `lead` seconds; `had`: as though so many had come before; `near`: this share of the way in from where they are first seen. */
  come(kind: AttackKind, lead?: number, o?: { had?: number; near?: number }): boolean;
  /** A Cannon in her own hand: it fires for her, not by itself. */
  hand(gun: CellKey | null): void;
  /** Her ball from a town's Cannon came down on one of them. */
  struck(id: string): void;
}

export const ATTACK_PREFIX = 'town-attack-';
export const OWNER = 'town-attack';
const DIMS = { brig: SHIPS.brig, sloop: SHIPS.sloop, great: SHIPS.great };
const ARMS = {
  brig: { reach: 13.75, lay: 2.2, wait: 8, reload: 9, volley: 2 },
  sloop: { reach: 12.5, lay: 2.4, wait: 8, reload: 9 },
  great: { reach: 16.25, lay: 2.4, wait: 8, reload: 8, volley: 5 },
} as const;
const KINDS: readonly AttackKind[] = ['shelling', 'night', 'siege'];
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** How many ships come, wave by wave, for a town of `n` buildings with `guns` of its own and a fleet of `fleet` guns; `had`: attacks before. */
export function musterOf(kind: AttackKind, o: { n: number; guns: number; fleet: number; had: number }): AttackerKind[][] {
  const grown = Math.min(3, Math.floor(o.n / 14) + (o.guns >= 4 ? 1 : 0) + (o.fleet >= 8 ? 1 : 0));
  const many = (k: AttackerKind, n: number): AttackerKind[] => Array.from({ length: n }, () => k);
  if (kind === 'night') return [many('sloop', Math.min(5, 2 + grown))];
  if (kind === 'shelling') return [many('brig', Math.min(4, (o.had === 0 ? 1 : 2) + Math.min(2, grown)))];
  return [many('brig', 2 + Math.min(1, grown)), many('brig', 2 + Math.min(2, grown)), ['great', ...many('brig', Math.min(2, 1 + Math.floor(grown / 2)))]];
}
/** Their hulls are heavier against a fleet: a galleon in harbour does not end it with one broadside. */
export const hullAgainst = (kind: AttackerKind, fleet: number): number => Math.round(SHIPS[kind].hits * (1 + Math.min(2, fleet / 14)));

export default defineRules<TownAttackBag, TownAttack>({
  name: OWNER,
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Partial<TownAttackBag>;
    return { n: Math.max(0, Math.floor(num(o.n, 0))), siege: num(o.siege, -99), armed: typeof o.armed === 'number' && Number.isFinite(o.armed) ? o.armed : null, next: KINDS.includes(o.next as AttackKind) ? (o.next as AttackKind) : null };
  },
  install({ ctx, bag, seed }) {
    let a: Attack | null = null, last: Attack | null = null, ended = 0;
    let town: TownSeen | null = null, spots: Station[] = [], world = ctx.world;
    let hurt = new Map<CellKey, number>();
    let loads = new Map<string, number>();
    let balls: AttackBall[] = [], falls: AttackFall[] = [];
    let ballId = 0, fallN = 0, held: CellKey | null = null, herAt = false, lookIn = 0, softly = false, waveIn = 0, cap = { n: 0, rate: 0 };
    let haven: { at: number; id: number; is: Station | null } = { at: -1, id: NaN, is: null };
    const helm = helmsman<AttackerKind>(ctx, DIMS, 0.8);

    const claims = new Map<string, FoeClaim>();
    let listed: FoeClaim[] = [];
    const NONE: FoeClaim[] = [];
    const afloat = (s: Attacker): boolean => s.mode !== 'sunk';
    /** The same claims, moved in place, while the same ships are afloat. */
    const list = (): readonly FoeClaim[] => {
      if (!a) return NONE;
      let same = 0;
      // They fire on her only at a helm in their reach, and on no other ship of hers: those that lie in harbour fight for the
      // town, and none is ever lost there.
      const her = atHelmOf(ctx), hers = her ? craftKey(her.craft ?? { kind: 'first', ship: null }) : null;
      for (const s of a.ships) {
        if (!afloat(s)) continue;
        const was = claims.get(s.id);
        const armed = her && hyp(her.x - s.x, her.z - s.z) < ARMS[s.kind].reach ? ARMS[s.kind] : null;
        if (was) Object.assign(was, { x: s.x, z: s.z, heading: s.heading, taken: s.taken, armed, prefer: hers });
        else claims.set(s.id, { id: s.id, x: s.x, z: s.z, heading: s.heading, r: SHIPS[s.kind].beam * 0.8, long: SHIPS[s.kind].long, beam: SHIPS[s.kind].beam, hits: s.hits, taken: s.taken, afloat: true, armed, prefer: hers, moves: 'drift' });
        same++;
      }
      if (same !== listed.length || claims.size !== same) {
        for (const s of a.ships) if (!afloat(s)) claims.delete(s.id);
      }
      return (listed = [...claims.values()]);
    };

    const sink = (s: Attacker): void => {
      if (!a) return;
      s.mode = 'sunk';
      s.t = 0;
      a.sunk++;
      claims.delete(s.id);
      leaveWreck(ctx, s.x, s.z, ATTACK.prize[s.kind]);
      ctx.emit('changed', null);
    };
    /** `hers`: by her hand or her fleet (with her there it turns on her: the town has a moment's peace). */
    const strike = (id: string, hers: boolean): void => {
      const s = a?.ships.find((q) => q.id === id);
      if (!a || !s || !afloat(s)) return;
      // (Her ships lying in harbour help the town's guns; they do not end it in one broadside. With her at a helm there they do their all.)
      if (hers && !herAt) {
        if (s.spared > 0) return;
        s.spared = ATTACK.moored;
      }
      s.taken++;
      if (!hers) a.town++;
      else if (herAt) s.turned = ATTACK.turned;
      if (s.taken >= s.hits) sink(s);
      else if (s.kind === 'great' && s.taken >= s.hits * ATTACK.greatOff && s.mode !== 'leaves') breakOff();
    };
    const breakOff = (): void => {
      for (const s of a?.ships ?? []) if (afloat(s) && s.mode !== 'leaves') [s.mode, s.t] = ['leaves', 0];
      if (a) a.wave = a.waves;
    };

    const strongOf = (t: TownSeen): { n: number; guns: number; fleet: number; had: number } => ({ n: t.targets.length, guns: t.guns.length, fleet: fleetGuns(ctx), had: bag.n });

    function launch(id: number, kind: AttackKind, soft: boolean, lead?: number): boolean {
      const t = townSeen(ctx);
      if (!t || !helm.known()) return false;
      const waves = musterOf(kind, strongOf(t));
      const all = Math.max(...waves.map((w) => w.length));
      const at = stationsOff(ctx, t, all + 2, ATTACK.reach);
      if (at.length === 0) return false;
      const l = ATTACK.lead[kind];
      const watch = t.guns.some((g) => g.kind === 'tower') ? ATTACK.watch : 0;
      a = { id, kind, t: 0, lead: lead ?? (soft ? l.away : l.home) + watch, ships: [], waves: waves.length, wave: 0, broken: [], sunk: 0, spared: 0, town: 0, fired: false, over: null };
      [town, spots, world, softly] = [t, at, ctx.world, soft];
      hurt = new Map();
      loads = new Map();
      balls = [];
      falls = [];
      claims.clear();
      const rate = t.targets.reduce((n, q) => n + q.rate, 0);
      cap = { n: Math.max(1, Math.min(ATTACK.broken.most[kind], Math.round(t.targets.length * ATTACK.broken.share))), rate: rate * ATTACK.broken.rate };
      muster(waves[0]!);
      bag.n++;
      if (kind === 'siege') bag.siege = bag.n;
      bag.next = null;
      ctx.emit('changed', null);
      return true;
    }
    /** A wave comes up out of the open sea, each to a station of its own. */
    function muster(wave: readonly AttackerKind[]): void {
      if (!a) return;
      const fleet = fleetGuns(ctx);
      wave.forEach((kind, i) => {
        // (No room for so many off this shore: fewer come.)
        const free = spots.filter((q) => !a!.ships.some((o) => afloat(o) && o.at === q));
        const at = free[0];
        if (!at) return;
        a!.ships.push({ id: `${ATTACK_PREFIX}${a!.id}-${a!.wave}-${i}`, kind, wave: a!.wave, x: at.from.x, z: at.from.z, heading: headingOf(at.x - at.from.x, at.z - at.from.z), mode: a!.lead > a!.t ? 'waits' : 'comes', hits: hullAgainst(kind, fleet), taken: 0, shots: SHIPS[kind].shots, load: 1.5 + rand(seed, 'town-attack-load', a!.id, a!.wave, i) * 3, turned: 0, t: 0, way: 0, held: 0, spared: 0, reach: ATTACK.reach, at });
      });
      a.wave++;
      waveIn = ATTACK.wave;
    }

    /** Open water off her harbour, room for a ship and clear of every one of them: a station none has, else the nearest such to the first's. */
    function havenNow(): Station | null {
      const clear = (x: number, z: number): boolean => a!.ships.every((s) => !afloat(s) || hyp(s.x - x, s.z - z) > 8);
      const spare = spots.find((q) => clear(q.x, q.z) && !a!.ships.some((s) => afloat(s) && s.at === q));
      const first = spots[0];
      if (spare || !first) return spare ?? null;
      for (let r = 6; r <= 40; r += 3)
        for (let i = 0; i < 16; i++) {
          const x = first.x + Math.sin((i / 8) * Math.PI) * r, z = first.z + Math.cos((i / 8) * Math.PI) * r;
          if (clear(x, z) && helm.fits('brig', x, z, 0) && helm.fits('brig', x, z, 90)) return { x, z, from: first.from };
        }
      return null;
    }

    const brokenRate = (): number => a!.broken.reduce((n, b) => n + b.rate, 0);
    /** What a ship lying at `s` fires on next: the nearest that earns, then the nearest; never past the caps. */
    function aimOf(s: Attacker): Target | null {
      if (!a || !town || a.broken.length >= cap.n) return null;
      let best: Target | null = null, score = Infinity;
      const lost = brokenRate();
      for (const t of town.targets) {
        const d = hyp(t.x - s.x, t.z - s.z);
        if (d > s.reach || a.broken.some((b) => b.cell === t.cell) || (t.rate > 0 && lost + t.rate > cap.rate)) continue;
        // (One already hit is finished off first.)
        const v = d - (t.rate > 0 ? 11 : 0) - (hurt.has(t.cell) ? 6 : 0);
        if (v < score) [best, score] = [t, v];
      }
      return best;
    }
    const shoot = (b: Omit<AttackBall, 'id' | 'age' | 'flight'>): void => {
      const d = hyp(b.to.x - b.from.x, b.to.z - b.from.z);
      balls.push({ ...b, id: ++ballId, age: 0, flight: 0.7 + d / 16 });
    };

    const fires = (s: Attacker): void => {
      s.load = SHIPS[s.kind].reload;
      s.shots--;
      a!.fired = true;
      fireOn(s);
    };
    function fireOn(s: Attacker): void {
      if (!town) return;
      const spec = SHIPS[s.kind];
      for (let i = 0; i < spec.balls; i++) {
        const r = (k: string): number => rand(seed, 'town-attack-shot', a!.id, s.id, s.shots, i, k);
        const from = { x: s.x, y: 0.8, z: s.z };
        const t = aimOf(s);
        if (!t) {
          // Nothing more it may break: its balls fall in the harbour.
          const g = town.at, d = hyp(g.x - s.x, g.z - s.z) || 1, k = Math.min(0.6, 5 / d);
          shoot({ by: 'them', fire: a!.kind === 'night', from, to: { x: s.x + (g.x - s.x) * k + (r('x') - 0.5) * 4, y: 0.3, z: s.z + (g.z - s.z) * k + (r('z') - 0.5) * 4 }, ship: null, cell: null, hit: false, gun: null });
          continue;
        }
        const wall = wallOnWay(town.walls, s, t);
        const hit = r('hit') < spec.hit * (s.mode === 'comes' ? ATTACK.underWay : 1);
        const w = wall === null ? null : topOf(wall);
        const to = hit ? (w ?? { x: t.x, y: t.y, z: t.z }) : { x: t.x + (r('x') - 0.5) * 5, y: 0.6, z: t.z + (r('z') - 0.5) * 5 };
        shoot({ by: 'them', fire: a!.kind === 'night', from, to, ship: null, cell: hit ? (wall ?? t.cell) : null, hit, gun: null });
      }
    }
    function townFires(dt: number): void {
      if (!town || !a) return;
      for (const g of town.guns) {
        const spec = GUNS[g.kind];
        const left = (loads.get(g.key) ?? 0.6 + rand(seed, 'town-gun', g.key) * spec.reload) - dt;
        loads.set(g.key, Math.max(0, left));
        if (left > 0 || g.cell === held) continue;
        const s = nearest(g, spec.reach);
        if (!s) continue;
        loads.set(g.key, spec.reload);
        const n = ballId + 1, r = (k: string): number => rand(seed, 'town-gun-shot', a!.id, g.key, n, k);
        const hit = r('hit') < spec.hit;
        const off = hit ? 0 : 1.4 + r('off') * 1.8, way = r('way') * Math.PI * 2;
        shoot({ by: g.kind, fire: false, from: { x: g.x, y: g.y + 0.35, z: g.z }, to: { x: s.x + Math.cos(way) * off, y: hit ? 0.7 : 0.1, z: s.z + Math.sin(way) * off }, ship: s.id, cell: null, hit, gun: g.cell });
      }
    }
    function nearest(g: TownGun, reach: number): Attacker | null {
      let best: Attacker | null = null, bd = reach;
      for (const s of a!.ships) {
        if (!afloat(s) || s.mode === 'waits') continue;
        const d = hyp(s.x - g.x, s.z - g.z);
        if (d <= bd) [best, bd] = [s, d];
      }
      return best;
    }

    function land(b: AttackBall): void {
      if (!a || !town) return;
      const f: AttackFall = { n: ++fallN, by: b.by, ...b.to, on: 'miss', cell: b.cell, breaks: false, fire: b.fire };
      if (b.by !== 'them') {
        const s = a.ships.find((q) => q.id === b.ship);
        if (b.hit && s && afloat(s)) {
          Object.assign(f, { on: 'ship', x: s.x, z: s.z });
          strike(s.id, false);
        }
      } else if (b.hit && b.cell !== null) {
        const n = (hurt.get(b.cell) ?? 0) + 1;
        hurt.set(b.cell, n);
        const t = town.targets.find((q) => q.cell === b.cell);
        if (!t) {
          a.spared++;
          Object.assign(f, { on: 'wall', breaks: n >= ATTACK.wall });
          if (f.breaks) for (const [col, c] of town.walls) if (c === b.cell) town.walls.delete(col);
        } else {
          f.on = 'building';
          // (Two balls in the air at the last that may break: the caps are asked again as each comes down.)
          const may = a.broken.length < cap.n && (t.rate <= 0 || brokenRate() + t.rate <= cap.rate);
          if (n >= ATTACK.breaks && may && !a.broken.some((q) => q.cell === t.cell)) {
            f.breaks = true;
            a.broken.push({ cell: t.cell, kind: t.kind, rate: t.rate });
            ctx.emit('changed', null);
          }
        }
      }
      falls.push(f);
      if (falls.length > 48) falls = falls.slice(-32);
    }

    function step(dt: number): void {
      if (!a || !town) return;
      a.t += dt;
      const her = atHelmOf(ctx);
      herAt = held !== null || (!!her && hyp(her.x - town.at.x, her.z - town.at.z) < 40);
      const home = her ? hyp(her.x - town.at.x, her.z - town.at.z) < 40 : !softly;
      // Seen home in time: they come in soon.
      if (home && a.lead - a.t > ATTACK.lead[a.kind].home + ATTACK.watch) a.lead = a.t + ATTACK.lead[a.kind].home;
      for (const s of a.ships) {
        s.turned = Math.max(0, s.turned - dt);
        s.spared = Math.max(0, s.spared - dt);
        s.t += dt;
        const spec = SHIPS[s.kind], x = s.x, z = s.z;
        // Her guns found them where they lie: they do not wait to be sunk.
        if (s.mode === 'waits' && (a.t >= a.lead || s.taken > 0)) {
          a.lead = Math.min(a.lead, a.t);
          [s.mode, s.t] = ['comes', 0];
        } else if (s.mode === 'comes') {
          const d = helm.sailTo(s.id, s, s.at, spec.pace, spec.turn, dt);
          // (It fires as it comes, once a building is in its reach.)
          s.load = Math.max(0, s.load - dt);
          if (s.load <= 0 && s.turned <= 0) {
            if (aimOf(s)) fires(s);
            else s.load = 0.5;
          }
          // (There, or as near as the hulls before it let it: with something in reach it fires from where it lies.)
          s.held = hyp(s.x - x, s.z - z) < 0.3 * dt ? s.held + dt : 0;
          if (d < 0.8 || s.t > LANE_MOST || (s.held > HELD && aimOf(s))) [s.mode, s.t] = ['fires', 0];
          else if (s.held > HELD) {
            // (Something lies in its way, a ship of hers or a wreck: another place.)
            s.held = 0;
            const other = spots.find((q) => !a!.ships.some((o) => afloat(o) && o.at === q));
            if (other) s.at = other;
            // (None: it fires over what lies in its way.)
            else s.reach = ATTACK.reach + ATTACK.over;
          }
        } else if (s.mode === 'fires') {
          s.heading = turnTo(s.heading, headingOf(town.at.x - s.x, town.at.z - s.z) + 90, spec.turn * 0.5 * dt);
          s.load -= dt;
          if (s.load <= 0 && s.turned <= 0) fires(s);
          if (s.shots <= 0) [s.mode, s.t] = ['leaves', 0];
        } else if (s.mode === 'leaves') helm.sailTo(s.id, s, { x: s.at.from.x, z: s.at.from.z }, spec.pace * 1.4, spec.turn, dt);
        s.way = dt > 0 ? hyp(s.x - x, s.z - z) / dt : 0;
      }
      townFires(dt);
      for (const b of balls) b.age += dt;
      const down = balls.filter((b) => b.age >= b.flight);
      if (down.length) {
        balls = balls.filter((b) => b.age < b.flight);
        for (const b of down) land(b);
      }
      waves(dt);
    }
    function waves(dt: number): void {
      if (!a) return;
      const up = a.ships.filter((s) => afloat(s) && s.mode !== 'leaves');
      if (a.wave < a.waves) {
        if (a.t < a.lead) return;
        waveIn -= dt;
        if (waveIn <= 0 || up.length === 0) muster(musterOf(a.kind, { ...strongOf(town!), had: bag.n - 1 })[a.wave]!);
        return;
      }
      // Most of them sunk: the rest have had enough.
      if (up.length > 0 && a.sunk >= Math.ceil(a.ships.length * ATTACK.breakOff) && !up.some((s) => s.kind === 'great')) breakOff();
      if (a.ships.some((s) => s.kind === 'great' && s.mode === 'sunk') && up.length > 0) breakOff();
      if (a.t > ATTACK.most) breakOff();
      if (up.length > 0 || balls.length > 0) return;
      // The last of them has turned away, or gone under: it is over when they are off.
      if (a.ships.some((s) => s.mode === 'leaves' && s.t < 9 && a!.t < ATTACK.most + 20)) return;
      finish();
    }
    function finish(): void {
      if (!a) return;
      a.over = a.broken.length === 0 || a.sunk * 2 > a.ships.length ? 'beaten' : 'over';
      last = a;
      ended++;
      const burnt = a.broken.length;
      const mine = a.id >= 0;
      a = null;
      town = null;
      claims.clear();
      held = null;
      if (mine && ctx.s.raid.under?.id === last.id) ctx.closeRaid({ repelled: last.over === 'beaten', burnt, stolen: false });
      else ctx.emit('changed', null);
    }

    ctx.claimFoes(OWNER, list, (id) => strike(id, true));
    claimSeaAttacks(ctx, {
      ready: (count) => bag.next !== null || (bag.armed !== null && ctx.s.played - bag.armed >= ATTACK.armedFor) || count >= ATTACK.unarmedAfter,
      wants: ({ count, soft, dark }) => {
        if (bag.next !== null) return true;
        if (ctx.found.length + ctx.homeList.length < ATTACK.least) return false;
        return soft || dark || rand(seed, 'town-attack-comes', count) < ATTACK.share;
      },
      begin(id, { soft, dark }) {
        const n = ctx.found.length + ctx.homeList.length;
        const siege = n >= ATTACK.siege.town && bag.n >= ATTACK.siege.after && bag.n - bag.siege >= ATTACK.siege.between;
        return launch(id, bag.next ?? (siege ? 'siege' : dark ? 'night' : 'shelling'), soft);
      },
      under: (id) => a?.id === id,
      every: (id) => ATTACK.every[0] + (ATTACK.every[1] - ATTACK.every[0]) * rand(seed, 'town-attack-every', id),
    });

    const api: TownAttack = {
      get now() {
        return a;
      },
      get balls() {
        return balls;
      },
      get falls() {
        return falls;
      },
      get last() {
        return last;
      },
      get ended() {
        return ended;
      },
      get town() {
        return town?.at ?? null;
      },
      get haven() {
        if (!a) return null;
        // (Asked every frame at a helm: looked for once a second.)
        if (haven.at !== Math.floor(a.t) || haven.id !== a.id) haven = { at: Math.floor(a.t), id: a.id, is: havenNow() };
        return haven.is;
      },
      next(kind) {
        bag.next = kind;
      },
      come(kind, lead, { had = 0, near = 0 } = {}) {
        if (a || ctx.s.raid.under) return false;
        bag.n = Math.max(bag.n, had);
        const id = ctx.s.raid.nextId;
        if (!launch(id, kind, false, lead)) return false;
        for (const s of near > 0 ? a!.ships : []) {
          const x = s.x + (s.at.x - s.x) * near, z = s.z + (s.at.z - s.z) * near;
          if (helm.fits(s.kind, x, z, s.heading) && !a!.ships.some((o) => o !== s && hyp(o.x - x, o.z - z) < SHIPS[s.kind].long * 1.5)) Object.assign(s, { x, z });
        }
        ctx.s.raid.nextId++;
        ctx.s.raid.nextAt = null;
        return ctx.raidBegun(id);
      },
      hand(gun) {
        held = gun;
      },
      struck: (id) => strike(id, true),
    };
    return {
      api,
      tick(dt) {
        // Called off by the raids' rules (a save made in it): nothing of it stays.
        if (a && ctx.s.raid.under?.id !== a.id) {
          a = null;
          claims.clear();
        }
        if (a) {
          if (world !== ctx.world) {
            // Her town changed under it (a gun built, a tower fallen): its guns and walls as they stand now.
            world = ctx.world;
            const t = townSeen(ctx);
            if (t && town) [town.guns, town.walls] = [t.guns, t.walls];
          }
          softly = ctx.elsewhere();
          step(Math.min(dt, 0.25));
          return false;
        }
        lookIn -= dt;
        if (lookIn > 0) return false;
        lookIn = 5;
        if (bag.armed === null && ctx.world && ctx.owner && (townSeen(ctx)?.guns.length ?? 0) > 0) bag.armed = ctx.s.played;
        return false;
      },
    };
  },
});

/** Seconds a ship takes to its station at the very most. */
const LANE_MOST = 75;
/** Held up this long, it fires from where it is (seconds). */
const HELD = 3;
function turnTo(from: number, to: number, most: number): number {
  let d = ((((to - from) % 360) + 540) % 360) - 180;
  // (Either side to the town will do.)
  if (Math.abs(d) > 90) d -= Math.sign(d) * 180;
  return (((from + Math.sign(d) * Math.min(Math.abs(d), most)) % 360) + 360) % 360;
}
