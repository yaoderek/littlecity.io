// The races' record (Sea 44): of each race her best time, her best medal and how often she came home first; whether she has seen the
// racers' dock. The race itself is a moment's (./run.ts, sailed by ./race.ts) and never saved. Pure. Owner: Sea.
// (Sea 43's race off her Boatyard is gone: how often she beat the Heron there, and her best time, are kept as they were.)

import { defineRules } from '@/empire/lights/shared/content';
import { key as cellKey } from '@/core/grid';
import type { P2 } from './course';
import { BOARD, COURSES, courseOf, medalFor, MEDALS, type Medal } from './courses';
import { AGAIN, PRIZES } from './prizes';
import { mendShip, truceFor } from '../../fighting/duel/duel.rules';
import { paceOf, type FoeClaim, type FoeCraft } from '@/empire/lights/fighting/foes';

interface Kept {
  best: number | null;
  medal: Medal | null;
  /** Times home first. */
  won: number;
}
interface Bag {
  races: Record<string, Kept>;
  seen: boolean;
  /** Sea 43's: races won against the Heron off her Boatyard, and the best time of them. */
  won: number;
  best: number | null;
}
export interface RacePaid {
  gold: number;
  /** The medal this time takes, and whether it is better than any before. */
  medal: Medal | null;
  fresh: boolean;
  best: boolean;
}
/** The rivals as foes, for the length of a race. */
export interface RaceGuns {
  foes(): readonly FoeClaim[];
  struck(id: string): void;
}
export interface Races {
  /** The racers' dock was come upon. */
  readonly seen: boolean;
  see(): void;
  of(id: string): Readonly<Kept>;
  /** Gold medals she holds: a pennant each at her masthead. */
  readonly golds: number;
  /** What coming home first pays now. */
  prize(id: string): number;
  /** Home in `t` seconds, in this place: what it brings her. */
  home(id: string, t: number, place: number, at: P2): RacePaid;
  /** Mends hits a course did to her hull. */
  mend(craft: FoeCraft, n: number): void;
  /** A race is on (null: none): the rivals to fire at (none where guns are not allowed), and who is told of a hit. While it is on nobody else fires at her, and nothing sinks her: at her last hit she is left afloat. */
  arm(guns: RaceGuns | null): void;
  /** A rival's share of its pace, its sails torn by chain shot. */
  torn(id: string): number;
  /** The Heron beaten off her Boatyard, before the races had waters of their own. */
  readonly old: { readonly won: number; readonly best: number | null };
}
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const count = (v: unknown): number => (fin(v) && v > 0 ? Math.floor(v) : 0);
const time = (v: unknown): number | null => (fin(v) && v > 0 ? v : null);
const NOBODY: readonly FoeClaim[] = [];
const NONE: Readonly<Kept> = { best: null, medal: null, won: 0 };

export default defineRules<Bag, Races>({
  name: 'race',
  read(raw) {
    const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
    const o = obj(raw), races: Record<string, Kept> = {};
    // (A race of a later game is kept as it stands: only what can be read.)
    for (const [id, v] of Object.entries(obj(o.races))) {
      const k = obj(v);
      races[id] = { best: time(k.best), medal: MEDALS.find((m) => m === k.medal) ?? null, won: count(k.won) };
    }
    return { races, seen: o.seen === true, won: count(o.won), best: time(o.best) };
  },
  install({ ctx, bag }) {
    const prize = (id: string): number => ((bag.races[id]?.won ?? 0) > 0 ? AGAIN : (PRIZES[id as keyof typeof PRIZES]?.win ?? 0));
    let guns: RaceGuns | null = null;
    ctx.claimFoes('race', () => guns?.foes() ?? NOBODY, (id) => guns?.struck(id));
    truceFor(ctx, () => (guns ? 'race' : null));
    return {
      api: {
        get seen() { return bag.seen; },
        see() {
          if (bag.seen) return;
          bag.seen = true;
          ctx.emit('changed', null);
        },
        of: (id) => bag.races[id] ?? NONE,
        get golds() { return [...BOARD, ...COURSES].filter((c) => bag.races[c.id]?.medal === 'gold').length; },
        prize,
        home(id, t, place, at) {
          const c = courseOf(id)!, k = (bag.races[id] ??= { ...NONE }), medal = medalFor(c, t);
          const had = k.medal ? MEDALS.indexOf(k.medal) : -1, now = medal ? MEDALS.indexOf(medal) : -1;
          let gold = place === 1 ? prize(id) : 0;
          // (Each medal pays once: a gold at the first try pays the two under it too.)
          for (let i = had + 1; i <= now; i++) gold += PRIZES[c.id][MEDALS[i]!];
          const best = k.best === null || t < k.best;
          if (place === 1) k.won++;
          if (best) k.best = Math.round(t * 10) / 10;
          if (now > had) k.medal = medal;
          if (gold > 0) ctx.payGold(gold, cellKey(Math.max(0, Math.floor(at.x)), 0, Math.max(0, Math.floor(at.z))), 'job');
          else ctx.emit('changed', null);
          return { gold, medal, fresh: now > had, best };
        },
        mend: (craft, n) => void mendShip(ctx, craft, n),
        arm: (g) => void (guns = g),
        torn: (id) => paceOf(ctx, id),
        get old() { return { won: bag.won, best: bag.best }; },
      },
    };
  },
});
