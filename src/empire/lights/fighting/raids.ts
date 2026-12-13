// Raiders (design 11.1, 11.2): how big a raid is and what it may carry off. Owner: Rules. Pure.
// When raids come is the empire's (empire.ts): only while the game is played, never an idle game.

import { RAID } from '../tuning';

/** A raid's size: one raider per RAID.peoplePerRaider people (2 to 12), one longship per four (1 to 3); the first is small. */
export function raidSize(people: number, first: boolean): { raiders: number; ships: number } {
  let raiders = Math.max(RAID.raidersMin, Math.min(RAID.raidersMax, Math.ceil(people / RAID.peoplePerRaider)));
  if (first) raiders = Math.min(raiders, RAID.firstRaiders);
  return { raiders, ships: Math.max(1, Math.min(RAID.shipsMax, Math.ceil(raiders / 4))) };
}

/** The gold raiders who reach the treasury carry off: a share of it, capped (the first raid gentler). */
export function stolenFrom(gold: number, first: boolean): number {
  return Math.floor(Math.min(gold * RAID.stealShare, RAID.stealMax, first ? RAID.firstStealMax : Infinity));
}
