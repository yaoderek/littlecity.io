// A ruin to be mended (Home 35): `?empire=new&ready=ruin-carillon`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { atRuin } from './observatory.scene';

export default defineScene({
  id: 'ruin-carillon',
  name: 'A ruin worth mending: the Carillon',
  sees: 'The Carillon in ruins, 90 Blocks in hand. Click it: it goes up in two seconds and pays gold, and its bells play, and again four times a day.',
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'carillon'),
});
