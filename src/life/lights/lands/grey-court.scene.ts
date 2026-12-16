// The Grey Court's scene (World 10): `?empire=new&ready=grey-court`. Her ship at the helm off the Grey Court, the
// high island of the east cut by fjords, her bow to the Court Tower: a mountain coast out of deep water (./highlands.scene.ts `helmIn`).

import { defineScene } from '@/app/ready/scene';
import { helmIn } from './highlands.scene';

export default defineScene({
  id: 'grey-court',
  name: 'The Grey Court',
  sees: 'Her ship at the helm off the Grey Court, by day: a high mountain island out of deep water, fjords cut into it, bare rock and pale tops over a green shore.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'grey-court', 812, 660, 884, 626) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
