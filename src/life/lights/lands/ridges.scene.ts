// The ridges' scene (World 17): `?empire=new&ready=ridges`. Her ship at the helm in the Upside-Down City's gulf, close
// under the Hanging Crags, her bow to the crest west of the Hangman: the finest range of the chart, its steep side falling
// sheer to the water, a spur and its green valley beside it (./highlands.scene.ts `helmIn`).

import { defineScene } from '@/app/ready/scene';
import { helmIn } from './highlands.scene';

export default defineScene({
  id: 'ridges',
  name: 'Mountain ridges',
  sees: 'Her ship at the helm close under the Hanging Crags, by day: a jagged crest of snowy peaks, its steep side sheer to the water, spurs running down to the shore with green valleys between (move the mouse up for the skyline).',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'ridges', 690, 112, 700, 60) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
