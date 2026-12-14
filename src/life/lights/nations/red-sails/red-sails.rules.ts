// The Red Sails (Neighbours 06): the first nation, moved into the nation slot with today's numbers and look.
// Her home is the stockade the world sets past the middle of the way out (src/world/big/nations.ts FORT_SHARE),
// built of the parts' pieces (src/parts/lights/nations.ts). She sends Fighting's `red-sails` raider as her
// assaults, her ships fighting as its `longship`. From chapter 6 she notices the player's light or boat within
// 40 columns of her waters (NOTICE_REACH). Until then a friendly or neutral town warns of her when hailed (the
// town's `redSails` line). She is never paid: she falls by war, at Lighthouse 6 (the Red Fort, Fighting's).
//
// Its bag (`state.content['nation-red-sails']`) holds nothing: her state is the rules' `state.nations['red-sails']`.

import { defineNation } from '@/empire/lights/neighbours/nations';
import { RED_SAILS } from '@/parts/lights/nations';

export default defineNation({
  id: 'red-sails',
  home: {
    parts: ['palisade', 'gate', 'leaf', 'watchfire', 'rack', 'pole', 'banner', 'cradle', 'longhouse', 'hut', 'tower', 'jetty'],
    share: [0.51, 0.64],
  },
  sends: { raider: 'red-sails', foe: 'longship' },
  notices: { chapter: 6, reach: 40 },
  lines: { noticed: 'nation-red-sails.noticed' },
  warns: 'redSails',
  colours: { sail: RED_SAILS.red, stripe: RED_SAILS.cream, smudge: RED_SAILS.red },
  falls: { by: 'war', lighthouse: 6 },
  tribute: null,
});
