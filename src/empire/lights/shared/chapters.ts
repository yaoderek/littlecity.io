// The chapters' goals (design 4): what each asks, how far along it is, and what each brings to the tray.
// Owner: Rules. Pure. Chapters lock nothing by themselves: prices, finds and the great lights gate; a
// chapter only brings its special pieces to the tray when it begins.

import { phrase } from '@/core/phrase';
import type { Goal, SpecialPiece } from '../../lights-api';
import { SPECIAL_PIECES } from '../../lights-api';
import { CH5, FIRST_SETTLERS } from '../tuning';
import { SPECIAL } from '../tuning';

/** The last chapter these rules can tell the end of (Stage 4: chapters 1 to 5; 6 is only named). */
export const LAST_RULED = 5;

/** What the goals are judged on. */
export interface ChapterFacts {
  /** A house has stood (chapter 1's roof). */
  houseBuilt: boolean;
  /** The first night has passed. */
  nightPassed: boolean;
  people: number;
  /** A stall is staffed and earning. */
  stallEarning: boolean;
  /** Flags standing sound. */
  flags: number;
  /** Chapter 3: the boat repaired, dead beacons relit. */
  boatRepaired: boolean;
  beaconsRelit: number;
  /** Chapter 6 (this half): a bridge built, a squad trained, the Red Sails beaten. */
  bridge?: boolean;
  squad?: boolean;
  redSails?: boolean;
  /** Chapter 5: a shipyard standing, a ship launched (people is `people`; an Empire's bar has no happiness, Home 12d). */
  shipyard?: boolean;
  launched?: boolean;
  /** Chapter 4: a deal done with a survivor town; a raid seen off, or its ruins all mended. */
  traded?: boolean;
  raidAnswered?: boolean;
}

const LINES: Record<number, string> = {
  1: phrase('Get a roof up and a fire lit before dark'),
  2: phrase('Settle twelve people, get a stall earning and raise the flag'),
  3: phrase('Repair the boat and relight a dead beacon'),
  4: phrase('Trade with a survivor town, and see off a raid or mend after it'),
  5: phrase('Grow to 80 people and launch a ship from a shipyard: a long dock into the water, a dock along the shore, a small house and a tall one, set touching'),
  // Chapter 6, its first half (Stage 5a): the Red Sails; the other two nations come in Stage 5b.
  6: phrase('Build a bridge, train a squad, and beat the Red Sails'),
};

/** The goal of `chapter` as The town asks shows it. */
export function goalOf(chapter: number, f: ChapterFacts): Goal {
  if (chapter === 1) return { line: LINES[1]!, done: (f.houseBuilt ? 1 : 0) + (f.nightPassed ? 1 : 0), of: 2 };
  if (chapter === 2) return { line: LINES[2]!, done: (f.people >= FIRST_SETTLERS ? 1 : 0) + (f.stallEarning ? 1 : 0) + (f.flags > 0 ? 1 : 0), of: 3 };
  if (chapter === 3) return { line: LINES[3]!, done: (f.boatRepaired ? 1 : 0) + (f.beaconsRelit > 0 ? 1 : 0), of: 2 };
  if (chapter === 4) return { line: LINES[4]!, done: (f.traded ? 1 : 0) + (f.raidAnswered ? 1 : 0), of: 2 };
  if (chapter === 5)
    return {
      line: LINES[5]!,
      done: (f.people >= CH5.people ? 1 : 0) + (f.shipyard ? 1 : 0) + (f.launched ? 1 : 0),
      of: 3,
    };
  return { line: LINES[6]!, done: (f.bridge ? 1 : 0) + (f.squad ? 1 : 0) + (f.redSails ? 1 : 0), of: 3 };
}

/** The special pieces that join the tray when `chapter` begins (Stall, Windmill and Fountain in 2; …). */
export const bringsTo = (chapter: number): SpecialPiece[] => SPECIAL_PIECES.filter((p) => SPECIAL[p].chapter === chapter);

/** Pieces given when a chapter begins: chapter 2's home flag ("The flag goes up"). */
export const GIFTS: Partial<Record<number, Partial<Record<SpecialPiece, number>>>> = { 2: { flag: 1 } };
