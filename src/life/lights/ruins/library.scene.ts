// A ruin to be mended (Home 35): `?empire=new&ready=ruin-library`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { atRuin } from './observatory.scene';

export default defineScene({
  id: 'ruin-library',
  name: 'A ruin worth mending: the Drowned Library',
  sees: 'The Drowned Library in ruins, 90 Blocks in hand. Click it: it goes up in two seconds and pays gold, and a hidden place shows on the map (M).',
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'library'),
});
