// The bucket chain (Fighting 07a): a Fountain of hers. A building within 8 columns of it takes 12 s to catch, not
// 6, and the first building to catch within those 8 columns is put out before it is a ruin. It costs nothing new:
// a Fountain is what it costs today.

import { defineDefence } from '@/empire/lights/fighting/defence';

export default defineDefence({ name: 'buckets', rides: ['fountain'], reach: Infinity, bell: { around: 8, torch: 12, putOut: true } });
