// The races' record (Sea 43): the course laid by her first Boatyard with water for one, how often she has beaten the Heron and her
// best time. The race itself is a moment's (./run.ts, sailed by ./race.ts) and never saved. Pure. Owner: Sea.

import { defineRules } from '@/empire/lights/shared/content';
import { key as cellKey } from '@/core/grid';
import type { P2 } from './course';
import { RACE } from './run';

interface Bag {
  /** The yard it was laid for, and its buoys, the start first. */
  yard: string | null;
  course: P2[];
  won: number;
  best: number | null;
}
export interface Races {
  readonly course: readonly P2[] | null;
  /** The yard its course is laid for. */
  readonly yard: string | null;
  readonly won: number;
  readonly best: number | null;
  /** The rival's share of a sloop's pace now, and what beating it pays. */
  readonly pace: number;
  readonly prize: number;
  /** Lays (or, null, takes up) the course. */
  lay(yard: string | null, course: readonly P2[] | null): void;
  /** She won in `t` seconds: her gold. */
  win(t: number, at: P2): { gold: number; best: boolean };
}
const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export default defineRules<Bag, Races>({
  name: 'race',
  read(raw) {
    const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const course = Array.isArray(o.course) && o.course.length >= 4 && o.course.every((p) => p && fin((p as P2).x) && fin((p as P2).z)) ? (o.course as P2[]).map((p) => ({ x: p.x, z: p.z })) : [];
    return { yard: course.length && typeof o.yard === 'string' ? o.yard : null, course, won: fin(o.won) && o.won > 0 ? Math.floor(o.won) : 0, best: fin(o.best) && o.best > 0 ? o.best : null };
  },
  install({ ctx, bag }) {
    const tier = (): number => Math.min(bag.won, RACE.pace.length - 1);
    return {
      api: {
        get course() { return bag.course.length ? bag.course : null; },
        get yard() { return bag.yard; },
        get won() { return bag.won; },
        get best() { return bag.best; },
        get pace() { return RACE.pace[tier()]!; },
        get prize() { return RACE.prize[bag.won] ?? RACE.again; },
        lay(yard, course) {
          bag.yard = course ? yard : null;
          bag.course = (course ?? []).map((p) => ({ x: p.x, z: p.z }));
          // (Another course: another time to beat.)
          bag.best = null;
          ctx.emit('changed', null);
        },
        win(t, at) {
          const gold = RACE.prize[bag.won] ?? RACE.again, best = bag.best !== null && t < bag.best;
          bag.won++;
          bag.best = Math.min(bag.best ?? Infinity, Math.round(t * 10) / 10);
          ctx.payGold(gold, cellKey(Math.max(0, Math.floor(at.x)), 0, Math.max(0, Math.floor(at.z))), 'job');
          return { gold, best };
        },
      },
    };
  },
});
