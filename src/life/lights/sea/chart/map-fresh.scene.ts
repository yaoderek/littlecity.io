// `?empire=new&ready=map-fresh` (World 16): the map open on a fresh voyage (chapter 3, her boat mended at her berth).
// Home and what is round it, nothing far: no town, no fort, no Red Sails' outpost or sail, no region's name, no goal star.

import { defineScene } from '@/app/ready/scene';

export default defineScene({
  id: 'map-fresh',
  name: 'The map, nothing far found',
  sees: 'The world map open over home on a fresh voyage: her island, her house with “Home” beside it, the wreck she found and the mist all round. Nothing she has not found is marked.',
  from: 'voyage',
  make: (kit) => ({ x: kit.st.fire.x + 0.5, z: kit.st.fire.z + 0.5, zoom: 0.16 }),
});
