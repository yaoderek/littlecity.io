// The app: wiring and the main loop (CONTRACTS section 12). Owner: Interface.
//
//   world → staged resolve → view → life, once per edit (src/app/game.ts)
//   signals.advance → resolver.poll → life.update → view.render, once per frame
//
// Which town opens:
//   #t=<code>          a share link: that town, as a copy (design section 15)
//   ?post=<id>         a Global Village post: the player's own town, then that post's town as a visit
//   ?scenario=<name>   a scenario (never saved)
//   ?seed=<n>          a fresh island with that seed (&gen=1 for the first island generator)
//   ?empire=1          Empire, "The lights went out" (src/app/lights.ts): the saved empire, or a new one;
//                      ?empire=new&seed=<n> a fresh one kept in memory
//   otherwise          the autosaved town, or a fresh island
//
// In Empire the keeper keeps nothing and the town autosave is off, as on a visit, and the empire's own
// store saves instead. Nothing of Free build changes otherwise.
//
// How sharp the page is drawn governs itself (src/render/quality.ts): it starts at the sharpest the
// screen allows (a step below, on a big 1x screen) and steps down only while frames are slow or uneven. ?quality=<level> holds a level (0
// the sharpest); under automation (browser tests, captures) the sharpest is held unless
// ?quality=auto. ?ink=full|half fixes the ink and the pixel ratio as before. A small touch screen
// also gets a smaller crowd in life; ?density=1|2|3 (the highest rule tier that dresses the town)
// overrides it.
//
// Seasons and weather (design section 13a) run by themselves; ?season=spring|summer|autumn|winter|
// festival|<year 0..1> and ?weather=auto|clear|cloudy|rain|storm|fog|wind|snow hold them (a scenario
// can name them too), and &settle=1 brings the weather in at once (settled snow included).
//
// The words are in the player's language (src/i18n): ?lang=en|zh|es|fr|pt|ja|ko|de|tr shows one without remembering it.
//
// window.__lc is the debug handle browser tests and the console use.

import { NOTED_IN_EMPIRE, sceneNote, type SceneNote } from './scene-note';
import { createStatsStrip } from '@/ui/stats/strip';
import { createStatsWatch } from '@/ui/stats/watch';
import { hash, hashCombine } from '@/core/rand';
import { Looks, Rest, Turns } from '@/core/rest';
import { framesOf, slice } from '@/core/slices';
import type { Edit, Terrain, World } from '@/core/world';
import type { LifeRuntime } from '@/life/api';
import { createLife } from '@/life/runtime';
import { setTinyCull } from '@/life/tiny';
import { makeInTurns } from '@/life/turns';
import { columnTops as roofTops } from '@/life/birds/town';
import { mischiefGap, mischiefOf } from '@/life/mischief/director';
import { raidsOf } from '@/life/raid/raids';
import { crowdOf } from '@/life/doors/table';
import { applyCalendar } from '@/life/season';
import { createSignals, type TownSignals } from '@/life/signals';
import { createTownView, type CameraPose, type ViewOptions } from '@/render/index';
import { columnTops, fitTops } from '@/render/camera';
import { keepSize } from './canvas-size';
import { createLeeway, type Leeway } from '@/render/leeway';
import { createAuto, detailOf, firstPage, keepFound, mostPage, readFound, towards, type Auto, type Machine } from '@/render/auto';
import { detail, detailFor, GRAPHICS, levelOfSharpness, setDetail, sharpnessOf, LEVELS, type Detail, type Graphics, type GraphicsChoice } from '@/render/levels';
import { createPacer, roomFor, type Pacer } from '@/render/pacer';
import { createGovernor, deviceLevel, keenLevel, phoneLevel, softLevel, startLevel, type Governor } from '@/render/quality';
import { createPace } from './pace';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { dressedByDistance, DRESS_NEAR, setDressFocus, SHAPE_NEAR } from '@/resolve/districts';
import { liftOf } from '@/render/stream';
import { isFilming, isCovered, seaStorm } from '@/render/sea-storm';
import { asSettled } from '@/life/ships/ferry.system';
import { buildScenario, scenarioResolveOptions, type CameraSpec, type Scenario } from '@/scenario';
import { generateTerrain, initialWorld, NEW_ISLAND_GEN, terrainOf, type TerrainGen } from '@/terrain/terrain';
import { keyX, keyZ, MAP_DEFAULT, MAP_MAX, setMapSize } from '@/core/grid';
import { layerEdits } from '@/world/over';
import { cellsOfKind, readAhead } from '@/world/standing';
import { setLandGate } from '@/world/world';
import { setLifeFocus } from '@/life/focus';
import { createDebugClock, debugAsked, keepTopped, saveKeyOf, sceneLink, surveyAsked } from './debug';
import type { LightsBoot, LightsDefence, LightsRun } from './lights';
import type * as LightsMain from './lights-main';
import type { FindsSource } from '@/ui/lights/finds';
import type { Light } from '@/empire/light';
import type { Sea } from '@/life/lights/sea/start';
import type { Towns } from '@/life/lights/towns/start';
// Ships owner (Stage 4, marked): the shipyards, their card and the player's ships.
import type { Ships } from '@/life/lights/ships/start';
// Nations (Stage 5a, marked): the Red Sails alive, noticing, their assaults sailed to the raid (src/life/lights/nations).
import type { Nations } from '@/life/lights/nations/start';
import type { ShipyardUi } from '@/ui/lights/shipyard';
import type { DockUi } from '@/ui/lights/dock';
import type { TownsSource } from '@/ui/lights/towns';
import type { GuideSource } from '@/ui/lights/guide';
import { generateOneWorld, withMapSize, type OneWorld, type Stamp } from '@/townmaker/oneworld';
import { download, townFromHash, townPicture, townPictures } from '@/ui/files';
import { dressDue, onlyStartingTrees } from '@/ui/growth';
import { isPhone } from '@/ui/dom';
import { createInterface, type Interface } from '@/ui/interface';
import { decodeTown, encodeTown, isTall, loadTown } from '@/world/save';
import type { PostTown } from '@/ui/forum-button';
import { frameDrawn, slowDevice, startAnalytics, track, trackOnce, townShown } from './analytics';
import { phoneSized, setLifeLow } from '@/life/quality';
import { createAutosave } from './autosave';
import { createGame, type GameStart } from './game';
import { createTownWorker } from './town-worker';
import { createMusic } from './music';
import { hearGesturesEarly } from '@/life/sound/gesture';
import { EMPIRE_BETA } from './beta';
import { browserLibrary } from './library';
import { followsAnother, makeRoom } from './room';
import { createKeeper, ID_KEY } from './towns';
import { dismissLoader } from './loader';
import { FrameShare, frameBegins, frameEnds, frameLeft, capSpare, frameStage, inSpare, workTill } from '@/render/frame-work';
import { currentLang, LANG_KEY, loadLanguage, pickLang, t, type Lang } from '@/i18n';
import { festivalStyleFor, setFestivalStyle } from '@/style/festival-style';
// The jobs over the empire being played (see syncJobs below).
import type { EmpireJobs, JobsEmpire } from '@/empire/jobs';

/**
 * (Platform 31, Derek's notes M1) The start's milestones as performance marks (`lc:*`), read by tools/startup.mjs:
 * main (this module running), empire-code, world, view, asked (all of it has run), first-frame, loader. A mark costs nothing to the game.
 */
const startMark = (name: string): void => void performance.mark(`lc:${name}`);
startMark('main');
// (Look 05) In Empire the player's gestures are heard, for the music and the sounds, before the helm and the film stop them.
if (new URLSearchParams(location.search).get('empire') !== null) hearGesturesEarly();
let firstFrameMarked = false;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** A new island: the newest generator (design section 6), unless the URL asks for the first (tests pin it). */
function freshIsland(seed: number, pinned?: TerrainGen): GameStart {
  // One world's debug address holds one big map for the page: a new island is the plain game, opened anew.
  if (oneWorld) {
    location.href = location.pathname;
    throw new Error('one world: leaving for a new island');
  }
  const gen: TerrainGen = pinned ?? (new URLSearchParams(location.search).get('gen') === '1' ? 1 : NEW_ISLAND_GEN);
  const terrain = generateTerrain(seed, gen);
  return { terrain, world: initialWorld(seed, terrain, gen) };
}
/** The stress world's towns: the bench scenario built on its own 48 island, N times. */
async function denseStamps(n: number): Promise<Stamp[]> {
  const s = (await import('@/scenario/discover')).findScenario('bench-2000');
  if (!s) return [];
  const built = withMapSize(MAP_DEFAULT, () => buildScenario(s));
  return Array.from({ length: n }, () => ({ world: built.world, terrain: built.terrain }));
}
/** A saved or shared town: on the island its own generator made (World.terrainGen; absent = 1). */
const townOf = (world: World): GameStart => ({ world, terrain: terrainOf(world) });
const newSeed = (): number => hash(Date.now() | 0, 'island', Math.floor(Math.random() * 0x7fffffff)) | 0;

// (Platform 31, Derek's notes M2) On an Empire address its code is fetched now, beside the language, and the moment it is
// here the workers begin the chart and a new Empire's near sea (src/app/lights.ts startLights). The Free game loads none.
const bootNow = Date.now();
/** (Platform 33) What a page before this one left is let go before the Empire's world is made (./room.ts), while its code comes. */
const roomMade = new URLSearchParams(location.search).get('empire') !== null && followsAnother() ? makeRoom() : null;
const lightsMainSoon: Promise<typeof LightsMain> | null =
  new URLSearchParams(location.search).get('empire') !== null
    ? import('./lights-main').then((m) => {
        m.startLights(new URLSearchParams(location.search), bootNow);
        return m;
      })
    : null;

// ── which language (src/i18n) ────────────────────────────────────────────
// Before anything says a word: ?lang= (a preview), the player's choice in the menu, the browser's languages.
await loadLanguage(pickLang({ param: new URLSearchParams(location.search).get('lang'), chosen: storage()?.getItem(LANG_KEY), browser: navigator.languages ?? [navigator.language], path: location.pathname }));
// The festival the winter brings follows the language: the Spring Festival for Chinese speakers.
setFestivalStyle(festivalStyleFor(currentLang()));
// The tab's name in the player's language (a link shared in another opens with that language's title).
document.title = EMPIRE_BETA ? t('Little City: Empire (beta)') : t('Little City: A hand-drawn city builder in your browser');

// ── which town ───────────────────────────────────────────────────────────
const params = new URLSearchParams(location.search);
const scenarioName = params.get('scenario');
const seedParam = params.get('seed');
// The scenarios are fetched only when one is asked for. Never import them at the top of this file: some
// (scenarios/core/grown-*) plan a whole town as they load, and all of them together were four fifths of
// the page's start on a slow phone, for players who never see one (tests/e2e/start.e2e.test.ts).
let scn: Scenario | undefined = scenarioName ? (await import('@/scenario/discover')).findScenario(scenarioName) : undefined;
if (scenarioName && !scn) console.warn(`no scenario named '${scenarioName}'`);
const shared = townFromHash(location.hash);
// One world (docs/empire/requests/oneworld.md), a debug address until Empire moves onto it:
// ?size=256&seed=5&towns=4 opens a big map of several landmasses with towns grown on `towns` of them.
// Nothing of it is saved, and the player's own town is never written over.
const sizeParam = Number(params.get('size'));
const oneWorldSize = !scenarioName && !shared?.ok && Number.isInteger(sizeParam) && sizeParam > MAP_DEFAULT && sizeParam <= MAP_MAX ? sizeParam : 0;
let oneWorld: OneWorld | null = null;
/** Empire on one world: its light and saving, the world it was last lit for, the mist's version the view has. */
let lightsRun: LightsRun | null = null;
let litWorld: World | null = null;
/** (Platform 33) The last edit was mischief's; since when the rules have a look still to come (0: none), and in how many frames (0: with the dressing). */
let mischiefs = false, lookOwed = 0, lookIn = 0;
/** What the look will ask for is made in the frames before it, in what is left of each: so many so far (−1: all of it is there). */
let lookMade = 0;
/** Of those frames, the most: then she is looked at whatever is still to make. */
const LOOK_AHEAD = 8;
/** The longest that look waits for the town's dressing (ms): blow upon blow, none may come for a while. */
const LOOK_LATE = 1500;
/**
 * The Empire is shown the town if it changed since it looked last. (Platform 33) A blast, a fire, a step of the mending
 * spend nothing: their light is put right as the next frame begins, and the rules look once, with the dressing, for which
 * the worker has made what they ask of the district. They looked twice, and worked it out here: 5 to 20 ms of the blast's frame.
 * An edit of the player's: the frame after the one that shows it, 5 to 9 ms the click's own no longer waits for; before the
 * next edit is asked about, whatever has gone by (what is spent is read from the world they look at: src/ui/lights/gate.ts).
 */
function lookAtEdit(): void {
  if (!lightsRun) return;
  if (litWorld !== game.world) {
    litWorld = game.world;
    lightsRun.update(game.world, game.shape, true);
    lookOwed ||= performance.now();
    if (!mischiefs) {
      lookIn = 2;
      lookMade = 0;
    }
  } else if (lookOwed && performance.now() - lookOwed > LOOK_LATE) {
    lookOwed = 0;
    lightsRun.look();
  }
}
let mistVersion = -1;
/** The finds' marks last handed to the view with the mist (Finds). */
let marksKey = '';
// Towns owner (Stage 3): the unmet towns' smoke the map was last handed.
let smokeKey = '';
/** Interface (Stage 3): the towns and raid last handed to the map. */
let mapTownsKey = '';
// Platform 10: the playtest mode (src/app/debug.ts), read here once and handed on: `debug=1` on an Empire
// address, and nothing else. Its empire is kept under its own key, its clock can run fast, and it has a panel.
// The survey (`survey=1`): no mist, flying high over the whole chart; a playtest session, kept as one.
const survey = !scenarioName && !shared?.ok && surveyAsked(params);
let surveyStarted = false;
const debug = !scenarioName && !shared?.ok && (debugAsked(params) || survey);
const debugClock = debug ? createDebugClock() : null;
/** The playtest panel's live switches (src/ui/lights/debug.ts sets them): never short is on from the start. */
const debugOn = debug ? { neverShort: true } : null;
// Debug: the opening storm is skipped unless the address says otherwise (the panel's switch; the film reads it).
// (Platform 18) The Empire's code, fetched only on an Empire address (./lights-main.ts): the Free game loads none of it.
const L: typeof LightsMain | null = lightsMainSoon ? await lightsMainSoon : null;
if (L) startMark('empire-code');
await roomMade;
if (debug && !params.has('opening')) history.replaceState(history.state, '', `${location.pathname}${L!.stormSearch(location.search, true)}${location.hash}`);
// Empire, "The lights went out" (src/app/lights.ts): ?empire=1 or ?empire=new&seed=N, on the one world.
const empireSoon = scenarioName || shared?.ok || !L ? null : L.bootLights(params, bootNow, undefined, saveKeyOf(debug));
// (Waited for below; a failure is told there.)
empireSoon?.catch(() => undefined);
const canvas = document.getElementById('town') as HTMLCanvasElement;
// (Platform 33) Empire: what stands on the screen asks for its size all day; the page is not laid out each time.
if (empireSoon) keepSize(canvas);
// ?draw=packed or ?draw=plain: how the town's target is laid out (src/render/packed.ts), for the tests.
const drawParam = params.get('draw');
const phoneEmpire = !!empireSoon && phoneSized() && window.matchMedia('(pointer: coarse)').matches;
/** (Platform 35) How far off (columns) a far district's shape is made while she is at home on a phone: the wonders that stand in the haze as she takes the helm. */
const HOME_SEES = 300;
/** (Platform 35) The far districts' shapes on a phone, one after another (src/core/rest.ts). */
const turns = phoneEmpire ? new Turns(1500, navigator.vendor.startsWith('Apple') ? undefined : null, 3) : null;
/**
 * How near a phone draws the world in full, dresses a district and works out its shape (columns). (Platform 35: 72, 80 and 120
 * before; the same picture at a phone's size over the town, on the chart and at the helm, and 40 to 120 MB less at the peak.)
 */
