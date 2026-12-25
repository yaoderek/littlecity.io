// A ruin to be mended (Home 35): `?empire=new&ready=ruin-glasshouse`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { atRuin } from './observatory.scene';

export default defineScene({
  id: 'ruin-glasshouse',
  name: 'A ruin worth mending: the Glasshouse',
  sees: 'The Glasshouse in ruins, 90 Blocks in hand. Click it: it goes up in two seconds and pays gold, and 0.4 gold a second is added to her rate.',
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'glasshouse'),
});
