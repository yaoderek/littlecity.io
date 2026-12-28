// A crew shaken by a sound (Sea 55): guns that cannot be laid and sails shaken loose for some seconds, and which shots are heard
// where. Pure; nothing is saved. Owner: Sea.
//
//   shake(ctx, key, how)    her ship of this key (`craftKey`): `guns` stopped and `sails` loose until then (seconds of play)
//   gunsStill(ctx, key)     seconds until her guns may fire again (the gun's rules and the fleet's ask)
//   sailsLoose(ctx, key)    her share of pace now (the duel's `craftPace` asks)
//   shotHeard / shotsHeard  where a gun of her own hand was fired, and where its ball came down: a sleeper close by wakes
import type { Ctx } from '../shared/context';

/** The share of her pace a ship keeps with her sails loose. */
export const LOOSE = 0.55;

interface Shaken {
  guns: Map<string, number>;
  sails: Map<string, number>;
  shots: { x: number; z: number; at: number }[];
}
const all = new WeakMap<object, Shaken>();
const of = (ctx: Ctx): Shaken => {
  let s = all.get(ctx);
  if (!s) all.set(ctx, (s = { guns: new Map(), sails: new Map(), shots: [] }));
  return s;
};

export function shake(ctx: Ctx, key: string, how: { guns?: number; sails?: number }): void {
  const s = of(ctx);
  if (how.guns !== undefined) s.guns.set(key, Math.max(s.guns.get(key) ?? 0, how.guns));
  if (how.sails !== undefined) s.sails.set(key, Math.max(s.sails.get(key) ?? 0, how.sails));
}
/** All of it is over. */
export function settle(ctx: Ctx): void {
  const s = all.get(ctx);
  s?.guns.clear();
  s?.sails.clear();
}
export const gunsStill = (ctx: Ctx, key: string): number => Math.max(0, (all.get(ctx)?.guns.get(key) ?? 0) - ctx.s.played);
export const sailsLoose = (ctx: Ctx, key: string): number => ((all.get(ctx)?.sails.get(key) ?? 0) > ctx.s.played ? LOOSE : 1);

export function shotHeard(ctx: Ctx, x: number, z: number): void {
  const s = of(ctx), t = ctx.s.played;
  s.shots = s.shots.filter((q) => q.at > t - 1).slice(-12);
  s.shots.push({ x, z, at: t });
}
/** Those since `after` (seconds of play), that very moment too. */
export const shotsHeard = (ctx: Ctx, after: number): readonly { x: number; z: number; at: number }[] => (all.get(ctx)?.shots ?? []).filter((q) => q.at >= after);