const PHONE_NEAR = 44;
/** How sharp the page is drawn is chosen as it goes (a script pins it: its pictures and times are of one level). */
const qualityParam = params.get('quality');
const automated = (navigator as { webdriver?: boolean }).webdriver === true;
const autoQuality = qualityParam === 'auto' || (qualityParam === null && !automated);
/**
 * (Platform 36) Empire: how much of the picture and its life is drawn (src/render/levels.ts): what she chose in the menu, or
 * the machine's own. A script gets High, as it always had, or the one it names (?graphics=low).
 */
const GRAPHICS_KEY = 'lc:graphics.empire';
const isGraphics = (g: unknown): g is Graphics => (GRAPHICS as readonly unknown[]).includes(g);
let graphicsChoice: GraphicsChoice = ((): GraphicsChoice => {
  if (!empireSoon) return 'auto';
  const asked = params.get('graphics') ?? (autoQuality ? storage()?.getItem(GRAPHICS_KEY) : null);
  return isGraphics(asked) ? asked : 'auto';
})();
// (Dev site: F8 keeps what is drawn round her ship, for a picture nobody can make again. Before the helm's own keys, which let no other through.)
if (import.meta.env.DEV || import.meta.env.BASE_URL === '/littlecity-dev/')
  window.addEventListener('keydown', (ev) => {
    if (ev.key !== 'F8' || ev.repeat || !lightsBoot) return;
    ev.preventDefault();
    void import('./caught').then((m) => m.caught(view, sea?.voyage.boat ?? null, { graphics: graphicsNow, storm: seaStorm() !== null, when: new Date().toISOString() }));
  }, true);
let graphicsNow: Graphics = graphicsChoice === 'auto' ? 'high' : graphicsChoice;
if (empireSoon) {
  setDetail(detailFor(graphicsNow, phoneEmpire));
  L!.thinkFarOff(detail()?.turns ?? 1);
}
/**
 * (Platform 36) The view asks for nothing of the world: only its size, and whether the opening's storm is to come (and where:
 * told once the world is there). So the Empire's is made while its world still is, and the card has its shaders by then: they
 * were asked for after it, and the first frame stood waiting for them.
 */
const makeView = (inkAsked: string | null, storm: ViewOptions): ReturnType<typeof createTownView> => {
  // (The very object: `stormAt` is written into it later, and read as the land is laid.)
  const made = createTownView(canvas, Object.assign(storm, {
    ink: inkAsked === 'full' || inkAsked === 'half' ? inkAsked : 'auto',
    ...(drawParam === 'packed' || drawParam === 'plain' ? { packed: drawParam === 'packed' } : {}),
    ...(empireSoon && !phoneEmpire && (autoQuality || qualityParam !== null || params.has('graphics')) ? { fineLevels: true } : {}),
    ...(phoneEmpire ? { near: PHONE_NEAR } : {}),
  } satisfies ViewOptions));
  startMark('view');
  return made;
};
/** (Platform 33) No opening, no storm in the sea's shaders. */
const stormAsked: ViewOptions = {};
let viewSoon: ReturnType<typeof createTownView> | null = null;
// (Not for a prepared scene: it makes its world in one go, on this thread, and may be no Empire at all.)
if (empireSoon && !params.has('ready') && params.get('empire') !== 'scenes') {
  if (!(await L!.freshSoon(params, saveKeyOf(debug)))) stormAsked.storm = false;
  setMapSize(L!.EMPIRE_SIZE);
  viewSoon = makeView(params.get('ink'), stormAsked);
}
const lightsBoot = empireSoon ? await empireSoon : null;
// (Platform 36) Her world is whole from here on, so what is read of it is kept from the first asking: what stands of a kind was
// looked for through all 77,000 blocks again at every row of the bar, half a second of the start.
if (lightsBoot) layerEdits(true);
startMark('world');

// My towns (src/app/towns.ts): the keeper files the saved town in the library before anything can be saved over it.
/** The town on screen, once the game exists (the keeper asks before it does). */
let gameNow: { readonly world: World; readonly terrain: Terrain } | null = null;
/** Something of the player's is on the island: more than its starting trees, or reshaped land. */
const isTown = (w: World): boolean => !oneWorld && !lightsBoot && (w.terrainEdits?.size ?? 0) > 0 || !onlyStartingTrees(w, gameNow?.world === w ? gameNow.terrain : terrainOf(w));
let openLibrary: () => void = () => {};
const library = new Promise<Awaited<ReturnType<typeof browserLibrary>>>((resolve) => {
  openLibrary = () => {
    openLibrary = () => {};
    resolve(browserLibrary(storage()));
  };
}).then((r) => r.library);
openLibrary();
const keeper = createKeeper({
  storage: storage(),
  library,
  worth: isTown,
  onTrouble: () => ui?.feedback.toast(t('My towns could not be written just now. The town you are on is still saved.')),
});

const saved = scn || seedParam !== null || oneWorldSize || lightsBoot ? null : loadTown(storage());
/** A shared town opened by someone who has a town of their own: shown, but not saved over theirs until they say so. */
let visiting = false;
let start: GameStart;
let scenarioCamera: CameraSpec | undefined;
if (shared?.ok) {
  start = townOf(shared.world);
  visiting = saved !== null;
  scn = undefined;
} else if (lightsBoot) {
  // Empire's own database keeps it; Free build's town, autosave and library are never written.
  start = { world: lightsBoot.world, terrain: lightsBoot.terrain };
  visiting = true;
} else if (oneWorldSize) {
  setMapSize(oneWorldSize);
  const towns = Math.max(0, Math.min(12, Number(params.get('towns') ?? 4) | 0));
  // ?dense=N: the 2,118-block bench town on the first N landmasses instead (the stress world).
  const dense = Math.max(0, Math.min(8, Number(params.get('dense') ?? 0) | 0));
  const stamps = dense ? await denseStamps(dense) : [];
  oneWorld = generateOneWorld(seedParam !== null ? Number(seedParam) | 0 : 5, oneWorldSize, towns, stamps);
  start = { world: oneWorld.world, terrain: oneWorld.terrain };
  visiting = true;
  // Locked land: only the first landmass's territory is open (a look at the gate; Empire's is the light).
  setLandGate({ of: oneWorld.territories, open: new Set([1]) });
} else if (scn) {
  const built = buildScenario(scn);
  start = { world: built.world, terrain: built.terrain, resolve: scenarioResolveOptions(scn) };
  scenarioCamera = built.cameras[0];
} else if (saved) {
  start = townOf(saved);
  keeper.current = keeper.savedId;
} else {
  start = freshIsland(seedParam !== null ? Number(seedParam) | 0 : newSeed());
}

// ── device settings ──────────────────────────────────────────────────────
const inkParam = params.get('ink');
const densityParam = Number(params.get('density'));
const density = densityParam === 1 || densityParam === 2 || densityParam === 3 ? densityParam : undefined;
/** The town with the decoration density (rule tiers) asked for in the URL, if any. */
const tiered = (s: GameStart): GameStart => (density === undefined ? s : { ...s, resolve: { ...s.resolve, maxTier: density } });

// ── the parts ────────────────────────────────────────────────────────────
if (lightsBoot?.fresh) {
  // (A save that could not be opened begins a new Empire after all: its storm's shaders are built as it comes.)
  delete stormAsked.storm;
  stormAsked.stormAt = lightsBoot.plan.landing.fire;
} else if (lightsBoot) stormAsked.storm = false;
const view = viewSoon ?? makeView(inkParam, stormAsked);
// (Platform 31) In the Empire, life too small to be seen at this zoom sleeps hidden (src/life/tiny.ts).
if (lightsBoot) setTinyCull(true);
let signals: TownSignals = createSignals(start.world.seed);
applyCalendar(signals, params.get('season') ?? scn?.season, params.get('weather') ?? scn?.weather, params.get('settle') === '1' || (scn !== undefined && (scn.season !== undefined || scn.weather !== undefined)));
// ── Shore (Round A, Derek 2026-12-09): in Empire the sky is never moved by anything the player does. The
// day, the seasons and the weather run from the first frame (src/app/lights.ts skyStart): a new empire opens
// late in the afternoon of a late-summer day, half a minute before dusk, in clear weather; a saved one where
// its sky was (old saves: mid-morning). The URL's ?season= and ?weather= still hold them for scripts. ──
if (lightsBoot) {
  const sky = L!.skyStart(lightsBoot);
  signals.setPhase(sky.phase);
  if (!params.has('season') && !params.has('time')) signals.setYear(sky.year);
}
let life: LifeRuntime = createLife(view.stage, signals);
// (Platform 44) What a new Empire's first island does not need comes behind it.
if (lightsBoot?.fresh) L!.showsBehind((more) => life.add(more));
let ui: Interface | null = null;
let note: SceneNote | null = null;
const statsWatch = createStatsWatch({ shape: () => game.shape });
let statsStrip: ReturnType<typeof createStatsStrip> | null = null;
/** The numbers on screen: on, except on a phone, where there is no room for them; the player's own choice (the menu) either way. */
const STATS_KEY = 'little-city.stats';
let statsOn = (storage()?.getItem(STATS_KEY) ?? (isPhone() ? 'off' : 'on')) === 'on';

const autosave = createAutosave({
  storage: storage(),
  world: () => game.world,
  write: (w) => keeper.save(w),
  onFail: () => ui?.feedback.toast(t('This browser will not let the town be saved, so it lasts only until you close the page.')),
});
autosave.enabled = !scn && !visiting;

/**
 * Frames still to come whose length says nothing of how fast the page is drawn: the town was just
 * resolved or rebuilt (an edit, its dressing). The quality governor leaves them out.
 */
let busyFrames = 0;
let lastDressed = -Infinity;
/** What the last dressing took, ms (while a town grows or burns, a dear one comes less often). */
let dressCost = 0;
/** Mischief's edit is being shown: its changed buildings are redrawn a few a frame, not all in this one. */
let fromMischief = false;
let ghostQueued = false;
/** The dressed town is ready and the loading drawing is to go once it has been drawn. */
let loaderDue = false;
const BUSY_FRAMES = 3;
/** Milliseconds of the page's own work on the town since the last frame began. */
let townWork = 0;
/** (Platform 33) What the edits since the last frame took, all of it (ms). */
let editWork = 0;
/** A frame is being worked out (an edit made in it is in its own time already). */
let inFrame = false;
/** Milliseconds the last frame's drawing spent building mischief's waiting rebuilds. */
let spreadWork = 0;
/** When the dressing is worked out: at once, or on a slow device a little after the edit is drawn. */
const pace = createPace();

/** A forum visit under way: the post, the player's own world held in memory to go back to, and the banner. */
let forumVisit: {
  post: PostTown;
  mine: { start: GameStart; current: string | null; autosave: boolean; visiting: boolean; camera: CameraPose };
  /** The town as it was opened: once the world is another, the player has changed it. */
  opened: World;
  copied(): void;
  closeBanner(): void;
} | null = null;

// (World 06) Whose a piece is goes by the empire's baseSeq and the ranges the world laid since (a moved save).
// (Platform 14d: worked out before the game, whose first shape works out her own districts wherever they are.)
const mineNow = ((): ((w: World) => boolean) | null => {
  if (!lightsBoot) return null;
  const owned = L!.mineOf((lightsBoot.state.empire as Record<string, unknown> | undefined) ?? null);
  const mineFrom = owned.baseSeq ?? start.world.nextSeq;
  const hasMine = new WeakMap<World, boolean>();
  return (w: World): boolean => {
    let got = hasMine.get(w);
    if (got === undefined) {
      got = false;
      for (const b of w.blocks.values()) if (!L!.worldsSeq(b.seq, mineFrom, owned.laid)) got = true;
      hasMine.set(w, got);
    }
    return got;
  };
})();
// (Platform 14d) Empire: the game's first shape is worked out round the fire (the camera opens there), round her
// boat where it lies (at the helm the camera opens on it) and her own districts; the far ones follow after the
// first frame, a few milliseconds a frame (`grew` below). The focus that follows the camera replaces this one
// once the view has its camera.
const PHONE_FIRST_NEAR = 48;
const nearFirst = !!lightsBoot?.fresh && L!.lightsKnown();
if (lightsBoot && mineNow) {
  const fire = lightsBoot.plan.landing.fire;
  // (Fighting 47) The craft she sails, which is not always the first boat: with her frigate at the Iron City and the boat at
  // home, the city was worked out 10 s after the page opened, its hill bare till then.
  type Lies = { x?: unknown; z?: unknown };
  const voyage = lightsBoot.state.voyage as (Lies & { craft?: unknown; ships?: Record<string, Lies>; dinghy?: Lies }) | undefined;
  const boat = (voyage?.craft === 'dinghy' ? voyage.dinghy : voyage?.ships?.[String(voyage.craft)]) ?? voyage;
  const lies = boat && typeof boat.x === 'number' && typeof boat.z === 'number' ? { x: boat.x, z: boat.z } : null;
  const mine = mineNow;
  // (Platform 35) A phone works out less in one go: the rest come from the worker, one after another.
  // (Platform 44) Nor is more wanted of a new Empire, if what the rest light is known (./baked-world.ts): it lies under the film.
  const reach = phoneEmpire ? PHONE_FIRST_NEAR : nearFirst ? L!.FIRST_SHAPES : SHAPE_NEAR;
  const nearBoat = ([x0, z0, x1, z1]: readonly [number, number, number, number]): boolean =>
    lies !== null && Math.hypot(Math.max(x0 - lies.x, 0, lies.x - x1), Math.max(z0 - lies.z, 0, lies.z - z1)) <= reach;
  // (Platform 14e) Dressed round her boat when the page opens at the helm (the camera is there), else round the fire.
  setDressFocus({ lazyShapes: true, shapeNear: reach, at: () => lies ?? { x: fire.x, z: fire.z }, keep: (w, box) => nearBoat(box) || mine(w), keepVersion: () => -1 });
}

/** (Platform 31) Life's sync after an edit, a few systems a frame (Empire). */
let editLife: Generator<number, void> | null = null;
/** (Platform 33) When the first edit came that not all of life knows of yet; 0: all know. */
let untold = 0;
/** Edits that keep coming (a fire, a blast's wave, a frame apart) put life off so long (ms), then it is told of all at once. */
const UNTOLD = 250;
/**
 * (Platform 14b) Empire: a dressing that only came of her sailing near (districts dressed or let go), handed on
 * a part a frame: the view first, then life a few systems a frame (`life`, null once done), then the rules
 * and the interface. No other dressing is worked out meanwhile, unless an edit has been made since.
 */
