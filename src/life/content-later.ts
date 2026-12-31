// (Platform 44) The drawings a new Empire cannot need on its first island: the fights far out, the beasts of the sea, the race, the
// missile. Fetched once the game is up and taken in one a frame (./discover.ts loadLaterShows, ./runtime.ts add); an Empire already
// begun has them before it opens. Their rules are with all the others (src/empire/lights/shared/content-all.ts): every one ticks, and
// every bag of a save is read, from the start. A drawing goes here only if nothing else that is there at the start imports it. The same
// list, left out, is in ./content-all.ts (held together by ./content-later.test.ts).
export default import.meta.glob([
  '/src/life/lights/fighting/{angler,kraken,serpent,harpooners,duel,last-battle,iron-city,siege,bar,carrier,landing,mate,mends,target,towers,wonder-gifts,wonder-guns,wreckage,under-fire}/*.show.ts',
  '/src/life/lights/fighting/wonder-fights/*/*.show.ts',
  '/src/life/lights/fighting/foes/{grey-navy,iron-fleet,red-pair,squadrons}/*.show.ts',
  '/src/life/lights/sea/{sirens,race}/*.show.ts',
  '/src/life/lights/sea/hostile/*/*.show.ts',
  '/src/life/lights/sea/missile/*.show.ts',
  '/src/life/lights/sea/met/*/*.show.ts',
], { eager: true }) as Record<string, unknown>;
