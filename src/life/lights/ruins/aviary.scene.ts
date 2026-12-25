// A ruin to be mended (Home 35): `?empire=new&ready=ruin-aviary`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { atRuin } from './observatory.scene';

export default defineScene({
  id: 'ruin-aviary',
  name: 'A ruin worth mending: the Aviary',
  sees: 'The Aviary in ruins, 90 Blocks in hand. Click it: it goes up in two seconds and pays gold, and a wonder shows on the map (M).',
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'aviary'),
});
