// `?empire=new&ready=war-gunboats` (Fighting 47).
import { defineScene } from '@/app/ready/scene';
import { squadronScene } from './war-darts.scene';

export default defineScene({
  id: 'war-gunboats',
  name: 'Two gunboats',
  sees: 'At the helm of her frigate, a cog astern: two iron gunboats run round her weaving and turn about, their guns swinging after her.',
  from: 'voyage',
  make: (kit) => squadronScene(kit, 'gunboats', ['frigate', 'cog'], { hull: 1, guns: 1, sails: 0 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
