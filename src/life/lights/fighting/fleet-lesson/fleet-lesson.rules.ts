// She learns to lead a fleet by one small fight (Home 34). Derek, 2026-12-24: "a tutorial for the fleet. How do you add
// something to your fleet? How do you target? How do you select between different ships? What happens when your main ship
// sinks?" Pure: what is said and pointed at is src/ui/lights/fleet-lesson.ts, what is drawn ./fleet-lesson.show.ts.
//
//   join     the first ship she builds is in the water: added to her fleet, she casts off and lies by the first boat
//   wanted   "Learn to lead your fleet" waits in the Missions, with two armed ships afloat. It begins when she clicks it
//   the fight  at a helm: off the harbour a longship robs a fishing boat. It fires on nobody till she has sent her fleet
//            at it (T) and changed ships (R), or SEA.patient seconds; then it goes for the ship she steers
//   out      that ship is not sunk: at her last hit she is out of the fight, the helm passes on, and she sails home and
//            is mended. No real ship is lost to a lesson, by its longship or by anything else that comes by
//   won      the longship breaks up (its wreck pays as any longship's); done, once in a game. Sunk early is won too
//
// Leaving the helm or sailing off ends nothing: the longship fires no more, and the mission can be clicked again.
// Its bag (`state.content['fleet-lesson']`): how far she is, the ship to join, one on her way home to be mended, and how
// often a ship was shot from under her (../command says the plain line the first times).

import { atHelmOf, craftKey, foeById, foesOf, type FoeCraft } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import { craftSea } from '@/empire/voyage/solid';
import { bowOut, hullLeft, mendShip } from '../duel/duel.rules';
import { fleetOf, FLEET_GUN, type FleetShip, type FleetShipView } from '../fleet/fleet.rules';
import { LESSON_BAND, longshipId, longshipsOf } from '../foes/longship/longship.rules';
import { inSight, mayGo } from '@/empire/lights/shared/births';

export const SEA = {
  /** Columns off her they lie, the best first. */
  off: [25, 22, 28, 19, 32, 37, 43],
  /** Water all round them, and between the two hulls. */
  room: 4,
  beside: 2.1,
  /** The longship's hits, and what is left of them once the helm has passed. */
  hits: 14,
  last: 3,
  /** Seconds after the helm has passed till one hit more is enough. */
  enough: 18,
  /** It goes for the ship she steers: this many hits put her out. */
  blows: 3,
  /** Seconds in range before it fires whether she changed ships or not; and after she did. */
  patient: 13,
  soon: 1.2,
  /** Farther than this from it she has sailed off; nearer than this at a helm she is back. */
  far: 60,
  back: 40,
  /** Seconds it lies there with nobody come; a ship on her way home at the most; the fishing boat waves, then sails. */
  waits: 240,
  limps: 90,
  waves: 9,
  sails: 60,
} as const;

/** Its id among the foes. */
export const LESSON_FOE = longshipId(LESSON_BAND, 0);

export type LessonState = 'new' | 'join' | 'wanted' | 'done';
export type LessonPhase = 'helm' | 'target' | 'fight' | 'won';

export interface LessonBag {
  /** `null`: not known yet (a save from before the lesson). */
  state: LessonState | null;
  ship: number | null;
  limp: string | null;
  passes: number;
}

export interface Robbed {
  x: number;
  z: number;
  heading: number;
  /** `held`: robbed; `free`: they wave; `away`: under sail. */
  is: 'held' | 'free' | 'away';
}

