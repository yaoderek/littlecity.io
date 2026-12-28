// `?empire=new&ready=runway` (Fighting 48).
import { defineScene } from '@/app/ready/scene';
import { cardUp, runwayTown } from '@/app/ready/runway-kit';

export default defineScene({
  id: 'runway',
  name: 'The runway',
  sees: 'Her runway stands, no plane on it yet, and its card is open with gold enough for the glider: Build it, then Fly.',
  from: 'shipyard-town',
  make: (kit) => runwayTown(kit, [], { gold: 1600, blocks: 60 }, true),
  up: cardUp,
});
