// When the Runway is on the build bar (Fighting 48). Owner: Fighting. Pure.

import type { LightsState } from '../shared/state';

/** Once a ship of hers has been launched, and for good once she has bought one or has one in hand. */
export const runwayDue = (s: LightsState): boolean => s.launchedEver || (s.bought.specials.runway ?? 0) > 0 || (s.owned.runway ?? 0) > 0;
