// The Stilt Shallows (World 15): block (0,1), west of the near sea, round the Sky Village. Owner: World.
//
// Warm turquoise water: barrier bars down the west, a great shoal round the Sky Village, sandy keys along the east
// (../geography/chains.ts, "the West Shallows"). Home's harbour lies in the middle of the chart now, and its mouth
// often opens west: these are the first places that way, a short sail out, on the keys' east shore that faces home
// (Derek, 2026-12-18: "if you go in the wrong direction you just end up finding nothing"). Stilt houses in sky blue,
// mint, cream and yellow. Its places are peaceful: a fishing village, a hermit's house, a wreck and a wooded key with
// a chest (its fights are the Red Sails' pair in the lane off it and their lookout on the south shoal).

// Every place's turn is set so its pier faces the water and its key lies behind it; `afloat` ones stand in the shallows.

import { defineRegion } from './region';

export default defineRegion({
  id: 'stilt-shallows',
  block: [0, 1],
  wonder: 'sky-village',
  palette: [4, 3, 5, 0],
  places: [
    { id: 'pelican-key', kind: 'fishing-village', variant: 0, x: 224, z: 318, turn: 3 },
    { id: 'driftwood-house', kind: 'lone-house', variant: 0, x: 206, z: 398, turn: 3 },
    { id: 'sunk-schooner', kind: 'wreck', variant: 0, x: 232, z: 276, afloat: true },
    { id: 'gull-key', kind: 'small-island', variant: 1, x: 230, z: 446, chest: true, afloat: true },
  ],
  roads: [],
  buoys: [],
});
