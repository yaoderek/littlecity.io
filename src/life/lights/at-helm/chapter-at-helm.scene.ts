// `?empire=new&ready=chapter-at-helm`: a chapter turns at the helm, and its card waits until she is left
// (Platform 07). The `beacon` scene (the fitted boat lying off the dead beacon, Relight offered, the gold to pay)
// with the helm taken, and the guide already past chapter 3 so nothing of it stands over the water. Press E:
// the beacon is relit, chapter 4 turns at the helm, and nothing but the ring, the lamp's number and "Leave"
// shows; once the view lifts ashore (or Leave), "Chapter 4: Not alone…" is said within a second, once.

import { defineScene } from '@/app/ready/scene';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';

export default defineScene({
  id: 'chapter-at-helm',
  name: 'A chapter turns at the helm',
  sees: 'At the helm off the dead beacon with Relight offered: nothing over the sea. Press E: chapter 4 turns, still nothing over the sea; left (the view lifts ashore, or Leave), the chapter\'s card within a second.',
  from: 'beacon',
  make({ state, look }) {
    // WRITTEN straight into the save: the guide as a player who has played chapter 3 through keeps it (every
    // step before chapter 4 taught), so the only thing owed is chapter 4's card once it turns.
    state.guide = keptOf({ taught: new Set(taughtBefore(STEPS, 4)), showing: null, shownFor: 0 }, false);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
