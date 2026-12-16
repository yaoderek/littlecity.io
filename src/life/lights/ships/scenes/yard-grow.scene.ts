// `?empire=new&ready=yard-grow` (Sea 24): the guide's "Grow your shipyard". Chapter 3, her boat mended at her pier,
// a slip of four Docks out from the shore (./tiers.ts), a skiff of hers launched from it and lying idle (WRITTEN, as
// ./yard-kit.ts writes one), her helm taken before (the guide's memory): the note asks for a small house behind the
// slip, the House is ringed on the bar, and its four squares lie pale on the ground behind the slip.
import { defineScene } from '@/app/ready/scene';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { keptOf, STEPS, taughtBefore } from '@/ui/lights/guide/steps';
import { buildTier, siteLook } from './tiers';
import { writtenShip } from './yard-kit';

export default defineScene({
  id: 'yard-grow',
  name: 'Grow your shipyard',
  sees: 'A slip of four Docks with a skiff of hers lying off it: the guide asks “Grow your shipyard: a small house behind its slip”, the House ringed, its four squares pale on the ground behind the slip.',
  from: 'voyage',
  make({ st, state, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 400, setBlocks: 20 });
    // (Slice 04f) Room for every tier where there is one; else for the slip and its small house only (seed 12 has no
    // place for every tier by the fire).
    const site = buildTier(st, 1) ?? buildTier(st, 1, 2);
    if (!site) throw new Error('yard-grow: no place near home for a slip of four Docks');
    writtenShip(st, 'skiff');
    st.look();
    state.guide = keptOf({ taught: new Set([...taughtBefore(STEPS, 3), 'boat-mend', 'dock', 'dock-click', 'set-sail', 'bread-sold', 'yard-part', 'yard-ship', 'fleet-helm']), showing: null, shownFor: 0 }, false);
    const at = siteLook(site, -0.5);
    return { x: at.x, z: at.z, zoom: Math.max(look.zoom, 2.4) };
  },
});
