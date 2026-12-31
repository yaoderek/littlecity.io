// (Platform 31, Derek's notes M1) The Empire's systems (src/life/lights/**/*.system.ts) and every content's drawing
// (`*.show.ts`), in one module the Empire's boot fetches with one dynamic import (./discover.ts loadContentShows). Lazy
// globs made each file a request of its own. Free never loads it.
export default {
  ...import.meta.glob('/src/life/lights/**/*.system.ts', { eager: true }),
  // (Platform 44) But those that come once the game is up (./content-later.ts).
  ...import.meta.glob([
    '/src/life/**/*.show.ts',
    '!/src/life/lights/fighting/{angler,kraken,serpent,harpooners,duel,last-battle,iron-city,siege,bar,carrier,landing,mate,mends,target,towers,wonder-gifts,wonder-guns,wreckage,under-fire}/*.show.ts',
    '!/src/life/lights/fighting/wonder-fights/*/*.show.ts',
    '!/src/life/lights/fighting/foes/{grey-navy,iron-fleet,red-pair,squadrons}/*.show.ts',
    '!/src/life/lights/sea/{sirens,race}/*.show.ts',
    '!/src/life/lights/sea/hostile/*/*.show.ts',
    '!/src/life/lights/sea/missile/*.show.ts',
    '!/src/life/lights/sea/met/*/*.show.ts',
  ], { eager: true }),
} as Record<string, unknown>;
