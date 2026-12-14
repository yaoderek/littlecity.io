// What the tide gave back, all of it kept: `?empire=new&ready=keepsakes` (by day) and `ready=keepsakes-night`.
// The chapter 2 town ('town') with all eight pieces given (the save's tide bag written as a player's would be
// after the eighth dawn): the bell on its post by the fire, the figurehead standing on its block, the pile behind
// the fire (barrel, nails, chest with the chart on it, cask), the stern lantern on its post by the pier (lit by
// night), and the cask's free Stall waiting (its price reads 0 in the tray).

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { FIRST_DARK, SKY_DAY } from '@/empire/lights/sky';
import { PIECES } from './tide.rules';

/** All eight given; the cask's Stall not yet bought. */
export function keepAll(kit: SceneKit): void {
  const { st } = kit;
  const snap = st.e.snapshot() as { content?: Record<string, unknown>; bought?: { specials?: Record<string, number> } };
  const stallAt = snap.bought?.specials?.stall ?? 0;
  st.e = st.fresh({ ...snap, content: { ...(snap.content ?? {}), tide: { given: [...PIECES], lying: null, chart: null, stallAt } } });
}

export const keepsakesNight = defineScene({
  id: 'keepsakes-night',
  name: 'The keepsakes by night',
  sees: 'Chapter 2 town a few seconds into the night with all eight of the tide\'s pieces kept: the stern lantern on its post by the pier is lit, the bell hangs on its post by the fire, the figurehead stands by it.',
  from: 'town',
  make(kit) {
    keepAll(kit);
    const { st } = kit;
    const at = FIRST_DARK + 4;
    st.tickTo(Math.ceil((st.play - at) / SKY_DAY) * SKY_DAY + at);
    return { ...kit.look, x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: 2.6 };
  },
});

export default defineScene({
  id: 'keepsakes',
  name: 'The keepsakes',
  sees: 'Chapter 2 town by day with all eight of the tide\'s pieces kept: the ship\'s bell on a post by the fire, the figurehead standing by it, a pile behind the fire (barrel, nails, chest with the chart, cask), the stern lantern by the pier; the Stall\'s price reads 0 (the cask).',
  from: 'town',
  make(kit) {
    keepAll(kit);
    return { ...kit.look, x: kit.st.fire.x + 0.5, z: kit.st.fire.z + 0.5, zoom: 3.4 };
  },
});
