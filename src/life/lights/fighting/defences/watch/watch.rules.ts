// The watch (Fighting 07a): a Tower of hers within 12 columns of the beach keeps watch on the sea. The bell rings
// 20 s sooner (80 s before the first keel, not 60), and the first ball of every Cannon in reach of that beach is
// a hit. It costs nothing new: a Tower is what it costs today.

import { defineDefence } from '@/empire/lights/fighting/defence';

export default defineDefence({ name: 'watch', rides: ['tower'], reach: 12, bell: { sooner: 20, sure: 1 } });
