// A ruin to be mended (Home 35): `?empire=new&ready=ruin-bathhouse`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { atRuin } from './observatory.scene';

export default defineScene({
  id: 'ruin-bathhouse',
  name: 'A ruin worth mending: the Bathhouse',
  sees: 'The Bathhouse in ruins, 90 Blocks in hand. Click it: it goes up in two seconds and pays gold, and steam rises from its pool; her ships lying near are mended.',
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'bathhouse'),
});
