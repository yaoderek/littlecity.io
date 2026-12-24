// More of them against a stronger fleet (Fighting 29, Derek: "scale with your fleet"). Pure. Owner: Fighting.
//
// A navy's squadron at peace (no ship of hers within MUSTER.off columns of it, none of its own sunk) is as many as her
// fleet's strength asks for (../kraken/fair.ts `fleetStrength`: her ships by their kinds, and their upgrades): one more
// ship puts out of its harbour and joins the line for every step she has passed (`more`), and stays with it. A squadron
// she has begun to beat is never made up again.

import type { Ctx } from '@/empire/lights/shared/context';
import { fleetStrength, shipsOwned } from '../kraken/fair';

export const MUSTER = {
  /** Strength at which each ship more puts out: the Grey Court's frigates, the Iron Fleet's turret ships; a raiders' camp's longships. */
  court: [24, 31, 38],
  iron: [30, 38],
  camp: [8, 14, 20],
  /** Columns every ship of hers is from the squadron while one more puts out. */
  off: 80,
  /** Seconds between two looks. */
  every: 5,
} as const;

/** Her fleet's strength now. */
export const strengthOf = (ctx: Ctx): number => fleetStrength(shipsOwned(ctx.s as unknown as Parameters<typeof shipsOwned>[0]));

/** Ships more than its own a squadron sails with against a fleet of this strength. */
export const moreFor = (steps: readonly number[], strength: number): number => steps.filter((s) => strength >= s).length;
