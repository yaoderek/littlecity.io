// `?empire=new&ready=sail-luff` (Look 01): her sail luffing. As `ready=sail` (./sail.scene.ts): she runs with the wind on
// her quarter, the sail full; three seconds in the scene puts her helm over (D held, as a player would) until she is
// headed nearly into the wind, and lets it go. As she comes up the cloth empties: it hangs slack and flaps, its belly
// pumping in and out and its foot kicking, while she loses her way. Bear away (A or D) and it fills again.

import { defineScene } from '@/app/ready/scene';
import sail, { RUN, sailOff, windAlong } from './sail.scene';

/** Seconds after the page is up that she is turned, and the most the helm is held over. */
const TURN_AT = 3;
const TURN_MOST = 6;

export default defineScene({
  id: 'sail-luff',
  name: 'Her sail luffs',
  sees: 'At the helm in the open sea running before the wind, the sail full; three seconds in she is turned up into the wind and the sail empties, hanging slack and flapping, as she loses her way.',
  from: 'voyage',
  make: (kit) => sail.make(kit),
  up(lc) {
    sailOff(lc, RUN);
    const key = (type: 'keydown' | 'keyup'): boolean => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyD', key: 'd' }));
    window.setTimeout(() => {
      key('keydown');
      const began = performance.now();
      const id = window.setInterval(() => {
        const along = windAlong(lc);
        if (along === null || along < -0.8 || performance.now() - began > TURN_MOST * 1000) {
          key('keyup');
          window.clearInterval(id);
        }
      }, 50);
    }, TURN_AT * 1000);
  },
});
