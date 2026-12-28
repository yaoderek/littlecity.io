// Her own harpoon (Fighting 27): taken from the first Harpooners she beats, thrown from her bow at the helm, on every ship
// she sails. Pure. Owner: Fighting. Drawn by ./her-harpoon.show.ts.
//
// The order: "the first time gives their harpoon as an item for her own ship: lance an enemy and haul it in. Make that fun;
// it is the best reward in this order."
//
//   throw    toward where she points (F, or the phone's button): it runs HERS.runs columns and stops in the first hull
//   haul     a ship it bites is drawn to her by its rope, whatever it does; she may sail on and drag it after her
//   crash    hauled against another enemy, both are stove in; against the land, it runs aground on it
//   aboard   alongside, her crew are over its rail: a great blow, and gold
// What no rope can draw (a kraken's arm, a fort, a wonder) takes the harpoon's own hits. A shot of it lasts HERS.load
// seconds to make ready again. The ship hauled is kept off land and every hull as any other (../../sea/met/deck `hulls`).
//
// Whether it is hers is the Harpooners' bag (./harpooners.rules.ts `harpoon`); nothing else is saved.

import { PAY } from '@/empire/lights/sea/pay';
import { enemy, foeById, foesOf, goneOf, atHelmOf, moveFoe, slowFoe, strikeFoe, type Foe } from '@/empire/lights/fighting/foes';
import { hullsOf } from '@/empire/lights/fighting/hulls';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf, headingOf, hullGap, HULL_GAP, overlapOf, turnFrom, type HullBox } from '@/empire/voyage/sailing';
import { craftSea, hullMay, solidOfSea } from '@/empire/voyage/solid';
import { boatOf } from '@/empire/lights/sea/boats';
import { FALL_Y } from '../blast/arc';
import { inSolid } from '../blast/solid';
import { boxOfFoe, boxOfShip } from '../duel/duel.rules';
import { isHarpooner, harpoonersOf } from './harpooners.rules';
import { Told } from '../wonder-fights/fights';
import { joinDeck, type Her } from '../../sea/met/deck/deck.rules';
import { coin, wet } from '../../sea/met/kit/beast';

export const HERS = {
  runs: 16,
  flies: 24,
  /** Pointed this near a ship in its reach (degrees off it), it is thrown at that ship. */
  leans: 16,
  /** The water beside its line in which it still bites (columns). */
  wide: 0.45,
  load: 12,
  /** After a throw that bit nothing. */
  again: 5,
  haul: 2.4,
  longest: 24,
  /** The pace the ship it holds has left. */
  leaves: 0.25,
  /** Edge to edge: from here it is worked round to her side, for so many seconds at most before her crew go over anyhow. */
  beside: 4.5,
  round: 3,
  /** Edge to edge: they are aboard. */
  board: 0.9,
  /** Seconds her men fight on its deck before it is hers to rob (27b: seen, ./boarders.draw.ts). */
  fight: 3,
  /** What boarding does: a share of its hits, (Fighting 47) of a great ship never over `most` times the root of them, at least so many; and the gold brought back. */
  blow: 0.35,
  most: 4.2,
  least: 4,
  crash: 3,
  aground: 2,
  /** On what no rope can draw. */
  hits: 2,
  stuck: 3,
} as const;

export interface HersTold {
  what: 'throw' | 'bite' | 'miss' | 'stuck' | 'crash' | 'aground' | 'over' | 'aboard' | 'parted' | 'loaded';
  at: number;
  x: number;
  z: number;
  foe?: string;
  n?: number;
}
export interface HerHarpoon {
  readonly has: boolean;
  /** Seconds until it is ready (0: it is). */
  readonly loading: number;
  readonly can: boolean;
  /** It is ready, and an enemy lies within its throw. */
  readonly near: boolean;
  /** Thrown toward a point; false: not hers, not ready, or nobody at the helm. */
  throwAt(p: { x: number; z: number }): boolean;
  /** Thrown at the nearest enemy she can reach (a phone's button with nothing pointed at). */
  throwNear(): boolean;
  readonly bolt: Readonly<{ x: number; z: number; ux: number; uz: number; run: number }> | null;
  readonly rope: Readonly<{ foe: string; len: number; strain: number; /** Seconds her men have been aboard it (0: not yet). */ aboard: number }> | null;
  readonly told: readonly HersTold[];
}

