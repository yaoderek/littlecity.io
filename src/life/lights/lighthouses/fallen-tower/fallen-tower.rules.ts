// The Fallen Tower (docs/studio/areas/lighthouses.md, "The near sea"): a tower down in the grass of its headland, only
// its stump standing. She puts it up again from her ship: off it, each E swings a course of its own stones up from the
// grass onto the walls (`raise`; COURSES of them, free, no wait but the stones' own flight). Whole again, it is won:
// E once more lights it. Under the fallen stones lay a Monument, hers with its light.
//
// Its bag (`state.content.fallen-tower`): `up`, the courses standing. An old save has none: its stump, as before.
// Lit already (an old save), it stands whole.

import type { LighthouseHandle } from '@/empire/lights/lighthouses/claim';
import { defineRules } from '@/empire/lights/shared/content';

/** Its number. */
export const N = 3;
/** Courses of stone to put back (each one E). */
export const COURSES = 4;
/** Under the fallen stones: a Monument into her tray, once, when it is lit. */
export const UNDER_THE_STONES = 1;

/** Seconds a course is on its way up (./fallen-tower.show.ts RAISE): the last must stand before "Light it" is offered. */
export const FLIGHT = 1.9;

export interface FallenBag {
  up: number;
}

export interface FallenTower extends LighthouseHandle {
  /** Courses standing, 0 to COURSES. */
  up(): number;
  /** One more course put back. False: whole already, or no such light in this world. */
  raise(): boolean;
  /** A course is still on its way up. */
  flying(): boolean;
}

export default defineRules<FallenBag, FallenTower>({
  name: 'fallen-tower',
  read: (saved) => {
    const up = saved && typeof saved === 'object' ? (saved as { up?: unknown }).up : 0;
    return { up: typeof up === 'number' && Number.isFinite(up) ? Math.max(0, Math.min(COURSES, Math.floor(up))) : 0 };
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
          if (!me.place || me.state() === 'lit' || bag.up >= COURSES) return false;
          bag.up++;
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
