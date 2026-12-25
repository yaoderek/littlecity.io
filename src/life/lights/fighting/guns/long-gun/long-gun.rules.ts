// The long gun (Fighting, order 02a, moved into the weapons' slot by 08a): off her sides, reach 15 (12 till Derek 2026-12-15: "extend the range a bit"), laid in 2.0 s,
// reloaded in 3.6 s, one hit a ball. Fitted to the first boat at her pier for 250 gold (the Cannon's price, 3.2
// minutes of the town's gold at the Flag); built into a cog (one) and a galleon (six a side, fired six at a click).
// Under her hand (order 10a): a circle of 1.0 column where her hand points, loaded again in 7 s (the
// seeded hands' sizing: a ball that lands where she points cannot come as fast as a ring's gamble).
import { defineGun } from '../define';

export default defineGun({
  name: 'long-gun',
  price: 400,
  fits: ['first', 'cog', 'galleon', 'pathfinder', 'frigate', 'ironclad', 'bellship', 'greenship', 'explorer', 'steamer'],
  reach: 19,
  bears: { kind: 'sides', arc: 35 },
  lay: 2.0,
  reload: 3.6,
  circle: 1.0,
  handReload: 7,
  hit: { hull: 1, cuts: false },
  built: true,
});
