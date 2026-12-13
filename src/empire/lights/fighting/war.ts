// The nations and their fights (design 11, 12; Stage 5a): an assault's size, a fort's strength, and the model
// of a sea fight and a landing the simulator plays (Battle plays the real ones and reports the result). Owner:
// Rules. Pure.
//
// The design's measure: the Red Sails "fall to a few cogs with cannon and two squads". Here, literally: their
// fort puts out RED_SAILS.ships longships, each a match for one gun; three cogs (three guns) and the player at
// the flagship's helm (her gun counts double: aimed by hand) beat four; two squads of eight beat a garrison of
// sixteen (each soldier a match for one). A galleon (twelve guns) wins the sea fight by herself and carries
// three squads; what she changes is that the fight is no longer close.

import type { NationId } from '../../lights-api';
import { ASSAULT, FORTS, SHIP_WAR } from '../tuning';

/** A nation's fort now: its ships and garrison, less what it lost, less a beaten assault's weakening. */
export function fortNow(nation: NationId, lostShips: number, weakened: boolean): { ships: number; garrison: number } {
  const f = FORTS[nation];
  const ships = Math.max(1, f.ships - lostShips - (weakened ? ASSAULT.weakenShips : 0));
  const garrison = Math.max(ASSAULT.minGarrison, f.garrison - (weakened ? ASSAULT.weakenGarrison : 0));
  return { ships, garrison };
}

/** An assault's size: 3–5 longships, more the stronger the town's own defence (so it saves about half of it). */
export function assaultSize(nation: NationId, cannons: number, squadsHome: number): { ships: number; raiders: number } {
  const defence = cannons + ASSAULT.squadWorth * squadsHome;
  const ships = Math.max(ASSAULT.shipsMin, Math.min(ASSAULT.shipsMax, ASSAULT.shipsMin + Math.floor(defence / ASSAULT.defencePerShip)));
  return { ships, raiders: ships * ASSAULT.raidersPerShip + (FORTS[nation].tier - 1) * 2 };
}

/** The model's sea fight: the fleet's guns (the flagship's counted twice: aimed by hand) against their ships. */
export function seaFight(guns: readonly number[], flagshipGuns: number, theirShips: number): { won: boolean; theirsLost: number; oursLost: number } {
  const ours = guns.reduce((a, g) => a + g, 0) + flagshipGuns * (SHIP_WAR.helm - 1);
  const won = ours >= theirShips;
  // The loser loses all; the winner loses a ship for every two of theirs it outweighed by less than its own.
  return won ? { won, theirsLost: theirShips, oursLost: ours >= 2 * theirShips ? 0 : 1 } : { won, theirsLost: Math.floor(ours / 2), oursLost: guns.length };
}

/** The model's landing: soldiers against the garrison. */
export function landFight(squads: number, garrison: number): boolean {
  return squads * SHIP_WAR.squadSoldiers >= garrison;
}