let afterHand: {
  ready: { shape: ShapePlan; dressing: DressingPlan };
  life: Generator<number, void> | null;
  /** Her boats were always there (Platform 14): a dressing that came of her sailing near. */
  settled: boolean;
  /** The rules and the interface are told too (not for life following the view). */
  tell: boolean;
} | null = null;
/** (Platform 41) Since the last dressing something was built, taken or undone by hand. */
let herEdit = false;
/** (Platform 41) A district she came near, or one the battle wrote: its new things put in the view a few at a time, then life told. */
function* dressedThenTold(town: { shape: ShapePlan; dressing: DressingPlan }): Generator<number, void> {
  while (view.dressMore?.()) yield 0;
  yield* life.syncSteps(town, true);
}
/**
 * (Platform 33) A newer town to follow: what was still following the last one is left where it is. Life's systems each
 * know the town they were last told of (src/life/runtime.ts), so nobody misses what came between. Only districts she
 * came near (settled: they were always there) are told of to the end first, as such: nothing in them has just been built.
 */
function leaveFollowing(): void {
  editLife = null;
  const h = afterHand;
  afterHand = null;
  if (h?.life && h.settled) asSettled(() => {
    while (!h.life!.next().done);
  });
}

const game = createGame(tiered(start), {
  // CONTRACTS section 12: setTown before life.sync, so the instances exist.
  show(shape: ShapePlan, landed: Edit | null, more?: readonly Edit[]) {
    const t = performance.now();
    // (Home 43) Empire: a large building laid whole is an edit of hers as a House is: drawn at once, and life told over the next frames.
    const placed = landed !== null || (lightsBoot !== null && more !== undefined);
    if (!fromMischief) herEdit = true;
    busyFrames = BUSY_FRAMES;
    pace.shown();
    // Mischief's edits are spread over frames. The player's own (a click, a growth piece) draws what it
    // changed and leaves mischief's waiting rebuilds waiting. Undo, redo, abort and a new town draw all now.
    view.setTown(shape, null, { spread: fromMischief || (placed ? 'waiting' : false) });
    // (Platform 31) Empire: a piece placed is drawn at once and life follows it over the next frames, a few systems a
    // frame (as a district handed on does), not all in the click (its whole sync was a fifth of an edit's freeze).
    leaveFollowing();
    // (The landing is told now, in the first step: the piece falls from its first frame on. So is mischief: a blast, and
    // every step of the mending after it, twice a second, told all of life in the frame that worked the town out.)
    if (lightsBoot && (placed || fromMischief) && !(untold && t - untold > UNTOLD)) {
      untold ||= t;
      (editLife = life.syncSteps({ shape, dressing: null })).next();
    } else {
      life.sync({ shape, dressing: null });
      untold = 0;
    }
    townShown(shape, landed !== null);
    for (const e of landed ? [landed, ...(more ?? [])] : []) {
      if (e.type === 'placeBlock') signals.emit('blockLanded', e.cell);
      if (e.type === 'eraseBlock') signals.emit('blockRemoved', e.cell);
    }
    townWork += performance.now() - t;
  },
  grew(shape: ShapePlan) {
    // (Platform 14d) Far districts worked out after the start: their buildings are drawn a few a frame. Life, the
    // rules and the interface take the shape from the dressing poll() hands on with it (by distance, a step a frame).
    const t = performance.now();
    view.setTown(shape, null, { spread: true });
    townWork += performance.now() - t;
  },
  took(ms) {
    if (!inFrame) editWork += ms;
  },
  changed() {
    // Empire on the one world: the Empire is shown every edit at once (it reads what was spent from the
    // world, so the next click's `allows` must know of this one), and the light follows it.
    mischiefs = fromMischief && lightsBoot !== null;
    if (!mischiefs) lookAtEdit();
    ui?.sync();
    keepVisitedTown();
    autosave.schedule();
  },
}, { lasting: lightsBoot !== null });
// (Platform 44) What was worked out beforehand of a new Empire's island has been taken by now.
if (lightsBoot) L!.bakedTaken();

gameNow = game;

// Shore (Round A): the sky runs by itself; the Empire is told where it is (its first night is the sky's), and
// the empire's save keeps it (src/app/lights.ts skyNow).
function followSky(run: LightsRun): void {
  // Home 06a4: the first day and the first night run on by her play, and only those two (src/life/lights/shore/
  // runon.ts): the sky is put where the run has it, and the rules' night is held while the night runs.
  const on = L!.runOnOf(view.stage);
  if (on) signals.setPhase(on.phase);
  const sky = L!.skyNow(signals.time.phase);
  run.empire.sky(sky.part, on && on.night !== null && sky.part === 'night' ? Math.min(sky.progress, on.night) : sky.progress);
  if (lightsBoot) lightsBoot.state.sky = { phase: signals.time.phase, year: signals.season.year };
  // (Home 41) And where she looks, for her next visit (at a helm: where the town's view was before it).
  if (lightsBoot && !view.getEyeCamera()) {
    const c = view.getCamera();
    const was = lightsBoot.state.look as { yaw: number; zoom: number; x: number; z: number } | undefined;
    lightsBoot.state.look = { yaw: c.yaw, pitch: c.pitch, zoom: c.zoom, x: c.target[0], z: c.target[2] };
    // (A view moved is a change to keep, as gold is: what is written as the page closes does not always arrive.)
    if (!was || was.yaw !== c.yaw || was.zoom !== c.zoom || was.x !== c.target[0] || was.z !== c.target[2]) run.keep();
  }
}

// ── Jobs owner (Stage 1, marked) ──
// The jobs (src/empire/jobs: the frame, fishing from the rocks and a pier, felling, the hand buttons, the
// felled trees) live as long as the empire on one world: made once there is an interface to put them in
// (src/app/lights.ts, startLightsJobs), stepped once a frame (the frame loop below).
let jobs: EmpireJobs | null = null;
/** Defence owner: the gun job's bubbles and the raids' dev handle (null outside Empire). */
let defence: LightsDefence | null = null;
function syncJobs(): void {
  if (jobs || !lightsBoot || !lightsRun || !ui) return;
  // The real Empire pays; the jobs' own state (felled trees regrowing) is kept beside it in what is saved
  // with the world (the record's state.jobs), so a reload keeps stumps and saplings.
  const state = lightsBoot.state;
  const kept = (state.jobs && typeof state.jobs === 'object' ? state.jobs : (state.jobs = {})) as Record<string, unknown>;
  const run = lightsRun;
  const jobsEmpire: JobsEmpire = {
    jobPaid: (job, q, at) => run.empire.jobPaid(job, q, at),
    kept: () => kept,
    // The hands wait for chapter 2's first morning, and felling's calls when there are no blocks and no gold.
    get chapter() {
      return run.empire.chapter;
    },
    get gold() {
      return run.empire.gold;
    },
    get blocks() {
      return run.empire.blocks;
    },
    blockPrice: (n) => run.empire.blockPrice(n),
  };
  jobs = L!.startLightsJobs({ boot: lightsBoot, run, view, parent: ui.el, hud: ui.hud, shape: () => game.shape, empire: () => jobsEmpire, track });
  // Defence owner: manning a gun in a raid (src/app/lights.ts, startLightsDefence).
  defence = L!.startLightsDefence({ view, jobs, parent: ui.el, hud: ui.hud });
  // ── Voyage owner (Stage 2, marked): the boat, the helm, the bubbles and the finds' names (src/life/lights/sea) ──
  const boot = lightsBoot;
  const hud = ui.hud;
  const toast = ui.feedback;
  sea = L!.startSea({
    view,
    parent: ui.el,
    plan: boot.plan,
    height: boot.terrain.height,
    material: boot.terrain.material,
    shelf: boot.terrain.shelf,
    state: boot.state,
    empire: run.empire,
    field: run.field,
    jobs,
    wreck: L!.layBeach(boot.terrain, boot.plan.landing, boot.world.seed).wreck,
    world: () => game.world,
    looked: () => !run.owed,
    wind: (x, z) => signals.wind(x, z),
    // (Look, art-2 fix 4: the boat's lamp is the view's own soft pool round her, moving with her every frame,
    // and her mark on the map; it is no longer a light in the field, so it draws no border and owns nothing.)
    setBoat: (at) => view.setLamp?.(at && { ...at, heading: sea?.voyage.boat.heading ?? 0 }),
    keep: () => run.keep(),
    tell: (line) => toast.toast(line),
    hidden: () => hud.hidden === true,
    // (Home 31) The ship menu's button and B at the helm: the same menu as the town's button opens.
    menu: { ready: () => shipMenu.ready(), toggle: () => shipMenu.toggle(), close: () => void dockUi?.close() },
  });
  // ── end Voyage owner ──
  // ── Towns owner (Stage 3, marked): the survivor towns, their smoke and banners, the trader's boat (src/life/lights/towns) ──
  const seaNow = sea;
  towns = L!.startTowns({
    view,
    parent: ui.el,
    plan: boot.plan,
    height: boot.terrain.height,
    empire: run.empire,
    seen: (x, z) => run.field.seen(x, z),
    landClear: (x, z) => run.landClear(x, z),
    world: () => game.world,
    tell: (line) => toast.toast(line),
    busy: () => hud.hidden === true || jobs?.frame.active != null,
    announce: (line) => {
      if (!L!.atHelm()) return false;
      seaNow.helm.announce(line);
      return true;
    },
    // (Interface, Stage 3, marked: the bubble over her opens her card.)
    openTrader: (port) => ui?.lights?.openTrader(port),
    trading: () => ui?.lights?.trading() ?? null,
    atHelm: () => L!.atHelm(),
  });
  // ── end Towns owner ──
  // ── Nations (Stage 5a, marked): the Red Sails' fort, harbour and outposts alive; noticing; their assaults ──
  nations = L!.startNations({
    stage: view.stage,
    plan: boot.plan,
    height: boot.terrain.height,
    empire: run.empire,
    mask: () => ({ bytes: run.field.bytes, version: run.field.version, size: run.field.size }),
    seen: (x, z) => run.field.seen(x, z),
    raids: () => L!.lightsRaidsOf(view.stage),
    treasury: () => {
      const c = L!.treasuryOf(run.empire, game.shape);
      return c === null ? null : { x: keyX(c), z: keyZ(c) };
    },
    centre: () => {
      const [x, , z] = view.getCamera().target;
      return { x, z };
    },
    colour: () => {
      const flag = cellsOfKind(game.world, 'flag')[0];
      return flag === undefined ? 0 : game.world.blocks.get(flag)!.color;
    },
  });
  // ── end Nations ──
  // ── Ships owner (Stage 4, marked): the shipyards' card, the hull on the slip, the player's ships (src/life/lights/ships) ──
  const lightsUi = ui.lights;
  shipyardUi = lightsUi
    ? L!.createShipyardUi({
        empire: () => run.empire,
        source: { yardTop: (k) => ships?.yardTop(k) ?? null, slip: (k) => ships?.slip(k) ?? null, shipTop: (id) => ships?.shipTop(id) ?? null, towns: boot.plan.towns ?? [], helm: (id) => ships?.helm(id) ?? false, way: (id) => ships?.way(id) ?? null, yardRect: (k) => ships?.yardRect(k) ?? null },
        // (Through the helm's eye while it draws: a ship's card opens at the helm too.)
        worldToScreen: (p) => L!.seenOnScreen(view as never, p as [number, number, number]),
        say: (line, x, y) => toast.refuse(line, x, y),
        short: () => lightsUi.count.bump(false),
        track,
        // (Home 37) A kind of ship unlocked: its sound.
        unlocked: () => L!.momentOf(view.stage, 'unlocked'),
        fleet: () => dockUi?.openFleet(),
        // (Sea 28) A slip's "Show me": the guide's note and hand on its missing Dock, the view brought to it.
        showMe: () => lightsUi.showYard?.() ?? false,
        // (Sea 34) The slip's launched ship: her card; the foot's "Shop": her card's Shop on the newest ship.
        shipCard: (id) => void dockUi?.openShip(id),
        shop: () => dockUi?.openShop(newestShip()),
        // (Sea 34b) "Upgrade ships": the newest ship's card on its Ship tab, where her upgrades are.
        upgrade: () => {
          const s = newestShip();
          if (s !== null) dockUi?.openShip(s);
        },
        fleetSize: () => ships?.fleetCount() ?? 0,
      })
    : null;
  if (shipyardUi) ui.el.append(shipyardUi.el);
  // (Slice 05) The dock card: her ships' upgrades and her fleet (a click on a dock where a ship of hers lies).
  dockUi = lightsUi
    ? L!.createDockUi({
        empire: () => run.empire,
        source: { ships: () => ships?.dockShips() ?? [], shipTop: (s) => ships?.topOf(s) ?? null, helm: (s) => ships?.helmOf(s) ?? false, hovered: () => ships?.hovered() ?? null, towns: boot.plan.towns ?? [] },
        worldToScreen: (p) => L!.seenOnScreen(view as never, p as [number, number, number]),
        say: (line, x, y) => toast.refuse(line, x, y),
        shortGold: () => lightsUi.count.bump(false),
        shortBlocks: () => lightsUi.tray.shake(),
        track,
      })
    : null;
  if (dockUi) ui.el.append(dockUi.el);
  if (lightsUi) lightsUi.shipMenu = shipMenu;
  if (lightsUi) lightsUi.openTrade = (ship) => dockUi?.openShip(ship) ?? false;
  if (lightsUi) lightsUi.openShop = (item) => dockUi?.openShop(null, item) ?? false;
  if (lightsUi) lightsUi.openYard = (key) => shipyardUi?.openYard(key) ?? false;
  // (Interface: at the helm the first Escape closes an open card, the next leaves the helm.)
  jobs.frame.escapeFirst = closeCards;
  const opening = (then: () => void): void => {
    ui?.lights?.closeAll();
    dockUi?.close();
    then();
  };
  ships = L!.startShips({
    view,
    parent: ui.el,
    plan: boot.plan,
    height: boot.terrain.height,
    material: boot.terrain.material,
    empire: run.empire,
    field: run.field,
    landClear: (x, z) => run.landClear(x, z),
    world: () => game.world,
    state: boot.state,
    keep: () => run.keep(),
    jobs,
    wind: (x, z) => signals.wind(x, z),
    openYard: (k) => opening(() => shipyardUi?.openYard(k)),
    openShip: (id) => opening(() => shipyardUi?.openShip(id)),
    openDock: (ship, at) =>
      opening(() => {
        shipyardUi?.close();
        dockUi?.openShip(ship, at);
      }),
    busy: () => hud.hidden === true || jobs?.frame.active != null,
    held: () => ui?.lights?.pieceHeld?.() ?? false,
    helmAsked: () => ['set-sail', 'fleet-helm'].includes(ui?.lights?.calls?.() ?? ''),
    told: () => ui?.lights?.calls?.() === 'fleet-helm' || (ui?.lights?.joining?.() ?? false),
    // (The visiting trader's cog parts the cloud too, from her first call: the Towns owner's drawing of her.)
    trader: () => {
      const b = L!.townsLife(view.stage)?.boat;
      return b && (b.state === 'out' || b.state === 'back') ? b : null;
    },
    // (Nations, Stage 5a, marked: an assault's longships part the cloud near the view, exploring nothing.)
    others: () => nations?.lamps() ?? [],
  });
  // ── end Ships owner ──
}
let sea: Sea | null = null;
let towns: Towns | null = null;
// Nations (Stage 5a, marked).
let nations: Nations | null = null;
/** Nations (Stage 5a): the forts and sails the map was last handed. */
let nationsKey = '';
// Ships owner (Stage 4, marked).
let ships: Ships | null = null;
let shipyardUi: ShipyardUi | null = null;
let dockUi: DockUi | null = null;
/** (Home 31) She was at a helm at the last frame too (a menu open as she takes one closes). */
let helmedWas = false;
/** (Sea 34) Her newest ship (the highest id; the first boat if she has no other), or null: none. */
function newestShip(): number | 'first' | null {
  const list = ships?.dockShips() ?? [];
  return list.reduce<number | 'first' | null>((a, s) => (typeof s.ship === 'number' && (a === null || a === 'first' || s.ship > a) ? s.ship : (a ?? s.ship)), null);
}
/** (Home 31) The ship menu, one button in town and at the helm: ship, shop, fleet and trade, on the tab it was last on. */
const shipMenu = {
  ready: (): boolean => dockUi !== null && (ships?.fleetCount() ?? 0) > 0,
  get asked(): boolean {
    return dockUi?.asked ?? false;
  },
  toggle(): void {
    const c = sea?.voyage.craft, aboard = !!L?.atHelm() && c ? (c.kind === 'first' || c.ship === null ? 'first' : c.ship) : null;
    if (!dockUi?.open) {
      ui?.lights?.closeAll();
      shipyardUi?.close();
    }
    dockUi?.toggle(aboard);
  },
  close: (): void => {
    dockUi?.close();
    shipyardUi?.close();
  },
};
/** Every Empire card closes (the interface's, the shipyard's, the dock's); true if one was open. */
function closeCards(): boolean {
  const a = ui?.lights?.closeAll() ?? false;
  const b = shipyardUi?.close() ?? false;
  const c = dockUi?.close() ?? false;
  return a || b || c;
}
// ── end Jobs owner ──

