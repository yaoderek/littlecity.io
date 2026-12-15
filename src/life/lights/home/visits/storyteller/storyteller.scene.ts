// The storyteller, prepared: `?empire=new&ready=storyteller`. The chapter 2 town ('town') with five buildings
// found (those it has not found yet written into the save's `discovered` from its own next-offered list, the
// one thing written straight in), played on to the next dusk, anyone else in town seen off, with the storyteller
// brought (saved as in town, so the reload keeps him): he comes along the
// shore with his lantern on his staff, to sit at the fire. Tap him there: he tells of the almanac's next
// building, ribboned in the almanac and pencilled on the ground.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { SKY_DAY, SKY_START_BEFORE_DUSK } from '@/empire/lights/sky';
import storyteller, { STORYTELLER } from './storyteller.rules';

export default defineScene({
  id: 'storyteller',
  name: 'The storyteller',
  sees: 'Chapter 2 town at dusk, five buildings found: a figure with a lit lantern on a staff walks slowly along the shore toward the fire under a paper tag "A storyteller comes along the shore", and sits at the fire. Tap him: "He tells of …", that building ribboned in the almanac and its plot pencilled.',
  from: 'town',
  make({ st, look }) {
    const snap = st.e.snapshot() as { discovered?: string[] };
    const found = [...(snap.discovered ?? [])];
    // Five found (the town's own next offered, each in turn), unless it has them already.
    for (let i = 0; found.length < STORYTELLER.every && i < 10; i++) {
      const next = st.e.suggestions().map((s) => s.entry).find((x) => !found.includes(x));
      if (!next) break;
      found.push(next);
      st.e = st.fresh({ ...(st.e.snapshot() as object), discovered: found });
    }
    // Into the next dusk (every SKY_DAY after the first, which begins SKY_START_BEFORE_DUSK in), as the light goes.
    const next = Math.ceil((st.play - SKY_START_BEFORE_DUSK) / SKY_DAY) * SKY_DAY + SKY_START_BEFORE_DUSK + 3;
    st.tickTo(next);
    // A dusk with nobody else in town: another visitor there (a tide piece lying on the beach holds the deck
    // till tapped) is seen off with its own act first, so he is the one at the fire.
    const v = contentOf(st.e, storyteller)?.visits;
    if (v && v.now !== null && v.now !== 'storyteller') v.act(v.now);
    if (v && v.now !== 'storyteller') v.bring('storyteller');
    return { ...look, x: st.fire.x + 0.5, z: st.fire.z + 0.5, zoom: 3.2 };
  },
});