export interface FleetLesson {
  readonly state: LessonState;
  /** The ship to be added to her fleet (null: none waits). */
  readonly joining: number | null;
  /** She adds it: it casts off and comes to lie by the first boat. */
  join(): void;
  /** Let be: the mission casts it off when she clicks it. */
  joinLater(): void;
  /** The mission may be begun: two armed ships of hers afloat, and it was never done. */
  readonly ready: boolean;
  /** She clicked it: the ship whose helm she takes, the other coming to lie by. Null: not now. */
  start(): FleetShipView | null;
  readonly phase: LessonPhase | null;
  /** The ship to take the helm of, in `helm`. */
  readonly lead: FleetShip | null;
  /** The longship (null: none, or sunk). */
  readonly foe: { id: string; x: number; z: number } | null;
  readonly robbed: Robbed | null;
  /** The ship to change to, once the fight is on and until she has (null: not now). */
  readonly swapTo: FleetShipView | null;
  /** Her ship is out of the fight: the helm goes from it to the other, since when (seconds of play). */
  readonly out: { from: string; to: string; at: number } | null;
  /** The shell has her at the other's helm. */
  passed(): void;
  /** A ship on her way home, out of the fight: not hers to change to. */
  readonly limping: string | null;
  /** Something else is on (a raid, a storm, a boss), or she has left it: nobody fires, nothing is said. */
  rest(): void;
  /** "I know this": never again. */
  skip(): void;
  /** Nobody sees them now: they are gone. */
  clear(): void;
  /** A ship of hers was shot from under her and the helm passed on: the first times it is said in full. */
  passing(): boolean;
}

const STATES: readonly LessonState[] = ['new', 'join', 'wanted', 'done'];