/** The part a foe's rope is made fast to: a pirate's winch and ropes are its hull's. */
const whole = (id: string): string => (isHarpooner(id) ? id.replace(/-(winch|rope\d+)$/, '') : id);

export default defineRules<Record<string, never>, HerHarpoon>({
  name: 'her-harpoon',
  read: () => ({}),
  install({ ctx }) {
    const s = ctx.s;
    const told = new Told<HersTold>();
    const tell = (what: HersTold['what'], at: { x: number; z: number }, more: Partial<HersTold> = {}): void => {
      told.add({ what, at: s.played, x: at.x, z: at.z, ...more });
      told.forget(s.played);
    };
    let her: Readonly<Her> | null = null;
    let loading = 0;
    let bolt: { x: number; z: number; ux: number; uz: number; run: number } | null = null;
    let rope: { foe: string; len: number; strain: number; stuck: number; near: number; aboard: number } | null = null;
    /** (Sea 43) The harpoon longboat's own, whoever has won theirs, and loaded quicker. */
    const own = (): number | null => (her?.helm ? (boatOf(her.kind)?.harpoon ?? null) : null);
    const has = (): boolean => own() !== null || harpoonersOf(ctx)?.harpoon === true;
    const box = (h: Readonly<Her>): HullBox => boxOfShip({ x: h.x, z: h.z, heading: h.heading, craft: { kind: h.kind } });
    const can = (): boolean => has() && !!her?.helm && her.kind !== 'dinghy' && loading <= 0 && !bolt && !rope && !goneOf(ctx, atHelmOf(ctx)?.craft ?? { kind: her.kind, ship: null });
    const bow = (h: Readonly<Her>): { x: number; z: number } => {
      const [fx, fz] = directionOf(h.heading), r = box(h).long * 0.38;
      return { x: h.x + fx * r, z: h.z + fz * r };
    };
    const throwAt = (p: { x: number; z: number }): boolean => {
      if (!can() || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return false;
      const a = bow(her!);
      if (Math.hypot(p.x - a.x, p.z - a.z) < 0.2) return false;
      const to = headingOf(p.x - a.x, p.z - a.z);
      let at = p, off: number = HERS.leans;
      for (const q of targets()) {
        if (!q.afloat || Math.hypot(q.x - a.x, q.z - a.z) > HERS.runs) continue;
        const o = Math.abs(turnFrom(to, headingOf(q.x - a.x, q.z - a.z)));
        if (o < off) [at, off] = [q, o];
      }
      const d = Math.hypot(at.x - a.x, at.z - a.z) || 1e-6;
      bolt = { ...a, ux: (at.x - a.x) / d, uz: (at.z - a.z) / d, run: 0 };
      tell('throw', a);
      return true;
    };
    const targets = (): Foe[] => foesOf(ctx).filter((f) => enemy(f) && f.taken < f.hits && !(isHarpooner(f.id) && f.passes));
    const inBox = (b: HullBox, x: number, z: number, pad: number): boolean => {
      const [fx, fz] = directionOf(b.heading), dx = x - b.x, dz = z - b.z;
      return Math.abs(dx * fx + dz * fz) <= b.long / 2 + pad && Math.abs(dx * -fz + dz * fx) <= b.beam / 2 + pad;
    };
    const strikes = (id: string, n: number): void => {
      for (let i = 0; i < n; i++) if (!strikeFoe(ctx, id)) break;
    };
    const free = (load: number): void => {
      rope = null;
      bolt = null;
      loading = load * (own() ?? 1);
    };
    const fly = (dt: number): void => {
      const b = bolt!;
      const list = targets();
      for (let go = HERS.flies * dt; go > 1e-6 && bolt; go -= 0.25) {
        const d = Math.min(0.25, go);
        b.run += d;
        b.x += b.ux * d;
        b.z += b.uz * d;
        const f = list.find((q) => inBox(boxOfFoe(q), b.x, b.z, HERS.wide));
        if (f) {
          const id = whole(f.id);
          strikes(id, 1);
          const still = foeById(ctx, id, true);
          tell('bite', b, { foe: id });
          if (!still) return free(HERS.load);
          // (Drawn a hair, to know whether any rope can.)
          if (still.afloat && !still.passes && moveFoe(ctx, id, still.x, still.z, still.heading ?? 0)) {
            rope = { foe: id, len: Math.hypot(still.x - her!.x, still.z - her!.z), strain: 1, stuck: 0, near: 0, aboard: 0 };
            bolt = null;
            return;
          }
          strikes(id, HERS.hits - 1);
          return free(HERS.load);
        }
        if (!wet(ctx, b.x, b.z, 0) || inSolid(b.x, FALL_Y, b.z)) {
          tell('stuck', b);
          return free(HERS.again);
        }
        if (b.run >= HERS.runs) {
          tell('miss', b);
          return free(HERS.again);
        }
      }
    };
    const haul = (dt: number, h: Readonly<Her>): void => {
      const r = rope!, f = foeById(ctx, r.foe, true);
      if (!f) return free(HERS.load);
      const dx = h.x - f.x, dz = h.z - f.z, D = Math.hypot(dx, dz) || 1e-6;
      if (D > HERS.longest) {
        tell('parted', f, { foe: f.id });
        return free(HERS.load);
      }
      slowFoe(ctx, f.id, HERS.leaves, s.played + 0.4);
      r.len = Math.max(D - 0.5, Math.min(r.len, D + 0.2) - HERS.haul * dt);
      r.strain = Math.min(1, 0.4 + (D - r.len));
      const now = boxOfFoe(f), mine = box(h);
      const gap = hullGap(now, mine), [fx, fz] = directionOf(h.heading);
      const along = -(dx * fx + dz * fz), across = -(dx * -fz + dz * fx), near = gap < HERS.beside;
      r.near = near ? r.near + dt : 0;
      if (r.aboard > 0 || (gap <= HERS.board && (Math.abs(across) > Math.abs(along) * 1.2 || r.near > HERS.round))) {
        // Alongside: her crew go over to it, and it lies held while they fight.
        if (r.aboard === 0) tell('over', f, { foe: f.id });
        r.aboard = near ? r.aboard + dt : 0;
        slowFoe(ctx, f.id, 0.1, s.played + 0.4);
      }
      if (r.aboard >= HERS.fight) {
        const n = Math.max(HERS.least, Math.ceil(Math.min(f.hits * HERS.blow, HERS.most * Math.sqrt(f.hits))));
        const g = coin(ctx, f.x, f.z, PAY.harpooned + n);
        tell('aboard', f, { foe: f.id, n: g });
        slowFoe(ctx, f.id, 0.1, s.played + 5);
        strikes(f.id, n);
        ctx.emit('changed', null);
        return free(HERS.load);
      }
      const v = Math.min(6, Math.max(0, D - r.len) * 14) * dt;
      // Its bow comes to her by the rope; near, it swings to lie along her and is worked round to the side it is on.
      const t0 = turnFrom(f.heading ?? 0, near ? h.heading : headingOf(dx, dz)), t = near && Math.abs(t0) > 90 ? turnFrom(f.heading ?? 0, h.heading + 180) : t0;
      const heading = ((((f.heading ?? 0) + Math.sign(t) * Math.min(Math.abs(t), 40 * dt)) % 360) + 360) % 360;
      const wide = (b: HullBox): HullBox => ({ ...b, long: b.long + 2 * HULL_GAP, beam: b.beam + 2 * HULL_GAP });
      const sea = craftSea(ctx.isWater, ctx.world), land = sea ? solidOfSea(sea) : null;
      const rest = hullsOf(ctx).filter((q) => q.what !== `foe:${f.id}` && Math.hypot(q.x - f.x, q.z - f.z) < 16);
      const may = (b: HullBox): boolean => (!land || hullMay(land, b, now)) && rest.every((q) => overlapOf(wide(b), q) <= overlapOf(wide(now), q) + 1e-9);
      let next = { ...now, x: f.x + (dx / D) * v, z: f.z + (dz / D) * v };
      if (near) {
        const side = (across >= 0 ? 1 : -1) * (mine.beam / 2 + now.beam / 2 + HERS.board * 0.6);
        const ex = h.x - fz * side - f.x, ez = h.z + fx * side - f.z, e = Math.hypot(ex, ez) || 1e-6, w = Math.min(e, HERS.haul * 1.3 * dt);
        // (Round her bow or her stern: along her first, where straight across lies through her hull.)
        const ways: [number, number][] = [[(ex / e) * w, (ez / e) * w], [-fz * Math.sign(side) * w, fx * Math.sign(side) * w]];
        const go = ways.map(([x, z]) => ({ ...now, x: f.x + x, z: f.z + z })).find((b) => may(b));
        if (go) next = go;
      }
      if ((v > 0 || near) && may(next)) {
        const turned = { ...next, heading };
        moveFoe(ctx, f.id, next.x, next.z, may(turned) ? heading : now.heading);
        r.stuck = 0;
        return;
      }
      if (v <= 0) return;
      // Something lies in its way: another enemy, and both are stove in; the shore, and it runs aground.
      const other = foesOf(ctx).find((q) => q.id !== f.id && q.afloat && !q.passes && enemy(q) && overlapOf(wide(next), wide(boxOfFoe(q))) > 0);
      if (other) {
        tell('crash', { x: (f.x + other.x) / 2, z: (f.z + other.z) / 2 }, { foe: f.id });
        strikes(other.id, HERS.crash);
        strikes(f.id, HERS.crash);
        return free(HERS.load);
      }
      if (land && !hullMay(land, next, now)) {
        tell('aground', f, { foe: f.id });
        strikes(f.id, HERS.aground);
        return free(HERS.load);
      }
      r.stuck += dt;
      if (r.stuck > HERS.stuck) {
        tell('parted', f, { foe: f.id });
        free(HERS.load);
      }
    };

    joinDeck(ctx, {
      name: 'her-harpoon',
      own: true,
      may: () => false,
      begin: () => undefined,
      step: () => false,
      cut: () => undefined,
      always(dt, h) {
        her = h;
        if (!has()) return;
        if (!h.helm) {
          if (bolt || rope) free(HERS.again);
          return;
        }
        if (loading > 0) {
          loading = Math.max(0, loading - dt);
          if (loading === 0) tell('loaded', h);
        }
        if (bolt) fly(dt);
        else if (rope) haul(dt, h);
      },
    });
    /** The nearest enemy afloat within its throw, or null (or it is not ready). */
    const nearest = (): Foe | null => {
      if (!can()) return null;
      const a = bow(her!);
      let best: Foe | null = null, bd: number = HERS.runs;
      for (const q of targets()) {
        const d = q.afloat ? Math.hypot(q.x - a.x, q.z - a.z) : Infinity;
        if (d < bd) [best, bd] = [q, d];
      }
      return best;
    };
    const api: HerHarpoon = {
      get has() {
        return has();
      },
      get loading() {
        return loading;
      },
      get can() {
        return can();
      },
      get near() {
        return !!nearest();
      },
      throwAt,
      throwNear() {
        const f = nearest();
        return f ? throwAt(f) : false;
      },
      get bolt() {
        return bolt;
      },
      get rope() {
        return rope;
      },
      get told() {
        return told.list;
      },
    };
    return { api };
  },
});
