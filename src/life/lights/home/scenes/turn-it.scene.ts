// R turns what stands (Home 40): `?empire=new&ready=turn-it`. The town of `take-back`, nothing in hand.

import { defineScene } from '@/app/ready/scene';
import { takeBackTown } from '@/app/ready/take-back-town';

export default defineScene({
  id: 'turn-it',
  name: 'R turns it',
  sees: 'Her harbour with every building standing, nothing in hand. Point at a house, a stall, a windmill, a cannon, a dock, the steps or any building laid whole: "R turn" and "take back" stand by the pointer. R: it hops and comes round a quarter; Ctrl+Z turns it back. The dry dock and the forts on the water have no room to: they shake their heads.',
  from: 'shipyard-town',
  make: (kit) => ({ ...takeBackTown(kit), zoom: 2.2 }),
});
