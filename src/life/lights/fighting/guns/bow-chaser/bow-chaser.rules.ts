// The bow chaser (Fighting, order 08a): a gun in her bow that fires ahead when she is chasing. Bears within 35°
// of her bow, where the long gun cannot; never off her side. Reach 11 (9 till 2026-12-15), laid in 2.0 s, reloaded in 5.0 s, one hit a
// ball. 150 gold at her pier (1.9 minutes of the town's gold at the Flag, 1.30 g/s).
// Under her hand (order 10a): a tighter circle of 0.8 where her hand points (one gun, laid along her keel), loaded again in 9 s.
import { defineGun } from '../define';

export default defineGun({
  name: 'bow-chaser',
  price: 150,
  fits: ['first', 'cog', 'galleon', 'pathfinder', 'frigate', 'ironclad', 'bellship', 'greenship', 'explorer', 'steamer'],
  reach: 11,
  bears: { kind: 'bow', arc: 35 },
  lay: 2.0,
  reload: 5.0,
  circle: 0.8,
  handReload: 9,
  hit: { hull: 1, cuts: false },
});
