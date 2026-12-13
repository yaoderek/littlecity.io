// Spears (Fighting, order 09a): the squad there always was, moved in unchanged. 2,000 gold (26 minutes of the town's
// gold at the Flag, 7 to 11 with a route), 8 people, two minutes to train. At home, ready at its barracks, it is the
// defences' `squad` (defences/squad/, riding a 'barracks' piece): it drives one party back. Ashore: eight men.
import { SQUAD } from '@/empire/lights/tuning';
import { defineSquad } from '../define';

export default defineSquad({
  name: 'spears',
  price: SQUAD.price,
  people: SQUAD.people,
  seconds: SQUAD.minutes * 60,
  home: 'barracks',
  ashore: { men: SQUAD.people },
  first: true,
});
