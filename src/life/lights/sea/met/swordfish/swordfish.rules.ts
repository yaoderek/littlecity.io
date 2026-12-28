// Swordfish (Sea 36): the first thing at sea worth a shot. Derek, 2026-12-22: "scaling oceanic fightables, like low-tier
// ones, like swordfish, other things that are shootable but make the ocean feel alive." Pure; drawn by ./swordfish.show.ts.
//
//   they come   a school of three to five bursts out of the sea ahead and flashes past her bow in leaps
//   they ring   her a little way off, fins cutting the water, leaping now and then
//   one turns   at a time: it stops, its nose on her, its fin up, and its lane is drawn on the sea (SWORD.sign seconds)
//   it darts    straight down the lane. Turn out of it and it runs past; the hull struck, it is a nibble (SWORD.bite of a hit)
//   shot        one ball each, at any time (nose on, it lies still: that is the time). It leaps, rolls over and sinks: gold
//
// Its lane is laid where she will be if she sails straight on, so a turn is the answer. They keep to their own water: sail on
// SWORD.leash columns and they let her go; after a few darts each they have had enough. Met from the first gun on, anywhere
// but in a harbour's water. More of them, a little quicker, for a stronger fleet farther out (../kit/beast.ts `grow`).
// They are fish: a ship sails over them, and they have no health to show.
//
// Its bag (`state.content.swordfish`): schools met and fish shot. The school itself is not saved.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { goneOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { CRAFT, type CraftKind } from '@/empire/lights/sea/tuning';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { hullFrom, sailOn, type Sailing } from '../../../fighting/serpent/dodge';
import { joinDeck, type Her } from '../deck/deck.rules';
import { bagOf, coin, fightNear, grow, gunsAboard, Hail, harbour, helmCraft, nibble, TAU, toward, wet, whole, wildWater, Way, wrap } from '../kit/beast';

export const SWORD = {
  /** Fish in a school (by `grow`). */
  n: [3, 5] as readonly [number, number],
  /** Columns from home before the first (out past the harbour's mouth). */
  least: 40,
  /** Seconds they take to flash past her bow; columns ahead of it they cross, and to either side they begin. */
  come: 3.4,
  across: 7,
  from: 13,
  /** The ring round her (columns from her middle), their pace on it, at most, and how quickly they turn (radians a second). */
  ring: 8.2,
  swim: 4.6,
  chase: 7,
  turns: 4.2,
  /** Seconds before the first turns on her, and from one's dart to the next one's turn (by `grow`). */
  first: 1.6,
  between: [2.6, 1.6] as readonly [number, number],
  /** Its sign; its dart (columns a second, by `grow`); columns past her its lane runs; its half width. */
  sign: 2.6,
  dart: [10.5, 13] as readonly [number, number],
  past: 6,
  width: 0.42,
  /** It turns on her from within these many columns. */
  reach: [5, 11.5] as readonly [number, number],
  /** Part of a hit its sword does. */
  bite: 0.5,
  /** Seconds under and away after a dart; darts each makes at most. */
  away: 3.2,
  darts: 2,
  /** Seconds a leap lasts, how high (columns); how often one leaps on the ring. */
  leap: 0.85,
  high: 0.95,
  leaps: [2.2, 5.5] as readonly [number, number],
  /** Shot: seconds it leaps and rolls, floats, sinks. */
  dies: 4.2,
  leaves: 2.6,
  /** A ball within this of its middle strikes it (its circle's own reach besides). */
  r: 0.7,
  /** They let her go this many columns from where they met her, or after this many seconds. */
  leash: 78,
  most: 70,
  kept: 6,
} as const;

