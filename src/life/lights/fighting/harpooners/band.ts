// (Fighting 27) How strong the Harpooners come, by her fleet. Pure. Owner: Fighting.
//
// Derek, 2026-12-22: "Make it a real threat. Powerscale it to your current fleet level."
//
// Read once, as the hunt begins (../kraken/fair.ts `fleetStrength`):
//
//   1 to 2       one light hunter: her first boat meets a fight she can win hurt, or outrun
//   3 to 8       one big ship with two harpoons: the second is thrown while she answers the first
//   9 and more   three ships: a flagship that lances two ships at once, and two hunters
//
// Each takes hits by the guns that meet it (`gunsOn`, all her ships'), so it stands about as long against six guns as
// against one: long enough that standing still loses, short enough that a good captain wins.

import { HARPOONER_LOOK, HARPOONER_PLAN, rigOf } from '@/parts/actors/ships/rig';

export type PirateKind = 'hunter' | 'big' | 'flagship';

export { HARPOONER_LOOK };

export const KINDS: Readonly<Record<PirateKind, {
  /** Its size against the frigate drawn at 1. */
  scale: number;
  /** Harpoon guns on its bow, and whether they are laid together. */
  lances: number;
  both: boolean;
  /** Hits: against a single gun, and for each further gun of hers in the fight. */
  one: number;
  more: number;
  most: number;
  /** Its winch and its rope: hits, for each ball her click fires. */
  winch: number;
  rope: number;
  /** Degrees a second it turns; columns a second its winch hauls. */
  turn: number;
  haul: number;
  /** Gold it sinks with. */
  gold: number;
}>> = {
  hunter: { scale: 0.74, lances: 1, both: false, one: 6, more: 2.4, most: 60, winch: 3, rope: 1, turn: 44, haul: 0.95, gold: 60 },
  big: { scale: 0.95, lances: 2, both: false, one: 8, more: 5, most: 110, winch: 3.4, rope: 1.4, turn: 36, haul: 1.05, gold: 140 },
  flagship: { scale: 1.16, lances: 2, both: true, one: 12, more: 4.6, most: 150, winch: 4, rope: 2, turn: 30, haul: 1.1, gold: 260 },
};

/** The band that hunts a fleet of this strength. */
export function bandFor(strength: number): readonly PirateKind[] {
  if (strength <= 2) return ['hunter'];
  if (strength <= 8) return ['big'];
  return ['flagship', 'hunter', 'hunter'];
}

/** Hits a ship of a kind takes against `guns` (balls a click, all her ships in the fight). */
export const hitsOf = (kind: PirateKind, guns: number): number => {
  const k = KINDS[kind];
  return Math.round(Math.min(k.most, k.one + k.more * Math.max(0, guns - 1)));
};

/** A kind's hull as drawn (columns): length, beam, how far ahead of its drawing's origin its middle lies, and its bow gun ahead of that middle. */
export function hullOfKind(kind: PirateKind): { long: number; beam: number; mid: number; gun: number } {
  const k = KINDS[kind].scale, rig = rigOf('frigate', HARPOONER_LOOK);
  const bow = (rig.bow + 0.1) * k, stern = (rig.stern - 0.17) * k;
  const long = bow - stern;
  const mid = (bow + stern) / 2;
  return { long, beam: (2 * rig.halfBeam + 0.06) * k, mid, gun: rig.hull.z(HARPOONER_PLAN.gun, rig.spec.rail(HARPOONER_PLAN.gun)) * k - mid };
}
