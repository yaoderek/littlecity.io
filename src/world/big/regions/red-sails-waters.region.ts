// The Red Sails' Waters (World 08): block (1,2), south-east of the near sea, round the Star Fortress. Owner: World.
//
// The raiders' sea: low islands of red rock and sand (height 4 or less), brick houses with red roofs, the Red Sails'
// outposts on the way in to their fortress. Three outposts guard it (src/life/lights/places/outpost), two armed
// watchtowers, a raider camp, and Red Harbour, their market town, friendly to her once the Red Gate is hers. The
// region is hers when the Star Fortress is lit and every outpost taken (@/empire/lights/places/territory.ts).
//
// A guarded wonder's outposts may stand inside its 24-column ring (./places.test.ts); nothing else may.

// (World 09) Every place's turn is set here, so its pier faces the water and the island of its chain
// (../geography/chains.ts) lies behind it; `afloat` ones stand in open water.

import { defineRegion } from './region';

export default defineRegion({
  id: 'red-sails-waters',
  block: [1, 2],
  wonder: 'star-fortress',
  palette: [2, 6],
  places: [
    { id: 'red-harbour', kind: 'red-harbour', variant: 0, x: 460, z: 560, turn: 0, mirror: false, signature: true },
    { id: 'red-gate', kind: 'outpost', variant: 1, x: 360, z: 540, turn: 0 },
    { id: 'cinder-point', kind: 'outpost', variant: 0, x: 300, z: 640, turn: 3 },
    { id: 'tallow-rock', kind: 'outpost', variant: 0, x: 440, z: 690, turn: 0 },
    { id: 'ember-watch', kind: 'watchtower', variant: 1, x: 400, z: 580, turn: 0 },
    { id: 'ash-watch', kind: 'watchtower', variant: 1, x: 480, z: 640, turn: 1 },
    { id: 'scorch-bay', kind: 'raider-camp', variant: 0, x: 300, z: 740, turn: 0 },
    { id: 'rust-cove', kind: 'fishing-village', variant: 1, x: 290, z: 590, turn: 3 },
    { id: 'burnt-galley', kind: 'wreck', variant: 1, x: 420, z: 740, afloat: true },
    { id: 'cinnabar', kind: 'small-island', variant: 3, x: 480, z: 740, chest: true, afloat: true },
    { id: 'exiles-hut', kind: 'lone-house', variant: 0, x: 360, z: 740, turn: 0 },
  ],
  roads: [],
  buoys: [],
  title: { x: 440, z: 612 },
});
