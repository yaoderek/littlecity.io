// The bow chaser (Fighting, order 08a): a gun in her bow that fires ahead when she is chasing. Bears within 35°
// of her bow, where the long gun cannot; never off her side. Reach 9, laid in 2.0 s, reloaded in 5.0 s, one hit a
// ball. 150 gold at her pier (1.9 minutes of the town's gold at the Flag, 1.30 g/s).
import { defineGun } from '../define';

export default defineGun({
  name: 'bow-chaser',
  price: 150,
  fits: ['first', 'cog', 'galleon'],
  reach: 9,
  bears: { kind: 'bow', arc: 35 },
  lay: 2.0,
  reload: 5.0,
  hit: { hull: 1, cuts: false },
});
