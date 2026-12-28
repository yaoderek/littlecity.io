// A field of great jellyfish (Sea 36): the sea's lanterns, drifting and glowing, up at dusk and by night. Pure.
//
// They do nothing: they drift. Sailed into, each one touched slows her and stings (a third of a hit), so the answer is to go
// round, or to shoot a way through: one ball each, and a popped one pops the ones close by, one after another. A little gold
// each. Left astern, they are let be: the field sinks away.

import { at, PAY, stageOf } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { goneOf, type FoeClaim } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { hullFrom } from '../../../fighting/serpent/dodge';
import { joinDeck } from '../deck/deck.rules';
import { Teller, type Told } from '../kit/acts';
import { bagOf, BEAST, clamp01, coin, fightNear, grow, gunsAboard, Hail, harbour, helmCraft, nibble, TAU, toward, wet, whole, wildWater } from '../kit/beast';

export const JELLY = {
  /** In a field (by `grow`); across its half width, columns; no two nearer than this. */
  n: [8, 13] as readonly [number, number],
  wide: 6.5,
  /** They drift in knots: this share of them comes up beside another, this near. */
  knot: 0.62,
  beside: [1.75, 2.5] as readonly [number, number],
  apart: 1.7,
  drift: 0.2,
  /** Seconds coming up, popping, sinking away. */
  up: 2.6,
  pops: 1.1,
  sinks: 2.8,
  /** Her side this near one is touched: her pace this share of itself, a sting this part of a hit, and this long before the same one stings again. */
  near: 0.85,
  slow: 0.45,
  sting: 0.34,
  again: 3,
  /** One popped pops those within this, so many seconds after. */
  chain: 2.8,
  after: 0.28,
  r: 0.75,
  /** Let be this far astern, this far off, or after so long. */
  astern: 24,
  lost: 46,
  most: 150,
} as const;

export interface Jelly {
  i: number;
  x: number;
  z: number;
  /** Its size and its beat's place. */
  size: number;
  beat: number;
  /** Seconds till it pops (a chain), or null; since it popped, or null. */
  soon: number | null;
  dead: number | null;
  rest: number;
}
export interface Field {
  n: number;
  t: number;
  all: Jelly[];
  strong: number;
  /** Seconds sinking away, or null. */
  going: number | null;
}
export type JellyTold = Told<'up' | 'pop' | 'sting' | 'hurt'>;
export interface Jellies {
  readonly now: Readonly<Field> | null;
  readonly told: readonly JellyTold[];
  /** Her pace times this. */
  readonly pace: number;
  readonly popped: number;
  /** The drawing says whether it is evening or night (unsaid: it is). */
  evening(on: boolean): void;
}