// Mischief (design section 13b): what it does reaches the town as ordinary edits, one undo step per act.
// The background piano: the page's, not a town's (it plays on through a new island).
// (Look 05) The Empire has its own, by where she is and whom she fights (src/life/lights/sound): this one has nothing to play there.
const music = createMusic(new URLSearchParams(location.search).get('empire') !== null ? [] : undefined);

const mischief = mischiefOf(view.stage);
/** What writing one of mischief's edits into the town costs here, ms (smoothed): the town worked out again, redrawn, life told. */
let mischiefCost = 0;
/**
 * (Platform 33) The town with mischief's next edits, being worked out a slice a frame (Empire): a blast was the longest
 * frame of a fight, its resolve, its pieces and the rules' look at it all in one. Its flash and its bang do not wait, and
 * the building breaks a few frames later, or at AHEAD_MOST whatever is left to do. (Platform 35) From AHEAD_SOON on a
 * frame gives it twice the time, and later three times (what a missile struck, at once): at 80 ms a wonder's district, which takes 40 to 100, was always done in one frame at last.
 * (Platform 41) And at AHEAD_MOST no more all that is left at once: an eighth to a third of a second when a hit fell on a frame-starved
 * minute, and the building broke no sooner for it. AHEAD_LAST ms a frame until it is done, twice that from AHEAD_GREAT on; whole only after two seconds.
 * (Fighting 58) On a machine that cannot keep up, no more than it has for all of it (`fight`, src/render/levels.ts).
 */
const AHEAD_LAST = 20;
let ahead: { key: number; world: World; steps: Generator<void, unknown> } | null = null;
let aheadSince = -Infinity, aheadLast = -Infinity, aheadMs = 0;
const AHEAD_SOON = 80, AHEAD_MOST = 400;
/** (Fighting 36) The missile's great wave, a few buildings at a time under its white flash: these may take longer, never a long frame. */
const AHEAD_GREAT = 600;
/** The town as those edits leave it, and what flies off it. */
function* townAhead(edits: readonly Edit[]): Generator<void, void> {
  const shape = yield* game.aheadSteps!(edits);
  if (mischief.piecesAhead) yield* mischief.piecesAhead(shape);
}
function workedAhead(edits: readonly Edit[]): boolean {
  if (!game.aheadSteps) return true;
  const from = performance.now();
  // (Land that moves is worked out whole, as it is written.)
  let key = edits.length;
  for (const e of edits) {
    if (e.type !== 'setRuin' && e.type !== 'repair') return true;
    key = hashCombine(key, e.cell, e.type === 'setRuin' ? e.ruin : -1);
  }
  // (What waited and was called off since is no start.)
  if (aheadSince < 0 || from - aheadLast > 250) aheadSince = from;
  aheadLast = from;
  if (ahead?.key !== key || ahead.world !== game.world) ahead = { key, world: game.world, steps: townAhead(edits) };
  const waited = from - aheadSince, hurry = mischief.striking || waited > 3 * AHEAD_SOON ? 3 : waited > AHEAD_SOON ? 2 : 1, late = mischief.unhurried && waited > AHEAD_GREAT;
  const last = Math.min(AHEAD_LAST, detail()?.fight ?? Infinity);
  // (Platform 38: no longer than the frame has left, or its turn; a great wave's never all in one, however long it has waited.)
  const until = !mischief.unhurried && waited > AHEAD_MOST ? from + slice(waited > AHEAD_GREAT ? 2 * last : last) : late ? from + slice(3 * DRESS_SLICE_MS) : workTill('ahead', hurry * DRESS_SLICE_MS, 2 + hurry, from);
  let done = !mischief.unhurried && waited > 2000;
  while (!done && performance.now() < until) done = ahead.steps.next().done === true;
  aheadMs += performance.now() - from;
  if (done) {
    ahead = null;
    aheadSince = -Infinity;
  }
  return done;
}
/** Runs one of mischief's edits with its rebuilds spread over frames. */
const spreading = (run: () => void): void => {
  fromMischief = true;
  const t = performance.now();
  try {
    run();
  } finally {
    fromMischief = false;
    mischiefCost = mischiefCost * 0.7 + (performance.now() - t + aheadMs) * 0.3;
    aheadMs = 0;
    mischief.editGap = mischiefGap(mischiefCost);
  }
};
const lasts = (edits: readonly Edit[]): void => spreading(() => game.amend(edits));
mischief.connect({
  begin: () => game.begin(),
  apply: (edits) => spreading(() => game.editAll(edits)),
  end: () => game.end(),
  abort: () => void game.abort(),
  edit: (edits) => spreading(() => game.editAll(edits)),
  amend: (edits) => spreading(() => game.amend(edits)),
  // (Platform 37) In Empire what is done is done (design 6.6): no step of hers, and no undo takes it back.
  ...(lightsBoot ? { ready: (edits: readonly Edit[]) => inSpare(() => workedAhead(edits)), begin: () => undefined, end: () => undefined, abort: () => undefined, apply: lasts, edit: lasts } : {}),
});

/** A different town: life and the signals start over with its seed; the held time of day carries across. */
function open(next: GameStart): void {
  const holding = signals.holding;
  mischief.detach();
  const { seasonHolding, weatherHolding } = signals;
  life.dispose();
  afterHand = null;
  // A new island must not wait out the old one's dressing interval and show its props meanwhile.
  lastDressed = -Infinity;
  pace.reset();
  signals = createSignals(next.world.seed);
  signals.hold(holding);
  if (seasonHolding !== 'run') signals.holdSeason(seasonHolding);
  if (weatherHolding !== 'auto') signals.holdWeather(weatherHolding);
  life = createLife(view.stage, signals);
  game.restart(tiered(next));
}

