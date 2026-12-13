// The swivel gun (Fighting, order 08a): a quick small gun on her rail that cuts grapnels. Bears all round. Reach 5,
// laid in 1.0 s, reloaded in 2.0 s. Two of its hits count as one on a hull; one hit cuts a boarder's grapnels at once
// and holds it off 10 s (the duel's own rule for a cut). 120 gold at her pier (1.5 minutes of the town's gold).
import { defineGun } from '../define';

export default defineGun({
  name: 'swivel',
  price: 120,
  fits: ['first', 'cog', 'galleon'],
  reach: 5,
  bears: { kind: 'round' },
  lay: 1.0,
  reload: 2.0,
  hit: { hull: 0.5, cuts: true },
});
