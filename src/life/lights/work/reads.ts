// What the work reads of the empire beyond the town's own part of it (src/life/lights/empire.ts's
// TownEmpire): the chains' links, the big days, the apprentices, the stumps. Owner: Work.
//
// The shell gives the town the whole `Empire`; a test's fake may leave any of these out, and the work then
// reads none (no links, no big day on, nobody taught).

import type { Empire } from '@/empire/lights-api';
import type { TownEmpire } from '../empire';

export type WorkEmpire = TownEmpire & Partial<Pick<Empire, 'links' | 'bigDays' | 'apprentices' | 'stumps'>>;

/** The empire as the work reads it. */
export const reads = (e: TownEmpire): WorkEmpire => e as WorkEmpire;
