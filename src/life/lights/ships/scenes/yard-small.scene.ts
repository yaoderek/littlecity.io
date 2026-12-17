// `?empire=new&ready=yard-small` (Sea 24): the first shipyard, four Docks two by two out from the shore. Chapter 3,
// her boat mended at her pier, the slip built by real edits near the fire (./tiers.ts), 600 gold and 40 Blocks. Its
// card is open: the skiff to build; (Sea 28) at its foot "Grow your shipyard", its ladder of five tiers (the first
// ticked; the small house next, the cog beside it; the rest faint), what the small house opens and "Show me"; the
// small house's four squares pale on the ground behind the slip. Room for every tier where there is one (seed 7),
// else for the slip and its small house (seed 12: the later parts then go beside the yard where they fit).
import { defineScene } from '@/app/ready/scene';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { buildTier, openYardCard, siteLook } from './tiers';

export default defineScene({
  id: 'yard-small',
  name: 'The first shipyard: four Docks',
  sees: 'A slip of four Docks out from the shore, its card open: the skiff to build, then “Grow your shipyard” and its ladder of five tiers, the first ticked, the small house next with “Show me”, its squares pale behind the slip.',
  from: 'voyage',
  make({ st, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 600, setBlocks: 40 });
    const site = buildTier(st, 1) ?? buildTier(st, 1, 2);
    if (!site) throw new Error('yard-small: no place near home for a slip of four Docks');
    st.look();
    const at = siteLook(site, 0);
    return { x: at.x, z: at.z, zoom: Math.max(look.zoom, 2.6) };
  },
  up: openYardCard,
});