/** A picture of the town on screen for My towns, if it is a kept town. */
function snap(): void {
  if (!autosave.enabled || keeper.current === null) return;
  const pic = townPicture(canvas, render);
  if (pic) keeper.thumb(pic);
}
/** Before the town on screen gives way to another: its last edits saved, its picture taken. */
function leaving(): void {
  if (!autosave.enabled) return;
  autosave.flush();
  snap();
}
/** The world when the last growth finished: growing again over it is another try, not a new town. */
let grownWorld: World | null = null;
const fileName = (name: string): string => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'my-town'}.littlecity`;

function leaveSpecialTown(): void {
  endForumVisit();
  scn = undefined;
  visiting = false;
  autosave.enabled = true;
  if (location.search || location.hash) history.replaceState(null, '', location.pathname);
}

// ── Global Village: visiting a post's town, and making it the player's (src/ui/forum-button.ts) ──
function endForumVisit(): void {
  forumVisit?.closeBanner();
  forumVisit = null;
}
/**
 * Opens a post's town to look at: the player's own town saved and its picture taken first, then held in
 * memory (Back to my town reopens it from there, not from storage, which a browser may refuse). Always
 * visiting mode, also for a player with no town of their own; nothing of theirs is written.
 */
function visitPost(post: PostTown, then: { back(): void; copied(): void }): string | null {
  const read = decodeTown(post.code);
  if (!read.ok) return t('This town needs a newer Little City.');
  // A town still growing must not go on growing into the town being opened: the player's own is put
  // down whole first (it is what they come back to); one they set growing in a town they were visiting stops.
  if (forumVisit) ui?.growth.stop();
  else ui?.growth.skip(true);
  const mine = forumVisit?.mine ?? (leaving(), { start: { world: game.world, terrain: game.terrain }, current: keeper.current, autosave: autosave.enabled, visiting, camera: view.getCamera() });
  endForumVisit();
  visiting = true;
  autosave.enabled = false;
  keeper.current = null;
  open(townOf(read.world));
  view.setCamera(homeCamera());
  const closeBanner = ui!.feedback.banner(t("This is {name}'s town.", { name: post.name }), [
    {
      label: t('Make a copy'),
      primary: true,
      run() {
        const why = copyPost(post);
        if (why) ui?.feedback.toast(why);
        else then.copied();
      },
    },
    {
      label: t('Back to my town'),
      run() {
        backFromVisit();
        then.back();
      },
    },
  ]);
  forumVisit = { post, mine, opened: game.world, copied: then.copied, closeBanner };
  return null;
}
/**
 * The player changed the town they are visiting (a piece put down, the land shaped, a town grown, mischief):
 * it becomes a copy of theirs there and then, as the banner's Make a copy would make it, with the change in
 * it, and the banner goes. Not in a browser that keeps no towns: there the visit stays a visit, and Back to my
 * town still has the player's own town to go back to.
 */
function keepVisitedTown(): void {
  const v = forumVisit;
  if (!v || game.world === v.opened || autosave.failed) return;
  if (copyPost(v.post) === null) v.copied();
}
/** Back to my town after a forum visit: the world held in memory, as it was, where the camera was. */
function backFromVisit(): void {
  const v = forumVisit;
  if (!v) return;
  // A town set growing in the town visited stops there: it must not carry on in the player's own.
  ui?.growth.stop();
  endForumVisit();
  open(v.mine.start);
  view.setCamera(v.mine.camera);
  keeper.current = v.mine.current;
  visiting = v.mine.visiting;
  autosave.enabled = v.mine.autosave;
}
/**
 * Make a copy: the post's town becomes a new town in My towns, named for its poster, remembering the post
 * (posting it later says what it was built on). From a visit of this post, with what the player built.
 * Never written over a town of the player's: the keeper starts a new entry.
 */
function copyPost(post: PostTown): string | null {
  const name = t("{name}'s town", { name: post.name });
  if (forumVisit?.post.id === post.id) {
    endForumVisit();
  } else {
    const read = decodeTown(post.code);
    if (!read.ok) return t('This town needs a newer Little City.');
    ui?.growth.skip(true);
    leaving();
    endForumVisit();
    open(townOf(read.world));
    view.setCamera(homeCamera());
  }
  keeper.detach();
  keeper.adopt(name, post.id);
  leaveSpecialTown();
  autosave.schedule();
  ui?.feedback.toast(t('{town} is yours now. It is in My towns.', { town: name }));
  return null;
}

/** (Platform 33) The pacer, once made: a frame's cost goes by the page's size. */
let sizedPacer: Pacer | null = null;
function resize(): void {
  view.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  sizedPacer?.resized(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
const opening = view.getCamera();
/** Empire, chapter 3: the finds as the interface reads them (src/ui/lights/finds.ts): the world's list and the mist. */
function findsSource(boot: LightsBoot, run: LightsRun): FindsSource {
  return {
    list: L!.findsFromPlan(boot.plan),
    mist(x, z) {
      const f = run.field;
      const b = x >= 0 && z >= 0 && x < f.size && z < f.size ? (f.bytes[x + z * f.size] ?? 0) : 0;
      // Voyage (Stage 2, marked): the boat's lamp shows things in colour but makes nothing workable.
      // (Sea 49) An area discovered (3) is seen land like any other.
      return b === 3 || (b === 2 && !run.landClear(x, z)) ? 1 : b;
    },
    // (Sea 49) An area opened to its far shore: what lies there is found as her boat comes up to it, not all at once.
    near(x, z) {
      const f = run.field, b = sea?.boat();
      return f.bytes[x + z * f.size] !== 3 || (!!b && Math.hypot(b.x - x, b.z - z) <= 26);
    },
    // Voyage (Stage 2, marked): where the boat lies, and "Sail there".
    boat: () => sea?.boat() ?? null,
    sail: (f) => void sea?.sail(f),
  };
}

// ── Interface (Stage 3, marked): the survivor towns as the trader's card and a town's card read them ──
function townsSource(boot: LightsBoot, run: LightsRun): TownsSource {
  const list = boot.plan.towns ?? [];
  return {
    list,
    colour: (id) => L!.TOWN_COLOURS[Math.abs(list.find((x) => x.id === id)?.seed ?? 0) % L!.TOWN_COLOURS.length]!,
    // (The Towns owner's play it: carried ashore, a map unrolled.)
    bought: (map) => towns?.bought(map),
    smoke: () => towns?.smoke() ?? [],
    sail: (tw) => {
      const w = list.find((x) => x.id === tw.id);
      if (w) void sea?.sail({ id: w.id, kind: 'shoal', x: w.berth.x, z: w.berth.z, landmass: w.landmass });
    },
    traderTop: (port) => (port === undefined || port === 'home' ? L!.drawnTrader(view.stage) : L!.portTraderTop(view.stage, port)),
    portName: (port) => L!.portName(run.empire, list, port),
    // (At the helm her deals wait until the boat is alongside her.)
    boat: () => sea?.boat() ?? null,
    atHelm: L!.atHelm,
  };
}
// ── end Interface ──

/**
 * The guide (src/ui/lights/guide, marked): what the save keeps of it, the fire and the wreck. `kept` is the boot's own
 * state, a save's or a prepared scene's alike, so a scene that writes `state.guide` opens on its step. (Platform 08:
 * the job being played is no longer handed over; the guide asks src/life/lights/at-helm since Platform 07.)
 */
function guideSource(boot: LightsBoot, run: LightsRun): GuideSource {
  let wreck: { x: number; z: number } | null | undefined;
  return {
    kept: boot.state,
    keep: () => run.keep(),
    fresh: boot.fresh,
    fire: boot.plan.landing.fire,
    wreck: () => (wreck ??= L!.layBeach(boot.terrain, boot.plan.landing, boot.world.seed).wreck ?? null),
  };
}
/**
 * Empire: where the wreck, its cargo and the fire lie (src/life/lights/beach.ts, as the town lays them), and (Sea 34)
 * the guide's first roof square beside the fire (src/ui/lights/guide/spot.ts, the guide's own search).
 */
let landfallAt: { x: number; z: number } | null = null;
function landfallFocus(boot: LightsBoot): { x: number; z: number } {
  if (landfallAt) return landfallAt;
  const beach = L!.layBeach(boot.terrain, boot.plan.landing, boot.world.seed);
  const h = boot.terrain.height, size = boot.plan.size;
  const level = (x: number, z: number): number => (x < 0 || z < 0 || x >= size || z >= size ? 0 : (h[x + z * size] ?? 0));
  const taken = new Set<number>();
  for (const k of boot.world.blocks.keys()) taken.add(keyX(k) + keyZ(k) * size);
  const roof = L!.roofSpot({ fire: beach.fire, wreck: beach.wreck, level, free: (x, z) => !taken.has(x + z * size) });
  landfallAt = L!.openingFocus(beach, roof ? [{ x: roof.x + 0.5, z: roof.z + 0.5 }] : []);
  return landfallAt;
}
/**
 * (Sea 34) How close the opening stands over the landfall: Derek found the old view (2.7 asked, drawn back to 1.5 by the
 * tall tops) too far out to see where the first house goes. Fitted tops no longer draw it back.
 */
const LANDFALL_ZOOM = 2.1;
/** (World 15) Empire: columns from the home view's middle within which a tall top is fitted into it. */
const HOME_TOPS = 96;
/** The whole-island view a new island opens on (Escape with nothing open glides back to it). */
function homeCamera(): CameraPose {
  // One world: the whole-island view over the first landmass (its 48 square, as an island opens).
  const land = oneWorld?.lands[0];
  const fire = lightsBoot?.plan.landing.fire;
  // Empire: in chapter 1 the opening is close in on the wreck, its strewn cargo and the fire's place, so all
  // of it is well across the screen (art-1 fix 1); later, the island's view over the fire.
  const landfall = lightsBoot && (lightsRun ? lightsRun.empire.chapter <= 1 : lightsBoot.fresh) ? landfallFocus(lightsBoot) : null;
  const c = landfall
    ? { ...opening, zoom: LANDFALL_ZOOM, target: [landfall.x, 1, landfall.z] as [number, number, number] }
    : fire
    ? { ...opening, zoom: 1.8, target: [fire.x + 0.5, 1, fire.z + 0.5] as [number, number, number] }
    : land
      ? { ...opening, zoom: 1.6, target: [land.x0 + 24, 1, land.z0 + 24] as [number, number, number] }
      : opening;
  // A phone held upright: pull back so the island's width fits the screen.
  // Empire (art-1 fix 15): the lit clearing round the fire, some 31 columns across, fits the width.
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  // (Sea 34) The landfall on a phone 1.4 times closer than that, as on a wide screen: the first house's square readable.
  const home = aspect < 1 ? { ...c, zoom: fire ? Math.min(c.zoom, (landfall ? 2.17 : 1.55) * aspect) : Math.max(0.7, c.zoom * Math.min(1, aspect * 1.05)) } : c;
  // A town taller than the old 32 storeys: drawn back and lifted until its tops are in the picture too.
  // (World 15) Empire: only the tops round home count. With home in the chart's middle, a wonder far up the screen
  // (the Drowned Cathedral, Babel) drew the view out to the widest zoom, the island a speck under the mist.
  const near = (c: number): boolean => Math.abs(keyX(c) - home.target[0]) < HOME_TOPS && Math.abs(keyZ(c) - home.target[2]) < HOME_TOPS;
  const cells = lightsBoot ? [...game.world.blocks.keys()].filter(near) : game.world.blocks.keys();
  // (Sea 34) Not the landfall: what it looks at is the strand, and a tall top behind it drew the view out and down.
  return isTall(game.world) && !landfall ? fitTops(home, columnTops(cells), canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight) : home;
}
view.setCamera(scenarioCamera ?? (lightsBoot && L!.lookedAt(lightsBoot)) ?? homeCamera());

function render(): void {
  if (!isCovered()) view.render(signals);
}

// Empire on one world: the light over the land, the gate on edits, the Empire's rules, the empire kept
// (src/app/lights.ts). Made before the interface, which shows the Empire; its words wait for the interface.
const toldEarly: string[] = [];
if (lightsBoot) lightsRun = L!.runLights(lightsBoot, game.world, game.shape, (line) => (ui ? ui.feedback.toast(line) : void toldEarly.push(line)), debugClock ? debugClock.now : () => Date.now());
/** (Platform 14b) Milliseconds a frame Empire spends dressing a district she is coming near. */
const DRESS_SLICE_MS = 4;
/** (Platform 33) And in this frame: what it has left of that. */
let dressMs = DRESS_SLICE_MS;
const dressShare = new FrameShare(DRESS_SLICE_MS);
/**
 * (Platform 17) Until the loader has gone, only districts this near the focus (columns) are dressed (and those
 * kept): the start's first dressing was some thirty islets round the home island, 0.6 s before anything showed.
 * The rest within DRESS_NEAR follow after the first frame, the nearest first, a slice a frame.
 */
const START_DRESS_NEAR = 24;
/**
 * (Platform 41) And lit land with nothing of the player's on it, this far off or farther (past what the stream draws in
 * full), waits for the loader too, the nearest first: each wonder lit lights more of it, and a save of the last battle
 * dressed 43 districts, up to 237 columns off, before its first picture (the Iron City's 17).
 */
const START_LIT_NEAR = 96;
/** (Platform 36) Districts are dressed this far past what is drawn in full (72 columns at High, dressed to 120). */
const DRESS_PAST = 48;
/** (World 27) At the walled city, where as many houses stand within that as on all the Iron City twice over; and one she leaves lets its dressing go sooner. */
const CITY_DRESS_PAST = 12, CITY_DRESS_DROP = 112;
/** (Look 04) The Empire on a phone: a small screen and a finger. Drawn at a pixel ratio of 2 at most, and dressed nearer. */
// (Platform 14.) Empire's world is dressed round her, not all at once: a district far from where the world
// streams in stays undressed until she comes near it, unless the rules read it wherever she is (the player's
// pieces, numbered from the empire's baseSeq, or a new empire's world as it opened; her own lit land).
if (lightsBoot && mineNow) {
  const mine = mineNow;
  // (Platform 33) What may wait is worked out, and drawn, off this thread (./town-work.ts).
  const helper = createTownWorker((id) => game.districtOf(id), undefined, (why) => trackOnce('empire_worker_given_up', { why }));
  view.setPieces?.(helper?.pieces ?? null);
  // (Platform 31) The far districts worked out after the start are only those that can be seen (src/app/seeable.ts).
  const seeable = L!.seeableDistricts(survey || !lightsRun ? null : lightsRun.field, () => performance.now());
  const atCity = (): boolean => {
    const f = view.streamFocus?.();
    return !!f && L!.atWalledCity(f[0], f[1]);
  };
  setDressFocus({
    wanted: (box) => seeable.wanted(box),
    wantedVersion: () => seeable.version(),
    // (Platform 14d) A far district's shape is worked out after the start, nearest first (src/resolve/districts.ts).
    lazyShapes: true,
    worker: () => helper?.districts ?? null,
    soon: () => view.expecting?.() ?? null,
    // (What lies past HOME_SEES is a pale shape at most, which its coarse tile draws without this: it is made once she has
    // the chart before her, flies high or comes that near; one after another, the nearest first.)
    ...(turns ? {
      farthest: () => (eyeLift() > 0 || view.tiled?.() || view.expecting?.() ? Infinity : HOME_SEES),
      warm: () => !view.getEyeCamera(),
      turn: (large: boolean, far: number) => !!view.tiled?.() || !!view.expecting?.() || (far <= HOME_SEES && far > 0 && !!view.getEyeCamera()) || (loaderGoneAt > 0 && turns.take(performance.now(), large)),
    } : {}),
    get shapeNear() {
      return phoneEmpire ? PHONE_NEAR : nearFirst && !loaderGoneAt ? L!.FIRST_SHAPES : undefined;
    },
    get dressDrop() {
      return phoneEmpire ? 2 * PHONE_NEAR : atCity() ? CITY_DRESS_DROP : undefined;
    },
    // (Platform 14b) A district she comes near is dressed a few milliseconds a frame.
    slice: { get ms() { return dressMs; }, now: () => performance.now() },
    at: () => {
      const f = view.streamFocus?.();
      return f ? { x: f[0], z: f[1] } : null;
    },
    // (2026-12-15) An eye flying high sees the world as its silhouette: no district is dressed for it (what is
    // dressed stays until the eye is far from it, as ever).
    get dressNear() {
      // (Platform 31) Nor for the builder's view zoomed out to the world's tiles (view.tiled): it dresses as it zooms in.
      return eyeLift() > 0 || view.tiled?.() ? 0 : !loaderGoneAt ? START_DRESS_NEAR : Math.min(phoneEmpire ? PHONE_NEAR : DRESS_NEAR, (detail()?.near ?? DRESS_NEAR) + (atCity() ? CITY_DRESS_PAST : DRESS_PAST));
    },
    // (Platform 31) Zoomed out to the world's tiles, nothing dressed lets its dressing go (life, the rules and the view
    // would all follow a new dressing as the view pans across the chart); they go once it zooms back in.
    hold: () => !!view.tiled?.(),
    // (Asked again once the loader has gone: the far lit land is kept from then on.)
    keepVersion: () => (loaderGoneAt ? (lightsRun?.landMask.version ?? -1) : -2 - (lightsRun?.landMask.version ?? 0)),
    keep: (w, [x0, z0, x1, z1]) => {
      if (mine(w)) return true;
      const mask = lightsRun?.landMask;
      if (!mask || !lightsRun!.mayClear(x0, z0, x1, z1)) return false;
      const f = loaderGoneAt ? null : view.streamFocus?.();
      if (f && Math.hypot(Math.max(x0 - f[0], 0, f[0] - x1), Math.max(z0 - f[1], 0, f[1] - z1)) > START_LIT_NEAR) return false;
      // (Every second column: a light's clear disc is wider than that.)
      for (let z = Math.max(0, z0); z < z1; z += 2) for (let x = Math.max(0, x0); x < x1; x += 2) if (mask.clear(x, z)) return true;
      return false;
    },
  });
}
// The town plays it (src/life/lights): the Empire, where the wreck lies and the rocks a settler fishes from.
if (lightsRun && lightsBoot) L!.townPlays(view.stage, lightsRun.empire, { ...lightsBoot.plan.landing, rock: L!.shoreRock(lightsBoot.terrain, lightsBoot.plan.size, lightsBoot.plan.landing.fire, lightsBoot.plan.landing.cove) });
// (Shore, Round A: the settlers' skiffs land inside the light.)
// (Stage 3 join: the player's own light, never a survivor town's: skiffs, the pencil and raiders' landings ask it.)
if (lightsRun) L!.setClearLand(view.stage, (x, z) => lightsRun?.landClear(x, z) ?? true);

ui = createInterface({
  view,
  game,
  // (Shore, Round A: `fireFed` gives the landing's built-up fire to the light field.)
  // (Interface, Stage 3, marked: chapter 4 is playable in this build; its goal shows. Ships, Stage 4: chapter 5 too.)
  ...(lightsRun && lightsBoot ? { lightsKit: L!, lights: { empire: lightsRun.empire, opening: lightsBoot.fresh, finds: findsSource(lightsBoot, lightsRun), fireFed: (l: Light) => lightsRun?.fireFed(l), chaptersReady: 5, looked: () => lightsRun?.look(), owing: () => lookIn > 0 && !!lightsRun?.owed, towns: townsSource(lightsBoot, lightsRun), guide: guideSource(lightsBoot, lightsRun) } } : {}),
  // One world: the camera moves as a map (Empire's controls, src/ui/nav.ts).
  ...(oneWorld || lightsBoot ? { mapControls: true } : {}),
  ...(survey && lightsBoot ? { survey: true } : {}),
  visiting: () => visiting,
  ...(lightsBoot && autoQuality ? { graphics: { choice: () => graphicsChoice, now: () => graphicsNow, choose: chooseGraphics } } : {}),
  language: {
    current: currentLang,
    // The town is saved, the choice remembered, and the page opened again in the new language (the
    // interface is built once, in one language). A ?lang= in the address would win, so it goes.
    choose(lang: Lang) {
      try {
        storage()?.setItem(LANG_KEY, lang);
      } catch {
        // not remembered: this page still changes
      }
      autosave.flush();
      lightsRun?.flush();
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      if (storage()?.getItem(LANG_KEY) === lang) url.searchParams.delete('lang');
      // The same address with a #town in it would only move to the anchor: reload it.
      if (url.toString() === location.href) location.reload();
      else location.replace(url.toString());
    },
  },
  stats: {
    get on() {
      return statsOn;
    },
    set(on) {
      statsOn = on;
      statsStrip?.hide(!on);
      try {
        storage()?.setItem(STATS_KEY, on ? 'on' : 'off');
      } catch {
        // No storage: the choice lasts until the page closes.
      }
    },
  },
  time: {
    get holding() {
      return signals.holding;
    },
    hold: (mode) => void signals.hold(mode),
    get phase() {
      return signals.time.phase;
    },
    glide: (mode) => void signals.glideTime(mode),
    scrub: (phase) => void signals.scrubTime(phase),
  },
  seasons: {
    get seasonHolding() {
      return signals.seasonHolding;
    },
    holdSeason: (mode) => void signals.holdSeason(mode),
    get year() {
      return signals.season.year;
    },
    glideSeason: (mode) => void signals.glideSeason(mode),
    scrubYear: (year) => void signals.scrubYear(year),
    get weatherHolding() {
      return signals.weatherHolding;
    },
    holdWeather: (mode) => void signals.holdWeather(mode),
  },
  renderNow: render,
  homeCamera,
  forum: {
    town() {
      let code = '';
      try {
        code = encodeTown(game.world);
      } catch {
        // a town that cannot be written cannot be posted either
      }
      // An empire's island is never posted (design 2, non-goals).
      return { code, worth: !lightsBoot && code !== '' && isTown(game.world), from: forumVisit ? null : keeper.from, visiting };
    },
    picture() {
      // The post's picture and, from the same frame, the small one the feed's cards show (about 15 KB).
      const pics = townPictures(canvas, render, [
        { width: 640, quality: 0.78 },
        { width: 320, quality: 0.7 },
      ]);
      return pics ? { full: pics[0]!, thumb: pics[1] ?? null } : null;
    },
    visit: visitPost,
  },
  newIsland(seed) {
    leaving();
    keeper.detach();
    leaveSpecialTown();
    // A seed found for a kind of island (src/terrain/kinds.ts) was found on the newest generator.
    open(seed === undefined ? freshIsland(newSeed()) : freshIsland(seed, NEW_ISLAND_GEN));
  },
  openTown(world) {
    leaving();
    keeper.detach();
    leaveSpecialTown();
    open(townOf(world));
    autosave.schedule();
    ui?.feedback.toast(t('Town opened. It is in My towns now too.'));
  },
  growing(name, regrow) {
    // Grown over a town built by hand: that town stays as it was in My towns, and this is a new one.
    if (!regrow && autosave.enabled && game.world !== grownWorld && isTown(game.world)) {
      leaving();
      keeper.detach();
    }
    keeper.suggestName(name);
  },
  grown() {
    grownWorld = game.world;
  },
  towns: {
    async list() {
      leaving();
      openLibrary();
      const towns = await keeper.list();
      return { towns, current: autosave.enabled ? keeper.current : null };
    },
    open(id) {
      leaving();
      const result = keeper.open(id);
      if (!result.ok) return result.reason;
      leaveSpecialTown();
      open(townOf(result.world));
      return null;
    },
    rename: (id, name) => keeper.rename(id, name),
    remove: (id) => keeper.remove(id),
    download(id) {
      openLibrary();
      void keeper.list().then((all) => {
        const town = all.find((t) => t.id === id);
        if (town) download(new Blob([town.code], { type: 'text/plain' }), fileName(town.name));
      });
    },
  },
});
for (const line of toldEarly) ui.feedback.toast(line);
// Platform 10: the playtest panel (src/ui/lights/debug.ts, its own chunk), only with `debug=1`.
if (debug && debugOn && debugClock && ui) {
  const parent = ui.el;
  void import('@/ui/lights/debug').then((m) =>
    m.mountDebugPanel(
      parent,
      {
        empire: () => lightsRun?.empire ?? null,
        switches: debugOn,
        clock: debugClock,
        sky: (pick) => signals.glideTime(pick),
        raidNow: () => (defence ? (defence.raid(), true) : false),
        scenes: async () => {
          const r = await import('./lights-ready');
          return [...r.SCENES, ...r.FOUND];
        },
        search: () => location.search,
        setSearch: (q) => history.replaceState(history.state, '', `${location.pathname}${q}${location.hash}`),
      },
      (id) => sceneLink(id, location.search),
    ),
  );
}
if (keeper.savedUnreadable) ui.feedback.toast(t('Your last town could not be opened by this version of Little City. It is kept safe in My towns.'));

// ── analytics (src/app/analytics.ts) ─────────────────────────────────────
const gpu = view.gpu?.() ?? '';
startAnalytics({ scenario: scn !== undefined, gpu });
track('town_opened', { how: shared?.ok ? (visiting ? 'shared_visiting' : 'shared') : saved ? 'saved' : 'new' });
townShown(game.shape, false);

// ── share links ──────────────────────────────────────────────────────────
if (shared && !shared.ok) {
  // A broken link: say so plainly and leave the player's own town as it is (plan Review Focus 2).
  ui.feedback.toast(shared.reason);
  history.replaceState(null, '', location.pathname + location.search);
} else if (shared?.ok && visiting) {
  ui.feedback.banner(t('This is a town someone shared with you.'), [
    {
      label: t('Keep it as mine'),
      primary: true,
      run() {
        track('shared_town_kept');
        keeper.detach();
        leaveSpecialTown();
        autosave.schedule();
      },
    },
    {
      label: t('Back to my town'),
      run() {
        track('shared_town_left');
        leaveSpecialTown();
        const mine = loadTown(storage());
        keeper.current = mine ? storage()?.getItem(ID_KEY) || null : null;
        open(mine ? townOf(mine) : freshIsland(newSeed()));
      },
    },
  ]);
} else if (shared?.ok) {
  // Nobody's town is at stake: the copy simply becomes the player's town.
  leaveSpecialTown();
  autosave.schedule();
}

// ── a Global Village post (?post=<id>, the link a post travels by): fetched, then visited ──
const postParam = params.get('post');
if (postParam !== null) {
  const url = new URL(location.href);
  url.searchParams.delete('post');
  history.replaceState(null, '', url.pathname + url.search + url.hash);
  if (postParam && !scn) ui.forum?.visitLink(postParam);
}

window.addEventListener('pagehide', (e) => {
  autosave.flush();
  lightsRun?.flush();
  // (Interface, Stage 3 join: the page left for good, not kept for back: the empire is put away.)
  if (!e.persisted) lightsRun?.dispose();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden') return;
  leaving();
  lightsRun?.flush();
});

// ── how sharp ────────────────────────────────────────────────────────────
const levelCount = view.quality?.().levels.length ?? 1;
if (qualityParam !== null && qualityParam !== 'auto') view.setQuality?.(Number(qualityParam) | 0);
// (A script that names a graphics level sees that level's sharpness too.)
else if (!autoQuality && lightsBoot && isGraphics(params.get('graphics'))) view.setQuality?.(sharpnessOf(view.quality?.().levels ?? [], LEVELS[graphicsNow]));
const governed = levelCount > 1 && autoQuality;
// Where it starts: a big screen that would be drawn at four times its pixels starts a step down
// (startLevel), a device that says it is a weak one lower (deviceLevel), and a browser that has been
// here before where it ended up last time (the governor tries a step up when frames are fast).
// ('lc:quality' remembered levels that a frame-rate cap or a passing stall had sent a device to: not read any more.)
// (Platform 33: the Empire keeps its own: its levels are others.)
const QUALITY_KEY = lightsBoot ? 'lc:quality.empire' : 'lc:quality.2';
const qualities = view.quality?.().levels ?? [];
/** Levels differ by screen: a level is remembered for this many of them at this pixel ratio. */
const qualityScreen = `${levelCount}@${window.devicePixelRatio}`;
function rememberedLevel(): number {
  const [screen, level] = (storage()?.getItem(QUALITY_KEY) ?? '').split(':');
  let at = screen === qualityScreen ? Number(level) | 0 : 0;
  // (Platform 14.) Empire never opens on a rough level remembered from last time: a stall there (the graphics
  // card shared, a start full of long frames) sent it to the softest, and every visit after opened blurry on a
  // machine that draws the sharp levels fine. It starts at the roughest that is not rough; the governor still
  // goes down from there if this visit is slow too.
  // (Platform 14d) Nor on a soft one: the ink at half resolution on a 1x screen is the blur too.
  if (lightsBoot) while (at > 0 && softLevel(qualities[at])) at--;
  return at;
}
/**
 * (Platform 14d) Empire: the soft levels (half-resolution ink on a 1x screen, and the rough ones) are gone down to
 * only after this many slow windows in a row (2 s each), and a window that is merely not slow there starts the
 * way back up. Derek's "really blurry" (2026-12-15): a start or a sail with a few long frames took a 2560 x 1440
 * view from 1.5 times super-sampled straight to the half-resolution ink, which was then remembered, and only five
 * windows of a perfect 60 a second (never while sailing) brought it back.
 */
const EMPIRE_GOVERNOR = { roughWindows: 4, climbFromRough: true, climbWindows: 3, calmUp: 30_000 } as const;
/** (Platform 14d) Empire: the governor is not told of frames until this long after the loader went (the start's load). */
const GOVERNOR_GRACE_MS = 5000;
/** When the loader went (performance.now()), or 0 while it is up. */
let loaderGoneAt = 0;
/** (Look 04) The sharpest this visit may draw: on a phone the Empire keeps to a pixel ratio of 2 (Free: as ever). */
const sharpest = phoneEmpire ? phoneLevel(qualities) : 0;
/** Where a visit's sharpness begins, when the machine finds it. */
const firstSharpness = (): number =>
  Math.max(
    sharpest,
    startLevel(qualities, canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight),
    deviceLevel(qualities, { gpu, memory: (navigator as { deviceMemory?: number }).deviceMemory }),
    rememberedLevel(),
  );
const firstLevel = !governed ? 0 : graphicsChoice === 'auto' ? firstSharpness() : sharpnessOf(qualities, LEVELS[graphicsChoice]);
if (firstLevel > 0) view.setQuality?.(firstLevel);
if (qualities[firstLevel]?.rough) slowDevice();
setLifeLow(qualities[firstLevel]?.rough === true);
/** Whether the machine finds its own sharpness: not at a level she chose, which is kept to. */
const finds = (): boolean => governed && graphicsChoice === 'auto';
/** (Platform 39) Empire: whether the card has the room for a fight at a sharper level (src/render/pacer.ts ROOM). */
const hasRoom = (from: number, to: number, card: number): boolean => {
  const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
  return roomFor(qualities, from, to, startLevel(qualities, w, h), card, 1000 / 60, w, h);
};
const governorAt = (at: number): Governor =>
  lightsBoot
    ? createGovernor(levelCount, at, (i) => softLevel(qualities[i]), { ...EMPIRE_GOVERNOR, sharpest: leeway?.sharpest ?? sharpest, spare: hasRoom })
    : createGovernor(levelCount, at, (i) => qualities[i]?.rough === true);
/** (Platform 33) Empire, not on a phone: how sharp the picture may be at most while a few frames come late (src/render/leeway.ts). */
const leewayAt = (sharpest: number): Leeway | null => finds() && lightsBoot && !phoneEmpire ? createLeeway(levelCount, sharpest, (i) => keenLevel(qualities[i])) : null;
let leeway = leewayAt(sharpest);
let governor = finds() ? governorAt(firstLevel) : null;
/**
 * (Platform 33) On a screen faster than 60 a second the pace and the sharpness go by the card's own time
 * (src/render/pacer.ts): while it is on, the governor is not asked. Empire; and where the browser tells that time.
 */
// (Platform 36) At a level she chose it has that one sharpness, and gives only the pace.
const pacerAt = (at: number): Pacer | null => governed && lightsBoot && !phoneEmpire ? createPacer({ levels: finds() ? qualities : [qualities[at]!], level: finds() ? at : 0, sharpest: finds() ? sharpest : 0, width: canvas.clientWidth || window.innerWidth, height: canvas.clientHeight || window.innerHeight }) : null;
let pacer = pacerAt(firstLevel);
if (pacer) view.onCardTime?.((ms) => pacer?.card(ms));
sizedPacer = pacer;
/**
 * (Platform 33) Empire: whether nothing has moved in the picture and nobody has touched the page for a moment. Larger
 * pictures for a sharper level are made then: the frame that makes them is late, and only then does nobody see it.
 */
const CALM_MS = 1200;
let stirredAt = 0;
const standsAt = new Float64Array(6);
if (lightsBoot) for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const) window.addEventListener(type, () => (stirredAt = performance.now()), { capture: true, passive: true });
function calmNow(now: number): boolean {
  const eye = view.getEyeCamera(), c = eye ?? view.getCamera(), at = eye ? eye.eye : view.getCamera().target;
  const stand = (i: number, v: number): void => {
    if (standsAt[i] === v) return;
    standsAt[i] = v;
    stirredAt = now;
  };
  for (let i = 0; i < 3; i++) stand(i, at[i]!);
  stand(3, c.yaw);
  stand(4, c.pitch);
  stand(5, 'zoom' in c ? c.zoom : c.fov);
  return now - stirredAt > CALM_MS;
}
/** The page's own work in the frame before (ms), and whether the pacer decided in it. */
let frameWork = 0, paced = false;
/** (Platform 36) The line at `?fps` (./fps.ts), and what it says changed last. */
let tellFps: ((gap: number) => void) | null = null, lastGiven = '';
const sharpOf = (level: number): number => (qualities[level]?.pixelRatio ?? 1) * (qualities[level]?.superSample ?? 1);
if (lightsBoot && params.has('fps'))
  void import('./fps').then(({ fpsLine }) => {
    tellFps = fpsLine(() => ({ level: graphicsChoice === 'auto' ? `Auto · ${graphicsNow}` : graphicsNow, sharp: sharpOf(view.quality?.().level ?? 0), page: frameWork, card: pacer?.cardTime ?? 0, last: lastGiven }));
  });
/** (Platform 36) What Auto found last time (src/render/auto.ts), and the mark of a visit that is still open (a phone). */
const FOUND_KEY = 'lc:graphics.found', OPEN_KEY = 'lc:graphics.open';
/** Lines being eased over to, or null; ms until memory is looked at again. */
let giving: Detail | null = null, memoryIn = 5000;
let auto: Auto | null = autoAt(firstLevel);
if (phoneEmpire && auto) {
  const mark = (): void => {
    try {
      if (document.visibilityState === 'hidden') storage()?.removeItem(OPEN_KEY);
      else storage()?.setItem(OPEN_KEY, '1');
    } catch {
      // Not marked: nothing is learnt from this visit's end.
    }
  };
  mark();
  document.addEventListener('visibilitychange', mark);
  window.addEventListener('pagehide', () => storage()?.removeItem(OPEN_KEY));
}
/** Draws at another level from now on, and remembers it for the next visit (not one that is only being tried). */
function drawAt(level: number): void {
  const was = view.quality?.().level ?? 0;
  if (was !== level) lastGiven = `sharpness ${sharpOf(was)}x to ${sharpOf(level)}x`;
  view.setQuality?.(level);
  if (qualities[level]?.rough) slowDevice();
  setLifeLow(qualities[level]?.rough === true);
  if (!leeway?.trying && !pacer?.trying) rememberLevel(level);
}
function rememberLevel(level: number): void {
  // (A level she chose says nothing of what this machine finds for itself.)
  if (lightsBoot && !finds()) return;
  try {
    storage()?.setItem(QUALITY_KEY, `${qualityScreen}:${level}`);
  } catch {
    // Storage full or refused: it finds its level again next time.
  }
}
/** (Platform 36) Draws at this graphics level: everything reads its line of the table as it next needs it, nothing is made again. */
function drawGraphics(to: Graphics): void {
  graphicsNow = to;
  give(detailFor(to, phoneEmpire));
}
/** The lines everything is given from now on; what of them is eased over (src/render/auto.ts `towards`) follows in the frames. */
function give(lines: Detail): void {
  giving = null;
  setDetail(lines);
  L!.thinkFarOff(lines.turns);
}
/** (Platform 36) Auto: the machine finds its own level in play (src/render/auto.ts), null at a level she chose. */
function autoAt(sharpness: number): Auto | null {
  if (!finds() || !lightsBoot) return null;
  const nav = navigator as { deviceMemory?: number; hardwareConcurrency?: number };
  const machine: Machine = { phone: phoneEmpire, cores: nav.hardwareConcurrency, memory: nav.deviceMemory, weak: deviceLevel(qualities, { gpu, memory: nav.deviceMemory }) > 0 };
  const found = readFound(storage()?.getItem(FOUND_KEY)) ?? { page: firstPage(machine), most: mostPage(machine) };
  // (A phone's browser ends a page that takes too much memory, without a word: the mark of a visit that never ended is still there.)
  const died = phoneEmpire && storage()?.getItem(OPEN_KEY) === '1';
  const at = createAuto(levelOfSharpness(qualities, sharpness), found.page, found.most);
  if (died) at.short();
  graphicsNow = at.now;
  give(detailOf(at.card, at.page, phoneEmpire));
  if (died) keepAuto(at);
  return at;
}
function keepAuto(at: Auto): void {
  try {
    storage()?.setItem(FOUND_KEY, keepFound(at));
  } catch {
    // Storage full or refused: it finds its level again next time.
  }
}
/** One frame of it: `judge` false where the page's work is not the usual. */
function autoFrame(gap: number, judge: boolean): void {
  if (giving) {
    const lines = towards(detail() ?? giving, giving, gap);
    if (lines === giving) giving = null;
    setDetail(lines);
  }
  if (!auto) return;
  let changed = auto.frame(gap, frameWork - spreadWork, pacer?.refresh ?? 0, levelOfSharpness(qualities, view.quality?.().level ?? 0), judge);
  // (Chrome tells how much memory the page has taken of what it may: on a phone the detail goes before the page does.)
  if (phoneEmpire && (memoryIn -= gap) < 0) {
    memoryIn = 5000;
    const m = (performance as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
    if (m && m.usedJSHeapSize > 0.75 * m.jsHeapSizeLimit) changed = auto.short() || changed;
  }
  if (!changed) return;
  graphicsNow = auto.now;
  lastGiven = auto.last;
  giving = detailOf(auto.card, auto.page, phoneEmpire);
  L!.thinkFarOff(giving.turns);
  keepAuto(auto);
}
/** Her choice in the menu, at once and kept; `auto` finds its own again from the level now. */
function chooseGraphics(to: GraphicsChoice): void {
  graphicsChoice = to;
  slowFor = 0;
  try {
    storage()?.setItem(GRAPHICS_KEY, to);
  } catch {
    // Not kept: it holds for this visit.
  }
  const at = to === 'auto' ? firstSharpness() : sharpnessOf(qualities, LEVELS[to]);
  auto = autoAt(at);
  if (to !== 'auto') drawGraphics(to);
  leeway = leewayAt(sharpest);
  governor = finds() ? governorAt(at) : null;
  pacer = sizedPacer = pacerAt(at);
  paced = false;
  setLifeLow(false);
  if (beforeFilm !== null) beforeFilm = at;
  else view.setQuality?.(at);
}
/** A level she chose that runs badly for this long (ms of frames, more than half of them slower than 30 a second): Auto is offered, once ever. */
const OFFER = { after: 20_000, slow: 36, key: 'lc:graphics.offered' } as const;
let slowFor = 0;
function offerAuto(gap: number): void {
  if (!governed || !lightsBoot || graphicsChoice === 'auto' || gap > 1000) return;
  slowFor = Math.max(0, slowFor + (gap > OFFER.slow ? gap : -gap));
  if (slowFor < OFFER.after) return;
  slowFor = -Infinity;
  if (storage()?.getItem(OFFER.key)) return;
  try {
    storage()?.setItem(OFFER.key, '1');
  } catch {
    // Said again another day, then.
  }
  ui?.feedback.toast(t('Running slowly? Graphics in the menu can be set to Auto.'));
}
/**
 * (Slice 06) A film's eye stands closer to a whole city than hers ever does, and is over before the governor has seen enough:
 * on a big screen drawn at its sharpest a film is drawn at the level such a screen starts at. The level it had, meanwhile.
 */
let beforeFilm: number | null = null;
function drawForFilm(): void {
  const on = governed && lightsRun !== null && L!.filmLaid();
  if (on === (beforeFilm !== null)) return;
  const was = beforeFilm ?? view.quality?.().level ?? 0;
  beforeFilm = on ? was : null;
  const to = on ? Math.max(was, startLevel(qualities, canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight)) : was;
  view.setQuality?.(to);
}
let lastPose = '';

// ── the frame loop ───────────────────────────────────────────────────────
let last = performance.now();
/** One world: the plans life last took, and where the view was then. */
let lastReady: { shape: ShapePlan; dressing: DressingPlan } | null = null;
let syncedAt: readonly number[] = [0, 0, 0];
/** [life ms, render ms] of the last frames (tools/oneworld-look.mjs). */
const costs: [number, number][] = [];
/** Empire: a dressing worked out in the last frame, handed on in this one, and what working it out took (ms). */
let held: { ready: { shape: ShapePlan; dressing: DressingPlan }; ms: number } | null = null;
/** (Platform 14b) Milliseconds a frame for life's share of a dressing handed on a part a frame. */
const LIFE_SLICE_MS = 5;
/** (Platform 23) Life's share of a frame's spare time, and the rules' look's (a dressing handed on). */
// (The look waits up to 20 frames for one with room: the rules read the town a third of a second later at most.)
const lifeShare = new FrameShare(LIFE_SLICE_MS), lookShare = new FrameShare(5, 5, 20), aheadShare = new FrameShare(4);
/** (Platform 33) Empire: bursts of work, and what they leave behind (src/core/rest.ts). */
const leftover = lightsBoot ? new Rest(3000) : null;
/** (Platform 35) A phone's Safari has looked within so long, whatever is going on. */
const safariLooks = phoneEmpire && navigator.vendor.startsWith('Apple') ? new Looks(500) : null;
/** Empire: a dressing that took longer than this to work out (ms) is handed on to the next frame. */
const HAND_ON_MS = 6;
/** (Platform 33) Or one that finds less than this left of the frame: what the view takes to take it in. */
const VIEW_MS = 4;
/**
 * (Platform 31) The frame census (tools/frame-census.mjs): only when the page set `__lcCensus`, the time since the
 * last mark goes to the part named. Nothing is done otherwise.
 */
let censusAt = 0;
function census(name: string): void {
  const c = (globalThis as { __lcCensus?: { part(name: string, ms: number): void } }).__lcCensus;
  if (!c) return;
  const t = performance.now();
  if (name) c.part(name, t - censusAt);
  censusAt = t;
}
/**
 * (Platform 37) Empire: a frame that throws is told of and the next is drawn all the same. The next was asked for at the
 * end of each, so one throw anywhere in it stopped the whole game for good.
 */
const thrown = new Set<string>();
const nextFrame = lightsBoot ? (now: number): void => {
  try {
    frame(now);
  } catch (error) {
    const what = String((error as Error | null)?.stack ?? error);
    if (thrown.size < 20 && !thrown.has(what)) {
      thrown.add(what);
      reportError(error);
    }
    inFrame = false;
    frameEnds();
    requestAnimationFrame(nextFrame);
  }
} : frame;
function frame(now: number): void {
  // (Platform 33) Not every refresh of a fast screen has a frame drawn at it (the pacer's even beat).
  if (pacer && !pacer.beat(now)) {
    requestAnimationFrame(nextFrame);
    return;
  }
  const frameFrom = performance.now();
  // (Platform 33) An edit since the last frame is part of this one's work: what may wait, waits for the next.
  frameBegins(performance.now() - editWork);
  // (Fighting 58) At the lower graphics levels all that may wait has a fixed time a frame while anything is being broken.
  capSpare(mischief.busy ? detail()?.fight ?? Infinity : Infinity);
  const pageWork = frameWork + editWork;
  editWork = 0;
  inFrame = true;
  census('');
  syncJobs();
  const real = Math.min(0.1, Math.max(0, (now - last) / 1000));
  drawForFilm();
  // (Slice 06: nor is anything judged by a film's frames.)
  const settled = beforeFilm === null && (!lightsBoot || (loaderGoneAt > 0 && now - loaderGoneAt > GOVERNOR_GRACE_MS));
  const calm = lightsBoot !== null && calmNow(now);
  if (calm && settled && governed && !phoneEmpire && !qualities[firstLevel]?.rough && !isFilming()) view.makeAhead?.();
  if (pacer) {
    const tried = pacer.trying, next = pacer.drawn(frameWork, busyFrames > 0, settled && !isFilming(), calm);
    if (next !== null) drawAt(next);
    else if (tried && !pacer.trying) rememberLevel(pacer.level);
    // (A screen that became a slow one, a window moved to another: the governor goes on from the level now.)
    if (paced && !pacer.on && governor) governor = governorAt(pacer.level);
    paced = pacer.on;
    framesOf(paced ? pacer.every * pacer.refresh : undefined);
  }
  frameDrawn(now - last, view.quality?.().level ?? 0);
  tellFps?.(now - last);
  if (settled && !isFilming()) offerAuto(now - last);
  autoFrame(now - last, settled && !isFilming() && busyFrames === 0);
  if (governor && !paced && settled) {
    // A change of sharpness waits for the picture to be moving, where it does not show.
    const c = view.getCamera();
    const pose = `${c.yaw}|${c.pitch}|${c.zoom}|${c.target.join(',')}`;
    const moving = pose !== lastPose || (ui?.fly.active ?? false);
    lastPose = pose;
    // A frame that built some of what mischief left waiting is judged without that work (a few ms, held to a
    // budget): it was left out altogether, and a fire lasts minutes, every frame of it with rebuilds waiting,
    // so a view too sharp to draw all those flames and ruins stayed too sharp until the fire was out.
    const next = governor.frame(now - last - spreadWork, moving, busyFrames > 0, townWork, calm, pacer?.cardTime);
    if (next !== null) {
      drawAt(next);
      pacer?.placed(next);
    }
  }
  if (leeway && pacer && governor) {
    const drawn = paced ? pacer.level : governor.level, tried = leeway.trying;
    if (leeway.frame(now - last, pacer.refresh * (paced ? pacer.every : 1), pageWork, drawn, settled && !isFilming(), pacer.cardTime)) {
      const to = Math.max(leeway.sharpest, drawn);
      pacer.limit(leeway.sharpest);
      governor = governorAt(to);
      if (to !== drawn) drawAt(to);
    } else if (tried && !leeway.trying) rememberLevel(drawn);
  }
  townWork = 0;
  if (busyFrames > 0) busyFrames--;
  // Platform 10: the debug speed runs the sky and life (signals) and the rules' clock faster; the rest is real time.
  const speed = debugClock?.speed ?? 1;
  const dt = signals.advance(((now - last) / 1000) * speed);
  last = now;
  // On a slow device the dressing waits for the piece to be drawn first, and takes only a share of the time;
  // and while a town grows it follows a few times a second, not after every piece.
  const dressFrom = performance.now();
  let ready: { shape: ShapePlan; dressing: DressingPlan } | null = null;
  /** What working the dressing out took in the frame before, when it was handed on to this one (ms). */
  let pollMs = 0;
  if (held) {
    // (A newer edit since: its own dressing follows; this one is for a town no longer shown.)
    ready = held.ready.shape === game.shape ? held.ready : null;
    pollMs = held.ms;
    held = null;
    // (Platform 33) Nor in the frame the rules look at her own edit in: a slice of this and that look were one late frame.
  } else if (lookIn !== 1 && (!afterHand || afterHand.ready.shape !== game.shape) && !isFilming() && pace.due(dressFrom) && dressDue(now, lastDressed, (ui?.growth.active ?? false) || mischief.busy, dressCost)) {
    // (Home 16) Not while the opening's film plays: the far world's shapes and the dressing of what lies under the mist
    // round her were a quarter of the film's every frame (and most of its garbage); they follow from the hand-over.
    dressMs = lightsBoot && loaderGoneAt > 0 ? dressShare.budget(dressFrom) : slice(DRESS_SLICE_MS);
    ready = dressMs > 0 ? inSpare(() => game.poll()) : null;
    census('dress-poll');
    const took = performance.now() - dressFrom;
    // Empire (Perf owner): a dressing that took long to work out is handed to the view, life and the rules
    // in the next frame, so the two halves are never one long frame (a house's dressing frame was 45 ms).
    if (ready && lightsBoot && (took > slice(HAND_ON_MS) || frameLeft() < VIEW_MS)) {
      held = { ready, ms: took };
      ready = null;
      busyFrames = BUSY_FRAMES;
      townWork += took;
    }
  }
  if (ready) {
    turns?.done(now);
    lastDressed = now;
    busyFrames = BUSY_FRAMES;
    leaveFollowing();
    // (Platform 14.) Districts dressed as she came near: their boats were always there.
    const byDistance = dressedByDistance(ready.dressing);
    // (Platform 41) And a town the battle wrote: only what her own edit brought pops up one by one, and has to be there at once.
    const spread = lightsBoot !== null && lastReady !== null && (byDistance || !herEdit);
    herEdit = false;
    view.setDressing(ready.dressing, spread);
    // (What stood is put back at rest where its district is dressed anew: its pose again, now.)
    if (spread) life.posed();
    const dressedOnce = lastReady !== null;
    lastReady = ready;
    if (oneWorld || lightsBoot) syncedAt = view.getCamera().target;
    // (Platform 14b) Empire: districts that only came near (or were let go) reach life, the rules and the
    // interface over the next frames, so no one frame carries it all; their meshes are built a few
    // milliseconds a frame too (the view's drawSeen).
    // (Platform 33) And an edit's own dressing, once the world has been dressed: it was the longest frame of a house
    // placed, 40 ms after the click's.
    if (lightsBoot && (byDistance || dressedOnce)) {
      const steps = spread ? dressedThenTold(ready) : life.syncSteps(ready);
      afterHand = { ready, life: steps, settled: byDistance, tell: true };
      // (An edit's props pop up one by one from this frame: hidden before it is drawn.)
      if (!spread) steps.next();
    } else {
      if (byDistance) asSettled(() => life.sync(ready!));
      else life.sync(ready);
      lookOwed = lookIn = 0;
      lightsRun?.dressed(game.world, ready.shape, ready.dressing);
      view.drawSeen?.();
      ui?.dressed(ready.dressing, ready.shape);
    }
    const t = performance.now();
    pace.done(t, t - dressFrom + pollMs);
    dressCost = t - dressFrom + pollMs;
    townWork += t - dressFrom;
    // The ghost's shaders are linked once, while idle, not on the first hover over the town.
    if (!ghostQueued) {
      ghostQueued = true;
      // (Home 16) Not in the middle of the opening's film (a stall of 200 ms there): after it.
      const prepare = (): void => void (isFilming() ? setTimeout(prepare, 1000) : view.prepareGhost?.());
      const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(prepare, { timeout: 4000 });
      else setTimeout(prepare, 1500);
    }
    census('dress-view');
  } else if (afterHand) {
    const h = afterHand;
    const t0 = performance.now();
    busyFrames = BUSY_FRAMES;
    // (Platform 23) In what is left of the frame (src/render/frame-work.ts): none, the next frame.
    const ms = h.life ? lifeShare.budget(t0) : lookShare.budget(t0);
    if (ms <= 0) {
      // waits
    } else if (h.life) {
      const steps = h.life;
      let owed = 0;
      const step = (): void => {
        for (let r = steps.next(); !r.done; r = steps.next()) if (performance.now() - t0 + (owed += r.value) >= ms) return;
        h.life = null;
        untold = 0;
      };
      inSpare(() => (h.settled ? asSettled(step) : step()));
      if (h.life === null && !h.tell) afterHand = null;
      census('dress-life');
    } else {
      afterHand = null;
      // (An edit since: its own dressing follows, and tells them all.)
      if (h.tell && h.ready.shape === game.shape) {
        lookOwed = lookIn = 0;
        lightsRun?.dressed(game.world, h.ready.shape, h.ready.dressing);
        ui?.dressed(h.ready.dressing, h.ready.shape);
      }
    }
    townWork += performance.now() - t0;
  }
  census('dressing');
  // The survey takes off by itself once the world is dressed.
  if (survey && !surveyStarted && lastReady && ui) surveyStarted = ui.fly.enter() || ui.fly.active;
  // Fly mode moves the eye on real time (it carries on when the town's clock is held).
  ui?.fly.frame(real);
  census('fly');
  // Flames turn to whichever eye draws: fly mode's while flying (its pitch is above the horizon, the
  // orbit camera's below it).
  const eye = view.getEyeCamera();
  const cam = view.getCamera();
  mischief.camera = eye ? { yaw: eye.yaw, pitch: -eye.pitch } : { yaw: cam.yaw, pitch: cam.pitch };
  // A frame that dressed the town makes no mischief edit (the two heavy jobs do not share a frame).
  mischief.holdEdits = ready !== null || held !== null;
  // Empire's clock, before life.
  if (lightsRun) followSky(lightsRun);
  lookAtEdit();
  let looks = false;
  if (lookIn === 2) lookIn = 1;
  else if (lookIn === 1 && lightsRun) {
    if (lookMade < 0) looks = true;
    else {
      const from = performance.now(), ms = aheadShare.budget(from);
      lookMade = ms > 0 && inSpare(() => lightsRun!.ahead(ms)) ? -1 : lookMade + 1;
      // (With what it asks for there, the look itself is 2 or 3 ms: in this frame if so much is left of its share, else the next.)
      looks = lookMade >= LOOK_AHEAD || (lookMade < 0 && performance.now() - from < ms - 2);
    }
    if (looks) {
      lookIn = lookOwed = 0;
      lightsRun.look();
    }
  }
  census('cameras');
  // (Slice 06) A film holds the world: its rules, the sea and every ship stand still, and what it shows plays (src/life/lights/films).
  const filmed = lightsRun !== null && L!.filmHolds(), lived = filmed ? real * L!.filmPace() : real;
  lightsRun?.frame(lived * speed);
  census('rules');
  // Platform 10: never short. Every price was paid above; gold and Blocks are topped back up through the rules.
  if (debugOn?.neverShort && lightsRun) keepTopped(lightsRun.empire);
  // Jobs owner (Stage 1, marked): a job, the hand buttons and the felled trees, before life.
  jobs?.step(filmed ? 0 : dt, lived);
  census('jobs');
  // Voyage owner (Stage 2, marked): the boat sails on real time (the town's clock may be held).
  sea?.frame(Math.min(0.1, lived));
  census('sea');
  // Towns owner (Stage 3, marked): the towns met, the trader's boat by the rules' word.
  towns?.frame(Math.min(0.1, lived));
  census('towns');
  // Nations (Stage 5a, marked): noticing, the moment, their assaults under way.
  nations?.frame(Math.min(0.1, lived));
  census('nations');
  // Ships owner (Stage 4, marked): the yards' orders, the ships afloat, the map's routes; the card follows.
  ships?.frame(Math.min(0.1, lived));
  census('ships');
  shipyardUi?.frame(ships?.onMap ?? false);
  dockUi?.frame(ships?.onMap ?? false, !!lightsRun && L!.atHelm());
  // (Slice 05b) At a helm no card stays open and none opens (Derek, 2026-12-15: "all the cards should close when
  // I'm in commanding mode"): taking any helm closes them, and one opened there closes the frame it shows.
  // (Home 31; Derek, 2026-12-24: "ship, shop, fleet and trade in one place, always on screen") But the ship menu, asked
  // for there with its button: it stays, and the cursor is hers while it is up. (Sea 54) So does the stall of a trader she lies by.
  const helmed = !!lightsRun && L!.atHelm(), stays = helmed && helmedWas && !filmed, menuUp = stays && !!dockUi?.asked, stallUp = stays && !menuUp && (ui?.lights?.trading() ?? null) !== null;
  if (helmed && ui && [...ui.el.getElementsByClassName('lc-lights-card')].some((c) => !(c as HTMLElement).hidden && !(menuUp && dockUi!.el.contains(c)) && !(stallUp && c.classList.contains('lc-stall')))) closeCards();
  helmedWas = helmed;
  jobs?.frame.hand('menu', (menuUp && !!dockUi?.open) || stallUp);
  defence?.frame();
  census('cards+defence');
  // One world: life follows the view. The walkers are chosen near the middle of it (src/life/focus.ts);
  // once the view has moved on by more than a town's width, they are chosen again (those far off go
  // home through their doors, those near step out of theirs).
  // Empire: the light follows every change of the town, and the view is handed the mist when it changed.
  lookAtEdit();
  // (Finds: the finds' marks go to the map with the mist, and the mist is handed again when they change.)
  const findMarks = ui?.lights?.finds?.marks() ?? null;
  // (Interface, Stage 3, marked: the survivor towns and a raid's longship on the map, handed when they change.)
  const mapTowns = lightsRun ? (ui?.lights?.mapTowns() ?? null) : null;
  const townsKeyNow = mapTowns ? `${mapTowns.towns.map((x) => `${x.name}${x.met ? '+' : '-'}`).join(',')}|${mapTowns.raid ? `${mapTowns.raid.x},${mapTowns.raid.z}` : ''}` : '';
  if (lightsRun && !survey && (lightsRun.field.version !== mistVersion || (findMarks && findMarks.key !== marksKey) || (towns && towns.smokeKey !== smokeKey) || townsKeyNow !== mapTownsKey || (nations && nations.marksKey !== nationsKey))) {
    mistVersion = lightsRun.field.version;
    nationsKey = nations?.marksKey ?? '';
    mapTownsKey = townsKeyNow;
    marksKey = findMarks?.key ?? '';
    smokeKey = towns?.smokeKey ?? '';
    // (Look: the lights let the light spread from the lamp that changed, and mark the map; the capital
    // is where the Great Lighthouse is hinted on it.)
    const f = lightsRun.field;
    view.setMist?.({ size: f.size, bytes: f.shown, version: f.version, lights: lightsRun.lights, goal: lightsBoot?.plan.capital, marks: findMarks?.list ?? [], finds: findMarks?.list ?? [], smoke: towns?.smoke() ?? [], ...(mapTowns ?? {}), ...(nations?.marks() ?? {}) });
  }
  census('mist+marks');
  if (oneWorld || lightsBoot) {
    const cam = view.getCamera();
    const [fx, , fz] = cam.target;
    // Towns owner (Stage 3, marked): in Empire, life beyond the view sleeps (src/life/focus.ts): awake within the
    // view's half-diagonal on the ground and 24 columns more; 120 from an eye (the helm, fly) that sees far.
    // (2026-12-15) An eye flying high (fly mode, the survey): life follows the eye, and sleeps the higher it is.
    const eye = view.getEyeCamera();
    const lift = eyeLift();
    if (lightsBoot && eye && lift > 0) setLifeFocus(eye.eye[0], eye.eye[2], Math.max(0, 120 - lift));
    else setLifeFocus(fx, fz, lightsBoot ? wakeReach(cam) : Infinity);
    // (Platform 31) Not while the builder's view is zoomed out to the world's tiles: it follows once zoomed back in.
    if (lastReady && !ready && !held && !afterHand && !view.tiled?.() && Math.hypot(fx - syncedAt[0], fz - syncedAt[2]) > 32) {
      syncedAt = [fx, 0, fz];
      const town = { shape: game.shape, dressing: lastReady.dressing };
      // (Platform 14b) Empire: a few systems a frame too (a whole sync was a 30 ms frame as she sailed).
      leaveFollowing();
      if (lightsBoot) afterHand = { ready: town, life: life.syncSteps(town), settled: false, tell: false };
      else life.sync(town);
    }
  }
  // (Platform 31) Life following the last edit, in what is left of the frame (all of it after a few frames at most).
  frameStage(1);
  if (editLife) {
    // (Platform 33) And with what the systems told of it will take in this frame's update to read the town again: they
    // were told in no time, all in one frame, and then read it all in that one (20 to 25 ms after a house).
    const from = performance.now(), ms = lifeShare.budget(from);
    let owed = 0;
    inSpare(() => {
      while (editLife && performance.now() - from + owed < ms) {
        const step = editLife.next();
        if (step.done) {
          editLife = null;
          untold = 0;
        } else owed += step.value;
      }
    });
  }
  census('focus');
  const lifeAt = performance.now();
  life.update(dt);
  const renderAt = performance.now();
  census('life');
  frameStage(2, renderAt);
  mischief.flush();
  mischief.holdEdits = false;
  // (Platform 33) The preview asks what is left to spend: not before the rules have looked at her last edit; and not on
  // top of that look, if it took the frame's time.
  if (lookIn === 0 && !(looks && frameLeft() < 2)) ui?.beforeRender();
  census('ui-before');
  frameStage(3);
  render();
  if (!firstFrameMarked) {
    firstFrameMarked = true;
    startMark('first-frame');
  }
  census('render');
  // The last frames' costs, for the tools (window.__lc.costs): life, and drawing.
  costs.push([renderAt - lifeAt, performance.now() - renderAt]);
  if (costs.length > 240) costs.shift();
  spreadWork = view.spreadMs?.() ?? 0;
  // The loading drawing goes when the dressed town is on screen (on Windows the view may still be waiting for its shaders).
  // (Empire: the town is on screen from its first frame, its dressing coming in after: the drawing goes then, not
  // seconds later over a town already shown; the scenes showed it faint for about nine seconds.)
  if (ready || lightsBoot) loaderDue = true;
  if (loaderDue && view.started?.() !== false) {
    loaderDue = false;
    dismissLoader();
    if (!loaderGoneAt) {
      startMark('loader');
      leftover?.worked(now);
      turns?.done(now);
    }
    loaderGoneAt ||= performance.now();
  }
  ui?.frame();
  census('ui');
  // (Platform 33) What the opening (and a long way sailed) made and dropped is looked for once the town has stopped coming in.
  if (leftover && loaderGoneAt) {
    makeInTurns(!isFilming());
    if (ready || held || afterHand || editLife || spreadWork > 1 || isFilming()) leftover.worked(now);
    else if (!safariLooks) leftover.rest(now);
  }
  safariLooks?.frame(now);
  turns?.frame(now);
  // L57, L63: a note when a wedding, a beach day or another scene is on (one at a time, now and then).
  // (Interface, Stage 3, marked: in Empire the raid is the interface's one line at the top, not a note.)
  if (ui) (note ??= sceneNote(ui, undefined, lightsBoot ? NOTED_IN_EMPIRE : undefined)).update(view.stage);
  // The strip at the top right: how many live here.
  if (ui && statsOn && !lightsBoot) {
    const v = statsWatch.update(performance.now());
    if (v) (statsStrip ??= createStatsStrip(ui.el)).show(v);
  }
  census('notes');
  inFrame = false;
  frameEnds();
  frameWork = performance.now() - frameFrom;
  requestAnimationFrame(nextFrame);
}
// (Platform 33) The world is made: from here on an edit is laid over it, not written into a copy of it.
layerEdits(true);
if (lightsBoot) {
  readAhead(game.world);
  roofTops(game.shape);
}
// (Platform 33) Empire: the helm, the piece in hand, the map, the rain are drawn once behind the loader.
if (lightsBoot) view.drawAhead?.({ hover: matchMedia('(hover: hover)').matches });
requestAnimationFrame(nextFrame);
if (L) startMark('asked');
// The Lights, until the Light owner's mask exists: ?size=256&mist=1 lays the mist over the one world with a
// stand-in light (clear within 30 columns of the view's first middle), for looking at it.
if (oneWorldSize && params.has('mist')) {
  const [mx, , mz] = view.getCamera().target;
  void import('@/render/mist').then(({ standInMask }) => view.setMist?.(standInMask(oneWorldSize, mx, mz, 30)));
}

/** How high over LIFT_FROM an eye (the helm, fly) is: above it the world streams as its silhouette (src/render/stream.ts). */
function eyeLift(): number {
  const eye = view.getEyeCamera();
  return eye ? liftOf(eye.eye[1]) : 0;
}

/** Towns owner (Stage 3): how far from the view's middle life stays awake (columns): past the view's edge. */
function wakeReach(cam: { zoom: number; pitch: number }): number {
  if (view.getEyeCamera()) return 120;
  const aspect = view.canvas.clientWidth / Math.max(1, view.canvas.clientHeight);
  const halfH = 24 / Math.max(0.05, cam.zoom) / Math.max(0.35, Math.sin((cam.pitch * Math.PI) / 180));
  const halfW = (24 / Math.max(0.05, cam.zoom)) * aspect;
  return Math.hypot(halfW, halfH) + 24;
}

declare global {
  interface Window {
    __lc?: unknown;
  }
}
window.__lc = {
  view,
  get signals() {
    return signals;
  },
  /** Applies an edit if it is legal; returns whether it was. */
  edit: (e: Edit): boolean => game.edit(e).ok,
  world: (): World => game.world,
  terrain: (): Terrain => game.terrain,
  shape: (): ShapePlan => game.shape,
  game,
  ui,
  autosave,
  keeper,
  mischief,
  /** The raid (src/life/raid): `raids.summon({ at, kind })`, `raids.current`. */
  raids: raidsOf(view.stage),
  music,
  /** How sharp the page is drawn: the level in use and the levels (src/render/quality.ts). */
  quality: () => view.quality?.() ?? null,
  /** (Platform 33, tools) The pacer: refreshes to a frame, a refresh in ms, whether it decides. */
  get pacer() {
    return pacer;
  },
  /** (Platform 36, tools/levels.mjs) Empire: the graphics level, its lines, and one or more of them put otherwise. */
  graphics: { now: () => graphicsNow, choice: () => graphicsChoice, choose: chooseGraphics, detail, put: (d: Partial<Detail>) => setDetail({ ...detailFor(graphicsNow, phoneEmpire), ...d }) },
  /** Empire on the one world (src/app/lights.ts): the Empire's rules being played; null elsewhere. */
  /** Dev: the light field (what is clear, what is explored). */
  get field() {
    return lightsRun?.field ?? null;
  },
  get lights() {
    return lightsRun?.empire ?? null;
  },
  // The running jobs (the helm, the cannon, the flagship), for tests.
  get jobs() {
    return jobs;
  },
  /** Home 02b: the hands lent and being worked (who is felling which tree, in what phase), for tests and pictures. */
  lending: () => (L ? L.lendingOn(view.stage) : null),
  /** Defence owner: `raid()` plays a raid as the rules would, `man(cell)` takes a gun, `mendQuote(cell)` (src/app/lights.ts). */
  get defence() {
    return defence;
  },
  /** Fighting 03b: each kept raid's times read from the game (bell, keel, horn, pushed off, end line), for pictures. */
  get raidTimes() {
    return (L ? L.lightsRaidsOf(view.stage)?.times : null) ?? null;
  },
  /** Voyage (Stage 2): the boat, the helm (`sea.takeHelm()`), for tests and pictures. */
  get sea() {
    return sea;
  },
  /**
   * Towns (Stage 3): the survivor towns and the trader (src/life/lights/towns/start.ts), until the Interface
   * owner's cards: `towns.list` (the world's towns), `towns.state()` (the rules' `towns()`), `towns.here()` (her
   * call), `towns.sail(id)` (the helm, her course set for a town's pier).
   */
  /** Ships (Stage 4): the yards' orders and the ships afloat (src/life/lights/ships/start.ts), and the shipyard's card. */
  get ships() {
    return ships && { ships, card: shipyardUi, dock: dockUi };
  },
  get towns() {
    const t = towns, run = lightsRun, plan = lightsBoot?.plan;
    if (!t || !run || !plan) return null;
    return {
      list: plan.towns,
      state: () => run.empire.towns(),
      here: () => run.empire.traderHere(),
      boat: () => t.show.trader && { state: t.show.trader.boat.state, p: t.show.trader.boat.p, length: t.show.trader.route.length },
      sail: (id: string) => {
        const tw = plan.towns.find((x) => x.id === id);
        return !!tw && !!sea?.sail({ id: tw.id, kind: 'shoal', x: tw.berth.x, z: tw.berth.z, landmass: tw.landmass });
      },
    };
  },
  /**
   * Nations (Stage 5a): the Red Sails (src/life/lights/nations): `world` (their part of the world), `state()` (the
   * rules' `nations()`), `life()` (what is drawn), `marks()` (the map's), `moment()` (plays the noticed moment again).
   */
  get nations() {
    const n = nations, run = lightsRun, plan = lightsBoot?.plan;
    if (!n || !run || !plan) return null;
    return { world: plan.nations, home: plan.landing.fire, state: () => run.empire.nations(), life: () => L!.nationsLife(view.stage), marks: () => n.marks(), fleets: () => n.show.fleets.length, moment: () => n.moment() };
  },
  /** [life ms, render ms] for each of the last 240 frames. */
  costs: () => costs.slice(),
  /** The people of the town on screen (src/life/people/crowd.ts), for browser tests. */
  people: () => crowdOf(view.stage),
};
