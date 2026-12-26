// What she takes back (Home 40): `?empire=new&ready=take-back` (the town: src/app/ready/take-back-town.ts).

import { defineScene } from '@/app/ready/scene';
import { takeBackTown } from '@/app/ready/take-back-town';

export default defineScene({
  id: 'take-back',
  name: 'What she takes back',
  sees: 'Her harbour with every special building standing once. Right-click any of them, anywhere on it, with a piece in hand or nothing: the whole building flies back to the bar, ready to be set down again. Ctrl+Z does it for the last thing built.',
  from: 'shipyard-town',
  make: takeBackTown,
});
