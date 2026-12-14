// What a quiet moment's rules offer its drawing (Home 08, `src/life/lights/home/moments/`). Owner: Home. Pure.
//
// A quiet moment pays nothing, changes no number, saves nothing and answers no tap: its rules only say its
// hour, what the town must have, who may take part and where, and the day's number (so who comes and where
// they sit differ from one day to the next). Its drawing (`<name>.show.ts`) asks the moments' deck
// (`moments.system.ts`) for its place before it begins.

import { SKY_DAY } from '../sky';
import type { Ctx } from '../shared/context';
import type { Hour } from './visits';

export interface Moment {
  /** Its content's name. */
  readonly name: string;
  /** It begins as this part of the sky begins. */
  readonly hour: Hour;
  /** Where it is: the deck lets one moment at a place at a time. */
  readonly place: 'fire' | 'paths' | 'pier' | 'plaza';
  /** The town has what it must have, now. */
  ready(): boolean;
  /** The day's number (for who comes and where they sit). */
  day(): number;
  /** People in the town (who may take part: the drawing picks them, never one carrying a load). */
  people(): number;
}

/** The day's number: whole town days of play. */
export const dayOf = (ctx: Ctx): number => Math.floor(Math.max(0, ctx.s.played) / SKY_DAY);
