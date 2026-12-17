// The whirlpool's prepared scene: `?empire=new&ready=whirlpool`. Her frigate at the helm by day with a cog of hers
// astern, in the deep water east of the Strait's islands, the Maw 24 columns off her bow: its water turning and
// sinking to a dark eye, foam arms winding in, spray bursting off its lip. Sail on and the current takes her round
// and in; turn away under full sail and she escapes. Her cog, following, may be caught.

import { defineScene } from '@/app/ready/scene';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { WHIRLPOOLS } from './whirlpool.rules';

/** Columns from the eye she is laid, and how far off the eye her bow is aimed (so she would skirt its inner part). */
export const WHIRLPOOL_SCENE = { off: 24, aside: 5 } as const;

export default defineScene({
  id: 'whirlpool',
  name: 'A whirlpool',
  sees: 'At the helm of her frigate by day, a cog of hers astern: the Maw 24 columns off her bow, its water turning and sinking to a dark eye, foam arms winding in, spray bursting off its lip. "The Maw, a whirlpool: keep well clear". Sail on and its current carries her round and in (the Missions: keep clear); at its eye a ship is dragged under. Turn away under full sail to escape.',
  from: 'launch',
  make(kit) {
    const p = WHIRLPOOLS.find((w) => w.id === 'maw')!;
    const r = helmScene(kit, 'whirlpool', ['frigate', 'cog'], { x: p.x - WHIRLPOOL_SCENE.off, z: p.z + 3 }, { x: p.x, z: p.z + WHIRLPOOL_SCENE.aside }, { hull: 1, guns: 1, sails: 0 });
    return r ? r.look : kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
