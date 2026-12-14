// Home 06b6's prepared scene: `?empire=new&ready=ripe` (add `&at=night` for the same moment at night). The
// first Stall's town (./first-sale.scene.ts) a little later: gold on the bar and a crop ripe, every note before
// the ripe one already said, so the guide opens on "Something is ripe. Tap its bubble to gather it." with its
// arrow over the bubble, the bubble in front of the camera.

import { keyX, keyZ } from '@/core/grid';
import { defineScene } from '@/app/ready/scene';
import { STEPS } from '@/ui/lights/guide/steps';
import { stallTown } from './first-sale.scene';
import { pastMarks } from './settlers.scene';

/** The steps a town at its first ripe crop is past: every step listed before `ripe`, but the ripe notes. */
export const PAST_RIPE: readonly string[] = STEPS.slice(0, STEPS.findIndex((s) => s.id === 'ripe'))
  .map((s) => s.id)
  .filter((id) => id !== 'town-ripe');

export default defineScene({
  id: 'ripe',
  name: 'Something is ripe',
  sees: 'Chapter 2, the first Stall at work and gold on the bar: a crop is ripe, its bubble in front of the camera and the guide\'s arrow standing over it: "Something is ripe. Tap its bubble to gather it."',
  from: 'night',
  make({ st, state, look }) {
    stallTown(st);
    // On past the first sale until a crop is ripe (at most four minutes).
    for (let i = 0; i < 240 && (st.e.gold <= 0 || st.e.ripe().length === 0); i++) st.tick(1);
    pastMarks(state, PAST_RIPE);
    const r = st.e.ripe()[0];
    return r ? { x: keyX(r.at) + 0.5, z: keyZ(r.at) + 0.5, zoom: 2.6 } : look;
  },
});
