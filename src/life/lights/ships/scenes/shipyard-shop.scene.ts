// `?empire=new&ready=shipyard-shop` (Home 37): the one shipyard's shop. Chapter 3, her boat mended at her pier, a yard of four
// Docks by real edits near the fire (./tiers.ts), a skiff and a cog of hers off it, 3,200 gold and 110 Blocks; its card open.
import { defineScene } from '@/app/ready/scene';
import { herPier, tellSea } from '@/life/lights/sea/scenes';
import { buildTier, openYardCard, siteLook } from './tiers';
import { writtenShip } from './yard-kit';

/** Home with a small shipyard, a skiff and a cog of hers, and this in hand. */
export function shopYard({ st, seed, look }: Parameters<Parameters<typeof defineScene>[0]['make']>[0], gold: number, blocks: number): { x: number; z: number; zoom: number } {
  tellSea(st);
  if (!st.e.boat.pier) herPier(st, seed);
  st.grant({ setGold: gold, setBlocks: 60 });
  const site = buildTier(st, 1) ?? buildTier(st, 1, 2);
  if (!site) throw new Error('shipyard-shop: no place near home for a slip of four Docks');
  writtenShip(st, 'skiff');
  tellSea(st);
  st.look();
  writtenShip(st, 'cog');
  st.grant({ setGold: gold, setBlocks: blocks });
  st.look();
  const at = siteLook(site, 0);
  return { x: at.x, z: at.z, zoom: Math.max(look.zoom, 2.4) };
}

export default defineScene({
  id: 'shipyard-shop',
  name: 'The shipyard’s shop',
  sees: 'A shipyard of four Docks, its shop open: every ship there is, small to great. The skiff and the cog in colour, to build; the rest dark shapes, each with the gold that unlocks it and what each costs after. She has 3,200 gold: unlock the frigate and her drawing unrolls.',
  from: 'voyage',
  make: (kit) => shopYard(kit, 3200, 110),
  up: openYardCard,
});
