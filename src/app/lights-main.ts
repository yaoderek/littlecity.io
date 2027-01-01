// (Platform 18) Everything of the Empire's that the page's shell (./main.ts) and its interface (src/ui/interface.ts)
// call, gathered in one module that main.ts fetches with a dynamic import only on an Empire address (`?empire=…`).
// The Free game never loads it, nor anything it imports: no Empire code in its first download
// (tools/free-graph.mjs, held at none by src/app/free-entry.test.ts). Add a name here, never an import in main.ts.

export { stormSearch } from '@/ui/lights/debug-address';
export { atWalledCity, bakedTaken, bootLights, FIRST_SHAPES, freshSoon, lightsKnown, startLights, runLights, lookedAt, skyNow, skyStart, startLightsDefence, startLightsJobs, showsBehind } from './lights';
export { seeableDistricts } from './seeable';
export { townPlays } from '@/ui/lights/town';
export { findsFromPlan } from '@/life/lights/finds/finds';
export { atHelm } from '@/life/lights/at-helm/at-helm';
export { filmHolds, filmLaid, filmPace } from '@/life/lights/films/hold';
export { layBeach, openingFocus } from '@/life/lights/beach';
export { roofSpot } from '@/ui/lights/guide/spot';
export { setClearLand } from '@/life/lights/shore/clear';
export { runOnOf } from '@/life/lights/shore/runon';
export { shoreRock } from '@/life/lights/shore/rock';
// (Platform 29) The trees felled, for tests and pictures (main.ts's `lending`: nobody is lent now, felling is direct).
export { fellingOn as lendingOn } from '@/life/lights/work/fell.system';
export { startSea } from '@/life/lights/sea/start';
export { startTowns } from '@/life/lights/towns/start';
export { startShips } from '@/life/lights/ships/start';
export { startNations } from '@/life/lights/nations/start';
export { nationsLife } from '@/life/lights/nations/nations.system';
export { lightsRaidsOf, treasuryOf } from '@/life/lights/raid/raid.system';
export { createShipyardUi } from '@/ui/lights/shipyard';
export { createDockUi } from '@/ui/lights/dock';
export { portTraderTop } from '@/life/lights/towns/rounds/rounds.show';
export { portName } from '@/life/lights/towns/rounds/ports';
export { drawnTrader, townsLife } from '@/life/lights/towns/towns.system';
export { seenOnScreen } from '@/life/lights/sea/eye';
export { momentOf } from '@/life/lights/sound/hooks';
export { TOWN_COLOURS } from '@/parts/lights/towns';
export { mineOf } from '@/world/big/relay';
export { worldsSeq } from '@/world/big/save';
export { createLightsUi } from '@/ui/lights';
export { LIGHTS_REFUSED, refusedByMist, refusedByRule } from '@/ui/lights/gate';
export { invertedPitch, setInvertedPitch } from '@/life/lights/sky/invert';
export { thinkFarOff } from '@/empire/lights/shared/content';
export { EMPIRE_SIZE } from '@/world/big/empire-world';
export { stampWorks } from '@/ui/lights/works/stamp';
export { noWorksLine } from '@/ui/lights/works/works-ui';
