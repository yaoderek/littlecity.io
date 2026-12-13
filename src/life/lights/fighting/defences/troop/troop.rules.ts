// The castle's troop (Fighting 04a, moved into the defences' slot by 07a): a keep, or a yard walled with a
// gatehouse or turret, has a troop at its yard. Within DEFENCE.forms (20) columns of the beach it forms up at the
// bell and marches at the first keel's touch for the party it reaches first, and drives it back (defence.ts).

import { defineDefence } from '@/empire/lights/fighting/defence';

export default defineDefence({ name: 'troop', rides: ['castle'], reach: Infinity, joins: 'troops' });
