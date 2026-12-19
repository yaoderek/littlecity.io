// `?empire=new&ready=shipyard` (Sea 34): a first shipyard of four Docks and gold for a skiff, nothing else open.
// Chapter 3, her boat mended at her pier, the slip built by real edits near the fire (./tiers.ts, as yard-small),
// 250 gold and 40 Blocks; no card open and nothing in hand, so the yard is met as a player meets it: point at it (it
// glows, the hand, its "Shipyard" tag), click it (its card: the slip free, the skiff's tile to build, the cog's locked
// with "Needs a small house at the yard" and "Show me").
import { defineScene } from '@/app/ready/scene';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { buildTier, siteLook } from './tiers';

export default defineScene({
  id: 'shipyard',
  name: 'A first shipyard to click',
  sees: 'A slip of four Docks out from the shore, 250 gold, nothing open: point at it and it glows with a “Shipyard” tag; click it and its card opens on the free slip, the skiff to build and the cog locked till a small house stands.',
  from: 'voyage',
  make({ st, seed, look }) {
    tellSea(st);
    if (!st.e.boat.pier) herPier(st, seed);
    const site = buildTier(st, 1) ?? buildTier(st, 1, 2);
    if (!site) throw new Error('shipyard: no place near home for a slip of four Docks');
    st.grant({ setGold: 250, setBlocks: 40 });
    st.look();
    const at = siteLook(site, 0.5);
    return { x: at.x, z: at.z, zoom: Math.max(look.zoom, 2.4) };
  },
});
