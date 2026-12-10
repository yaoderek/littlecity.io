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
//   ?empire=1          Empire (src/empire/session): the saved empire, or a new one; ?empire=new&seed=<n>
//                      a fresh one kept in memory (with &rank= &coins= &stock= &play= &raid=now)
//   otherwise          the autosaved town, or a fresh island
//
// Empire is one more of the loose flags below (`mode`): the keeper keeps nothing and the town autosave
// is off, as on a visit, and the empire's own store saves instead. A share link, a scenario, My towns,
// a town file, a new island or a Global Village visit leaves it. Nothing of Free build changes otherwise.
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

import { sceneNote, type SceneNote } from './scene-note';
import { createStatsStrip } from '@/ui/stats/strip';
import { createStatsWatch } from '@/ui/stats/watch';
import { hash } from '@/core/rand';
import type { Edit, Terrain, World } from '@/core/world';
import type { LifeRuntime } from '@/life/api';
import { createLife } from '@/life/runtime';
import { mischiefGap, mischiefOf } from '@/life/mischief/director';
import { raidsOf } from '@/life/raid/raids';
import { crowdOf } from '@/life/doors/table';
import { applyCalendar } from '@/life/season';
import { createSignals, partPhases, type TownSignals } from '@/life/signals';
import { createTownView, type CameraPose } from '@/render/index';
import { columnTops, fitTops } from '@/render/camera';
import { createGovernor, deviceLevel, startLevel } from '@/render/quality';
import { createPace } from './pace';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { buildScenario, scenarioResolveOptions, type CameraSpec, type Scenario } from '@/scenario';
import { generateTerrain, initialWorld, NEW_ISLAND_GEN, terrainOf, type TerrainGen } from '@/terrain/terrain';
import { MAP_DEFAULT, MAP_MAX, setMapSize } from '@/core/grid';
import { setLandGate } from '@/world/world';
import { setLifeFocus } from '@/life/focus';
import { bootLights, runLights, startLightsJobs, type LightsRun } from './lights';
import { townPlays } from '@/ui/lights/town';
import { shoreRock } from '@/empire/jobs/rocks';
import { generateOneWorld, withMapSize, type OneWorld, type Stamp } from '@/townmaker/oneworld';
import { download, townFromHash, townPicture, townPictures } from '@/ui/files';
import { dressDue, onlyStartingTrees } from '@/ui/growth';
import { isPhone } from '@/ui/dom';
import { createInterface, type Interface } from '@/ui/interface';
import { decodeTown, encodeTown, isTall, loadTown } from '@/world/save';
import type { PostTown } from '@/ui/forum-button';
import { frameDrawn, slowDevice, startAnalytics, track, townShown } from './analytics';
import { setLifeLow } from '@/life/quality';
import { createAutosave } from './autosave';
import { createGame, type GameStart } from './game';
import { createMusic } from './music';
import { browserLibrary } from './library';
import { createKeeper, ID_KEY } from './towns';
import { dismissLoader } from './loader';
import { currentLang, LANG_KEY, loadLanguage, pickLang, t, type Lang } from '@/i18n';
import { festivalStyleFor, setFestivalStyle } from '@/style/festival-style';
import { bootEmpire, createEmpireSession, empireAsk, pageTabLine, type SessionDriver } from '@/empire/session';
import { quietStorage } from '@/empire/session/quiet';
import { attachEmpire } from '@/empire/stage';
// The jobs over the empire being played (see syncJobs below).
import type { EmpireJobs, JobsEmpire } from '@/empire/jobs';
import { startSea, type SeaUi } from '@/ui/empire/sea';
import type { InterfaceHost } from '@/ui/interface';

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

// ── which language (src/i18n) ────────────────────────────────────────────
// Before anything says a word: ?lang= (a preview), the player's choice in the menu, the browser's languages.
await loadLanguage(pickLang({ param: new URLSearchParams(location.search).get('lang'), chosen: storage()?.getItem(LANG_KEY), browser: navigator.languages ?? [navigator.language], path: location.pathname }));
// The festival the winter brings follows the language: the Spring Festival for Chinese speakers.
setFestivalStyle(festivalStyleFor(currentLang()));
// The tab's name in the player's language (a link shared in another opens with that language's title).
document.title = t('Little City: A hand-drawn city builder in your browser');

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
let mistVersion = -1;
// Empire, "The lights went out" (src/app/lights.ts): ?empire=1 or ?empire=new&seed=N, on the one world.
// It takes the address before the first Empire build's lattice (below) is ever reached.
const lightsBoot = scenarioName || shared?.ok ? null : await bootLights(params, Date.now());

