// The torchmen (Fighting 03a, moved into the raiders' slot by 07a): today's raiders. Striped sails, the town's
// bell, pairs with torches for her nearest buildings and one pair for her gold; one raider for every 8 people
// (2 to 12), a longship for every four (1 to 3); the first raid three men in one ship for one building. Three
// hits sink a longship. They come at every raid, the others' odds against theirs (1). Their numbers are 03a's,
// in the shared RAID (other areas read them), so nothing of them changed in the move.

import { raidSize, defineRaider } from '@/empire/lights/fighting/raids';
import { RAID_SHAPE } from '@/empire/lights/fighting/raid-plan';
import { RAID } from '@/empire/lights/tuning';

export default defineRaider({
  name: 'torchmen',
  comes: 'raid',
  odds: () => 1,
  size: raidSize,
  shape: RAID_SHAPE,
  call: 'bell',
  steal: { share: RAID.stealShare, most: RAID.stealMax, firstMost: RAID.firstStealMax },
  lines: { coming: 'torchmen.coming', comingEmpty: 'torchmen.comingEmpty' },
});
