// The Great Lighthouse's prepared scenes (World 04, Lighthouses 11): `?empire=new&ready=great-lighthouse` (and `&at=dusk`).
// Chapter 3 (from the voyage's scene), her ship lying off the Great Lighthouse in the far sea, on the side
// toward home, her bow to it, the helm taken; the mist cleared round it and its water lit (WRITTEN:
// ./world-tree.scene.ts `offWonder`). Its light is dark and sleeps. Lit: ./great-lit.scene.ts; from far: ./great-far.scene.ts.

import { defineScene } from '@/app/ready/scene';
import { helmLookingOut } from '../sea/missile/scenes/missile.scene';
import { offWonder } from './world-tree.scene';

/** The mouse already moved up so far (degrees): all of it stands in the picture. */
const LOOK_UP = 34;

export default defineScene({
  id: 'great-lighthouse',
  name: 'The Great Lighthouse',
  sees: 'Her ship off the Great Lighthouse in the far sea, at the helm, by day: a mountain of rock with a city climbing its terraces, and on it a tower taller than anything in the world, stepped, red and white, its giant\'s lantern house dark and weathered, birds round it.',
  from: 'voyage',
  make: (kit) => {
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id);
    return offWonder(kit, 'great-lighthouse', Number(new URLSearchParams(globalThis.location?.search ?? '').get('off')) || 200) ?? kit.look;
  },
  up: (lc) => helmLookingOut(lc, LOOK_UP),
});