export default defineRules<LessonBag, FleetLesson>({
  name: 'fleet-lesson',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Partial<LessonBag>;
    return {
      state: STATES.includes(o.state as LessonState) ? o.state! : null,
      ship: typeof o.ship === 'number' ? o.ship : null,
      limp: typeof o.limp === 'string' ? o.limp : null,
      passes: typeof o.passes === 'number' && o.passes > 0 ? Math.floor(o.passes) : 0,
    };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    if (bag.state === null) {
      // A save from before it: a fleet that has fought knows all this.
      const shots = (s.content.fleet as { shots?: unknown } | undefined)?.shots;
      bag.state = !s.ships.length ? 'new' : typeof shots === 'number' && shots > 0 ? 'done' : 'wanted';
    }
    let phase: LessonPhase | null = null;
    let lead: FleetShip | null = null;
    let robbed: Robbed | null = null;
    let out: { from: string; to: string; at: number } | null = null;
    /** Seconds of play: the phase began, the place is looked for again, the fight was in range, she changed ships, it was left. */
    let since = 0, tryAt = 0, touched: number | null = null, swapped: number | null = null, left = 0, limpAt: number | null = null, passedAt = Infinity, sent: string | null = null;
    /** Those it put out of the fight: mended once more as it is won (it may have found them at home). */
    const hurt = new Set<string>();
    let armed = false, had: string | null = null;
    const band = (): { x: number; z: number; heading: number; taken: number; sunk: boolean } | null => longshipsOf(ctx)?.bands[LESSON_BAND]?.ships[0] ?? null;
    const ships = (): FleetShipView[] => fleetOf(ctx)?.ships() ?? [];
    const craftOf = (v: Pick<FleetShipView, 'kind' | 'ship'>): FoeCraft => ({ kind: v.kind, ship: v.ship === 'first' ? null : v.ship });
    const helmKey = (): string | null => {
      const h = atHelmOf(ctx);
      return h ? craftKey(h.craft ?? { kind: 'first', ship: null }) : null;
    };
    const able = (v: FleetShipView): boolean => v.guns > 0 && v.key !== bag.limp;
    const change = (): void => ctx.emit('changed', null);
    const to = (p: LessonPhase | null): void => {
      phase = p;
      since = s.played;
      change();
    };

    const still = (): void => {
      armed = false;
      longshipsOf(ctx)?.way(LESSON_BAND, { hits: SEA.hits, armed: null, moves: 'drift' });
    };
    const rest = (): void => {
      if (phase === null || phase === 'won') return;
      if (out) {
        const v = ships().find((x) => x.key === out!.from);
        if (v) mendShip(ctx, craftOf(v), 99);
        out = null;
      }
      to(null);
      left = s.played;
      if (band()) still();
      change();
    };
    const done = (): void => {
      if (bag.state === 'done') return;
      bag.state = 'done';
      bag.ship = null;
      change();
    };

    /** Open water off her for the two of them, out of her picture (Fighting 48: none now, it is asked again), as near her bow as may be, with water all the way to them. */
    function place(her: { x: number; z: number; heading: number }): boolean {
      const sea = craftSea(ctx.isWater, ctx.world), rules = longshipsOf(ctx);
      if (!sea || !rules) return false;
      const wet = (x: number, z: number): boolean => sea(Math.floor(x), Math.floor(z));
      const open = (x: number, z: number, r: number): boolean => {
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (!wet(x + dx, z + dz)) return false;
        return true;
      };
      const others = [...foesOf(ctx).filter((f) => f.afloat), ...ships().filter((v) => Number.isFinite(v.x))];
      for (const clear of [true, false])
        for (const off of SEA.off)
          for (let a = 0; a <= 180; a += 15)
            for (const side of a === 0 || a === 180 ? [1] : [1, -1]) {
              const [ux, uz] = directionOf(her.heading + a * side), x = her.x + ux * off, z = her.z + uz * off;
              if (!open(x, z, SEA.room) || inSight(ctx, x, z, undefined, 3) || others.some((o) => Math.hypot(o.x - x, o.z - z) < 12)) continue;
              let ok = true;
              if (clear) for (let k = 2; k < off && ok; k++) ok = open(her.x + ux * k, her.z + uz * k, k < 6 ? 0 : 1);
              if (!ok) continue;
              // Both across her way, so she sees their sides; the longship on the near side.
              const heading = (((her.heading + a * side + 80) % 360) + 360) % 360;
              rules.lay(LESSON_BAND, [{ x: x - (ux * SEA.beside) / 2, z: z - (uz * SEA.beside) / 2, heading }], { x, z, r: 34 });
              still();
              robbed = { x: x + (ux * SEA.beside) / 2, z: z + (uz * SEA.beside) / 2, heading, is: 'held' };
              return true;
            }
      return false;
    }

    /** It goes for the ship she steers, who is out of it in SEA.blows hits; once the helm has passed it keeps its place and fires slowly. */
    function arm(key: string): void {
      const v = ships().find((x) => x.key === key), left = v ? hullLeft(ctx, craftOf(v)) : null;
      armed = true;
      had = key;
      const late = bag.limp !== null && phase === 'fight';
      const power = late || !left ? 1 : Math.max(1, Math.min(6, Math.ceil((left.of - left.hits) / SEA.blows)));
      longshipsOf(ctx)?.way(LESSON_BAND, { hits: SEA.hits, moves: late ? 'hold' : 'hunt', prefer: key, armed: late ? { reach: 10.6, lay: 1.5, wait: 6, reload: 9 } : { reach: 12, lay: 1, wait: 3, reload: 2.4, power, drilled: true } });
    }

    /** At the hit that would sink a ship of hers while the fight is on. */
    bowOut(ctx, (c) => {
      if (phase !== 'fight' && phase !== 'target') return false;
      const key = craftKey(c);
      if (key !== helmKey() || out || bag.limp) return true;
      const me = ships().find((v) => v.key === key);
      const next = ships()
        .filter((v) => v.key !== key && (v.lies === 'with' || v.lies === 'sea') && able(v))
        .sort((a, b) => Math.hypot(a.x - me!.x, a.z - me!.z) - Math.hypot(b.x - me!.x, b.z - me!.z))[0];
      if (next) out = { from: key, to: next.key, at: s.played };
      // (Nobody near to take over: it has done its worst, and hers has the last word.)
      else {
        still();
        longshipsOf(ctx)?.weaken(LESSON_BAND, 0, 1);
      }
      return true;
    });

    function fight(dt: number): void {
      const foe = band(), her = atHelmOf(ctx), f = fleetOf(ctx), t = s.played;
      if (robbed && robbed.is !== 'held') {
        if (robbed.is === 'free' && t - since > SEA.waves) robbed.is = 'away';
        if (robbed.is === 'away') {
          const [ux, uz] = directionOf(robbed.heading), sea = craftSea(ctx.isWater, ctx.world);
          if (sea?.(Math.floor(robbed.x + ux * 3), Math.floor(robbed.z + uz * 3))) Object.assign(robbed, { x: robbed.x + ux * 1.4 * dt, z: robbed.z + uz * 1.4 * dt });
          else robbed.heading = (robbed.heading + 40 * dt) % 360;
          if (t - since > SEA.sails && mayGo(ctx, robbed.x, robbed.z)) robbed = null;
        }
      }
      if (foe?.sunk) {
        if (phase !== 'won') {
          to('won');
          out = null;
          for (const v of ships()) if (hurt.has(v.key)) mendShip(ctx, craftOf(v), 99);
          hurt.clear();
          if (robbed) robbed.is = 'free';
          done();
        } else if (t - since > 6) longshipsOf(ctx)?.drop(LESSON_BAND);
        return;
      }
      if (phase === 'won') {
        if (!robbed) phase = null;
        return;
      }
      if (phase === null) {
        if (!foe) return;
        // She is at a helm by it again: it goes on where it was.
        if (bag.state === 'wanted' && her && t - left > 2 && Math.hypot(foe.x - her.x, foe.z - her.z) < SEA.back) to('helm');
        else if (t - left > SEA.waits) api.clear();
        return;
      }
      if (phase === 'helm') {
        if (!her || t < tryAt) return;
        tryAt = t + 1;
        if (!foe && !place(her)) return;
        [touched, swapped, passedAt] = [null, null, Infinity];
        to('target');
        return;
      }
      if (!foe) return rest();
      if (out) return;
      if (!her || Math.hypot(foe.x - her.x, foe.z - her.z) > SEA.far) return rest();
      const key = helmKey()!;
      // (She has seen it all: the next shot of anyone's wins it.)
      if (t - passedAt > SEA.enough) longshipsOf(ctx)?.weaken(LESSON_BAND, 0, 1);
      if (phase === 'target' && f?.focused === LESSON_FOE) {
        had = key;
        to('fight');
      }
      if (foe.taken > 0 || (phase === 'fight' && ships().some((v) => able(v) && v.key !== key && Math.hypot(v.x - foe.x, v.z - foe.z) <= FLEET_GUN.reach))) touched ??= t;
      if (phase === 'fight' && swapped === null && had !== null && had !== key) swapped = t;
      if (!armed && touched !== null && (t - touched > SEA.patient || (swapped !== null && t - swapped > SEA.soon))) arm(key);
      else if (armed && key !== had) arm(key);
    }

    /** One on her way home is sent on till she is there, then moored and mended: free, as the lesson says. */
    function limps(): boolean {
      if (!bag.limp) return false;
      const f = fleetOf(ctx), v = ships().find((x) => x.key === bag.limp);
      if (!f || !v) return (bag.limp = null), true;
      if (v.helm) return false;
      limpAt ??= s.played;
      const there = (): true => {
        mendShip(ctx, craftOf(v), 99);
        [bag.limp, limpAt, sent] = [null, null, null];
        // (The fight still on: whole again she comes back to it, so a poor shot is never left alone with the longship.)
        const her = phase === 'fight' ? ships().find((x) => x.helm) : undefined;
        if (her) f.sendTo(v.ship, her.ship);
        change();
        return true;
      };
      // (Sent once, from where she is: one whose helm was only just left has no place in the fleet's book yet, and reads as at home.)
      if (sent !== v.key) {
        sent = v.key;
        return f.sendTo(v.ship, 'home') ? true : there();
      }
      if (v.lies === 'home') return there();
      if (v.order?.kind === 'sail' && s.played - limpAt < SEA.limps) return false;
      if (v.order?.kind === 'sail') {
        f.tie(v.ship, v.order.x, v.order.z, v.heading, homeOf());
        return there();
      }
      if (f.docked(v.ship)) {
        f.tie(v.ship, v.x, v.z, v.heading, homeOf());
        return there();
      }
      // (No way home: she is mended where she lies.)
      return f.sendTo(v.ship, 'home') ? true : there();
    }
    const homeOf = (): { x: number; z: number } | undefined => (s.content.fleet as { home?: { x: number; z: number } | null } | undefined)?.home ?? undefined;

    const api: FleetLesson = {
      get state() {
        return bag.state!;
      },
      get joining() {
        return bag.state === 'join' ? bag.ship : null;
      },
      join() {
        if (bag.state !== 'join' || bag.ship === null) return;
        fleetOf(ctx)?.sendTo(bag.ship, 'first');
        api.joinLater();
      },
      joinLater() {
        if (bag.state !== 'join') return;
        [bag.state, bag.ship] = ['wanted', null];
        change();
      },
      get ready() {
        return bag.state === 'wanted' && phase === null && ships().filter(able).length >= 2;
      },
      start() {
        const f = fleetOf(ctx), mine = ships().filter(able);
        if (!f || !api.ready) return null;
        const now = mine.find((v) => v.helm) ?? mine[0]!, others = mine.filter((v) => v !== now);
        lead = now.ship;
        // (None out by her: one casts off and comes to lie by. The rest keep their piers.)
        if (!others.some((v) => (v.lies === 'with' || v.lies === 'sea') && Math.hypot(v.x - now.x, v.z - now.z) < 40)) f.sendTo(others[0]!.ship, now.ship);
        f.say();
        f.teach();
        to('helm');
        tryAt = 0;
        change();
        return now;
      },
      get phase() {
        return phase;
      },
      get lead() {
        return phase === 'helm' ? lead : null;
      },
      get foe() {
        const b = band();
        return b && !b.sunk ? { id: LESSON_FOE, x: b.x, z: b.z } : null;
      },
      get robbed() {
        return robbed;
      },
      get swapTo() {
        if (phase !== 'fight' || touched === null || swapped !== null || out || bag.limp) return null;
        const her = atHelmOf(ctx);
        return her ? (ships().find((v) => !v.helm && (v.lies === 'with' || v.lies === 'sea') && able(v) && Math.hypot(v.x - her.x, v.z - her.z) < 55) ?? null) : null;
      },
      get out() {
        return out;
      },
      passed() {
        if (!out) return;
        const { from, to: key } = out;
        out = null;
        bag.limp = from;
        hurt.add(from);
        passedAt = Math.min(passedAt, s.played);
        limpAt = null;
        longshipsOf(ctx)?.weaken(LESSON_BAND, 0, SEA.last);
        if (foeById(ctx, LESSON_FOE)) arm(key);
        change();
      },
      get limping() {
        return bag.limp;
      },
      rest,
      skip() {
        rest();
        done();
        phase = null;
      },
      clear() {
        if (phase !== null) return;
        if (band()) longshipsOf(ctx)?.drop(LESSON_BAND);
        robbed = null;
      },
      passing() {
        bag.passes++;
        change();
        return bag.passes <= 2;
      },
    };

    return {
      tick(dt) {
        let changed = false;
        if (bag.state === 'new' && s.boatRepaired) {
          const ship = s.ships.find((x) => x.state === 'idle');
          if (ship) {
            [bag.state, bag.ship] = ['join', ship.id];
            changed = true;
          }
        } else if (bag.state === 'join') {
          const v = ships().find((x) => x.ship === bag.ship);
          // (Out already, by her own hand; or gone.)
          if (!v || v.lies === 'helm' || v.lies === 'with' || v.lies === 'sea') api.joinLater();
        }
        if (limps()) changed = true;
        fight(dt);
        return changed;
      },
      api,
    };
  },
});
