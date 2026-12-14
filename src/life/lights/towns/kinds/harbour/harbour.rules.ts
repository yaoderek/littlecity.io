// The harbour town, a kind of town (Neighbours 02): the one kind until order 07 adds more, so it covers every
// character the town-maker draws (src/world/big/towns.ts). What she makes is the town-maker's MAKES (one of
// these is drawn for each town); her wants in order are want folders' names; her hail's lines are her own
// (harbour.lines.ts). By stance: wary, her trader seldom comes; neutral, her trader and crew; friendly, her
// boats fish off the player's shore and her crew comes ashore.
//
// When 07 adds a kind it takes the characters it covers off this list: two kinds covering one throws.
//
// Its bag (`state.content.harbour`) holds nothing: the neighbours' rules keep each town's standing and wants.

import { defineKind } from '@/empire/lights/neighbours/slots';

export default defineKind({
  name: 'harbour',
  covers: ['harbour', 'farming', 'castle', 'marble', 'market', 'river', 'hill', 'gardens'],
  makes: {
    harbour: ['fish'],
    farming: ['grain', 'flour'],
    castle: ['wool'],
    marble: ['herbs'],
    market: ['apples', 'loaves'],
    river: ['flour', 'fish'],
    hill: ['wool', 'honey'],
    gardens: ['apples', 'herbs', 'honey'],
  },
  wants: ['apples'],
  lines: {
    greet: { wary: 'harbour.greetWary', neutral: 'harbour.greetNeutral', friendly: 'harbour.greetFriendly' },
    makes: 'harbour.makes',
    terms: 'harbour.terms',
    redSails: 'harbour.redSails',
  },
  pier: {
    wary: { trader: 'seldom', crew: false, fishers: false, ashore: false },
    neutral: { trader: 'calls', crew: true, fishers: false, ashore: false },
    friendly: { trader: 'calls', crew: true, fishers: true, ashore: true },
  },
});