export type SwordPhase = 'come' | 'ring' | 'turn' | 'dart' | 'past' | 'dead' | 'gone';
export interface Sword {
  i: number;
  x: number;
  z: number;
  yaw: number;
  v: number;
  phase: SwordPhase;
  pt: number;
  /** Seconds into a leap, or −1; seconds till the next. */
  leap: number;
  next: number;
  darts: number;
  lane: { x0: number; z0: number; x1: number; z1: number; struck: boolean } | null;
}
export interface School {
  n: number;
  t: number;
  fish: Sword[];
  home: { x: number; z: number };
  dir: 1 | -1;
  /** 0 to 1 as they were met. */
  strong: number;
  /** Seconds till another may turn on her. */
  wait: number;
  leaving: boolean;
  lt: number;
}
export interface SwordTold {
  what: 'up' | 'turn' | 'dart' | 'bite' | 'miss' | 'shot';
  at: number;
  x: number;
  z: number;
  fish: number;
  gold?: number;
  /** The first school ever. */
  first?: boolean;
}
export interface Swordfish {
  readonly now: Readonly<School> | null;
  readonly told: readonly SwordTold[];
  readonly met: number;
  readonly shot: number;
  /** The drawing says whether a fish is on her screen (unsaid: it is): none turns on her from off it. */
  seen(i: number, on: boolean): void;
}

export const isSwordfish = (id: string): boolean => id.startsWith('swordfish-');
const between = (r: readonly [number, number], t: number): number => r[0] + (r[1] - r[0]) * t;

