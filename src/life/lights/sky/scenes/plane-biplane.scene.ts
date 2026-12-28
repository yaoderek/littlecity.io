// `?empire=new&ready=plane-biplane` (Fighting 48).
import { defineScene } from '@/app/ready/scene';
import { cardUp, runwayTown } from '@/app/ready/runway-kit';

export default defineScene({
  id: 'plane-biplane',
  name: 'The biplane',
  sees: 'The biplane on the strip, the glider in the hangar: Fly (F). WASD, hold the click for the guns, Space a bomb, Shift faster.',
  from: 'shipyard-town',
  make: (kit) => runwayTown(kit, ['biplane', 'glider'], { gold: 3000, blocks: 120 }),
  up: cardUp,
});
