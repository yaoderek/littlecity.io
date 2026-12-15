// The Babel Spire's prepared scene (World 04): `?empire=new&ready=babel` (and `&at=dusk`). Chapter 3 (from the
// voyage's scene), her ship lying off the Babel Spire in the far sea, on the side toward home, her bow to it, the
// helm taken; the mist cleared round it and its water lit (WRITTEN: ./world-tree.scene.ts `offWonder`). Its guns
// are not there yet (its gallery ledges stand empty): nothing is fought for.

import { defineScene } from '@/app/ready/scene';
import { offWonder } from './world-tree.scene';

export default defineScene({
  id: 'babel',
  name: 'The Babel Spire',
  sees: 'Her ship off the Babel Spire in the far sea, at the helm, by day: one round tower filling its island, a street winding up the outside in six turns of arcades with a town on every terrace, gallery ledges standing out on three tiers, the summit drum and its lighthouse sixty levels up.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'babel', 44) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
