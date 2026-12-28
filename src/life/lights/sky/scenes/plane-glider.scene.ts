// `?empire=new&ready=plane-glider` (Fighting 48).
import { defineScene } from '@/app/ready/scene';
import { cardUp, runwayTown } from '@/app/ready/runway-kit';

export default defineScene({
  id: 'plane-glider',
  name: 'The glider',
  sees: 'The glider on the strip, the card open: Fly (F). WASD, a click lets a bomb go, low over the strip lands.',
  from: 'shipyard-town',
  make: (kit) => runwayTown(kit, ['glider'], { gold: 1600, blocks: 60 }),
  up: cardUp,
});
