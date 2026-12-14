// The fire circle (Home 08), a quiet moment: at dusk, with the fire burning and two people or more, everyone
// not at work comes to the fire and sits on logs and crates; one plays a fiddle, a child chases sparks, their
// shadows lie long across the sand. As the night deepens they go in one door at a time. It pays nothing,
// changes no number, saves nothing and answers no tap: these rules only say when, who and where.
// Drawn by fire-circle.show.ts.

import { defineRules } from '@/empire/lights/shared/content';
import { dayOf, type Moment } from '@/empire/lights/home/moments';

export const CIRCLE = {
  /** People at the fire at most (the rest are at work or already in), and at least for it to happen. */
  most: 12,
  least: 2,
  /** Seats round the fire this many columns out (the first night's two sit nearer: the landing's ring). */
  near: 1.55,
  far: 2.35,
  /** Homes within this many columns of the fire are its town's (those who come). */
  reach: 18,
  /** The landing's own ring by the fire (landfall.system.ts `fireSpot`): its sitters' logs are a little behind it. */
  ring: 0.85,
  /** Seconds over which they come out of their doors as dusk begins. */
  comeOver: 14,
  /** How far through the night the first goes in, and by when the last has. */
  inFrom: 0.2,
  inBy: 0.85,
  /** A fiddle from this many people; a child chasing sparks from this many. */
  fiddle: 2,
  child: 4,
  /** A seated fiddler's chin above the ground (world units). */
  chin: 0.19,
  /** Sparks in the air at once. */
  sparks: 7,
} as const;

export default defineRules<Record<string, never>, Moment>({
  name: 'fire-circle',
  // Saves nothing.
  read: () => ({}),
  install({ ctx }) {
    const s = ctx.s;
    return {
      api: {
        name: 'fire-circle',
        hour: 'dusk',
        place: 'fire',
        ready: () => s.fire.x !== null && s.fire.z !== null && s.people >= CIRCLE.least,
        day: () => dayOf(ctx),
        people: () => s.people,
      },
    };
  },
});
