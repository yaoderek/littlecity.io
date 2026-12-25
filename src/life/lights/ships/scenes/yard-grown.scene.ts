// `?empire=new&ready=yard-grown` (Sea 24): a shipyard grown to its fourth tier, as a player grows it: the slip of four
// Docks, the small house behind it, the slip run out to six, the dock along the shore beside its head (./tiers.ts).
// Chapter 3, 6,000 gold. Its card is open: the skiff, the cog, the pathfinder and the frigate to build; (Sea 28) its
// ladder four tiers ticked, the tall house next (the galleon), what it opens and "Show me"; the tall house's squares
// pale behind the dock along the shore.
import { defineScene } from '@/app/ready/scene';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { buildTier, openYardCard, siteLook } from './tiers';

export default defineScene({
  id: 'yard-grown',
  name: 'A shipyard grown to its fourth tier',
  sees: 'A shipyard of four tiers (slip run out to six, a small house, a dock along the shore), its card open: four ships to build, its ladder four tiers ticked and the tall house next (the galleon), the tall house’s squares pale on the ground.',
  from: 'voyage',
  make({ st, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 6000, setBlocks: 120 });
    const site = buildTier(st, 4);
    if (!site) throw new Error('yard-grown: no place near home for a shipyard of four tiers');
    st.look();
    const at = siteLook(site, 1.5);
    return { x: at.x, z: at.z, zoom: look.zoom };
  },
  up: openYardCard,
});
