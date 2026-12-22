// The Great Lighthouse wakes: `?empire=new&ready=great-wakes`. Five wonders lit (WRITTEN), at the helm at the foot of a
// sixth: E lights it, and the view goes on to the Great Lighthouse, all its rays burning.
import { defineScene } from '@/app/ready/scene';
import { BABEL, CATHEDRAL, SEA_WALL, SKY_VILLAGE, TREE, UPSIDE_DOWN } from './light-wonder.scene';
import { lieOff } from './scenes';

export default defineScene({
  id: 'great-wakes',
  name: 'The sixth wonder: the Great Lighthouse wakes',
  sees: 'At the helm at the World Tree\'s foot, five wonders lit: "Light it". E lights the sixth, and the view goes on across the sea to the Great Lighthouse, its last ray burning up: "The Great Lighthouse wakes".',
  from: 'voyage',
  make: (kit) => lieOff(kit, { n: TREE, lit: [1, 3, 4, UPSIDE_DOWN, CATHEDRAL, SKY_VILLAGE, BABEL, SEA_WALL] }),
  up: (lc) => void lc.sea?.takeHelm(),
});
