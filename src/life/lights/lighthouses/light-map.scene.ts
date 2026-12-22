// The lights on the map: `?empire=new&ready=light-map`. Four lit (WRITTEN): Firstlight, the Fallen Tower and two
// wonders; Wreckers' Rock is the goal.
import { defineScene } from '@/app/ready/scene';
import { CATHEDRAL, TREE } from './light-wonder.scene';
import { lieOff, writeLit } from './scenes';

export default defineScene({
  id: 'light-map',
  name: 'The lights on the map',
  sees: 'The map with four lights lit, glowing and joined by a line of light; Wreckers\' Rock dark and ringed, the goal; by the Great Lighthouse "2 of 6". Click a lit one: "Travel here", and she is there.',
  from: 'voyage',
  make: (kit) => {
    const look = lieOff(kit, { n: 1, lit: [1, 3, TREE, CATHEDRAL] });
    writeLit(kit, [], [4]);
    const lights = kit.st.e.lighthouses().filter((l) => l.state === 'lit' || l.n === 4 || l.step === 'great');
    const mid = (of: (l: (typeof lights)[number]) => number): number => (Math.min(...lights.map(of)) + Math.max(...lights.map(of))) / 2;
    return lights.length ? { x: mid((l) => l.x), z: mid((l) => l.z), zoom: 0.047 } : look;
  },
});
