// The swivel gun (Fighting, order 08a): a quick small gun on her rail that cuts grapnels. Bears all round. Reach 6 (5 till 2026-12-15),
// laid in 1.0 s, reloaded in 2.0 s. Two of its hits count as one on a hull; one hit cuts a boarder's grapnels at once
// and holds it off 10 s (the duel's own rule for a cut). 120 gold at her pier (1.5 minutes of the town's gold).
// Under her hand (order 10a): a wide circle of 1.4 where her hand points (a quick scatter at close quarters), loaded again in 4 s.
import { defineGun } from '../define';

export default defineGun({
  name: 'swivel',
  price: 120,
  fits: ['first', 'cog', 'galleon', 'pathfinder', 'frigate', 'ironclad', 'bellship', 'greenship', 'explorer', 'steamer'],
  reach: 7.5,
  bears: { kind: 'round' },
  lay: 1.0,
  reload: 2.0,
  circle: 1.4,
  handReload: 4,
  hit: { hull: 0.5, cuts: true },
});