export default defineRules<{ met: number; shot: number }, Swordfish>({
  name: 'swordfish',
  read: (saved) => ({ met: whole(bagOf(saved).met), shot: whole(bagOf(saved).shot) }),
  install({ ctx, bag, seed }) {
    const s = ctx.s, way = new Way();
    const hail = new Hail();
    let now: School | null = null;
    let told: SwordTold[] = [];
    const hidden = new Set<number>();
    let claims: FoeClaim[] = [];
    const tell = (what: SwordTold['what'], f: Sword, more: Partial<SwordTold> = {}): void => void told.push({ what, at: s.played, x: f.x, z: f.z, fish: f.i, ...more });
    const alive = (f: Sword): boolean => f.phase !== 'dead' && f.phase !== 'gone';
    const reclaim = (): void => {
      claims = now && !now.leaving ? now.fish.filter(alive).map((f) => ({ id: `swordfish-${now!.n}-${f.i}`, x: f.x, z: f.z, r: SWORD.r, hits: 1, taken: 0, afloat: true, heading: headingOf(Math.sin(f.yaw), Math.cos(f.yaw)), passes: true })) : [];
    };
    const go = (f: Sword, phase: SwordPhase): void => {
      f.phase = phase;
      f.pt = 0;
    };
    ctx.claimFoes('swordfish', () => claims, (id) => {
      const f = now?.fish.find((o) => `swordfish-${now!.n}-${o.i}` === id);
      if (!now || !f || !alive(f)) return;
      go(f, 'dead');
      f.lane = null;
      f.leap = -1;
      now.wait = Math.max(now.wait, between(SWORD.between, now.strong));
      bag.shot++;
      tell('shot', f, { gold: coin(ctx, f.x, f.z, at(PAY.beasts.sword, stageOf(ctx.s, f.x, f.z))) });
      reclaim();
      ctx.emit('changed', null);
    });

    /** Swum `v` a second toward a point, turning no faster than it can, never on land. */
    const swim = (f: Sword, tx: number, tz: number, v: number, dt: number): void => {
      const most = SWORD.turns * dt;
      f.yaw = wrap(f.yaw + Math.max(-most, Math.min(most, wrap(Math.atan2(tx - f.x, tz - f.z) - f.yaw))));
      f.v = toward(f.v, v, 5, dt);
      for (const off of [0, 0.6, -0.6, 1.4, -1.4, 2.4, -2.4]) {
        const a = f.yaw + off, nx = f.x + Math.sin(a) * f.v * dt, nz = f.z + Math.cos(a) * f.v * dt;
        if (!wet(ctx, nx + Math.sin(a), nz + Math.cos(a), 0)) continue;
        if (off) f.yaw = wrap(f.yaw + Math.sign(off) * Math.min(Math.abs(off), most * 2));
        [f.x, f.z] = [nx, nz];
        return;
      }
    };

    /** Its lane laid for where she will be if she sails straight on; null: land in the way. */
    const laneFor = (k: School, f: Sword, her: Readonly<Her>): Sword['lane'] => {
      const [fx, fz] = directionOf(her.heading);
      const at: Sailing = { x: her.x, z: her.z, heading: her.heading, v: way.x * fx + way.z * fz };
      const speed = between(SWORD.dart, k.strong);
      // (Until the two would meet: its sign, and its way to where she has got to by then. At her full pace or past it, on a
      // long straight run or with dolphins, she keeps it.)
      const sail = at.v > 0.3 ? 1 : 0, full = at.v >= CRAFT[her.kind as CraftKind].top * 0.97;
      for (let t = 0; t < SWORD.sign + Math.hypot(at.x - f.x, at.z - f.z) / speed && t < 8; t += 0.1) {
        if (full) [at.x, at.z] = [at.x + fx * at.v * 0.1, at.z + fz * at.v * 0.1];
        else sailOn(at, her.kind as CraftKind, { steer: 0, sail }, 0.1);
      }
      const dx = at.x - f.x, dz = at.z - f.z, d = Math.hypot(dx, dz);
      if (d < 3) return null;
      const long = d + SWORD.past, ux = dx / d, uz = dz / d;
      for (let q = 0; q <= long; q += 1) if (!wet(ctx, f.x + ux * q, f.z + uz * q, 0)) return null;
      return { x0: f.x, z0: f.z, x1: f.x + ux * long, z1: f.z + uz * long, struck: false };
    };

    const step = (dt: number, her: Readonly<Her>): boolean => {
      const k = now;
      if (!k) return false;
      k.t += dt;
      const craft = helmCraft(ctx, her), up = k.fish.filter(alive);
      if (up[0] && hail.now(ctx, dt, her, up[0].x, up[0].z, 1)) tell('up', up[0], { first: bag.met === 1 });
      if (!k.leaving && (up.length === 0 || k.t > SWORD.most || Math.hypot(her.x - k.home.x, her.z - k.home.z) > SWORD.leash || harbour(ctx, her.x, her.z, her) || goneOf(ctx, craft) || fightNear(ctx, her) || up.every((f) => f.darts >= SWORD.darts && f.phase === 'ring'))) {
        k.leaving = true;
        k.lt = 0;
        for (const f of up) f.lane = null;
      }
      if (k.leaving) k.lt += dt;
      const busy = k.fish.some((f) => f.phase === 'turn' || f.phase === 'dart');
      if (!busy) k.wait -= dt;
      // Who turns on her next: the one best placed, near enough and on her screen, that has darts left.
      if (!k.leaving && !busy && k.wait <= 0) {
        let best: Sword | null = null, bl: Sword['lane'] = null, bd = Infinity;
        for (const f of up) {
          if (f.phase !== 'ring' || f.darts >= SWORD.darts || f.leap >= 0 || hidden.has(f.i)) continue;
          const d = Math.hypot(f.x - her.x, f.z - her.z), odd = Math.abs(d - SWORD.ring) + f.darts * 6;
          if (d < SWORD.reach[0] || d > SWORD.reach[1] || odd >= bd) continue;
          const l = laneFor(k, f, her);
          if (l) [best, bl, bd] = [f, l, odd];
        }
        if (best) {
          best.lane = bl;
          go(best, 'turn');
          tell('turn', best);
        } else k.wait = 0.3;
      }
      let place = 0;
      for (const f of k.fish) {
        f.pt += dt;
        if (f.leap >= 0) {
          f.leap += dt;
          if (f.leap >= SWORD.leap) f.leap = -1;
        }
        if (f.phase === 'dead') {
          f.v = toward(f.v, 0, 2.2, dt);
          // (Thrown round broadside on as it leaps, so she sees all of it go over.)
          if (f.pt < 0.95) f.yaw = wrap(f.yaw + ((k.dir * 1.5) / 0.95) * dt);
          const nx = f.x + Math.sin(f.yaw) * f.v * dt, nz = f.z + Math.cos(f.yaw) * f.v * dt;
          if (wet(ctx, nx, nz, 0)) [f.x, f.z] = [nx, nz];
          if (f.pt >= SWORD.dies) f.phase = 'gone';
          continue;
        }
        if (f.phase === 'gone') continue;
        if (k.leaving) {
          // Off, down and away from her.
          const a = Math.atan2(f.x - her.x, f.z - her.z) + k.dir * 0.4;
          swim(f, f.x + Math.sin(a) * 8, f.z + Math.cos(a) * 8, SWORD.chase, dt);
          continue;
        }
        switch (f.phase) {
          case 'come': {
            // In a line across her bow, one behind another, leaping in turn.
            const [fx, fz] = directionOf(her.heading);
            const ahead = SWORD.across + (f.i % 2) * 1.3, over = SWORD.from * k.dir;
            swim(f, her.x + fx * ahead - fz * over + way.x, her.z + fz * ahead + fx * over + way.z, SWORD.chase + 1.4, dt);
            if (f.leap < 0 && (f.next -= dt) <= 0) {
              f.leap = 0;
              f.next = 1.25;
            }
            if (f.pt >= SWORD.come + f.i * 0.25) {
              go(f, 'ring');
              f.next = 0.8 + f.i * 0.7;
            }
            break;
          }
          case 'ring': {
            // Round her, spread apart, at her own pace and theirs.
            const a = Math.atan2(f.x - her.x, f.z - her.z), d = Math.hypot(f.x - her.x, f.z - her.z);
            const r = SWORD.ring + 0.7 * Math.sin(k.t * 0.8 + f.i * 2.1), on = a + k.dir * (0.6 + 0.12 * Math.sin(k.t * 0.5 + f.i * 1.9 + place));
            place++;
            swim(f, her.x + way.x * 0.6 + Math.sin(on) * r, her.z + way.z * 0.6 + Math.cos(on) * r, d > r + 3 ? SWORD.chase : SWORD.swim + way.speed * 0.35, dt);
            if (f.leap < 0 && (f.next -= dt) <= 0) {
              f.leap = 0;
              f.next = between(SWORD.leaps, rand(seed, 'swordfish', k.n, f.i, Math.floor(k.t * 4)));
            }
            break;
          }
          case 'turn': {
            const l = f.lane!;
            f.v = 0;
            f.yaw = wrap(f.yaw + wrap(Math.atan2(l.x1 - l.x0, l.z1 - l.z0) - f.yaw) * Math.min(1, dt * 7));
            if (f.pt >= SWORD.sign) {
              f.yaw = Math.atan2(l.x1 - l.x0, l.z1 - l.z0);
              go(f, 'dart');
              tell('dart', f);
            }
            break;
          }
          case 'dart': {
            const l = f.lane!, long = Math.hypot(l.x1 - l.x0, l.z1 - l.z0), v = between(SWORD.dart, k.strong);
            const ux = (l.x1 - l.x0) / long, uz = (l.z1 - l.z0) / long, q1 = Math.min(long, v * f.pt);
            // (Its sword tried all along the way it went this step.)
            for (let q = Math.max(0, q1 - v * dt); q <= q1 + 1e-6 && !l.struck; q += 0.3) {
              if (hullFrom(her.kind, her.x, her.z, her.heading, l.x0 + ux * q, l.z0 + uz * q) >= SWORD.width + 0.45) continue;
              l.struck = true;
              [f.x, f.z] = [l.x0 + ux * q, l.z0 + uz * q];
              nibble(ctx, craft, SWORD.bite);
              tell('bite', f);
            }
            if (!l.struck) [f.x, f.z] = [l.x0 + ux * q1, l.z0 + uz * q1];
            f.v = v;
            if (l.struck || q1 >= long) {
              if (!l.struck) tell('miss', f);
              // (Struck, it turns off her side.)
              if (l.struck) f.yaw = wrap(f.yaw + k.dir * 2.2);
              f.darts++;
              f.lane = null;
              f.v = l.struck ? 2 : v * 0.6;
              k.wait = between(SWORD.between, k.strong);
              go(f, 'past');
            }
            break;
          }
          case 'past': {
            const a = Math.atan2(f.x - her.x, f.z - her.z) + k.dir * 0.5;
            swim(f, her.x + Math.sin(a) * (SWORD.ring + 3), her.z + Math.cos(a) * (SWORD.ring + 3), SWORD.chase, dt);
            if (f.pt >= SWORD.away) {
              go(f, 'ring');
              f.next = 0.3 + 1.5 * rand(seed, 'swordfish', k.n, f.i, f.darts);
            }
            break;
          }
        }
      }
      reclaim();
      if (told.length && told[0]!.at < s.played - SWORD.kept) told = told.filter((t) => t.at >= s.played - SWORD.kept);
      // Over once the last has sunk, or swum away.
      if (k.leaving && k.lt >= SWORD.leaves && k.fish.every((f) => f.phase !== 'dead')) {
        now = null;
        return false;
      }
      return true;
    };

    joinDeck(ctx, {
      name: 'swordfish',
      fight: true,
      tall: 1,
      wide: 3,
      may(at, her, prepared) {
        if (her.kind === 'dinghy' || gunsAboard(ctx, helmCraft(ctx, her)) < 1) return false;
        if (!wildWater(ctx, at.x, at.z, her, SWORD.least) || harbour(ctx, her.x, her.z, her) || !wet(ctx, her.x, her.z, 9)) return false;
        return prepared === true || !fightNear(ctx, her);
      },
      begin(at, her) {
        bag.met++;
        const strong = grow(ctx, her), r = (k: string | number): number => rand(seed, 'swordfish', bag.met, k);
        const n = SWORD.n[0] + Math.min(SWORD.n[1] - SWORD.n[0], Math.floor(strong * (SWORD.n[1] - SWORD.n[0]) + r('n') * 1.2));
        const [fx, fz] = directionOf(her.heading);
        // From the side the deck's spot lies on, across her bow.
        const side = (at.x - her.x) * -fz + (at.z - her.z) * fx >= 0 ? 1 : -1, dir: 1 | -1 = side > 0 ? -1 : 1;
        const fish: Sword[] = [];
        for (let i = 0; i < n; i++) {
          // (Sea 52: where the deck laid them, out of her sight, one behind another.)
          const over = side * i * 1.7, on = (i % 2) * 1.6 + r(i);
          let x = at.x + fx * on - fz * over, z = at.z + fz * on + fx * over;
          if (!wet(ctx, x, z, 1)) [x, z] = [at.x + Math.sin((i / n) * TAU) * 1.5, at.z + Math.cos((i / n) * TAU) * 1.5];
          fish.push({ i, x, z, yaw: Math.atan2(her.x - x, her.z - z), v: SWORD.chase, phase: 'come', pt: 0, leap: -1, next: 0.35 + i * 0.28, darts: 0, lane: null });
        }
        hidden.clear();
        now = { n: bag.met, t: 0, fish, home: { x: her.x, z: her.z }, dir, strong, wait: SWORD.come + SWORD.first, leaving: false, lt: 0 };
        hail.begin();
        reclaim();
      },
      step,
      cut() {
        now = null;
        reclaim();
      },
      off() {
        if (!now || now.leaving) return;
        [now.leaving, now.lt] = [true, 0];
        for (const f of now.fish) f.lane = null;
      },
      always: (dt, her) => way.step(dt, her),
    });

    return {
      api: {
        get now() {
          return now;
        },
        get told() {
          return told;
        },
        get met() {
          return bag.met;
        },
        get shot() {
          return bag.shot;
        },
        seen(i, on) {
          if (on) hidden.delete(i);
          else hidden.add(i);
        },
      },
    };
  },
});
