// `?empire=new&ready=yard-ladder` (Sea 28): the shipyard's card on a yard of two tiers, as a player has it after her
// first ship and the small house. Chapter 3, her boat mended at her pier, the slip of four Docks and the small house
// behind it built by real edits near the fire (./tiers.ts), a skiff of hers lying off it, 3,000 gold and 40 Blocks. Its
// card is open: the skiff and the cog to build; "Grow your shipyard" and its ladder (four Docks and a small house
// ticked; the slip of six Docks next, the pathfinder beside it; a dock along the shore and a tall house faint), what
// running the slip out opens, and "Show me"; the slip's next four rows pale on the water past its end.
import { defineScene } from '@/app/ready/scene';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { buildTier, openYardCard, siteLook } from './tiers';
import { writtenShip } from './yard-kit';

export default defineScene({
  id: 'yard-ladder',
  name: 'The shipyard’s ladder',
  sees: 'A shipyard of two tiers (four Docks and a small house), its card open: the skiff and the cog to build, then its ladder of five tiers, two ticked, the slip of six Docks next with “Show me”, its squares pale on the water past the slip.',
  from: 'voyage',
  make({ st, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 3000, setBlocks: 40 });
    const site = buildTier(st, 2) ?? buildTier(st, 2, 2);
    if (!site) throw new Error('yard-ladder: no place near home for a slip and its small house');
    writtenShip(st, 'skiff');
    st.look();
    const at = siteLook(site, 1);
    return { x: at.x, z: at.z, zoom: Math.max(look.zoom, 2.4) };
  },
  up: openYardCard,
});
