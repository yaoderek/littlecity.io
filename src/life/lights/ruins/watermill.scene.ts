// A ruin to be mended (Home 35): `?empire=new&ready=ruin-watermill`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { atRuin } from './observatory.scene';

export default defineScene({
  id: 'ruin-watermill',
  name: 'A ruin worth mending: the Water Mill',
  sees: 'The Water Mill in ruins, 90 Blocks in hand. Click it: it goes up in two seconds and pays gold, and 2 Blocks a minute are added to her rate.',
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'watermill'),
});
