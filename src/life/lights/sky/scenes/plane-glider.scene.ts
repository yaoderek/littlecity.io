// `?empire=new&ready=plane-glider` (Fighting 48).
import { defineScene } from '@/app/ready/scene';
import { cardUp, runwayTown } from '@/app/ready/runway-kit';

export default defineScene({
  id: 'plane-glider',
  name: 'The glider: her first flight',
  sees: 'The glider on the strip, the card open: Fly (F). Her first flight teaches itself in five steps (up, turn, a golden cloud, a bomb on the raft, land); X leaves it.',
  from: 'shipyard-town',
  make: (kit) => runwayTown(kit, ['glider'], { gold: 1600, blocks: 60 }, true),
  up: cardUp,
});
