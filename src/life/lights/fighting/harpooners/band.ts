// (Fighting 27) How strong the Harpooners come, by her fleet. Pure. Owner: Fighting.
//
// Derek, 2026-12-22: "Make it a real threat. Powerscale it to your current fleet level."
//
// Read once, as the hunt begins (../kraken/fair.ts `fleetStrength`):
//
//   1 to 4       one light hunter: her first boat, or a cog, meets a fight she can win hurt, or outrun
//   5 to 10      one big ship with two harpoons: the second is thrown while she answers the first
//   11 and more  three ships: a flagship that lances two ships at once, and two hunters
//
// Each takes hits by the guns that meet it (`gunsOn`, all her ships'), so it stands about as long against six guns as
// against one: long enough that standing still loses, short enough that a good captain wins (Fighting 47: about two minutes).

import { HARPOONER_LOOK, HARPOONER_PLAN, rigOf } from '@/parts/actors/ships/rig';

export type PirateKind = 'hunter' | 'big' | 'flagship';

export { HARPOONER_LOOK };

export const KINDS: Readonly<Record<PirateKind, {
  /** Its size against the frigate drawn at 1, at the least (`sizeFor`). */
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
  /** Degrees a second it turns; how quick its winch is (1: ROPE's seconds). */
  turn: number;
  haul: number;
}>> = {
  hunter: { scale: 0.74, lances: 1, both: false, one: 12, more: 2.8, most: 170, winch: 4, rope: 1, turn: 44, haul: 1 },
  big: { scale: 0.95, lances: 2, both: false, one: 16, more: 11, most: 200, winch: 3.6, rope: 1.5, turn: 36, haul: 1.05 },
  flagship: { scale: 1.16, lances: 2, both: true, one: 30, more: 7, most: 560, winch: 4, rope: 2, turn: 30, haul: 1.1 },
};

/** The band that hunts a fleet of this strength. */
export function bandFor(strength: number): readonly PirateKind[] {
  if (strength <= 4) return ['hunter'];
  if (strength <= 10) return ['big'];
  return ['flagship', 'hunter', 'hunter'];
}

/** Hits a ship of a kind takes against `guns` (balls a click, all her ships in the fight). */
export const hitsOf = (kind: PirateKind, guns: number): number => {
  const k = KINDS[kind];
  return Math.round(Math.min(k.most, k.one + k.more * Math.max(0, guns - 1)));
};

/** What one is worth as it goes down, in hits (PAY.harpooner gold each): (Fighting 47) as before it stood more, so no more gold is made of them. */
const WORTH: Readonly<Record<PirateKind, readonly [number, number, number]>> = { hunter: [8, 2.6, 72], big: [9, 7.5, 110], flagship: [12, 3.3, 200] };
export const worthOf = (kind: PirateKind, guns: number): number => {
  const [one, more, most] = WORTH[kind];
  return Math.round(Math.min(most, one + more * Math.max(0, guns - 1)));
};

/**
 * (27b, Derek: "a ship no bigger than hers"; Sea 56: "why are they tiny … they had like this mega ship with a skull on it")
 * How long each is (columns) against the longest ship it hunts: `more` over `times` its length, never past `most`. Added
 * more than multiplied: from the helm's high eye a hull is read by its length on the water, so a cog's hunter must loom
 * as a galleon's does, and a carrier's flagship must still find room to turn.
 */
const OVER: Readonly<Record<PirateKind, { times: number; more: number; most: number }>> = {
  hunter: { times: 1.15, more: 3.4, most: 24 },
  big: { times: 1.25, more: 7, most: 28 },
  flagship: { times: 1.3, more: 13, most: 34 },
};

/** A kind's size (against the frigate drawn at 1) when it hunts ships of which the longest is `long` columns. */
export function sizeFor(kind: PirateKind, long: number): number {
  const { times, more, most } = OVER[kind];
  return Math.max(KINDS[kind].scale, Math.min(most, long * times + more) / hullOfKind(kind, 1).long);
}

/** A kind's hull as drawn (columns) at a size: length, beam, how far ahead of its drawing's origin its middle lies, and its bow gun ahead of that middle. */
export function hullOfKind(kind: PirateKind, size = KINDS[kind].scale): { long: number; beam: number; mid: number; gun: number } {
  const k = size, rig = rigOf('frigate', HARPOONER_LOOK);
  const bow = (rig.bow + 0.1) * k, stern = (rig.stern - 0.17) * k;
  const long = bow - stern;
  const mid = (bow + stern) / 2;
  return { long, beam: (2 * rig.halfBeam + 0.06) * k, mid, gun: rig.hull.z(HARPOONER_PLAN.gun, rig.spec.rail(HARPOONER_PLAN.gun)) * k - mid };
}
