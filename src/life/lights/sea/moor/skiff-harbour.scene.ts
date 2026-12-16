// `?empire=new&ready=skiff-harbour` (Sea 23): the harbour after the settlers' skiff was mended. Her pier of three
// Docks stands with her boat alongside it, and a new house stands empty: within the page's first seconds the rules
// send for settlers, and the skiff's sail shows at the edge of the light. She sails in as the town's craft do (her
// way laid round the pier, clear of her boat, easing in to the sand), her people step ashore and walk up to the
// door, and she backs off, comes about and sails out.

import { defineScene } from '@/app/ready/scene';
import type { Piece } from '@/app/lights-ready';
import dockGuide from '@/app/ready/half-hour/dock-guide.scene';
import { herPier, homeBerth, tellSea } from '../scenes';

/** A house for settlers to fill, near the fire (seed 7's frame; the first that fits is built). */
const HOMES: readonly Piece[] = [
  { id: 'sk-h1', kind: 'house', cols: [[71, 96], [72, 96]], floors: 1, color: 4, phase: 'town' },
  { id: 'sk-h2', kind: 'house', cols: [[71, 98], [72, 98]], floors: 1, color: 1, phase: 'town' },
  { id: 'sk-h3', kind: 'house', cols: [[68, 98], [69, 98]], floors: 1, color: 3, phase: 'town' },
  { id: 'sk-h4', kind: 'house', cols: [[74, 96], [75, 96]], floors: 1, color: 0, phase: 'town' },
];

/** Seconds of play the scene runs on, a second at a time, stopping short of the rules sending for the boat. */
const UP_TO = 120;

export default defineScene({
  id: 'skiff-harbour',
  name: 'The settlers’ skiff comes in',
  sees: 'Her boat alongside her pier and an empty house: within seconds the skiff’s sail shows and she sails in round the pier and her boat to the sand.',
  from: 'voyage',
  make(kit) {
    const { st, state, seed } = kit;
    dockGuide.make(kit);
    tellSea(st);
    herPier(st, seed);
    st.grant({ blocks: 20 });
    for (const p of HOMES) if (st.build([p]).length) break;
    st.look();
    // Played on to just before the boat is sent for: the page's first turns send her (a tick that would has its
    // empire put back as it was before it).
    for (let i = 0; i < UP_TO; i++) {
      const was = st.e.snapshot();
      st.tick(1);
      if ((st.e.snapshot() as { sail?: unknown }).sail) {
        st.e = st.fresh(was);
        tellSea(st);
        st.look();
        break;
      }
    }
    const b = homeBerth(st, seed);
    state.voyage = { x: b.x, z: b.z, heading: b.heading };
    return { x: b.x, z: b.z - 2, zoom: 2.4 };
  },
});
