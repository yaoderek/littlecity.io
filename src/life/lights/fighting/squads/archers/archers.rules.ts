// Archers (Fighting, order 09a): 1,500 gold (19 minutes of the town's gold at the Flag, 5 to 8 with a route), 6
// people, 90 s to train. At home, ready at their barracks, they are the defences' `archers` (defences/archers/,
// riding an 'archers' piece): from the bell, one raider within 8 columns of their barracks thrown in the sea every
// 8 s. Ashore: six men who fell from 4 columns off, and are not felled while another squad of hers stands between.
import { defineSquad } from '../define';

export default defineSquad({
  name: 'archers',
  price: 1500,
  people: 6,
  seconds: 90,
  home: 'archers',
  ashore: { men: 6, shoots: { reach: 4 } },
});
