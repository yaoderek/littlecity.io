// The treasure maps' items (Sea 45): what lies at each map's X (`map`: src/life/lights/sea/treasure/maps.ts), hers once it is hauled up.
// Owner: Sea. They go on any ship of hers, her first boat too. What each does besides her pace: src/life/lights/sea/treasure/items.rules.ts.
//
//   colours    a town she sails up to is her friend        ghost      foes see her only from close by
//   fireflies  she sees far round her by night             goldhead   gold and blocks afloat come to her by themselves
//   stripes    she is faster                               fishbowl   shots that miss her fly back
//   parrot     it robs each ship she hits, once            kite       no storm, rough water or whirlpool holds her
//   goldgun    every tenth shot hits three times as hard
import type { ItemDef } from './define';

export const TREASURE_ITEMS = {
  colours: { map: 'colours' },
  fireflies: { map: 'fireflies' },
  stripes: { map: 'stripes', pace: 1.15 },
  parrot: { map: 'parrot' },
  goldgun: { map: 'goldgun' },
  ghost: { map: 'ghost' },
  goldhead: { map: 'goldhead' },
  fishbowl: { map: 'fishbowl' },
  kite: { map: 'kite' },
} as const satisfies Record<string, ItemDef>;
