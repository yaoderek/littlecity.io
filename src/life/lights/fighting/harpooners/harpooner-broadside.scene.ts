// `?empire=new&ready=harpooner-broadside` (Fighting 47): the great Harpooner lays its broadside on her.
import { defineScene } from '@/app/ready/scene';
import { atSea } from './harpooner.scene';

export default defineScene({
  id: 'harpooner-broadside',
  name: 'The great Harpooner’s broadside',
  sees: 'At the helm of her frigate, another and two cogs astern: the great black ship turns its side to her, six rounds show on the water where she will be, its guns go one after another and the balls fall into them. The two small ones circle and wait their turn. Steer out of the rounds.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'salvo', ['frigate', 'frigate', 'cog', 'cog'], { hull: 1, guns: 1, sails: 1 }),
  up: (lc) => void lc.sea?.takeHelm(),
});
