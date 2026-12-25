// A ruin to be mended (Home 35): `?empire=new&ready=ruin-sundial`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { atRuin } from './observatory.scene';

export default defineScene({
  id: 'ruin-sundial',
  name: "A ruin worth mending: the Giant's Sundial",
  sees: "The Giant's Sundial in ruins, 90 Blocks in hand. Click it: it goes up in two seconds and pays gold, and click it again: a quarter of the day goes by.",
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'sundial'),
});
