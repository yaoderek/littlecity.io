// The promise of the first night, kept with the save (Home 05d). After the third spar of the first night a
// boat is promised; in the morning she lies at anchor until a roof is up for her people; the rules send a
// boat for the empty home (or count in the survivor the fire was owed a bed for) and she is that boat. What is
// drawn of her is the shore's (./lantern.system.ts);
// this is what must outlast a reload: that she was promised, that she was sent for, that her people landed,
// and when the night ended.
//
// Its bag (`state.content['promised']`). A save from before it has none: nothing was promised, unless it is
// opened in the first night with three spars burnt, where the first tick promises her as the lantern always
// showed. A broken bag is read as no promise.

import { defineRules } from '@/empire/lights/shared/content';
import { FIRE_NIGHT } from '@/empire/lights/home/tuning';
import { SKY_LOOP } from '@/empire/lights/sky';

/** Spars burnt on the first night before the boat is promised. */
export const PROMISED_AFTER = 3;
/** The morning she was promised for lasts from the night's end to the next dusk, seconds of play (the sky's dawn and day). */
export const MORNING = SKY_LOOP.filter((p) => p.part === 'dawn' || p.part === 'day').reduce((a, p) => a + p.lasts, 0);

export interface PromisedBag {
  /** Three spars were burnt on the first night: a boat is promised. */
  promised: boolean;
  /** The rules have sent a boat since that night, or counted in the survivor who was owed a bed: she is that boat. */
  sent: boolean;
  /** Her people are ashore. */
  landed: boolean;
  /** When the first night ended, seconds of play (null: not yet). */
  dawnAt: number | null;
}

/**
 * Where the promise stands: `coming` through the first night; `waits` from its dawn, at anchor, until a boat
 * is sent for; `landing` while she comes in; `kept` once her people are ashore, for the rest of that morning.
 * Null: nothing was promised, or the morning is over.
 */
export type PromisedPhase = 'coming' | 'waits' | 'landing' | 'kept';

export interface PromisedApi {
  phase(): PromisedPhase | null;
}

export default defineRules<PromisedBag, PromisedApi>({
  name: 'promised',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : null) as Record<string, unknown> | null;
    const promised = o?.promised === true;
    const dawnAt = typeof o?.dawnAt === 'number' && Number.isFinite(o.dawnAt) ? o.dawnAt : null;
    return { promised, sent: promised && o?.sent === true, landed: promised && o?.sent === true && o?.landed === true, dawnAt: promised ? dawnAt : null };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    // The survivor the fire was owed a bed for: counted in with no boat of the rules' own, and the promised boat brings her.
    let owed = s.night.survivorOwed === true;
    const tick = (): boolean => {
      const n = s.night;
      const counted = owed && !n.survivorOwed;
      owed = n.survivorOwed === true;
      if (!bag.promised) {
        if (s.chapter > 1 || n.first !== 'night' || FIRE_NIGHT.spars - n.spars < PROMISED_AFTER) return false;
        bag.promised = true;
        return true;
      }
      if (n.first !== 'done') return false;
      let changed = false;
      if (bag.dawnAt === null) {
        bag.dawnAt = s.played;
        changed = true;
      }
      if (!bag.sent && (s.sail || counted)) {
        bag.sent = true;
        changed = true;
      }
      else if (bag.sent && !bag.landed && !s.sail) {
        bag.landed = true;
        changed = true;
      }
      return changed;
    };
    return {
      tick,
      api: {
        phase() {
          if (!bag.promised) return null;
          if (s.night.first !== 'done') return 'coming';
          if (!bag.sent) return 'waits';
          if (!bag.landed) return 'landing';
          return bag.dawnAt !== null && s.played < bag.dawnAt + MORNING ? 'kept' : null;
        },
      },
    };
  },
});
