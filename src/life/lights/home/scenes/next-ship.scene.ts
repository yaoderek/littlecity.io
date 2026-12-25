// The next goal (Home 33): `?empire=new&ready=next-ship`. Chapter 3, her boat mended at her pier, a shipyard with its small
// house, 360 gold and 19 Blocks: Missions says what the cog still wants ("Cog: 240 more gold, 6 more Blocks").
import { defineScene } from '@/app/ready/scene';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { buildTier, siteLook } from '@/life/lights/ships/scenes/tiers';
import { byDay, writtenShip } from '@/life/lights/ships/scenes/yard-kit';

export default defineScene({
  id: 'next-ship',
  name: 'The next ship, always in sight',
  sees: 'A shipyard with its small house, a skiff of hers off it. In Missions, what the next ship still wants: “Cog: 240 more gold, 6 more Blocks”. Build it, and the line goes on to the frigate: the gold to unlock her.',
  from: 'voyage',
  make({ st, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    st.grant({ setGold: 3000, setBlocks: 60 });
    const site = buildTier(st, 2) ?? buildTier(st, 2, 2);
    if (!site) throw new Error('next-ship: no place near home for a slip and its small house');
    writtenShip(st, 'skiff');
    st.grant({ setGold: 360, setBlocks: 19 });
    st.look();
    const at = siteLook(site, 1);
    return { x: at.x, z: at.z, zoom: Math.max(look.zoom, 2.4) };
  },
  up: byDay,
});