export default defineRules<{ met: number; popped: number }, Jellies>({
  name: 'jellies',
  read: (v) => ({ met: whole(bagOf(v).met), popped: whole(bagOf(v).popped) }),
  install({ ctx, bag, seed }) {
    const teller = new Teller<JellyTold['what']>(ctx);
    const hail = new Hail();
    let lost: number = JELLY.lost, mid = { x: 0, z: 0 };
    let now: Field | null = null, claims: FoeClaim[] = [], drag = 0, dark = true;
    const reclaim = (): void => {
      claims = now && now.going === null ? now.all.filter((j) => j.dead === null).map((j) => ({ id: `jellies-${now!.n}-${j.i}`, x: j.x, z: j.z, r: JELLY.r, hits: 1, taken: 0, afloat: true, passes: true })) : [];
    };
    const pop = (k: Field, j: Jelly): void => {
      if (j.dead !== null) return;
      j.dead = 0;
      j.soon = null;
      bag.popped++;
      teller.tell('pop', j.x, j.z, { i: j.i, gold: coin(ctx, j.x, j.z, at(PAY.beasts.jelly, stageOf(ctx.s, j.x, j.z))) });
      for (const o of k.all) if (o.dead === null && o.soon === null && Math.hypot(o.x - j.x, o.z - j.z) < JELLY.chain) o.soon = JELLY.after;
    };
    ctx.claimFoes('jellies', () => claims, (id) => {
      const j = now?.all.find((q) => `jellies-${now!.n}-${q.i}` === id);
      if (!now || !j) return;
      pop(now, j);
      reclaim();
      ctx.emit('changed', null);
    });
    joinDeck(ctx, {
      name: 'jellies',
      fight: true,
      still: true,
      tall: 1,
      wide: JELLY.wide,
      may(at, her, prepared) {
        if (her.kind === 'dinghy' || gunsAboard(ctx, helmCraft(ctx, her)) < 1 || !wildWater(ctx, at.x, at.z, her, BEAST.near) || !wet(ctx, at.x, at.z, 5)) return false;
        return prepared === true || (dark && !fightNear(ctx, her));
      },
      begin(at, her) {
        bag.met++;
        const strong = grow(ctx, her), r = (...k: (string | number)[]): number => rand(seed, 'jellies', bag.met, ...k), all: Jelly[] = [];
        const want = Math.round(JELLY.n[0] + (JELLY.n[1] - JELLY.n[0]) * clamp01(strong + r('n') * 0.4));
        for (let q = 0; q < want * 8 && all.length < want; q++) {
          const a = r(q, 'a') * TAU, by = all.length && r(q, 'k') < JELLY.knot ? all[Math.floor(r(q, 'by') * all.length)]! : null;
          const d = by ? JELLY.beside[0] + r(q, 'd') * (JELLY.beside[1] - JELLY.beside[0]) : Math.sqrt(r(q, 'd')) * JELLY.wide;
          const x = by ? by.x + Math.sin(a) * d : at.x + Math.sin(a) * d * 1.25, z = (by ?? at).z + Math.cos(a) * d;
          if (!wet(ctx, x, z, 1) || all.some((o) => Math.hypot(o.x - x, o.z - z) < JELLY.apart)) continue;
          all.push({ i: all.length, x, z, size: 0.8 + r(q, 's') * 0.5, beat: r(q, 'b') * TAU, soon: null, dead: null, rest: 0 });
        }
        now = { n: bag.met, t: 0, all, strong, going: null };
        lost = Math.max(JELLY.lost, Math.hypot(at.x - her.x, at.z - her.z) + 15);
        mid = { x: at.x, z: at.z };
        hail.begin();
        reclaim();
      },
      step(dt, her) {
        const k = now;
        if (!k) return false;
        k.t += dt;
        const craft = helmCraft(ctx, her), [fx, fz] = directionOf(her.heading), w = Math.hypot(her.wind.x, her.wind.z) || 1;
        if (hail.now(ctx, dt, her, mid.x, mid.z, 1)) teller.tell('up', mid.x, mid.z, { first: bag.met === 1 });
        let near = Infinity, touched = false, ahead = false;
        for (const j of k.all) {
          if (j.dead !== null) {
            j.dead += dt;
            continue;
          }
          const nx = j.x + (her.wind.x / w) * JELLY.drift * dt, nz = j.z + (her.wind.z / w) * JELLY.drift * dt;
          if (wet(ctx, nx, nz, 1)) [j.x, j.z] = [nx, nz];
          j.rest -= dt;
          if (j.soon !== null && (j.soon -= dt) <= 0) {
            pop(k, j);
            continue;
          }
          const d = Math.hypot(j.x - her.x, j.z - her.z);
          near = Math.min(near, d);
          ahead ||= (j.x - her.x) * fx + (j.z - her.z) * fz > -JELLY.astern;
          if (k.going !== null || k.t < JELLY.up || d > 8 || hullFrom(her.kind, her.x, her.z, her.heading, j.x, j.z) > JELLY.near) continue;
          touched = true;
          if (j.rest > 0 || goneOf(ctx, craft)) continue;
          j.rest = JELLY.again;
          teller.tell(nibble(ctx, craft, JELLY.sting) ? 'hurt' : 'sting', j.x, j.z, { i: j.i });
        }
        drag = toward(drag, touched ? 1 : 0, touched ? 6 : 1.6, dt);
        const left = k.all.some((j) => j.dead === null);
        if (k.going === null && (!left || !ahead || near > lost || k.t > JELLY.most || harbour(ctx, her.x, her.z, her))) k.going = left ? 0 : JELLY.sinks - JELLY.pops;
        if (k.going !== null) k.going += dt;
        reclaim();
        if (k.going !== null && k.going >= JELLY.sinks) {
          now = null;
          return false;
        }
        return true;
      },
      cut() {
        now = null;
        reclaim();
      },
      off() {
        if (now) now.going ??= 0;
      },
      always(dt) {
        if (!now) drag = toward(drag, 0, 1.6, dt);
        teller.trim();
      },
    });
    return {
      api: {
        get now() {
          return now;
        },
        get told() {
          return teller.list;
        },
        get pace() {
          return 1 - (1 - JELLY.slow) * drag;
        },
        get popped() {
          return bag.popped;
        },
        evening(on) {
          dark = on;
        },
      },
    };
  },
});
