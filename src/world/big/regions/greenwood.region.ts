// The Greenwood (World 07): block (1,0), east of the near sea, round the World Tree. Owner: World.
//
// Big wooded islands and river mouths; wood houses with red roofs (the half-timbered style, its walls peach, cream,
// yellow or salmon); woodcutters and charcoal burners. Its islands are grass from height 2 to 6, so pines grow on
// the hills and groves in the flats (src/rules/roles/R-P01.tree-species.rule.ts). The pattern every region's card
// copies: ten places picked by hand on the way out to its wonder, each one plain thing.
//
// Moved from the order's table: Fern Isle 4 columns east, (484, 34) to (488, 34), to lie 24 clear of the World
// Tree's box.

// (World 09) Every place's turn is set here, so its pier faces the water and the island of its chain
// (../geography/chains.ts) lies behind it; `afloat` ones stand in open water.

import { defineRegion } from './region';

export default defineRegion({
  id: 'greenwood',
  block: [1, 0],
  wonder: 'world-tree',
  palette: [6, 5, 0, 2],
  places: [
    { id: 'greenhaven', kind: 'greenhaven', variant: 0, x: 304, z: 48, turn: 0, mirror: false, signature: true },
    { id: 'alder-cove', kind: 'fishing-village', variant: 0, x: 468, z: 214, turn: 1 },
    { id: 'mill-landing', kind: 'trading-post', variant: 0, x: 296, z: 190, turn: 3 },
    { id: 'charcoal', kind: 'lone-house', variant: 0, x: 288, z: 236, turn: 0 },
    { id: 'timber-barge', kind: 'wreck', variant: 0, x: 424, z: 200, afloat: true },
    { id: 'fern-isle', kind: 'small-island', variant: 0, x: 488, z: 34, chest: true, afloat: true },
    { id: 'mossback', kind: 'small-island', variant: 1, x: 386, z: 232, chest: false, afloat: true },
    { id: 'old-sawmill', kind: 'ruin', variant: 0, x: 340, z: 226, turn: 0 },
    { id: 'green-stones', kind: 'shrine', variant: 0, x: 330, z: 112, turn: 0 },
    { id: 'fallen-watch', kind: 'watchtower', variant: 0, x: 436, z: 20, turn: 2 },
    { id: 'otter-reef', kind: 'reef', variant: 2, x: 356, z: 180, afloat: true },
    { id: 'gull-arch', kind: 'stack', variant: 1, x: 314, z: 150, turn: 1, mirror: false, afloat: true },
  ],
  roads: [],
  buoys: [],
});
