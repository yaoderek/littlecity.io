// The Fallen Tower (docs/studio/areas/lighthouses.md, "The near sea"): a tower down in the grass of its headland, only
// its stump standing. She puts it up again from her ship, as everything is built (Home 30): one E, one price, and its own
// stones swing up from the grass onto the walls, one after another (`raise`; COURSES of them). Whole again, it is won:
// E once more lights it. Under the fallen stones lay a Monument, hers with its light.
//
// Its bag (`state.content.fallen-tower`): `up`, COURSES once it is raised. An old save has none: its stump, as before; one
// that stood half raised (each course was an E of its own) stands whole. Lit already (an old save), it stands whole.

import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number. */
export const N = 3;
/** What raising it costs, in gold: a Lighthouse's own first price. */
export const RAISE_PRICE = 300;
/** Courses of stone it goes up in. */
export const COURSES = 4;
/** Under the fallen stones: a Monument into her tray, once, when it is lit. */
export const UNDER_THE_STONES = 1;

/** Seconds its courses are on their way up (./fallen-tower.show.ts RAISE, one after another): the last must stand before "Light it" is offered. */
export const FLIGHT = 7.2;

export interface FallenBag {
  up: number;
}

export interface FallenTower extends LighthouseHandle {
  /** Courses standing, 0 to COURSES. */
  up(): number;
  /** Paid and put back up. False: whole already, not the gold, or no such light in this world. */
  raise(): boolean;
  /** Its stones are still on their way up. */
  flying(): boolean;
}

export default defineRules<FallenBag, FallenTower>({
  name: 'fallen-tower',
  read: (saved) => {
    const up = saved && typeof saved === 'object' ? (saved as { up?: unknown }).up : 0;
    return { up: typeof up === 'number' && Number.isFinite(up) && up >= 1 ? COURSES : 0 };
  },
  install({ ctx, bag }) {
    /** When (seconds of play) the last course was put back, this session. */
    let at = -Infinity;
    const me = ctx.claimLighthouse({
      n: N,
      name: 'fallen-tower',
      won: () => bag.up >= COURSES,
      gift: () => ctx.givePiece('monument', UNDER_THE_STONES),
    });
    return {
      api: {
        get place() {
          return me.place;
        },
        state: () => me.state(),
        begin: () => me.begin(),
        up: () => (me.state() === 'lit' ? COURSES : bag.up),
        raise() {
          if (!me.place || me.state() === 'lit' || bag.up >= COURSES || ctx.s.gold < RAISE_PRICE) return false;
          ctx.s.gold -= RAISE_PRICE;
          bag.up = COURSES;
          at = ctx.s.played;
          me.begin();
          ctx.emit('changed', null);
          return true;
        },
        flying: () => ctx.s.played - at < FLIGHT,
      },
    };
  },
});
