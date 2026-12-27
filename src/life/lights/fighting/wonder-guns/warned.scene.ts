// `?empire=new&ready=warned` (Fighting 45): her first boat just out of reach of the Star Fortress's guns, her bow to it.
import { defineScene } from '@/app/ready/scene';
import { offWonder } from '../../wonders/world-tree.scene';
import { inTheDay } from '../day';

export default defineScene({
  id: 'warned',
  name: 'Warning shots',
  sees: 'At the helm of her first boat by day, the Star Fortress ahead, just out of reach of its guns. Hold W: its first shots fall short, between the walls and her, each with a red circle where it will land, and nearer as she comes on. Turn away inside ten seconds and she gets away whole. Stay, and they fire in earnest: wide from far off, surely close in.',
  from: 'voyage',
  make: (kit) => (inTheDay(kit.state), offWonder(kit, 'star-fortress', 56, 227) ?? kit.look),
  up: (lc) => void lc.sea?.takeHelm(),
});