// Empire (src/empire/session): only by its address until Derek signs it off. A share link or a scenario wins.
// The last mode used is remembered (lc:mode); once Empire is signed off it opens next time by itself.
const EMPIRE_OPEN = false;
const MODE_KEY = 'lc:mode';
const rememberMode = (m: 'free' | 'empire'): void => {
  try {
    storage()?.setItem(MODE_KEY, m);
  } catch {
    // not remembered: the address decides next time
  }
};
const lastMode = EMPIRE_OPEN && !scn && !shared?.ok && seedParam === null && storage()?.getItem(MODE_KEY) === 'empire';
const asked = scn || shared?.ok || oneWorldSize || lightsBoot ? null : (empireAsk(params) ?? (lastMode ? { kind: 'saved' as const } : null));
/** Empire can be chosen in this page (the address asked for it, or it is signed off). */
const empireReachable = EMPIRE_OPEN || params.has('empire');
/** Free build, or an empire being played (`session`). */
let mode: 'free' | 'empire' = asked ? 'empire' : 'free';
const boot = asked ? await bootEmpire(asked, Date.now()) : null;
if (boot) rememberMode('empire');

// My towns (src/app/towns.ts): the keeper files the saved town in the library before anything can be saved over it.
/** The town on screen, once the game exists (the keeper asks before it does). */
let gameNow: { readonly world: World; readonly terrain: Terrain } | null = null;
/** Something of the player's is on the island: more than its starting trees, or reshaped land. */
const isTown = (w: World): boolean => !oneWorld && !lightsBoot && (w.terrainEdits?.size ?? 0) > 0 || !onlyStartingTrees(w, gameNow?.world === w ? gameNow.terrain : terrainOf(w));
/**
 * In Empire the towns' library is not opened (nor its database made) until the player asks for My towns
 * (opening one leaves Empire), and the keeper's start writes nothing (design 11). Its later writes all
 * come from saving or opening a town, which Empire never does.
 */
let openLibrary: () => void = () => {};
const library = new Promise<Awaited<ReturnType<typeof browserLibrary>>>((resolve) => {
  openLibrary = () => {
    openLibrary = () => {};
    resolve(browserLibrary(storage()));
  };
}).then((r) => r.library);
if (mode === 'free') openLibrary();
let keeperQuiet = mode === 'empire';
const keeperStorage = mode === 'empire' ? quietStorage(storage(), () => keeperQuiet) : storage();
const keeper = createKeeper({
  storage: keeperStorage,
  library,
  worth: isTown,
  onTrouble: () => ui?.feedback.toast(t('My towns could not be written just now. The town you are on is still saved.')),
});
keeperQuiet = false;

