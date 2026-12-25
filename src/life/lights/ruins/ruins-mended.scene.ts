// All nine ruins mended, side by side near home (Home 35): `?empire=new&ready=ruins-mended`.
import { defineScene } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { allRuins } from './ruins.scene';

export default defineScene({
  id: 'ruins-mended',
  name: 'All nine ruins mended, side by side',
  sees: 'The nine buildings standing, three by three near home: what each looks like by day and by night.',
  from: 'town' satisfies SceneId,
  make: (kit) => allRuins(kit, true),
});
