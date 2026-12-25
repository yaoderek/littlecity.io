// (Sea 46) What the first sail out of a new world's harbour keeps away from her. Pure. Owner: Sea.
//
// Only in a world with the shipwrecked off its harbour's tip (landing 9, src/world/big/finds.ts `rescue`): an older world
// is as it was. `calmHome`: nothing is met by chance in the harbour and off it. `unarmed`: she sails her first boat, its
// cannon not yet given her (./rescue.rules.ts), and has no other ship: nothing hunts her, no foe sees her. `townMet`: the
// first treasure map drifts only after it.

import type { Ctx } from '@/empire/lights/shared/context';

/** Columns round the shipwrecked, and round the first fire, with nothing met by chance in them. */
export const EARLY = { off: 40, home: 50 } as const;

export const wreckedAt = (ctx: Ctx) => ctx.findsById.get('rescue') ?? null;

export function unarmed(ctx: Ctx): boolean {
  const g = ctx.s.content.gun as { waits?: unknown } | undefined;
  // (Guns bought at the dock arm her as well: the Guns row of her card.)
  return g?.waits === true && ctx.s.ships.length === 0 && !((ctx.s.sea?.up?.first?.guns ?? 0) > 0);
}

export const townMet = (ctx: Ctx): boolean => Object.values(ctx.s.towns).some((t) => t.met);

export function calmHome(ctx: Ctx, x: number, z: number): boolean {
  const w = wreckedAt(ctx);
  if (!w) return false;
  const f = ctx.s.fire;
  return Math.hypot(x - w.x, z - w.z) < EARLY.off || (f.x !== null && f.z !== null && Math.hypot(x - f.x, z - f.z) < EARLY.home);
}