const saved = scn || seedParam !== null || boot || oneWorldSize || lightsBoot ? null : loadTown(storage());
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
} else if (boot) {
  start = boot.start;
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
const canvas = document.getElementById('town') as HTMLCanvasElement;
// ?draw=packed or ?draw=plain: how the town's target is laid out (src/render/packed.ts), for the tests.
const drawParam = params.get('draw');
const view = createTownView(canvas, {
  ink: inkParam === 'full' || inkParam === 'half' ? inkParam : 'auto',
  ...(drawParam === 'packed' || drawParam === 'plain' ? { packed: drawParam === 'packed' } : {}),
});
// The empire on the stage before life is made: its systems find it from their first frame.
if (boot) attachEmpire(view.stage, boot.empire);
// In Empire the clock starts from the empire's calendar and nobody holds it (design 9.4).
let signals: TownSignals = boot ? empireSignals(start.world.seed, { at: boot.empire.state.calendar, winter: boot.empire.region.bounty === 'snow' }) : createSignals(start.world.seed);
if (!boot) applyCalendar(signals, params.get('season') ?? scn?.season, params.get('weather') ?? scn?.weather, params.get('settle') === '1' || (scn !== undefined && (scn.season !== undefined || scn.weather !== undefined)));
// Empire on the one world, a new one: the boat comes in at dusk (design 4, chapter 1).
if (lightsBoot?.fresh) signals.setPhase(partPhases().dusk.mid);
let life: LifeRuntime = createLife(view.stage, signals);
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
autosave.enabled = !scn && !visiting && mode === 'free';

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
// (Declared here, before the game is made: the game reports a change as it starts.)
/** The empire being played (Empire), or null (Free build). Made once the game is. */
let session: SessionDriver | null = null;
/** Empire's sea runtime (src/ui/empire/sea: the flagship, the helm, landfall, islands found), made once the interface is. */
let voyage: SeaUi | null = null;

const game = createGame(tiered(start), {
  // CONTRACTS section 12: setTown before life.sync, so the instances exist.
  show(shape: ShapePlan, landed: Edit | null, more?: readonly Edit[]) {
    const t = performance.now();
    busyFrames = BUSY_FRAMES;
    pace.shown();
    // Mischief's edits are spread over frames. The player's own (a click, a growth piece) draws what it
    // changed and leaves mischief's waiting rebuilds waiting. Undo, redo, abort and a new town draw all now.
    view.setTown(shape, null, { spread: fromMischief || (landed !== null ? 'waiting' : false) });
    life.sync({ shape, dressing: null });
    townShown(shape, landed !== null);
    session?.shown(shape);
    for (const e of landed ? [landed, ...(more ?? [])] : []) {
      if (e.type === 'placeBlock') signals.emit('blockLanded', e.cell);
      if (e.type === 'eraseBlock') signals.emit('blockRemoved', e.cell);
    }
    townWork += performance.now() - t;
  },
  changed() {
    // Empire on the one world: the Empire is shown every edit at once (it reads what was spent from the
    // world, so the next click's `allows` must know of this one), and the light follows it.
    if (lightsRun && litWorld !== game.world) {
      litWorld = game.world;
      lightsRun.update(game.world, game.shape);
    }
    ui?.sync();
    keepVisitedTown();
    autosave.schedule();
    session?.changed();
  },
});

gameNow = game;

// ── Jobs owner (Stage 1, marked) ──
// The jobs (src/empire/jobs: the frame, fishing from the rocks and a pier, felling, the hand buttons, the
// felled trees) live as long as the empire on one world: made once there is an interface to put them in
// (src/app/lights.ts, startLightsJobs), stepped once a frame (the frame loop below).
let jobs: EmpireJobs | null = null;
function syncJobs(): void {
  if (jobs || !lightsBoot || !lightsRun || !ui) return;
  // The real Empire pays; the jobs' own state (felled trees regrowing) is kept beside it in what is saved
  // with the world (the record's state.jobs), so a reload keeps stumps and saplings.
  const state = lightsBoot.state;
  const kept = (state.jobs && typeof state.jobs === 'object' ? state.jobs : (state.jobs = {})) as Record<string, unknown>;
  const run = lightsRun;
  const jobsEmpire: JobsEmpire = { jobPaid: (job, q, at) => run.empire.jobPaid(job, q, at), kept: () => kept };
  jobs = startLightsJobs({ boot: lightsBoot, run, view, parent: ui.el, hud: ui.hud, shape: () => game.shape, empire: () => jobsEmpire, track });
  // (The first Empire build's sea is never made on one world: retired.)
  if (session) voyage = seaFor(session, jobs);
}
// ── end Jobs owner ──

/** The session over an empire whose region the game has just opened. */
function makeSession(b: NonNullable<typeof boot>): SessionDriver {
  return createEmpireSession({
    boot: b,
    view,
    game,
    open: (next, between) => open(next, between ? { between } : {}),
    ...(density !== undefined ? { resolve: { maxTier: density } } : {}),
    desktop: !isPhone(),
    keepTown: (world, name) => {
      openLibrary();
      return keeper.file(world, name);
    },
    reopen: () => location.replace(`${location.pathname}?empire=1`),
    gliding: () => ui?.gliding === true,
    onSaveFail: () => ui?.feedback.toast(t('This browser will not let the empire be saved, so it lasts only until you close the page.')),
    // One tab writes an empire at a time: opened in another tab, this one says so and keeps nothing more.
    tabs: pageTabLine(),
    onTakenOver: () => ui?.feedback.banner(t('This empire is open in another tab. What you do here is not kept.'), [{ label: t('Open it here'), primary: true, run: () => location.reload() }]),
  });
}
session = boot ? makeSession(boot) : null;

// Mischief (design section 13b): what it does reaches the town as ordinary edits, one undo step per act.
// The background piano: the page's, not a town's (it plays on through a new island).
const music = createMusic();

const mischief = mischiefOf(view.stage);
/** What writing one of mischief's edits into the town costs here, ms (smoothed): the town worked out again, redrawn, life told. */
let mischiefCost = 0;
/** Runs one of mischief's edits with its rebuilds spread over frames. */
const spreading = (run: () => void): void => {
  fromMischief = true;
  const t = performance.now();
  try {
    run();
  } finally {
    fromMischief = false;
    mischiefCost = mischiefCost * 0.7 + (performance.now() - t) * 0.3;
    mischief.editGap = mischiefGap(mischiefCost);
  }
};
mischief.connect({
  begin: () => game.begin(),
  apply: (edits) => spreading(() => game.editAll(edits)),
  end: () => game.end(),
  abort: () => void game.abort(),
  edit: (edits) => spreading(() => game.editAll(edits)),
  amend: (edits) => spreading(() => game.amend(edits)),
});

/** The signals of an empire's region: its clock from the calendar, a Snow island's season held at winter. */
function empireSignals(seed: number, start: { at: number; winter: boolean }): TownSignals {
  const s = createSignals(seed, { at: start.at });
  if (start.winter) s.holdSeason('winter');
  return s;
}

/** A different town: life and the signals start over with its seed; the held time of day carries across. */
/**
 * Empire: `clock`, its calendar for a town opened before its session exists (an empire started in the page);
 * `between`, run once the old town's life is gone and before the new town is shown (the sea view's refocus).
 */
function open(next: GameStart, empire: { clock?: { at: number; winter: boolean }; between?: () => void } = {}): void {
  const holding = signals.holding;
  mischief.detach();
  const { seasonHolding, weatherHolding } = signals;
  life.dispose();
  empire.between?.();
  const clock = empire.clock;
  // A new island must not wait out the old one's dressing interval and show its props meanwhile.
  lastDressed = -Infinity;
  pace.reset();
  if (session || clock) {
    // Empire: one calendar for every island, held by nobody.
    signals = empireSignals(next.world.seed, clock ?? session!.clockStart());
  } else {
    signals = createSignals(next.world.seed);
    signals.hold(holding);
    if (seasonHolding !== 'run') signals.holdSeason(seasonHolding);
    if (weatherHolding !== 'auto') signals.holdWeather(weatherHolding);
  }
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

/**
 * Empire gives way to Free build (My towns, a town file, a new island, a visit): the empire saved and
 * taken off the stage; the towns' library opened. The caller opens the town that follows.
 */
function leaveEmpire(): void {
  if (!session) return;
  voyage?.dispose();
  voyage = null;
  session.dispose();
  session = null;
  hadEmpire = true;
  rememberMode('free');
  mode = 'free';
  openLibrary();
}

/** An empire was played in this page (so one is saved). */
let hadEmpire = boot !== null;
/** Whether an empire is kept in this browser: looked for once, without opening (or making) its database. */
let empireSaved = false;
if (empireReachable && !boot) {
  try {
    if (Object.keys(localStorage).some((k) => k.startsWith('lc:empire.'))) empireSaved = true;
  } catch {
    // no storage
  }
  void globalThis.indexedDB?.databases?.().then(
    (dbs) => {
      if (dbs.some((d) => d.name === 'little-city-empire')) empireSaved = true;
    },
    () => {},
  );
}
/** Free build → Empire in the same page: the player's town saved, then the saved empire (or a new one) opened. */
async function enterEmpire(): Promise<void> {
  if (session) return;
  const b = await bootEmpire({ kind: 'saved' }, Date.now());
  if (session) return;
  ui?.growth.stop();
  leaving();
  endForumVisit();
  scn = undefined;
  visiting = false;
  autosave.enabled = false;
  keeper.current = null;
  mode = 'empire';
  rememberMode('empire');
  attachEmpire(view.stage, b.empire);
  open(b.start, { clock: { at: b.empire.state.calendar, winter: b.empire.region.bounty === 'snow' } });
  session = makeSession(b);
  view.setCamera(homeCamera());
  history.replaceState(null, '', `${location.pathname}?empire=1`);
}
/** Empire → Free build in the same page: the empire saved, then the player's own town (or a fresh island). */
function enterFree(): void {
  if (!session) return;
  const mine = loadTown(storage());
  leaveSpecialTown();
  keeper.current = mine ? storage()?.getItem(ID_KEY) || null : null;
  open(mine ? townOf(mine) : freshIsland(newSeed()));
  view.setCamera(homeCamera());
}

function leaveSpecialTown(): void {
  leaveEmpire();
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
  // From Empire, the visit leaves it: Back to my town is the player's Free build town.
  const fromEmpire = session !== null;
  if (fromEmpire) leaveEmpire();
  const mine =
    forumVisit?.mine ??
    (fromEmpire ? freeTown() : (leaving(), { start: { world: game.world, terrain: game.terrain }, current: keeper.current, autosave: autosave.enabled, visiting, camera: view.getCamera() }));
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
/** The player's own Free build town as it was saved (or a fresh island), to go back to from a visit begun in Empire. */
function freeTown(): NonNullable<typeof forumVisit>['mine'] {
  const mine = loadTown(storage());
  return { start: mine ? townOf(mine) : freshIsland(newSeed()), current: mine ? storage()?.getItem(ID_KEY) || null : null, autosave: true, visiting: false, camera: homeCamera() };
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
    leaveEmpire();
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

function resize(): void {
  view.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
const opening = view.getCamera();
/** The whole-island view a new island opens on (Escape with nothing open glides back to it). */
function homeCamera(): CameraPose {
  // One world: the whole-island view over the first landmass (its 48 square, as an island opens).
  const land = oneWorld?.lands[0];
  const fire = lightsBoot?.plan.landing.fire;
  const c = fire
    ? { ...opening, zoom: 1.8, target: [fire.x + 0.5, 1, fire.z + 0.5] as [number, number, number] }
    : land
      ? { ...opening, zoom: 1.6, target: [land.x0 + 24, 1, land.z0 + 24] as [number, number, number] }
      : opening;
  // A phone held upright: pull back so the island's width fits the screen.
  const home = window.innerWidth < window.innerHeight ? { ...c, zoom: Math.max(0.7, c.zoom * Math.min(1, (window.innerWidth / window.innerHeight) * 1.05)) } : c;
  // A town taller than the old 32 storeys: drawn back and lifted until its tops are in the picture too.
  return isTall(game.world) ? fitTops(home, columnTops(game.world.blocks.keys()), canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight) : home;
}
view.setCamera(scenarioCamera ?? homeCamera());

function render(): void {
  view.render(signals);
}

/** The interface's two Empire fields (owned by the interface: InterfaceHost.empire, .session), read as they now are. */
function withEmpire(host: InterfaceHost): InterfaceHost {
  return Object.defineProperties(host, {
    empire: { get: () => session?.empire, enumerable: true },
    session: { get: () => session ?? undefined, enumerable: true },
    // The jobs' frame: a cannon tapped in a raid starts its job even with a power in hand.
    jobs: { get: () => jobs?.frame, enumerable: true },
  });
}

// Empire on one world: the light over the land, the gate on edits, the Empire's rules, the empire kept
// (src/app/lights.ts). Made before the interface, which shows the Empire; its words wait for the interface.
const toldEarly: string[] = [];
if (lightsBoot) lightsRun = runLights(lightsBoot, game.world, game.shape, (line) => (ui ? ui.feedback.toast(line) : void toldEarly.push(line)), () => Date.now());
// The town plays it (src/life/lights): the Empire, and where the wreck lies. (Not through src/empire/stage.ts
// yet: the retired lattice systems read whatever is attached there as the old EmpireStage.)
if (lightsRun && lightsBoot) townPlays(view.stage, lightsRun.empire, { ...lightsBoot.plan.landing, rock: shoreRock(lightsBoot.terrain, lightsBoot.plan.size, lightsBoot.plan.landing.fire) });

ui = createInterface(withEmpire({
  view,
  game,
  ...(lightsRun && lightsBoot ? { lights: { empire: lightsRun.empire, opening: lightsBoot.fresh } } : {}),
  // One world: the camera moves as a map (Empire's controls, src/ui/nav.ts).
  ...(oneWorld || lightsBoot ? { mapControls: true } : {}),
  visiting: () => visiting,
  // Switching between Free build and Empire in the page (design 9.2): only where Empire can be reached.
  ...(empireReachable
    ? {
        mode: {
          get saved() {
            return empireSaved || hadEmpire || session !== null;
          },
          // The page is opened again in Empire (the town saved first): the interface is built for its mode
          // once, and opened in the page it stayed Free build's over the empire (its tray with no counts and
          // no gate, the clock and season buttons, no coins).
          empire: () => {
            ui?.growth.stop();
            leaving();
            rememberMode('empire');
            const url = new URL(location.href);
            url.searchParams.set('empire', '1');
            url.hash = '';
            location.assign(url.toString());
          },
          free: enterFree,
        },
      }
    : {}),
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
      session?.hidden();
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
    // In Empire the calendar is the empire's (design 9.4): these do nothing there, and the interface hides them.
    hold: (mode) => void (session || signals.hold(mode)),
    get phase() {
      return signals.time.phase;
    },
    glide: (mode) => void (session || signals.glideTime(mode)),
    scrub: (phase) => void (session || signals.scrubTime(phase)),
  },
  seasons: {
    get seasonHolding() {
      return signals.seasonHolding;
    },
    holdSeason: (mode) => void (session || signals.holdSeason(mode)),
    get year() {
      return signals.season.year;
    },
    glideSeason: (mode) => void (session || signals.glideSeason(mode)),
    scrubYear: (year) => void (session || signals.scrubYear(year)),
    get weatherHolding() {
      return signals.weatherHolding;
    },
    holdWeather: (mode) => void (session || signals.holdWeather(mode)),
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
      return { code, worth: mode === 'free' && code !== '' && isTown(game.world), from: forumVisit ? null : keeper.from, visiting };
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
}));
for (const line of toldEarly) ui.feedback.toast(line);
// The sea (src/ui/empire/sea): the flagship, the helm, landfall, islands found.
// Made with the jobs (syncJobs): the helm is one of them, and fishing from the deck another.
const seaFor = (s: SessionDriver, j: EmpireJobs): SeaUi =>
  startSea({
    session: s,
    view,
    parent: ui.el,
    shape: () => game.shape,
    fly: ui.fly,
    hud: ui.hud,
    frame: j.frame,
    fishAt: (at, heading) => j.startFishingAt(at, heading, 1.2),
    show: (target, line) => {
      ui.glideTo(target, 1.6);
      ui.empire?.hud.line(line, 'hint');
    },
  });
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

window.addEventListener('pagehide', () => {
  autosave.flush();
  lightsRun?.flush();
  session?.hidden();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden') return;
  leaving();
  lightsRun?.flush();
  session?.hidden();
});

// ── how sharp ────────────────────────────────────────────────────────────
const qualityParam = params.get('quality');
const levelCount = view.quality?.().levels.length ?? 1;
const automated = (navigator as { webdriver?: boolean }).webdriver === true;
if (qualityParam !== null && qualityParam !== 'auto') view.setQuality?.(Number(qualityParam) | 0);
const governed = levelCount > 1 && (qualityParam === 'auto' || (qualityParam === null && !automated));
// Where it starts: a big screen that would be drawn at four times its pixels starts a step down
// (startLevel), a device that says it is a weak one lower (deviceLevel), and a browser that has been
// here before where it ended up last time (the governor tries a step up when frames are fast).
// ('lc:quality' remembered levels that a frame-rate cap or a passing stall had sent a device to: not read any more.)
const QUALITY_KEY = 'lc:quality.2';
const qualities = view.quality?.().levels ?? [];
/** Levels differ by screen: a level is remembered for this many of them at this pixel ratio. */
const qualityScreen = `${levelCount}@${window.devicePixelRatio}`;
function rememberedLevel(): number {
  const [screen, level] = (storage()?.getItem(QUALITY_KEY) ?? '').split(':');
  return screen === qualityScreen ? Number(level) | 0 : 0;
}
const firstLevel = governed
  ? Math.max(
      startLevel(qualities, canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight),
      deviceLevel(qualities, { gpu, memory: (navigator as { deviceMemory?: number }).deviceMemory }),
      rememberedLevel(),
    )
  : 0;
if (firstLevel > 0) view.setQuality?.(firstLevel);
if (qualities[firstLevel]?.rough) slowDevice();
setLifeLow(qualities[firstLevel]?.rough === true);
const governor = governed ? createGovernor(levelCount, firstLevel, (i) => qualities[i]?.rough === true) : null;
let lastPose = '';

// ── the frame loop ───────────────────────────────────────────────────────
let last = performance.now();
/** One world: the plans life last took, and where the view was then. */
let lastReady: { shape: ShapePlan; dressing: DressingPlan } | null = null;
let syncedAt: readonly number[] = [0, 0, 0];
/** [life ms, render ms] of the last frames (tools/oneworld-look.mjs). */
const costs: [number, number][] = [];
function frame(now: number): void {
  syncJobs();
  const real = Math.min(0.1, Math.max(0, (now - last) / 1000));
  frameDrawn(now - last, governor?.level ?? 0);
  if (governor) {
    // A change of sharpness waits for the picture to be moving, where it does not show.
    const c = view.getCamera();
    const pose = `${c.yaw}|${c.pitch}|${c.zoom}|${c.target.join(',')}`;
    const moving = pose !== lastPose || (ui?.fly.active ?? false);
    lastPose = pose;
    // A frame that built some of what mischief left waiting is judged without that work (a few ms, held to a
    // budget): it was left out altogether, and a fire lasts minutes, every frame of it with rebuilds waiting,
    // so a view too sharp to draw all those flames and ruins stayed too sharp until the fire was out.
    const next = governor.frame(now - last - spreadWork, moving, busyFrames > 0, townWork);
    if (next !== null) {
      view.setQuality?.(next);
      if (qualities[next]?.rough) slowDevice();
      setLifeLow(qualities[next]?.rough === true);
      try {
        storage()?.setItem(QUALITY_KEY, `${qualityScreen}:${next}`);
      } catch {
        // Storage full or refused: it finds its level again next time.
      }
    }
  }
  townWork = 0;
  if (busyFrames > 0) busyFrames--;
  const dt = signals.advance((now - last) / 1000);
  last = now;
  // On a slow device the dressing waits for the piece to be drawn first, and takes only a share of the time;
  // and while a town grows it follows a few times a second, not after every piece.
  const dressFrom = performance.now();
  const ready = pace.due(dressFrom) && dressDue(now, lastDressed, (ui?.growth.active ?? false) || mischief.busy, dressCost) ? game.poll() : null;
  if (ready) {
    lastDressed = now;
    busyFrames = BUSY_FRAMES;
    view.setDressing(ready.dressing);
    life.sync(ready);
    lastReady = ready;
    if (oneWorld || lightsBoot) syncedAt = view.getCamera().target;
    session?.dressed(ready);
    lightsRun?.dressed(game.world, ready.shape, ready.dressing);
    view.drawSeen?.();
    ui?.dressed(ready.dressing, ready.shape);
    const t = performance.now();
    pace.done(t, t - dressFrom);
    dressCost = t - dressFrom;
    townWork += t - dressFrom;
    // The ghost's shaders are linked once, while idle, not on the first hover over the town.
    if (!ghostQueued) {
      ghostQueued = true;
      const prepare = (): void => view.prepareGhost?.();
      const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(prepare, { timeout: 4000 });
      else setTimeout(prepare, 1500);
    }
  }
  // Fly mode moves the eye on real time (it carries on when the town's clock is held).
  ui?.fly.frame(real);
  // Flames turn to whichever eye draws: fly mode's while flying (its pitch is above the horizon, the
  // orbit camera's below it).
  const eye = view.getEyeCamera();
  const cam = view.getCamera();
  mischief.camera = eye ? { yaw: eye.yaw, pitch: -eye.pitch } : { yaw: cam.yaw, pitch: cam.pitch };
  // A frame that dressed the town makes no mischief edit (the two heavy jobs do not share a frame).
  mischief.holdEdits = ready !== null;
  // Empire's clock and whoever runs on it (the sea, a job), before life.
  session?.frame(dt, real);
  lightsRun?.frame(real);
  // Jobs owner (Stage 1, marked): a job, the hand buttons and the felled trees, before life.
  jobs?.step(dt, real);
  // One world: life follows the view. The walkers are chosen near the middle of it (src/life/focus.ts);
  // once the view has moved on by more than a town's width, they are chosen again (those far off go
  // home through their doors, those near step out of theirs).
  // Empire: the light follows every change of the town, and the view is handed the mist when it changed.
  if (lightsRun && litWorld !== game.world) {
    litWorld = game.world;
    lightsRun.update(game.world, game.shape);
  }
  if (lightsRun && lightsRun.field.version !== mistVersion) {
    mistVersion = lightsRun.field.version;
    // (Look: the lights let the light spread from the lamp that changed, and mark the map; the capital
    // is where the Great Lighthouse is hinted on it.)
    const f = lightsRun.field;
    view.setMist?.({ size: f.size, bytes: f.bytes, version: f.version, lights: lightsRun.lights, goal: lightsBoot?.plan.capital });
  }
  if (oneWorld || lightsBoot) {
    const [fx, , fz] = view.getCamera().target;
    setLifeFocus(fx, fz);
    if (lastReady && !ready && Math.hypot(fx - syncedAt[0], fz - syncedAt[2]) > 32) {
      syncedAt = [fx, 0, fz];
      life.sync({ shape: game.shape, dressing: lastReady.dressing });
    }
  }
  const lifeAt = performance.now();
  life.update(dt);
  const renderAt = performance.now();
  mischief.flush();
  mischief.holdEdits = false;
  ui?.beforeRender();
  render();
  // The last frames' costs, for the tools (window.__lc.costs): life, and drawing.
  costs.push([renderAt - lifeAt, performance.now() - renderAt]);
  if (costs.length > 240) costs.shift();
  spreadWork = view.spreadMs?.() ?? 0;
  // The loading drawing goes when the dressed town is on screen (on Windows the view may still be waiting for its shaders).
  if (ready) loaderDue = true;
  if (loaderDue && view.started?.() !== false) {
    loaderDue = false;
    dismissLoader();
  }
  ui?.frame();
  // L57, L63: a note when a wedding, a beach day or another scene is on (one at a time, now and then).
  if (ui) (note ??= sceneNote(ui)).update(view.stage);
  // The strip at the top right: how many live here.
  if (ui && statsOn && !lightsBoot) {
    const v = statsWatch.update(performance.now());
    if (v) (statsStrip ??= createStatsStrip(ui.el)).show(v);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// The Lights, until the Light owner's mask exists: ?size=256&mist=1 lays the mist over the one world with a
// stand-in light (clear within 30 columns of the view's first middle), for looking at it.
if (oneWorldSize && params.has('mist')) {
  const [mx, , mz] = view.getCamera().target;
  void import('@/render/mist').then(({ standInMask }) => view.setMist?.(standInMask(oneWorldSize, mx, mz, 30)));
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
  /** Empire's sea (src/ui/empire/sea): `sea.voyage`, `sea.helm()`, `sea.sailTo(region)`. */
  get sea() {
    return voyage;
  },
  music,
  /** How sharp the page is drawn: the level in use and the levels (src/render/quality.ts). */
  quality: () => view.quality?.() ?? null,
  /** Empire (src/empire): the Empire being played and its session; null in Free build. */
  get empire() {
    return session?.empire ?? null;
  },
  /** Empire on the one world (src/app/lights.ts): the Empire's rules being played; null elsewhere. */
  get lights() {
    return lightsRun?.empire ?? null;
  },
  // The running jobs (frame, startFishingAt, debug), for tests and the voyage owner.
  get jobs() {
    return jobs;
  },
  get session() {
    return session;
  },
  /** [life ms, render ms] for each of the last 240 frames. */
  costs: () => costs.slice(),
  /** The people of the town on screen (src/life/people/crowd.ts), for browser tests. */
  people: () => crowdOf(view.stage),
  /** Free build ⇄ Empire in the page (the interface's switch), for browser tests. */
  mode: { empire: enterEmpire, free: enterFree, get now() { return mode; } },
};
