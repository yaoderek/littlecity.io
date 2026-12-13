// Ladders (Fighting, order 09a): 1,200 gold (15 minutes of the town's gold at the Flag, 4 to 7 with a route), 6
// people, 90 s to train. At home they do nothing. Ashore: six men who go over a timber wall in 10 s and open its
// gate from inside 10 s later (never over iron).
import { defineSquad } from '../define';

export default defineSquad({
  name: 'ladders',
  price: 1200,
  people: 6,
  seconds: 90,
  home: null,
  ashore: { men: 6, ladders: { over: 10, opens: 10 } },
});
