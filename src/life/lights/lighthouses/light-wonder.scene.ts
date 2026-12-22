// A wonder's light: `?empire=new&ready=light-wonder`. The near sea's three lit and two wonders (WRITTEN), at the helm at
// the World Tree's foot: nothing holds it yet (its fight is Fighting 25's), so E lights it.
import { defineScene } from '@/app/ready/scene';
import { lieOff } from './scenes';

/** The lights' numbers (src/world/big/lighthouses.ts WONDER_N: the chart's order). */
export const TREE = 12, UPSIDE_DOWN = 13, CATHEDRAL = 14, SKY_VILLAGE = 15, BABEL = 16, SEA_WALL = 17;

export default defineScene({
  id: 'light-wonder',
  name: 'Light a wonder',
  sees: 'At the helm at the World Tree\'s foot, two other wonders already lit: "Light it". E: its lantern burns, its beam sweeps, the mist rolls back off the whole tree, and its picture comes up with three of the Great Lighthouse\'s six rays burning.',
  from: 'voyage',
  make: (kit) => lieOff(kit, { n: TREE, lit: [1, 3, 4, CATHEDRAL, SKY_VILLAGE] }),
  up: (lc) => void lc.sea?.takeHelm(),
});
