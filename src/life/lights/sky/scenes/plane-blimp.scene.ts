// `?empire=new&ready=plane-blimp` (Fighting 48).
import { defineScene } from '@/app/ready/scene';
import { cardUp, runwayTown } from '@/app/ready/runway-kit';

export default defineScene({
  id: 'plane-blimp',
  name: 'The blimp',
  sees: 'The blimp over the strip, the other two hers as well: Fly (F). Slow and long, twelve bombs.',
  from: 'shipyard-town',
  make: (kit) => runwayTown(kit, ['blimp', 'biplane', 'glider'], { gold: 6000, blocks: 200 }),
  up: cardUp,
});
