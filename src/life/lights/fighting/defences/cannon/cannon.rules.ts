// The Cannon (Fighting 04a, moved into the defences' slot by 07a): each Cannon of hers stands with the guns
// `defend` has always known. Reach DEFENCE.reach (22.5) columns, a ball every DEFENCE.reload seconds, each a hit
// DEFENCE.hits of the time; three hits sink a longship, a hit on a man breaks his party (defence.ts).

import { defineDefence } from '@/empire/lights/fighting/defence';

export default defineDefence({ name: 'cannon', rides: ['cannon'], reach: Infinity, joins: 'cannons' });
