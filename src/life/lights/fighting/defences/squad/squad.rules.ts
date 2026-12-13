// A squad at home (Fighting 04a2, moved into the defences' slot by 07a): one piece for each squad ready at its
// barracks, not aboard. It marches as a castle's troop does, from its barracks (defence.ts).

import { defineDefence } from '@/empire/lights/fighting/defence';

export default defineDefence({ name: 'squad', rides: ['barracks'], reach: Infinity, joins: 'squads' });
