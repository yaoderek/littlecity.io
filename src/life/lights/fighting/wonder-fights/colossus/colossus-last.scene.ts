// `?empire=new&ready=colossus-last` (Fighting 60): the Colossus with one chain left, its wrist's, at its worst. As the fight's scene
// (./colossus-fight.scene.ts), both ankles free already: it wakes for her, roars, and whirls its ball.

import { defineScene } from '@/app/ready/scene';
import { atColossus } from './colossus-fight.scene';

export default defineScene({
  id: 'colossus-last',
  name: 'The Colossus, one chain left',
  sees: 'At the helm of her cog off the Colossus, two of its three chains broken. It wakes and whirls the ball round over its head in a widening circle, a wide round drawn on the water, and lets it go: sail out. Then it hardly rests: slams in threes along her way, the sweep straight back, the stamp twice, its hand. Fire at the ball while it lies in the sea.',
  from: 'voyage',
  make: (kit) => atColossus(kit, { x: 2, z: -28 }, undefined, { west: 1, east: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
