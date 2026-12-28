// The sea's great deceivers take turns (Fighting 50, with Platform 37). Pure. Owner: Fighting.
//
// The Angler lies in wait under a light that is not one; the Sirens sing her off her course. Two such in one evening would spoil
// both: while one lies out, and for LURES.apart seconds of play after it is over, no other is laid.
//
//   lureFree(ctx, name)   may `name` be laid now? (Its own last one counts too; not with `{ again: true }`: the Sirens' rocks lie
//                         always in one place, and she who turned back and returns hears them again.)
//   lureOut(ctx, name)    it lies out: call each tick it does. A lure that says nothing for LURES.lost seconds is no longer out.
//   lureOver(ctx, name)   it is over, won, lost or let be.
//
// Its bag, `state.content.lures`: the last one's name, when it was last out (seconds of play) and whether it is over.

import type { Ctx } from './context';

export const LURES = {
  /** Seconds of play between the end of one and the next. */
  apart: 900,
  /** One that has not said it is out for so long is over (a game closed upon it). */
  lost: 5,
} as const;

interface Bag {
  name: string;
  at: number;
}
const bagOf = (ctx: Ctx): Bag | null => {
  const o = ctx.s.content.lures as Partial<Bag> | undefined;
  return o && typeof o.name === 'string' && typeof o.at === 'number' && Number.isFinite(o.at) ? (o as Bag) : null;
};
/** Those lying out now, by empire: closed upon, a lure is over. */
const out = new WeakMap<object, string>();

export function lureFree(ctx: Ctx, name: string, how: { again?: boolean } = {}): boolean {
  const b = bagOf(ctx);
  if (!b || (how.again && b.name === name)) return true;
  const since = ctx.s.played - b.at;
  if (out.get(ctx) && since <= LURES.lost) return out.get(ctx) === name;
  return since < 0 || since >= LURES.apart;
}
export function lureOut(ctx: Ctx, name: string): void {
  out.set(ctx, name);
  ctx.s.content.lures = { name, at: ctx.s.played };
}
export function lureOver(ctx: Ctx, name: string): void {
  if (out.get(ctx) === name) out.delete(ctx);
  ctx.s.content.lures = { name, at: ctx.s.played };
}
