// A ship newly come under a guarded place's guns (Fighting 45, Derek: scary but fair). Pure, never saved; asked by ./duel.rules.ts.
//
// The guns of one place (`Foe.place`) count as one battery. From the moment a ship of hers comes in their reach:
//
//   warned   for WARN.window seconds every shot at her falls short, between the gun and her, the first two well short and
//            each after them nearer. A strong ship (WARN.strong hits or more) that strikes the place has answered:
//            from there its guns are laid in earnest.
//   let go   turning away inside that time, she is safe till she is out of their reach: shots fall short in her wake. It is
//            over once her bow comes round to the place again, she strikes it, or she dawdles (WARN.dawdle seconds no farther off).
//   after    in earnest. At a small ship that has not struck the place they are laid wide far off (`tightAt`), tighter the
//            nearer she comes; at a strong one, and at any that fights it, as ever.
//
// She has come anew once no gun of the place has had her in reach for WARN.anew seconds.

import { headingOf, turnFrom } from '@/empire/voyage/sailing';

export const WARN = {
  /** Seconds from her coming in reach (the ten Derek is promised, and what a big ship takes to answer her helm). */
  window: 13,
  /** In its last seconds, a helm hard over counts as turned away. */
  answers: 3,
  /** Hits a ship takes, whole, to be a strong one: a frigate's, a galleon's. */
  strong: 10,
  /** Water between her hull and where the first shots fall, and the later ones (columns). */
  short: [5, 4, 3, 2.2] as readonly number[],
  /** Seconds a ball is in the air at her while she is warned, and at a small ship: its red circle is up nearly as long (../landing). */
  flight: 1.7,
  /** Her bow this many degrees off the place, or swung so many from where it pointed nearest to it, is turned away; within `back` of it, for `backFor` seconds, turned to it again. */
  away: 100,
  swung: 25,
  /** Or so many columns farther off than she has been: backing away. */
  astern: 0.6,
  back: 60,
  backFor: 1.5,
  dawdle: 15,
  anew: 60,
  /** The ring at a small ship: as tight as ever within `near` of the reach (a share), `wide` columns at its edge. */
  near: 0.35,
  wide: 4.2,
} as const;

interface Come {
  /** When she came, when a gun last had her in reach. */
  at: number;
  last: number;
  /** The nearest she has been. */
  near: number;
  /** The nearest her bow has pointed to it (degrees off). */
  bow: number;
  shots: number;
  answered: boolean;
  /** Turned away in time: how far off she had got when she last made way (she may come nearer yet as she turns), and when; her bow back on the place, and closing, since. */
  leaving: { from: number; at: number; was: number; back: number | null } | null;
}

type Ship = { key: string; x: number; z: number; heading: number };

export class Arrivals {
  private come = new Map<string, Come>();
  /** The nearest gun of each place that has each ship in reach this tick. */
  private near = new Map<string, { ship: Ship; gun: { x: number; z: number }; d: number; turning: boolean }>();

  /** A gun of `place` has her in reach this tick, `d` columns off; `turning`: her helm hard over. */
  see(place: string, ship: Ship, gun: { x: number; z: number }, d: number, turning: boolean): void {
    const k = `${place}|${ship.key}`, n = this.near.get(k);
    if (!n || d < n.d) this.near.set(k, { ship, gun, d, turning });
  }

  /** The tick's guns are all told: who has come, who turns away. */
  settle(t: number): void {
    for (const [k, { ship, gun, d, turning }] of this.near) {
      let c = this.come.get(k);
      if (!c || t - c.last > WARN.anew) this.come.set(k, (c = { at: t, last: t, near: d, bow: 180, shots: 0, answered: false, leaving: null }));
      c.last = t;
      c.near = Math.min(c.near, d);
      const off = Math.abs(turnFrom(ship.heading, headingOf(gun.x - ship.x, gun.z - ship.z))), since = t - c.at, l = c.leaving;
      c.bow = Math.min(c.bow, off);
      if (!l) {
        if (since <= WARN.window && (off > WARN.away || off > c.bow + WARN.swung || d > c.near + WARN.astern || (turning && since > WARN.window - WARN.answers))) c.leaving = { from: d, at: t, was: d, back: null };
        continue;
      }
      if (d > l.from + 1) [l.from, l.at] = [d, t];
      else l.from = Math.min(l.from, d);
      l.back = off < WARN.back && !turning && d < l.was - 1e-6 ? (l.back ?? t) : null;
      l.was = d;
      if (t - l.at > WARN.dawdle || (l.back !== null && t - l.back > WARN.backFor)) c.leaving = null;
    }
    this.near.clear();
  }

  /** She, or a ship with her, struck the place. */
  struck(place: string): void {
    for (const [k, c] of this.come) if (k.startsWith(`${place}|`)) [c.answered, c.leaving] = [true, null];
  }

  /** She has struck the place, and the warning is over: its guns are laid at her as ever, however small she is. */
  fights(place: string, key: string, t: number): boolean {
    const c = this.come.get(`${place}|${key}`);
    return !!c && c.answered && t - c.at > WARN.window;
  }

  /** A shot of `place` at her now: how far short of her hull it falls (columns), or null: in earnest. */
  shortBy(place: string, key: string, t: number, strong: boolean): number | null {
    const c = this.come.get(`${place}|${key}`);
    if (!c) return null;
    const warned = t - c.at <= WARN.window && !(strong && c.answered);
    if (!warned && !c.leaving) return null;
    return WARN.short[Math.min(WARN.short.length - 1, c.shots++)]!;
  }
}

const byCtx = new WeakMap<object, Arrivals>();
/** The arrivals of this Empire. */
export function arrivalsOf(ctx: object): Arrivals {
  let a = byCtx.get(ctx);
  if (!a) byCtx.set(ctx, (a = new Arrivals()));
  return a;
}

/** The tightest ring a place's gun draws round a small ship `d` columns off, of a gun reaching `reach`; `tight` close in. */
export const tightAt = (d: number, reach: number, tight: number): number => tight + (WARN.wide - tight) * Math.max(0, Math.min(1, (d / reach - WARN.near) / (1 - WARN.near)));
