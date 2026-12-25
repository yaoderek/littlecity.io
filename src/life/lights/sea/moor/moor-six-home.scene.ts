// `?empire=new&ready=moor-six-home` (Sea 47): the same six at her own pier.

import { defineScene } from '@/app/ready/scene';
import { inTheDay } from '@/life/lights/fighting/day';
import { homeBerth } from '../scenes';
import { pierBy, sixAt } from './moor-kit';

export default defineScene({
  id: 'moor-six-home',
  name: 'Mooring: six ships at home',
  sees: 'By day: five ships of mixed sizes lying at her home pier, her sixth at the helm off it with "Moor" on the water. E: she sails in beside them; none of the five moves.',
  from: 'fleet',
  make(kit) {
    inTheDay(kit.state);
    const b = homeBerth(kit.st, kit.seed);
    const p = pierBy(kit.st, b.x, b.z);
    return p ? sixAt(kit, p.x, p.z) : kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
