// The lamplighter (Home 08e), a quiet moment: from the first dusk after the Flag, in a town with paths, she
// walks the paths from lamp to lamp with her pole, raises it, and each lamp lights as she touches it (the
// lamps are dark at dusk until she comes); where the town has no lamps she lights a lantern at each door. Late
// in the night she walks round again and puts them out, done by the end of dawn. It pays nothing, changes no number, saves nothing and
// answers no tap: these rules only say when and where. Drawn by lamplighter.show.ts.

import { defineRules } from '@/empire/lights/shared/content';
import { dayOf, type Moment } from '@/empire/lights/home/moments';

export const LAMPLIGHTER = {
  /** Lamps (or doors) on her round at most, and within this many columns of the town's fire (its middle). */
  most: 24,
  reach: 18,
  /** Her pole's length (world units) and how she raises it: seconds up, held at the lamp, and down. */
  pole: 0.8,
  up: 0.55,
  touch: 0.35,
  down: 0.4,
  /** Columns a second between lamps (a brisk walk: she has the whole town to light), and quicker going round to put them out. */
  pace: 1.15,
  outPace: 1.4,
  /** How far through the night she sets out to put them out (so the round is done as dawn ends). */
  outFrom: 0.7,
  /** A door's lantern on its post: how tall, and how far beside the door. */
  post: 0.5,
  aside: 0.32,
} as const;

export default defineRules<Record<string, never>, Moment>({
  name: 'lamplighter',
  // Saves nothing.
  read: () => ({}),
  install({ ctx }) {
    const s = ctx.s;
    return {
      api: {
        name: 'lamplighter',
        hour: 'dusk',
        place: 'paths',
        // After the Flag, with somebody to do it (the paths and the lamps are the show's: it walks what is there).
        ready: () => ctx.flags > 0 && s.people >= 1,
        day: () => dayOf(ctx),
        people: () => s.people,
      },
    };
  },
});
