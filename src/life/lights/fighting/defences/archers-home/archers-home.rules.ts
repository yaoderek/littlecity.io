// Archers at home (Fighting 09a): a squad of `archers` ready at its barracks (the squads' slot hands it to the
// defences as an `archers` piece, ../../squads/squads.ts `homePieces`). From the bell, every 8 s, the nearest raider
// ashore within 8 columns of its barracks is thrown in the sea; his party is not broken. It does not march.

import { defineDefence } from '@/empire/lights/fighting/defence';

export default defineDefence({ name: 'archers-home', rides: ['archers'], reach: Infinity, bell: { around: 8, throws: 8 } });
