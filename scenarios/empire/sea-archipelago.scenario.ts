// Empire's giant map (design sections 8.1, 8.3, 9.5): a grown home town in the middle of a hand-made
// sea, three neighbours built up (the forest, the shoals, the plain), more islands out to the horizon,
// a little mist, ships and things afloat. From the builder's view, drawn back to six regions, from the
// helm at water level, at dusk, the chart, and the reveal as the sea first opens.
//
//   npm run shots -- 'empire/sea*'

import { scenario, type TownBuilder } from '@/scenario';
import { growTown } from '@/townmaker/index';
import { canApply } from '@/world/world';

const HOME = 7;

/** The home island's grown town, every legal edit of it. */
function grow(b: TownBuilder): void {
  for (const e of growTown(b.terrain, HOME)) if (canApply(b.world, b.terrain, e).ok) b.edit(e);
}

export default scenario({
  name: 'sea-archipelago',
  seed: HOME,
  terrain: 'generated',
  terrainGen: 2,
  startingTrees: true,
  about: "Empire's giant map: a home town on one sea with its neighbours, ships, mist and the chart.",
  build: grow,
  sea: {
    regions: [
      { at: [1, 0], seed: 41, town: 0.55 },
      { at: [-1, 1], seed: 52, town: 0.3 },
      { at: [0, -1], seed: 63, town: 0.8 },
      { at: [1, 1], seed: 74 },
      { at: [-1, -1], seed: 85 },
      { at: [2, -1], seed: 96, town: 0.4 },
    ],
    fill: 7,
    varied: true,
    mist: [[-3, 2], [-3, 3], [-2, 3], [-4, 2], [-4, 3], [-4, 1], [3, 3], [4, 3], [4, 4], [3, 4]],
    vessels: [
      { kind: 'galleon', x: 52, z: 30, heading: 200, sail: 1, speed: 6, lit: true },
      { kind: 'cog', x: 20, z: 50.5, heading: 90, sail: 1, speed: 4 },
      { kind: 'skiff', x: 46.5, z: 12, heading: 330, sail: 1, speed: 3 },
      { kind: 'trader', x: -1.5, z: 20, heading: 180, sail: 0.6, speed: 2 },
      { kind: 'longship', x: 70, z: -20, heading: 250, sail: 1, speed: 7 },
    ],
    floating: [
      { kind: 'crate', x: 49, z: 22 },
      { kind: 'barrel', x: 50.5, z: 24 },
      { kind: 'bottle', x: 47.5, z: 26 },
      { kind: 'gulls', x: 60, z: 40 },
      { kind: 'rock', x: 45.5, z: 36 },
      { kind: 'whale', x: 66, z: 10 },
      { kind: 'serpent', x: 84, z: 70 },
      { kind: 'fog', x: 30, z: -10 },
      { kind: 'sack', x: 44, z: 30 },
    ],
    eyes: {
      helm: { eye: [44, 1.5, 47], yaw: 330, pitch: -3, fov: 62 },
      'helm-dusk': { eye: [44, 1.5, 47], yaw: 330, pitch: -3, fov: 62 },
    },
    chart: true,
    reveal: { 'reveal-start': 0.6, 'reveal-mid': 2.2 },
    revealSeconds: 6,
    refocus: { 'moved-east': [1, 0] },
  },
  cameras: [
    { name: 'town', yaw: 45, pitch: 35, zoom: 1.6, target: [24, 1, 24] },
    { name: 'neighbours', yaw: 40, pitch: 30, zoom: 0.55, target: [40, 0, 20] },
    { name: 'six', yaw: 45, pitch: 40, zoom: 0.3, target: [24, 0, 24] },
    { name: 'low', yaw: 60, pitch: 14, zoom: 0.8, target: [40, 0, 10] },
    { name: 'helm', yaw: 45, pitch: 35, zoom: 1.6, target: [24, 1, 24] },
    { name: 'helm-dusk', yaw: 45, pitch: 35, zoom: 1.6, target: [24, 1, 24], time: 'dusk' },
    { name: 'dusk', yaw: 45, pitch: 30, zoom: 0.6, target: [36, 0, 24], time: 'dusk' },
    { name: 'chart-all', yaw: 0, pitch: 85, zoom: 0.036, target: [24, 0, 24] },
    { name: 'chart', yaw: 0, pitch: 85, zoom: 0.075, target: [24, 0, 24] },
    { name: 'chart-near', yaw: 20, pitch: 60, zoom: 0.17, target: [30, 0, 30] },
    { name: 'reveal-start', yaw: 45, pitch: 35, zoom: 1.0, target: [24, 1, 24] },
    { name: 'reveal-mid', yaw: 45, pitch: 35, zoom: 0.8, target: [24, 1, 24] },
    { name: 'moved-east', yaw: 45, pitch: 35, zoom: 0.9, target: [64, 1, 24] },
  ],
});
