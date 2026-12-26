// `?empire=new&ready=glider-night` (Fighting 41): ./glider.scene.ts by night.
import { defineScene } from '@/app/ready/scene';
import { inThe } from '@/life/lights/fighting/day';
import { offTown } from './glider.scene';

export default defineScene({
  id: 'glider-night',
  name: 'The glider by night, off an enemy town',
  sees: 'As the scene glider, by night: Red Gate with its lamps lit, three guns ashore and a sloop on watch.',
  from: 'launch',
  make(kit) {
    const look = offTown(kit, 'glider-night', 'red-gate', 'red-sails-waters', 40);
    inThe(kit.state, 'night', 0.12);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
