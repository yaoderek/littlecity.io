// A ruin to be mended (Home 35): `?empire=new&ready=ruin-arena`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { atRuin } from './observatory.scene';

export default defineScene({
  id: 'ruin-arena',
  name: 'A ruin worth mending: the Arena',
  sees: 'The Arena in ruins, 90 Blocks in hand. Click it: it goes up in two seconds and pays gold, and 120 gold a minute are added to her rate.',
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'arena'),
});
