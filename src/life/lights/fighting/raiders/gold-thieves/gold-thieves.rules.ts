// The gold thieves (Fighting 07a): from her third raid on, one raid in four is two men in a skiff (one hit sinks
// it) who carry no torches and go straight for her gold. Ashore 40 s at most; they take a tenth of it, 50 at most.
// A troop or a squad at home that reaches them before they are aboard takes the gold back (raid-plan.ts
// `takenBack`). Their odds are against the torchmen's 1: a third of that is one in four.

import { defineRaider } from '@/empire/lights/fighting/raids';

export default defineRaider({
  name: 'gold-thieves',
  comes: 'raid',
  odds: ({ count }) => (count >= 2 ? 1 / 3 : 0),
  size: () => ({ raiders: 2, ships: 1 }),
  shape: { raidersMin: 2, raidersMax: 2, shipsMax: 1, hull: 1, aims: 'gold', ashoreMost: 40, takenBack: true },
  call: 'bell',
  steal: { share: 0.1, most: 50, firstMost: 50 },
  lines: { coming: 'gold-thieves.coming', comingEmpty: 'gold-thieves.comingEmpty' },
});
