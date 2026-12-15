// Light it, the plain way (Slice 01): `?empire=new&ready=light-it`. The voyage's scene (chapter 3), her first boat
// fitted out at the helm, lying off number 2 (a plain lighthouse) with Firstlight lit behind her and 2,000 gold:
// over it the one tag "Light it · 600 gold". E with the gold lights it at once, the mist clears round it, and its
// gift is named. WRITTEN into the save (firstlight.scene.ts, `lieOff`): number 1 lit without its gift, her gold.
//
// The old ready links of the carried price (`dry-lamp`, `price`, `price-blocks`) open this one (their files beside it).

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { lieOff } from '../firstlight/firstlight.scene';

/** The lighthouse she lies off, and her gold. */
export const N = 2;
export const GOLD = 2000;

export const lightIt = (kit: SceneKit): SceneKit['look'] => lieOff(kit, { n: N, gold: GOLD, lit: [1] });

export default defineScene({
  id: 'light-it',
  name: 'Light it',
  sees: 'Her first boat at the helm, lying off number 2 with 2,000 gold, Firstlight lit behind her: the tag "Light it · 600 gold" over it. E: lit at once, the mist clears round it, its gift named.',
  from: 'voyage',
  make: lightIt,
  up: (lc) => void lc.sea?.takeHelm(),
});
