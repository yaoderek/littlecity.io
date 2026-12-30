// Everything the player touches, put together (design section 7).
// Owner: Interface.
//
//   ☰                                   ☀ ↶ ↷
//                 (the town)
//   [Build][Ground][Nature][Tools]
//   [ the open drawer's pieces …        ] ● colour
//
// createInterface() builds the DOM over the canvas, reads the pointer and
// the keyboard, and turns them into edits on the Game. It never decides
// whether an edit is legal: it asks (game.edit → canApply) and shows the
// refusal. The view is used only through TownView.

import { MUSIC_VOLUME_DEFAULT, MUSIC_VOLUME_EVENT, MUSIC_VOLUME_KEY, SOUND_KEY, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_EVENT, SOUND_VOLUME_KEY, readVolume, soundOn, writeVolume } from '@/life/sound/volume';
import { maybeWelcome } from './welcome';
import { CELL_H, columnIndex, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SEA_Y, type CellKey, type Dir4 } from '@/core/grid';
import { readFront } from '@/rules/roles/ground-props';
import { hasFront, onWater, turnsWhole } from '@/core/whole';
import type { Vec3 } from '@/core/mat4';
import type { Edit, Front, Terrain, World } from '@/core/world';
import type { DressingPlan, ShapePlan } from '@/resolve/plan';
import { celebrate } from '@/life/feedback/celebrate';
import type { TimeHold } from '@/life/api';
import { holdYear, type SeasonHold, type WeatherHold } from '@/life/season';
import { partPhases } from '@/life/signals';
import { createSlider, type SliderStop } from './slider';
import { FrameShare } from '@/render/frame-work';
import type { CameraPose, Ghost, TownView } from '@/render/api';
import { builtByHand, playMode, refused, standsNow, tally, track, watchGrowth } from '@/app/analytics';
import { EMPIRE_BETA, LIVE_GAME } from '@/app/beta';
import type { Game } from '@/app/game';
import { brushAt, copyLook, landColumn, levelSteps, lineCells, planErase, planUse, treeSwap, type ActionContext, type Plan, type ToolState } from './actions';
import { el, iconButton, installTheme, isCoarsePointer, isPhone, PHONE_QUERY, setIcon } from './dom';
import { icon } from './icons';
import { createFeedback, wiggle, type Feedback } from './feedback';
import { createFly, type FlyMode, type FlyPhase } from './fly';
import { createGrowth, onlyStartingTrees, type Growth } from './growth';
import { planTown, type GrownTown } from '@/townmaker/index';
import { CHARACTERS, type Character } from '@/townmaker/character';
import { findIslandForTown, kindWeights, MAY_FALL_BACK, planKind } from '@/townmaker/kinds';
import { findIsland } from '@/terrain/kinds';
import { hash } from '@/core/rand';
import { bareGroundColor } from '@/world/world';
import type { Standing } from './lights/take-back';
import type { Stamp, stampWorks } from './lights/works/stamp';
import type { noWorksLine } from './lights/works/works-ui';
import { copyText, download, downloadTown, makePostcard, readTownFile, shareLink } from './files';
import type { GestureSink } from './gestures';
import { createGhostPace, ghostForLand, ghostForRun, ghostSteps, whole, type GhostSteps } from './ghost';
import { createGuide, type Guide } from './guide';
import { areaCorner, clampLength, createScrollSteps, growthOf, maxLengthOf, planRun, type Run } from './length';
import { createMarkers } from './markers';
import { COFFEE_URL, GITHUB_URL, createMenu, type MenuActions } from './menu';
import { createTownsSheet, type TownsHost } from './towns';
import { createForumButton, FORUM_URL, forumGuideSection, type ForumAppHost, type ForumButton } from './forum-button';
import { faceZone, pickCell, type Pick } from './pick';
import { allPieceIds, DRAWER_IDS, drawerItems, isLandTool, isMischiefTool, isToolId, isWorkItem, paintsRuns, trayItem, type DrawerId, type ItemId, type WorkItemId } from './pieces';
import { createMischiefTools, HINTS_KEY as MISCHIEF_HINTS_KEY } from './mischief';
import { createHand } from './hand';
import { BUILT_KEY, createCollector, createUnlockNotes, topOf, type Unlocked } from './unlock';
import { createTutorial } from './tutorial';
import { createDots } from './dots';
import { mischiefOf } from '@/life/mischief/director';
import { raidsOf } from '@/life/raid/raids';
import { attachPointer } from './pointer';
import { createNav, type Nav } from './nav';
import { createStepper } from './stepper';
import { createTray, type Tray, type TrayOptions } from './tray';
import { INPUT } from '@/style/input';
import { FEEDBACK } from '@/style/animation';
import { setKindNames, t, type Lang } from '@/i18n';
import type { createLightsUi, LightsHost, LightsUi } from './lights';

export interface InterfaceHost {
  view: TownView;
  game: Game;
  /** One world (docs/empire/requests/oneworld.md): the camera moves as a map, as in Empire (./nav.ts). */
  mapControls?: boolean;
  /** Empire's survey (`survey=1`, src/fly/flight.ts SURVEY): fly mode starts high and goes far and fast. */
  survey?: boolean;
  /**
   * The town on screen is somebody else's, being looked at (a share link, a Global Village visit): the
   * tutorial hand and the first visit's note keep out of it. Absent: never.
   */
  visiting?(): boolean;
  /**
   * The time-of-day control (the signals driver). Added by Seasons: `phase`, `glide` and `scrub` (the
   * slider eases the clock instead of jumping it); without them the slider holds parts at once.
   */
  time: { readonly holding: TimeHold; hold(mode: TimeHold): void; readonly phase?: number; glide?(mode: TimeHold): void; scrub?(phase: number): void };
  /** Added by Seasons: the season and weather controls (the signals driver). Without them, no buttons. */
  seasons?: {
    readonly seasonHolding: SeasonHold;
    holdSeason(mode: SeasonHold): void;
    /** Where the year is, 0 to 1 from the start of spring; eased moves (the slider's). */
    readonly year?: number;
    glideSeason?(mode: SeasonHold): void;
    scrubYear?(year: number): void;
    readonly weatherHolding: WeatherHold;
    holdWeather(mode: WeatherHold): void;
  };
  /** Draws a frame right now (the postcard copies the canvas straight after). */
  renderNow(): void;
  /** Added by Fly: the whole-island view a new island opens on (Escape with nothing open glides back to it). */
  homeCamera?(): CameraPose;
  /** A fresh island, already confirmed by the player: this seed on the newest generator, or (none) a random one. */
  newIsland(seed?: number): void;
  /** Replaces the town with one read from a file. */
  openTown(world: World): void;
  /** Added by My towns: every town the player has made (src/app/towns.ts). Without it, no menu entry. */
  towns?: Omit<TownsHost, 'newIsland'>;
  /** The town's numbers on screen (src/ui/stats): whether they show, and the player's choice. Without it, no menu entry. */
  stats?: { readonly on: boolean; set(on: boolean): void };
  /** A town is about to be grown on the island on screen: its kind ("A harbour town"), and whether it replaces one still growing. */
  growing?(name: string, regrow: boolean): void;
  /** The growth is finished (or stopped): the town on screen is the grown one. */
  grown?(): void;
  /** Where the interface's elements go. Default: document.body. */
  parent?: HTMLElement;
  /** The language the game speaks (src/i18n): the one in use, and the player's choice of another. Without it, no menu entry. */
  language?: { current(): Lang; choose(lang: Lang): void };
  /** (Platform 36) Empire: the graphics level (./menu.ts). Without it, no menu entry. */
  graphics?: MenuActions['graphics'];
  /** Added by Global Village (./forum-button.ts): what the game does for the forum. Without it, or with no VITE_FORUM_URL, no forum. */
  forum?: ForumAppHost;
  /**
   * Empire, "The lights went out" (./lights; docs/lights/CONTRACTS.md Stage 1): the Empire being played on
   * the one world. Absent in Free build, and then the interface is exactly Free build's.
   */
  lights?: LightsHost;
  /**
   * (Platform 18) The Empire's interface makers, handed in with `lights` by the shell, which fetches the Empire's
   * code only on an Empire address (src/app/lights-main.ts): Free build never loads ./lights.
   */
  lightsKit?: { createLightsUi: typeof createLightsUi; LIGHTS_REFUSED: string; refusedByMist(reason?: string | null): boolean; refusedByRule(): boolean; stampWorks: typeof stampWorks; noWorksLine: typeof noWorksLine };
}

export interface Interface {
  readonly el: HTMLElement;
  readonly tray: Tray;
  readonly feedback: Feedback;
  /** Grow a town (design section 15a): the playing growth, if any. */
  readonly growth: Growth;
  /** The guide to special buildings (design section 7, "The guide"). */
  readonly guide: Guide;
  /** Fly mode (design section 7, "Fly mode"). main.ts calls fly.frame before each frame is drawn. */
  readonly fly: FlyMode;
  /**
   * The interface over the town (CONTRACTS 3.5): `hide(true)` puts away everything but the canvas (the
   * tray, the coin card, the corner buttons, the key hints, the tip jar; passing toasts stay) and the town
   * takes no clicks or keys of the interface's; `hide(false)` puts it all back. For the job frame and the
   * helm. An element of theirs placed in the interface's root stays shown with `data-ui-keep`.
   */
  readonly hud: { hide(on: boolean): void; readonly hidden: boolean };
  /** Global Village's button (./forum-button.ts); null where there is no forum (no address in the build, a scenario). */
  readonly forum: ForumButton | null;
  /** Empire's interface on the one world (./lights): null in Free build. */
  readonly lights: LightsUi | null;
  /** The dressing for the newest world arrived (the guide's ticks for lamps, laundry and parks), and the town it is for. */
  dressed(dressing: DressingPlan, shape?: ShapePlan): void;
  /** L57: glides the camera to look at a place (as Escape glides back to the whole island). */
  glideTo(target: readonly [number, number, number], zoom?: number): void;
  /** The camera is gliding somewhere (Escape's way back to the whole island, glideTo): Empire's focus waits for it to land. */
  readonly gliding: boolean;
  /** Call once per frame, just before the town is drawn (after dressed(), so the ghost can yield to a dressing). */
  beforeRender(): void;
  /** Call once per frame, after the town has been drawn. */
  frame(): void;
  /** The world or the history changed: refresh the buttons and the ghost. */
  sync(): void;
  /** What the interface is showing, for browser tests and the console. */
  debug(): {
    item: ItemId;
    drawer: DrawerId;
    swatch: number | 'auto';
    /** The house style in the hand: 0 = Random. */
    style: number;
    /** The house-style flyout is open. */
    styles: boolean;
    time: TimeHold;
    /** Added by Seasons. */
    season: SeasonHold | null;
    weather: WeatherHold | null;
    ghost: GhostSummary | null;
    markers: CellKey[];
    sound: boolean;
    /** The held piece's length, or null when the selected item has none. */
    length: number | null;
    /** How many cells of the held run the ghost shows (null when there is no run on show). */
    run: number | null;
    /** The guide is open. */
    guide: boolean;
    /** Added by Fly: where fly mode is, and whether Escape's glide to the whole island is under way. */
    fly: FlyPhase;
    recentring: boolean;
    /** The almanac's buildings built by hand, ever (src/ui/unlock.ts), and the unlock words on screen. */
    built: string[];
    unlocks: string[];
    /** The tutorial hand (src/ui/tutorial.ts). */
    tutorial: { step: string; showing: boolean; say: string };
    /** The red dots on things to try (src/ui/dots.ts). */
    dots: { ready: boolean; showing: string[]; menu: boolean };
    /** Empire's interface on the one world (./lights), null in Free build. */
    lights: ReturnType<LightsUi['debug']> | null;
    /** Empire's way round the sea (./nav.ts): a glide under way, a let-go pan gliding on, the keys held, the island named on screen, the compass's angle. Null in Free build. */
    nav?: ReturnType<Nav['debug']> | null;
  };
  dispose(): void;
}

export interface GhostSummary {
  show: number[];
  shimmer: CellKey[];
  refuse: CellKey | null;
}

// The time, season and weather sliders (design section 7; src/ui/slider.ts). Each button shows what
// is held and opens its slider; a "running" or "auto" stop lets the clock, the year or the sky go on.
const timeStops = (): readonly SliderStop[] => [
  { id: 'run', label: t('Running'), icon: 'time-run' },
  { id: 'dawn', label: t('Dawn'), icon: 'time-dawn' },
  { id: 'day', label: t('Day'), icon: 'time-day' },
  { id: 'dusk', label: t('Dusk'), icon: 'time-dusk' },
  { id: 'night', label: t('Night'), icon: 'time-night' },
];
const seasonStops = (): readonly SliderStop[] => [
  { id: 'run', label: t('Running'), icon: 'season-run' },
  { id: 'spring', label: t('Spring'), icon: 'season-spring' },
  { id: 'summer', label: t('Summer'), icon: 'season-summer' },
  { id: 'autumn', label: t('Autumn'), icon: 'season-autumn' },
  { id: 'winter', label: t('Winter'), icon: 'season-winter' },
  { id: 'festival', label: t('Festival'), icon: 'season-festival' },
];
const weatherStops = (): readonly SliderStop[] => [
  { id: 'auto', label: t('Auto'), icon: 'weather-auto' },
  { id: 'clear', label: t('Clear'), icon: 'weather-clear' },
  { id: 'cloudy', label: t('Cloudy'), icon: 'weather-cloudy' },
  { id: 'wind', label: t('Wind'), icon: 'weather-wind' },
  { id: 'fog', label: t('Mist'), icon: 'weather-fog' },
  { id: 'rain', label: t('Rain'), icon: 'weather-rain' },
  { id: 'storm', label: t('Storm'), icon: 'weather-storm' },
  { id: 'snow', label: t('Snow'), icon: 'weather-snow' },
];
/** What the time, season and weather buttons say while one stop is held. */
const heldTips = (): Record<string, string> => ({
  dawn: t('Time of day: holding dawn'),
  day: t('Time of day: holding day'),
  dusk: t('Time of day: holding dusk'),
  night: t('Time of day: holding night'),
  spring: t('Season: holding spring'),
  summer: t('Season: holding summer'),
  autumn: t('Season: holding autumn'),
  winter: t('Season: holding winter'),
  festival: t('Season: holding festival'),
  clear: t('Weather: holding clear'),
  cloudy: t('Weather: holding cloudy'),
  wind: t('Weather: holding wind'),
  fog: t('Weather: holding mist'),
  rain: t('Weather: holding rain'),
  storm: t('Weather: holding storm'),
  snow: t('Weather: holding snow'),
});
/** A grown town's kind, as the town's first name and as the note saying it grows. */
const grownNames = (): Record<Character, readonly [name: string, growing: string]> => ({
  harbour: [t('A harbour town'), t('A harbour town is growing.')],
  marble: [t('A marble city'), t('A marble city is growing.')],
  castle: [t('A castle town'), t('A castle town is growing.')],
  market: [t('A market town'), t('A market town is growing.')],
  river: [t('A river town'), t('A river town is growing.')],
  farming: [t('A farming village'), t('A farming village is growing.')],
  hill: [t('A hill town'), t('A hill town is growing.')],
  gardens: [t('A garden town'), t('A garden town is growing.')],
});
/** Where along a slider's held stops a value falls: `marks` rise round a loop (the day, the year). */
function along(value: number, marks: readonly number[]): number {
  const n = marks.length;
  let best = 0, bestD = Infinity;
  for (let i = 0; i < n - 1; i++) {
    const span = (((marks[i + 1]! - marks[i]!) % 1) + 1) % 1;
    const into = (((value - marks[i]!) % 1) + 1) % 1;
    if (into <= span) return i + into / Math.max(1e-6, span);
  }
  // Outside the stretch the stops cover (between the last stop and the first): the nearer end.
  for (const [i, m] of [[0, marks[0]!], [n - 1, marks[n - 1]!]] as const) {
    const d = Math.min((((value - m) % 1) + 1) % 1, (((m - value) % 1) + 1) % 1);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}
/** The value at a position along the stops, going forward round the loop between two marks. */
function valueAt(pos: number, marks: readonly number[]): number {
  const i = Math.min(marks.length - 2, Math.max(0, Math.floor(pos)));
  const span = (((marks[i + 1]! - marks[i]!) % 1) + 1) % 1;
  return (marks[i]! + span * Math.min(1, Math.max(0, pos - i))) % 1;
}
/**
 * Runs a search a slice at a time (the first slice at once, the rest in later tasks, so the page keeps
 * drawing and the menu can show it is working); null if the signal calls it off first.
 */
function inSlices<T>(search: Generator<void, T>, signal: AbortSignal, sliceMs = 12): Promise<T | null> {
  return new Promise((resolve) => {
    const work = (): void => {
      if (signal.aborted) return resolve(null);
      const t0 = performance.now();
      for (;;) {
        const r = search.next();
        if (r.done) return resolve(r.value);
        if (performance.now() - t0 > sliceMs) break;
      }
      setTimeout(work, 0);
    };
    work();
  });
}
/** How big the unlock moment's stars look on screen at the least, CSS pixels. */
const STAR_PX = 24;
const REBUILD_KEY = 'little-city.rebuild';
const RAIDERS_KEY = 'little-city.raiders';
const LAND_HINT_KEY = 'little-city.land-hint';
const LENGTH_HINT_KEY = 'little-city.length-hint';
/** How many times the length note is shown before it is taken as read (it also stops once a length has been changed). */
const LENGTH_HINT_TIMES = 3;
/** How long the length note stays up, ms. */
const LENGTH_HINT_MS = 9000;
/** The note over the stepper the first times a piece with a length is picked: what scrolling (or, on touch, − and +) does. */
export function lengthHint(growth: 'up' | 'ground' | 'area' | 'brush', touch: boolean, empire = false): string {
  // Empire: the wheel only ever zooms (./nav.ts); the size is Shift + scroll, [ and ], or − and +.
  if (empire && !touch) {
    if (growth === 'up') return t('Shift + scroll, or [ and ], to make it taller or shorter');
    if (growth === 'area') return t('Shift + scroll, or [ and ], to place a bigger or smaller square of them');
    if (growth === 'brush') return t('Shift + scroll, or [ and ], to make the brush wider or narrower');
    return t('Shift + scroll, or [ and ], to make it longer or shorter');
  }
  if (growth === 'up') return touch ? t('Tap − and + to make it taller or shorter') : t('Scroll to make it taller or shorter');
  if (growth === 'area') return touch ? t('Tap − and + to place a bigger or smaller square of them') : t('Scroll to place a bigger or smaller square of them');
  if (growth === 'brush') return touch ? t('Tap − and + to make the brush wider or narrower') : t('Scroll to make the brush wider or narrower');
  return touch ? t('Tap − and + to make it longer or shorter') : t('Scroll to make it longer or shorter');
}
/** Told once, the first time Raise, Dig or Level is picked. */
export const landHint = (empire = false): string => (empire ? t('Drag the land to shape it. Drag the sea to move the view.') : t('Drag the land to shape it. Drag the sea to turn the view.'));

/** A Storage that lives in memory only, starting with one key (Empire's almanac record: nothing written to the browser). */
function memoryStorage(k: string, v: string): Storage {
  const m = new Map<string, string>([[k, v]]);
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (key) => m.get(key) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (key) => void m.delete(key),
    setItem: (key, value) => void m.set(key, String(value)),
  };
}

function readSound(): boolean {
  // On until the player turns it off (src/life/sound/volume.ts): it governs the music as well.
  return soundOn();
}

export function createInterface(host: InterfaceHost): Interface {
  const { view, game } = host;
  const canvas = view.canvas;
  installTheme();
  // The core names a piece by its kind ('windmill'); the player knows it by its name on the tray ('Mill').
  setKindNames((kind) => ((allPieceIds(true) as string[]).includes(kind) || isWorkItem(kind as ItemId) ? trayItem(kind as ItemId).label : kind));

  // ── the pieces of the interface ────────────────────────────────────────
  const root = el('div', { class: 'lc-ui', attrs: { 'data-ui': 'root' } });
  const feedback = createFeedback(root);
  const address = new URLSearchParams(location.search);
  // Empire on the one world (./lights): only with an Empire to play.
  const kit = host.lightsKit;
  const lightsUi: LightsUi | null = host.lights && kit
    ? kit.createLightsUi({
        host: host.lights,
        game,
        view,
        say: (line, x, y) => {
          const r = canvas.getBoundingClientRect();
          feedback.refuse(line, x + r.left, y + r.top);
        },
        // (Stage 3: the building under the pointer, for Mend's price at the cursor.)
        cellAt: (x, y) => {
          const p = look(x, y)?.pick;
          return p && p.hit === 'block' ? p.cell : null;
        },
      })
    : null;
  /** Empire's way round the sea (./nav.ts), made once the pointer is attached; null in Free build. */
  let nav: Nav | null = null;
  /** The game the player's hand edits: in Empire, through the gate (design 9.3). */
  const handGame: Game = lightsUi?.handGame ?? game;
  if (lightsUi) playMode('empire');
  /** Empire's say over the tray. */
  const trayOpts: TrayOptions = lightsUi ? lightsUi.tray : {};
  const tray = createTray({}, trayOpts);
  const markers = createMarkers(view);
  const count = el('div', { class: 'lc-count', attrs: { 'data-ui': 'run-count', 'aria-hidden': 'true', hidden: '' } });
  let sound = readSound();
  // Mischief (design section 13b): its tools, and undo calling off what is going on.
  let lastUse = { x: 0, y: 0, shift: false };
  const mischief = createMischiefTools({
    view,
    game,
    feedback,
    director: mischiefOf(view.stage),
    root,
    refuse: (reason) => refuse(reason, lastUse.x, lastUse.y),
    empire: () => lightsUi !== null,
  });
  const offMischief = mischiefOf(view.stage).on(() => api.sync());
  // The Hand (./hand.ts): picks up what is under a press, carries it, throws it.
  const hand = createHand(view, (x, y) => {
    // A building under the press (any block that is part of a building, not the ground or a tree).
    const pick = pickCell(view.screenToRay(x, y), game.world, game.terrain);
    if (!pick || pick.hit !== 'block') return null;
    const kind = game.shape.kinds.get(pick.cell);
    if (!kind || !['house', 'tower', 'lighthouse', 'windmill', 'marble', 'stall'].includes(kind)) return null;
    return game.shape.structureAt.get(pick.cell) ?? null;
  });
  const coarse = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  /** A press the Hand took: the run that follows is the Hand's, whatever happens to what it holds. */
  let handRun = false;
  const handHeld = (): boolean => !tray.state.idle && tray.state.item === 'hand' && !growth.active;
  /** Empire: the Blocks an undo, a redo or an erase gives back show at once. */
  const givingBack = <T>(act: () => T): T => (lightsUi ? lightsUi.givingBack(act) : act());
  const undoNow = (): void => {
    tally('undo');
    // In Empire what is done is done: undo reaches the player's own building only (design 6.6), while something burns as well.
    if (!(lightsUi && mischief.active) && mischief.undo()) return;
    if (givingBack(() => handGame.undo())) tutorial.undone();
    else refusedTravel();
  };
  /** Empire on the one world: an undo or redo the Blocks no longer pay for was refused; say so by the tray. */
  const refusedTravel = (): void => {
    if (!lightsUi) return;
    const r = canvas.getBoundingClientRect();
    lightsUi.showRefusal(r.width / 2, r.height - 140);
  };
  const redoNow = (): void => {
    if (!givingBack(() => handGame.redo())) refusedTravel();
  };

  // ── grow a town (design section 15a) ───────────────────────────────────
  let growingNote: (() => void) | null = null;
  const growth = createGrowth(game, {
    onHurry() {
      if (!growingNote) return; // the welcome card says so itself
      growingNote();
      growingNote = feedback.banner(t('Finishing the town…'), []);
    },
    onDone() {
      growingNote?.();
      growingNote = null;
      welcome?.grown();
      host.grown?.();
      api.sync();
    },
  });
  watchGrowth(() => growth.active);
  /** The characters grown so far, oldest first: none repeats until all that suit an island have had a turn. */
  let shown: Character[] = [];
  /** Grows a town: the one planned already (a kind the player chose), or the dice's, avoiding those shown. */
  const grow = (avoid: readonly Character[] = [], chosen?: GrownTown, quiet = false): void => {
    mischief.undo();
    // A new town: nothing of the old one's mischief (a scorch, a cloud, a fire, a mend under way) stays.
    mischiefOf(view.stage).reset();
    const regrow = growth.active;
    growth.stop();
    setGhost(null, '');
    const plan = chosen ?? planTown(game.terrain, game.world.seed, { avoid });
    shown = shown.includes(plan.character) ? [plan.character] : [...shown, plan.character];
    const [name, growingLine] = grownNames()[plan.character];
    // My towns: a town grown over one built by hand is a new town; the one it covers stays kept.
    host.growing?.(name, regrow);
    growth.start(plan.edits);
    if (growth.active && !quiet) growingNote = feedback.banner(growingLine, [{ label: t('Finish now'), primary: true, run: () => growth.skip() }]);
  };

  /**
   * Which kinds of town this island can grow (src/townmaker/kinds.ts), worked out once per island:
   * the weights at once, the planner's word on the kinds that may fall back one plan per task so the
   * page keeps drawing. The plans made on the way are kept, so choosing one of those grows at once.
   */
  interface KindsHere {
    terrain: Terrain;
    seed: number;
    weights: Record<Character, number>;
    can: Record<Character, boolean | null>;
    plans: Partial<Record<Character, GrownTown>>;
  }
  let here: KindsHere | null = null;
  let kindsReady: ((kind: Character, ok: boolean) => void) | null = null;
  const kindsHere = (): KindsHere => {
    const terrain = game.terrain;
    const seed = game.world.seed;
    if (here && here.terrain === terrain && here.seed === seed) return here;
    const weights = kindWeights(terrain);
    const can = {} as Record<Character, boolean | null>;
    for (const kind of CHARACTERS) can[kind] = !(weights[kind] > 0) ? false : MAY_FALL_BACK.includes(kind) ? null : true;
    const k: KindsHere = { terrain, seed, weights, can, plans: {} };
    here = k;
    const ask = (left: Character[]): void => {
      const kind = left[0];
      if (!kind || here !== k) return;
      if (k.can[kind] === null) {
        const plan = planKind(terrain, seed, kind, weights);
        k.can[kind] = plan !== null;
        if (plan) k.plans[kind] = plan;
        kindsReady?.(kind, plan !== null);
      }
      setTimeout(() => ask(left.slice(1)), 0);
    };
    setTimeout(() => ask([...MAY_FALL_BACK]), 0);
    return k;
  };
  /** Where a search for a seed starts: the clock and Math.random, as a new island's seed. */
  const searchStart = (): number => hash(Date.now() | 0, 'kind', Math.floor(Math.random() * 0x7fffffff)) | 0;
  /**
   * Leaving this town for a new island (any, or this seed found for a kind): every way there goes
   * through here and host.newIsland, so the town left is kept in My towns exactly as New island keeps it.
   */
  const leaveForNewIsland = (seed?: number): void => {
    mischief.undo();
    growth.stop();
    host.newIsland(seed);
  };
  // (The Empire beta's page has no towns of the player's: they are the live game's.)
  const townsHost = EMPIRE_BETA ? undefined : host.towns;
  const towns = townsHost
    ? createTownsSheet(
        {
          ...townsHost,
          open(id) {
            mischief.undo();
            growth.stop();
            return townsHost.open(id);
          },
          newIsland: () => leaveForNewIsland(),
          // Global Village: the town opened (unless it is the one on screen), then Post my town for it once it is drawn.
          ...(host.forum && FORUM_URL
            ? {
                post(id: string, here: boolean) {
                  if (!here) {
                    mischief.undo();
                    growth.stop();
                    const reason = townsHost.open(id);
                    if (reason) return feedback.toast(reason);
                  }
                  towns?.close();
                  if (here) forum?.publish();
                  else whenDressed(() => forum?.publish());
                },
              }
            : {}),
        },
        (text) => feedback.toast(text),
      )
    : null;

  // ── Empire on offer, and leaving it (design 9.2) ───────────────────────
  // For now only with ?empire=1 in the address (or while one is being played).
  const empireOffered = lightsUi !== null || address.get('empire') === '1';
  /** Empire is opened by its address (the page opened again with ?empire=1; the town is saved as the page goes). */
  const startEmpire = (from: 'menu' | 'start-card'): void => {
    track('empire_started', { from, back: false });
    const url = new URL(location.href);
    url.searchParams.set('empire', '1');
    url.hash = '';
    location.assign(url.toString());
  };
  const leaveEmpire = (): void => {
    track('empire_left', { rank: 0 });
    // Empire is left by opening the plain page (it is saved as the page goes).
    location.assign(EMPIRE_BETA ? LIVE_GAME : location.pathname);
  };
  const backLabel = (): string => t('Start an empire');
  /** (The Empire beta) Its feedback form, and the one time it is offered: after half an hour of play, at a quiet moment in town. */
  const tellUs = (from: 'menu' | 'asked'): void => void import('./beta/form').then((m) => m.openFeedback(root, from, (text) => feedback.toast(text)));
  const ASKED_KEY = 'lc:empire-beta.asked', ASK_AFTER = 30;
  let asked = !EMPIRE_BETA || !lightsUi, askIn = 0;
  const askFrame = (): void => {
    if (asked || ++askIn % 120) return;
    if (hudHidden || fly.active || menu.isOpen || document.documentElement.classList.contains('lc-filming') || document.querySelector('.lc-film, .lc-banner, .lc-beta-form, .lc-lights-card:not([hidden])')) return;
    if (Number(standsNow().minutes ?? 0) < ASK_AFTER) return;
    asked = true;
    try {
      if (localStorage.getItem(ASKED_KEY)) return;
      localStorage.setItem(ASKED_KEY, '1');
    } catch {
      // No storage: asked once a visit.
    }
    feedback.banner(t('How is the Empire beta?'), [
      { label: t('Send feedback'), primary: true, run: () => tellUs('asked') },
      { label: t('Not now'), run() {} },
    ]);
  };
  /** The menu's Empire rows, as things now are (design 9.2, 11). */
  const empireMenu = (): NonNullable<MenuActions['empire']> => ({
    playing: lightsUi !== null,
    switchLabel: () => (EMPIRE_BETA ? t('Back to Little City') : lightsUi ? t('Free build') : backLabel()),
    switchMode: () => (lightsUi ? leaveEmpire() : startEmpire('menu')),
    ...(EMPIRE_BETA ? { feedback: () => tellUs('menu') } : {}),
    // The guide's two switches (./lights/guide, marked).
    // (Home 42) What had a button of its own on the screen, and is seldom asked for.
    // (Fighting 48) To fly is to take a plane off her runway: no row without one.
    ...(lightsUi?.runway?.stands ? { fly: () => void lightsUi.runway?.fly() } : {}),
    ...(lightsUi ? { north: () => nav?.north() } : {}),
    ...(lightsUi?.films() ? { films: lightsUi.films()! } : {}),
    ...(lightsUi?.guide ? { tips: { again: () => lightsUi.guide?.again(), off: lightsUi.guide.off, setOff: (off: boolean) => lightsUi.guide?.setOff(off) } } : {}),
  });

  const menu = createMenu({
    // Asked each time the menu opens: Empire's rows as things are then.
    get empire() {
      return empireOffered ? empireMenu() : undefined;
    },
    growTown(kind) {
      track('town_grown', { new_island: false, kind: kind ?? 'any' });
      // On the island there is: the dice choose a different kind each time, so asking again is worth it.
      if (!kind) return grow(shown);
      const k = kindsHere();
      const plan = k.plans[kind] ?? planKind(k.terrain, k.seed, kind, k.weights);
      if (plan) grow(shown, plan);
    },
    growNewIsland(kind, signal) {
      track('town_grown', { new_island: true, kind: kind ?? 'any' });
      if (!kind) {
        leaveForNewIsland();
        grow(shown);
        return;
      }
      return inSlices(findIslandForTown(kind, searchStart()), signal).then((found) => {
        if (!found) return;
        leaveForNewIsland(found.seed);
        grow(shown, found.plan);
      });
    },
    townKindsHere(ready) {
      kindsReady = ready;
      return { ...kindsHere().can };
    },
    // A town to leave: anything built, or ground reshaped (what My towns counts as a town worth keeping).
    hasTown: () => (game.world.terrainEdits?.size ?? 0) > 0 || !onlyStartingTrees(game.world, game.terrain),
    newIsland(kind, signal) {
      track('new_island', { kind: kind ?? 'any' });
      if (!kind) return leaveForNewIsland();
      return inSlices(findIsland(kind, searchStart()), signal).then((found) => {
        if (found) leaveForNewIsland(found.seed);
      });
    },
    ...(host.language ? { language: host.language } : {}),
    ...(host.graphics ? { graphics: host.graphics } : {}),
    ...(towns ? { myTowns: () => void towns.open() } : {}),
    shareLink: () => void share(),
    postcard: () => void postcard(),
    downloadTown: () => {
      track('town_downloaded');
      downloadTown(game.world);
    },
    openTownFile: (file) => void openFile(file),
    sound: () => sound,
    setSound(on) {
      sound = on;
      try {
        localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
      } catch {
        // No storage: the choice lasts until the page closes.
      }
      // Sound itself arrives in a later stage; it listens for this.
      window.dispatchEvent(new CustomEvent('lc:sound', { detail: on }));
    },
    musicVolume: () => readVolume(MUSIC_VOLUME_KEY, MUSIC_VOLUME_DEFAULT),
    setMusicVolume: (v) => void writeVolume(MUSIC_VOLUME_KEY, MUSIC_VOLUME_EVENT, v),
    soundVolume: () => readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT),
    setSoundVolume: (v) => void writeVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_EVENT, v),
    // In Empire raids are the rules' to schedule (design 6.6), never the switch's: no Raiders switch there
    // (it set Free build's `auto` only, and did nothing; Fighting 03b).
    ...(lightsUi
      ? {}
      : {
          raiders: () => raidsOf(view.stage).auto,
          setRaiders(on: boolean) {
            raidsOf(view.stage).auto = on;
            try {
              localStorage.setItem(RAIDERS_KEY, on ? 'on' : 'off');
            } catch {
              // No storage: the choice lasts until the page closes.
            }
          },
        }),
    guide: () => guide.toggle(),
    showGuide: isPhone,
    // The red dots (./dots.ts): Grow a town until first chosen, and the Almanac's row on a phone.
    dot: (row) => (row === 'grow' ? dots.showing('grow') : row === 'guide' ? dots.showing('almanac') : false),
    tried: (row) => void (row === 'grow' && dots.used('grow')),
    ...(host.stats ? { stats: () => host.stats!.on, setStats: (on: boolean) => host.stats!.set(on) } : {}),
    // In Empire nothing rebuilds by itself and Mend is paid for (src/life/lights/raid): no Rebuild switch.
    ...(lightsUi
      ? {}
      : {
          rebuild: () => mischiefOf(view.stage).rebuild,
          setRebuild(on: boolean) {
            mischiefOf(view.stage).rebuild = on;
            try {
              localStorage.setItem(REBUILD_KEY, on ? 'on' : 'off');
            } catch {
              // No storage: the choice lasts until the page closes.
            }
          },
        }),
  });
  try {
    // Raiders come on their own only once the player has switched them on in the menu (off by default since
    // 2026-11-27: a raid in the middle of building got in the way). Never in a town's first minutes: src/style/raid.ts.
    // In Empire raids are the empire's to schedule (design 6.6): never the switch's.
    raidsOf(view.stage).auto = !lightsUi && localStorage.getItem(RAIDERS_KEY) === 'on';
  } catch {
    // No storage: off.
    raidsOf(view.stage).auto = false;
  }
  try {
    mischiefOf(view.stage).rebuild = localStorage.getItem(REBUILD_KEY) !== 'off';
  } catch {
    // Default: on.
  }

  const guide = createGuide({
    shape: () => game.shape,
    built: () => collector.built,
  });

  // ── the collection and the unlock moment (./unlock.ts) ─────────────────
  const page = address;
  const scenarioPage = page.has('scenario');
  const store = ((): Storage | null => {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  })();
  /** Where the player's last edit was, in the town: the words for a building the dressing holds float there. */
  let handAt: Vec3 | null = null;
  const unlockNotes = createUnlockNotes(view, (id) => {
    closeAll();
    guide.openAt(id);
  });
  const unlocked = (made: readonly Unlocked[]): void => {
    for (const m of made) {
      const top = m.structure === null ? null : topOf(game.shape, m.structure);
      const at = top?.at ?? handAt;
      if (!at) continue;
      // The stars are drawn about STAR_PX across whatever the zoom (never smaller than their own size).
      const [ax, ay] = view.worldToScreen(at);
      const [bx, by] = view.worldToScreen([at[0] + 1, at[1], at[2]]);
      const [cx, cy] = view.worldToScreen([at[0], at[1], at[2] + 1]);
      const perUnit = Math.max(1, (Math.hypot(bx - ax, by - ay) + Math.hypot(cx - ax, cy - ay)) / 2);
      const scale = STAR_PX / (perUnit * FEEDBACK.unlockStarSize);
      celebrate(view.stage, { ...(top && m.structure !== null ? { structure: m.structure } : {}), at, size: top?.size ?? 1, scale });
      unlockNotes.show(m.entry, at);
      track('building_unlocked', { entry: m.entry.id, role: 'role' in m.entry.proof ? m.entry.proof.role : m.entry.id, group: m.entry.group, built: collector.built.size });
    }
    guide.collectionChanged();
    // Something new in the Almanac: its red dot is back until it is next opened.
    if (made.length > 0 && !guide.isOpen) dots.unlocked();
  };
  // Empire on the one world: its discoveries are the Empire's own (the town shows them); Free build's record is not written.
  const collector = createCollector({ storage: lightsUi ? memoryStorage(BUILT_KEY, JSON.stringify({ v: 1, built: [] })) : store, shape: game.shape, enabled: !scenarioPage && !lightsUi, unlocked });
  // ?almanac=reset: every building can be unlocked again (to see the moment afresh).
  if (page.get('almanac') === 'reset') collector.reset();
  const fly = createFly({
    view,
    shape: () => game.shape,
    ...(host.survey ? { survey: true } : {}),
    changed(flying) {
      // Look only: the tray, its pop-ups, the ghost and the markers go; clicks reach a layer over the town.
      root.classList.toggle('lc-flying', flying);
      if (!flying) return;
      recentre = null;
      closeAll();
      hoverAt = null;
      shownRun = null;
      setGhost(null, '');
      showCount();
    },
  });

  const timeButton = iconButton('time-run', t('Time of day'), { class: 'lc-round', attrs: { 'data-ui': 'time', 'aria-haspopup': 'true', 'aria-expanded': 'false' } });
  const seasonButton = iconButton('season-run', t('Season'), { class: 'lc-round', attrs: { 'data-ui': 'season', 'aria-haspopup': 'true', 'aria-expanded': 'false' } });
  const weatherButton = iconButton('weather-auto', t('Weather'), { class: 'lc-round', attrs: { 'data-ui': 'weather', 'aria-haspopup': 'true', 'aria-expanded': 'false' } });
  // ── the sliders ─────────────────────────────────────────────────────────
  const TIME_STOPS = timeStops(), SEASON_STOPS = seasonStops(), WEATHER_STOPS = weatherStops();
  const dayMarks = (): number[] => {
    const ph = partPhases();
    return [ph.dawn.mid, ph.day.mid, ph.dusk.mid, ph.night.mid];
  };
  const timeSlider = createSlider({
    name: 'time',
    label: t('Time of day'),
    stops: TIME_STOPS,
    position: () => (host.time.holding === 'run' ? 0 : 1 + (host.time.phase === undefined ? Math.max(0, TIME_STOPS.findIndex((s) => s.id === host.time.holding) - 1) : along(host.time.phase, dayMarks()))),
    scrub(pos) {
      if (pos < 0.5) return;
      if (host.time.scrub) host.time.scrub(valueAt(pos - 1, dayMarks()));
      else host.time.hold(TIME_STOPS[Math.round(pos)]!.id as TimeHold);
      showTime();
    },
    choose(i) {
      const mode = TIME_STOPS[i]!.id as TimeHold;
      (host.time.glide ?? host.time.hold)(mode);
      showTime();
    },
  });
  const yearMarks = (): number[] => (['spring', 'summer', 'autumn', 'winter', 'festival'] as const).map((s) => holdYear(s));
  const seasonSlider = createSlider({
    name: 'season',
    label: t('Season'),
    stops: SEASON_STOPS,
    position: () => {
      const s = host.seasons;
      if (!s || s.seasonHolding === 'run') return 0;
      return 1 + (s.year === undefined ? Math.max(0, SEASON_STOPS.findIndex((x) => x.id === s.seasonHolding) - 1) : along(s.year, yearMarks()));
    },
    scrub(pos) {
      const s = host.seasons;
      if (!s || pos < 0.5) return;
      if (s.scrubYear) s.scrubYear(valueAt(pos - 1, yearMarks()));
      else s.holdSeason(SEASON_STOPS[Math.round(pos)]!.id as SeasonHold);
      showSeasons();
    },
    choose(i) {
      const s = host.seasons;
      if (!s) return;
      const mode = SEASON_STOPS[i]!.id as SeasonHold;
      if (s.glideSeason) s.glideSeason(mode);
      else s.holdSeason(mode);
      showSeasons();
    },
  });
  const weatherSlider = createSlider({
    name: 'weather',
    label: t('Weather'),
    stops: WEATHER_STOPS,
    position: () => Math.max(0, WEATHER_STOPS.findIndex((x) => x.id === host.seasons?.weatherHolding)),
    scrub(pos) {
      // The sky follows the thumb kind by kind; each change eases in (clouds gather, rain begins).
      const k = Math.round(pos);
      if (k > 0 && host.seasons && WEATHER_STOPS[k]!.id !== host.seasons.weatherHolding) {
        host.seasons.holdWeather(WEATHER_STOPS[k]!.id as WeatherHold);
        showSeasons();
      }
    },
    choose(i) {
      host.seasons?.holdWeather(WEATHER_STOPS[i]!.id as WeatherHold);
      showSeasons();
    },
  });
  const sliders = [timeSlider, seasonSlider, weatherSlider];
  const openSlider = (which: typeof timeSlider, button: HTMLElement): void => {
    for (const s of sliders) if (s !== which) s.close();
    which.toggle(button);
  };
  const undoButton = iconButton('undo', t('Undo'), { class: 'lc-round', title: t('Undo (⌘Z)'), attrs: { 'data-ui': 'undo' } });
  const redoButton = iconButton('redo', t('Redo'), { class: 'lc-round', title: t('Redo (⇧⌘Z)'), attrs: { 'data-ui': 'redo' } });
  // A phone starts with the least: the menu, and one button for the time, season and weather, which opens
  // to the three of them. Undo and redo come when there is something to undo or redo (ui.css, .lc-phone).
  const skyButton = iconButton('time-run', t('Time, season and weather'), { class: 'lc-round lc-sky', attrs: { 'data-ui': 'sky', 'aria-expanded': 'false' } });
  // In Empire time, season and weather are the empire's calendar's (design 3): their buttons are not shown
  // there (./empire/empire.css, .lc-empire), and are back when Empire is left.
  const corner = el('div', { class: 'lc-card lc-corner lc-corner-right' }, [
    // (Fighting 48) In Empire she flies a plane off her runway, not the free camera: no wings here.
    ...(lightsUi ? [] : [fly.button]),
    timeButton,
    ...(host.seasons ? [seasonButton, weatherButton] : []),
    undoButton,
    redoButton,
    skyButton,
  ]);
  const openSky = (open: boolean): void => {
    corner.classList.toggle('lc-sky-open', open);
    skyButton.setAttribute('aria-expanded', String(open));
    setIcon(skyButton, open ? 'close' : 'time-run');
    skyButton.setAttribute('aria-label', open ? t('Close') : t('Time, season and weather'));
    if (!open) for (const s of sliders) s.close();
  };
  skyButton.addEventListener('click', () => openSky(!corner.classList.contains('lc-sky-open')));
  const phones = window.matchMedia(PHONE_QUERY);
  const fitPhone = (): void => void root.classList.toggle('lc-phone', phones.matches);
  fitPhone();
  phones.addEventListener('change', fitPhone);
  root.append(
    markers.el,
    el('div', { class: 'lc-card lc-corner lc-corner-left' }, [menu.button]),
    el('div', { class: 'lc-card lc-corner lc-corner-left lc-corner-guide' }, [guide.button]),
    corner,
    tray.el,
    count,
    menu.el,
    menu.file,
    ...(empireOffered ? [menu.empireFile] : []),
    feedback.el,
    guide.el,
    ...sliders.map((s) => s.el),
    fly.el,
    ...(towns ? [towns.el] : []),
  );
  // Global Village (./forum-button.ts): the pill at the top centre; never in a scenario.
  const forum: ForumButton | null =
    // Not in Empire (design 2: an empire's island is never posted); a page that leaves Empire has it again once reloaded.
    host.forum && FORUM_URL && !scenarioPage && !lightsUi
      ? createForumButton({
          base: FORUM_URL,
          app: host.forum,
          storage: store,
          parent: root,
          say: (text) => feedback.toast(text),
          linkBox: (text, link) => feedback.linkBox(text, link),
          // While the forum is open, the game's toasts and banners wait under it (./forum-button.css).
          changed: (open) => void root.classList.toggle('lc-forum-open', open),
          showAway(card, news) {
            feedback.el.append(card);
            track('forum_away', { ...news });
          },
        })
      : null;
  // After ten pieces put down by hand in a town: "Nice town! Share it with Global Village?" (Derek, 2026-11-27),
  // once for every town (Derek, 2026-11-30: "on every new town"). A town is known by its island's seed, which
  // stays the same from the first piece to the last and across reloads; a new island has a new one. Never
  // over somebody else's town, a town growing, or the forum itself: then it waits for the next piece.
  const NUDGE_KEY = 'lc:forum-nudge-towns';
  const NUDGE_AFTER = 10;
  const NUDGE_KEEP = 200;
  let nudgedTowns: string[] = ((): string[] => {
    try {
      const v = JSON.parse(store?.getItem(NUDGE_KEY) ?? '[]') as unknown;
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-NUDGE_KEEP) : [];
    } catch {
      return [];
    }
  })();
  let handTown = '';
  let handPieces = 0;
  const forumNudge = (): void => {
    if (!forum || lightsUi) return;
    const town = String(host.game.world.seed);
    if (town !== handTown) {
      handTown = town;
      handPieces = 0;
    }
    if (nudgedTowns.includes(town) || ++handPieces < NUDGE_AFTER) return;
    if ((host.visiting?.() ?? false) || growth.active || fly.active || forum.isOpen || (towns?.isOpen ?? false)) return;
    nudgedTowns = [...nudgedTowns, town].slice(-NUDGE_KEEP);
    try {
      store?.setItem(NUDGE_KEY, JSON.stringify(nudgedTowns));
    } catch {
      // No storage: it may ask again for this town next visit.
    }
    track('forum_nudge', { action: 'shown' });
    feedback.banner(t('Nice town! Share it with Global Village?'), [
      {
        label: t('Post my town'),
        primary: true,
        run() {
          track('forum_nudge', { action: 'post' });
          forum.publish();
        },
      },
      { label: t('Maybe later'), run: () => track('forum_nudge', { action: 'later' }) },
    ]);
  };
  if (forum) {
    root.classList.add('lc-has-forum');
    root.append(forum.el);
    guide.el.querySelector('.lc-guide-pages')?.append(forumGuideSection());
  }
  /** Runs once the next dressed town is on screen (the picture of a town just opened shows it whole); at most a few seconds later. */
  let dressedWaiters: (() => void)[] = [];
  const whenDressed = (run: () => void): void => {
    let done = false;
    const once = (): void => {
      if (done) return;
      done = true;
      run();
    };
    dressedWaiters.push(() => requestAnimationFrame(() => requestAnimationFrame(once)));
    setTimeout(once, 3000);
  };

  // The keys, very small in the bottom corner (Derek, 2026-11-21: "a small hint in the corner of controls…
  // F to enter flying mode, escape to return to main"). Only with a keyboard and room for it (ui.css hides
  // it on touch and in a narrow window); it takes no clicks, and is not shown while flying (the fly layer
  // has its own "Esc to land").
  const mac = /Mac|iPhone|iPad/.test(navigator.platform ?? '');
  const keyHint = (k: string, what: string): HTMLElement => el('span', { class: 'lc-key' }, [el('kbd', { text: k }), el('span', { text: what })]);
  // (Home 42) Not in Empire: there each key is on its picture, and flying is in the menu.
  if (!lightsUi) root.append(
    el('div', { class: 'lc-keys', attrs: { 'data-ui': 'keys', 'aria-hidden': 'true' } }, [
      keyHint('F', t('fly')),
      keyHint('Esc', t('reset view')),
      keyHint(mac ? '\u2318Z' : 'Ctrl Z', t('undo')),
    ]),
  );
  // The tip jar (Derek, 2026-11-25: the menu is too hidden; "a small icon in the corner or just link txt
  // that says buy me a coffee"). Small and quiet, never in the way: bottom right on a wide screen, under
  // the left buttons where the tray takes the bottom (ui.css); on a phone it is the menu's last row instead
  // (menu.ts). Gone while flying, like everything else. Beside it, the game's source on GitHub: the mark
  // alone, as quiet as the cup (Derek, 2026-12-08).
  const coffee = el('a', {
    class: 'lc-coffee',
    html: icon('coffee'),
    attrs: { href: COFFEE_URL, target: '_blank', rel: 'noopener', 'data-ui': 'coffee' },
    on: { click: () => track('coffee_clicked', { from: 'corner' }) },
  });
  coffee.append(el('span', { text: t('Buy me a coffee') }));
  const github = el('a', {
    class: 'lc-github',
    html: icon('github'),
    attrs: { href: GITHUB_URL, target: '_blank', rel: 'noopener', 'data-ui': 'github', title: t('Open source on GitHub'), 'aria-label': t('Open source on GitHub') },
    on: { click: () => track('github_clicked', { from: 'corner' }) },
  });
  root.append(el('div', { class: 'lc-tip' }, [github, coffee]));
  const slots = Math.max(...DRAWER_IDS.map((d) => drawerItems(d, lightsUi !== null).length));
  tray.el.style.setProperty('--lc-slots', String(slots));
  (host.parent ?? document.body).append(root);
  lightsUi?.attach(tray, root, canvas);
  // (Home 42) The frame's Map and Home; the wings and north are the menu's.
  lightsUi?.goes({ map: () => nav?.map(), home: () => nav?.home() });

  // ── time, undo, redo ───────────────────────────────────────────────────
  const showTime = (): void => {
    const mode = host.time.holding;
    setIcon(timeButton, `time-${mode}`);
    const title = mode === 'run' ? t('Time of day: passing') : (heldTips()[mode] ?? t('Time of day: holding dawn'));
    timeButton.title = title;
    timeButton.setAttribute('aria-label', title);
    timeButton.setAttribute('data-time', mode);
  };
  timeButton.addEventListener('click', () => openSlider(timeSlider, timeButton));
  let shownSeason = '', shownWeather = '';
  const showSeasons = (): void => {
    const s = host.seasons;
    if (!s) return;
    const season = s.seasonHolding, weather = s.weatherHolding;
    if (season !== shownSeason) {
      shownSeason = season;
      setIcon(seasonButton, `season-${season}`);
      const tip = season === 'run' ? t('Season: the year is turning') : heldTips()[season]!;
      seasonButton.title = tip;
      seasonButton.setAttribute('aria-label', tip);
      seasonButton.setAttribute('data-season', season);
    }
    if (weather !== shownWeather) {
      shownWeather = weather;
      setIcon(weatherButton, `weather-${weather}`);
      const tip = weather === 'auto' ? t('Weather: comes and goes') : heldTips()[weather]!;
      weatherButton.title = tip;
      weatherButton.setAttribute('aria-label', tip);
      weatherButton.setAttribute('data-weather', weather);
    }
  };
  seasonButton.addEventListener('click', () => openSlider(seasonSlider, seasonButton));
  weatherButton.addEventListener('click', () => openSlider(weatherSlider, weatherButton));
  showSeasons();
  undoButton.addEventListener('click', undoNow);
  redoButton.addEventListener('click', () => redoNow());

  // ── acting on the town ─────────────────────────────────────────────────
  const tool = (): ToolState => ({
    item: tray.state.item,
    swatch: tray.state.swatch,
    style: tray.state.style,
    ...(isLandTool(tray.state.item) ? { brush: heldLength() ?? 1 } : {}),
    ...(front && front.item === tray.state.item ? { front: front.side } : {}),
  });

  /** Empire (Slice 04f): the pick of a click on a marked square: its cell is the target, the ground (or block) under it hit. */
  const markedPick = (cell: CellKey, world: World): Pick | null => {
    const x = keyX(cell), y = keyY(cell), z = keyZ(cell);
    if (!inColumnBounds(x, z) || world.blocks.has(cell)) return null;
    const point: Vec3 = [x + 0.5, y * CELL_H, z + 0.5];
    if (y === 0) return game.terrain.height[columnIndex(x, z)] === 0 ? { hit: 'water', cell, normal: [0, 1, 0], target: cell, from: null, point: [x + 0.5, SEA_Y, z + 0.5] } : null;
    const below = key(x, y - 1, z);
    const onBlock = world.blocks.has(below);
    return { hit: onBlock ? 'block' : 'terrain', cell: below, normal: [0, 1, 0], target: cell, from: onBlock ? below : null, point };
  };
  /**
   * Empire (Slice 04f): with a piece in hand to lay, a tree met on its side is looked past: the click is for the square
   * behind it (Derek, 2026-12-16: the yard's house went one square off). Erasing and Free build look as before.
   */
  const passTrees = (world: World): ((c: CellKey) => boolean) | undefined =>
    lightsUi && !tray.state.idle && !isToolId(tray.state.item) && !isLandTool(tray.state.item) ? (c) => world.blocks.get(c)?.kind === 'tree' : undefined;
  const look = (x: number, y: number, world: World = game.world, through = true): { pick: Pick; ctx: ActionContext } | null => {
    const ray = view.screenToRay(x, y);
    // Empire (Slice 04f): a square the guide marks pale for the piece in hand takes the click as it is seen drawn.
    const marked = through && passTrees(world) ? (lightsUi?.placeAt?.(x, y) ?? null) : null;
    const pick = (marked !== null ? markedPick(marked, world) : null) ?? pickCell(ray, world, game.terrain, through ? passTrees(world) : undefined, lightsUi ? view.rockAt : undefined);
    return pick ? { pick, ctx: { world: game.world, terrain: game.terrain, kinds: game.shape.kinds, rayDir: ray.dir } } : null;
  };

  /** Empire (Home 17): what a click at (x, y) picks, trees and all: the axe's tree under the pointer (./lights/fell.ts). */
  const treePick = (x: number, y: number): { cell: CellKey | null; point: [number, number, number] } | null => {
    const seen = look(x, y, game.world, false);
    return seen ? { cell: seen.pick.hit === 'block' ? seen.pick.cell : null, point: [seen.pick.point[0], seen.pick.point[1], seen.pick.point[2]] } : null;
  };

  const refuse = (reason: string, x: number, y: number): void => {
    // Empire on the one world: Blocks or gold refused it (./lights/gate.ts), shown its own way.
    if (lightsUi?.showRefusal(x, y)) return;
    // (Home 43) A click with a piece in hand lays it or says why not, never nothing.
    if (lightsUi && (!reason || reason === kit?.LIGHTS_REFUSED)) return lightsUi.cannot(x, y);
    // (Home 36) In the dark the pointer says why already: the bar shakes its head, nothing is said twice.
    if (hoverAt && claimAt?.dark && kit?.refusedByMist(reason)) return tray.shake();
    const r = canvas.getBoundingClientRect();
    feedback.refuse(reason, x + r.left, y + r.top);
    refused(reason, tray.state.idle ? 'hand' : tray.state.item);
    tray.shake();
  };

  /**
   * What an erasing at (x, y) takes away. (Home 40) In Empire a building of hers goes whole, wherever on its drawing the
   * click is. `bare`: nothing is in hand: only what she built, nothing of the world's; null: a click on nothing of hers.
   */
  const erasing = (x: number, y: number, bare = false): Plan | null => {
    const seen = look(x, y, game.world, false);
    if (!lightsUi) return seen && planErase(seen.pick, seen.ctx);
    const { origin } = view.screenToRay(x, y), p = seen?.pick.point;
    const s = lightsUi.standing?.(x, y, p ? Math.hypot(p[0] - origin[0], p[1] - origin[1], p[2] - origin[2]) : undefined);
    if (s) return { tries: [{ type: 'eraseBlock', cell: s.cell }], steps: s.cells.map((cell) => ({ type: 'eraseBlock', cell })), at: s.cell };
    if (!seen) return null;
    if (bare && seen.pick.hit === 'block' && !lightsUi.hers?.(game.world.blocks.get(seen.pick.cell) ?? { seq: 0 })) return null;
    const plan = planErase(seen.pick, seen.ctx);
    return bare && plan.tries.length === 0 ? null : plan;
  };
  /** Does it: one undo step. */
  const eraseAt = (x: number, y: number, bare = false): boolean => {
    const plan = erasing(x, y, bare);
    if (!plan || !collector.hand(() => givingBack(() => perform(plan, x, y)))) return false;
    navigator.vibrate?.(12);
    tally('erased');
    return true;
  };

  /** Tries the plan's edits in order; shows the refusal if none is legal. */
  const perform = (plan: Plan, x: number, y: number): boolean => {
    if (plan.tries.length === 0) {
      if (plan.wiggle) {
        const structure = game.shape.structureAt.get(plan.at);
        if (structure !== undefined) wiggle(view.stage, structure, plan.at);
      } else if (plan.refusal || (lightsUi && !isToolId(tray.state.item))) refuse(plan.refusal ?? '', x, y);
      return false;
    }
    if (plan.steps && plan.steps.length > 1) {
      // Level: all the way to the target height, as one undo step and one redraw.
      if (handGame.editAll(plan.steps) > 0) return true;
    }
    let reason = '';
    for (const edit of plan.tries) {
      const verdict = handGame.edit(edit);
      if (verdict.ok) return true;
      reason ||= verdict.reason;
    }
    refuse(reason, x, y);
    return false;
  };

  // ── the ghost (mouse only) ─────────────────────────────────────────────
  let hoverAt: { x: number; y: number } | null = null;
  let ghostKey = '';
  let ghost: Ghost | null = null;
  let worldVersion = 0;

  /**
   * On a slow device working a preview out (the whole town's shape, with the piece in it) is 50 to 100 ms,
   * and one for every square the pointer crosses left nothing for drawing. There it takes at most a share
   * of the time: the preview follows a little behind the pointer, and always ends up where the pointer does.
   */
  let ghostCost = 0;
  let ghostDone = -Infinity;
  let ghostTimer = 0;
  const GHOST_CHEAP = 12;
  const GHOST_REST = 2;
  /**
   * (Platform 33) A big world's preview is worked out over a few frames, 3 ms of each or what the frame has left: whole in one, it was
   * most of what made a frame late while building. One under way is finished before the next is begun, so that something
   * is always shown while the pointer runs on; the one after it is of the square the pointer is at then.
   */
  let making: { steps: GhostSteps; key: string; world: number } | null = null;
  const ghostShare = new FrameShare(3, 1, 3);
  /** Goes on with it; false: there was none. */
  const makeOn = (): boolean => {
    if (!making) return false;
    // (Something was built meanwhile: it would show the world as it was.)
    if (making.world !== worldVersion) making = null;
    else {
      const { steps, key } = making, from = performance.now(), ms = ghostShare.budget(from), until = from + ms;
      if (ms <= 0) return true;
      do {
        const r = steps.next();
        if (r.done) {
          setGhost(r.value, key);
          break;
        }
      } while (performance.now() < until);
      if (making) return true;
    }
    ghostPace.want();
    return true;
  };
  /** What the pointer wants is on show already: nothing is worked out for a square it has left again. */
  const shownAs = (key: string): boolean => {
    if (key !== ghostKey) return false;
    making = null;
    return true;
  };
  /** The preview worked out by `make`, now or (a slow device, the last one only just done) soon. */
  const ghostNow = (make: () => GhostSteps, key: string): void => {
    if (handGame.previewSteps) {
      if (making && making.world === worldVersion) return;
      making = { steps: make(), key, world: worldVersion };
      return void makeOn();
    }
    const t = performance.now();
    const wait = ghostCost < GHOST_CHEAP ? 0 : ghostDone + ghostCost * GHOST_REST - t;
    window.clearTimeout(ghostTimer);
    if (wait > 0) {
      ghostTimer = window.setTimeout(() => ghostPace.want(), wait);
      return;
    }
    setGhost(whole(make()), key);
    ghostDone = performance.now();
    const took = ghostDone - t;
    ghostCost = took > ghostCost ? took : ghostCost + (took - ghostCost) * 0.3;
  };

  /** Empire: the cell under the pointer the mist refuses, and whether the player is pressing on it. */
  let misted: Ghost | null = null;
  let pressing = false;
  const setGhost = (next: Ghost | null, key: string): void => {
    ghostKey = key;
    making = null;
    // Empire, over the dark (Home 36; Derek, 2026-12-24: "make it clear that you can't build in these areas"): a soft red
    // tint on the square the moment the pointer is there, and why beside the pointer. No wire cube (art-1 fix 13).
    if (lightsUi) {
      // (A press ends the hover: the tint stays until the press is let go.)
      if (next === null && pressing && misted) return;
      misted = next?.refuse !== undefined && next.show.length === 0 && (darkRun || kit!.refusedByMist()) ? next : null;
      if (misted) next = { ...misted, refuseSoft: true };
    }
    if (next === null && ghost === null) return;
    // (Sea 31) Empire: a piece's moving parts are in its ghost too (a Windmill's sails: before, a faint white stub).
    if (lightsUi && next && next.show.length > 0) next = { ...next, dress: true };
    ghost = next;
    view.setGhost(next);
  };
  if (lightsUi) {
    const press = (on: boolean): void => {
      pressing = on;
      if (on || !misted || hoverAt) return;
      ghost = null;
      view.setGhost(null);
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0) press(true);
    });
    for (const end of ['pointerup', 'pointercancel', 'pointerleave'] as const) canvas.addEventListener(end, () => press(false));
  }

  /** The run on show under the mouse, while a piece is held longer than 1. */
  let shownRun: Run | null = null;

  const showCount = (): void => {
    const n = shownRun?.placed ?? 0;
    count.toggleAttribute('hidden', !hoverAt || n === 0);
    if (!hoverAt || n === 0) return;
    // A line counts its pieces against its length, a square against all its cells.
    const all = shownRun!.wanted;
    count.textContent = n < all ? t('{got} of {all}', { got: n, all }) : String(n);
    const r = canvas.getBoundingClientRect();
    count.style.transform = `translate(${Math.round(hoverAt.x + r.left + 16)}px, ${Math.round(hoverAt.y + r.top + 14)}px)`;
  };

  // (Home 18) Empire's block works, laid whole (./lights/works/stamp.ts): worked out again only for another square or world.
  let stampKey = '';
  let stampWas: Stamp | null = null;
  /** (Home 19) The way she has turned a Brickworks or a Factory (R); none: it stands whichever way there is room. */
  const turned = new Map<ItemId, Dir4>();
  /** (Home 32) The side the house, stall or windmill in hand is turned to (R), till it is put away; none: the rules choose. */
  let front: { item: ItemId; side: Front } | null = null;
  /** The side the preview's front stands on now, or null. */
  const frontShown = (): Dir4 | null => {
    const id = ghost?.show[0];
    if (!ghost || id === undefined) return null;
    const door = ghost.plan.features.find((f) => f.type === 'door' && f.structure === id && (f.params as { main?: number } | undefined)?.main === 1);
    if (door?.dir !== undefined) return door.dir;
    return readFront(ghost.plan.tags.get(id)) ?? null;
  };
  /** Turns the works, or the piece with a front, in hand a quarter; false: nothing in hand that turns. */
  const turnWorks = (): boolean => {
    const item = tray.state.item;
    if (tray.state.idle) return false;
    if (lightsUi && hasFront(item)) {
      const was = front?.item === item ? front.side - 1 : (frontShown() ?? 1);
      front = { item, side: (((was + 1) & 3) + 1) as Front };
      ghostPace.want();
      return true;
    }
    if (!turnsWhole(item)) return false;
    turned.set(item, (((turned.get(item) ?? stampWas?.turn ?? 1) + 1) & 3) as Dir4);
    ghostPace.want();
    return true;
  };
  /** (Home 40) Her building under canvas pixels (x, y), if nothing nearer hides it. */
  const standingAt = (x: number, y: number): Standing | null => {
    const p = look(x, y, game.world, false)?.pick.point, { origin } = view.screenToRay(x, y);
    return lightsUi?.standing?.(x, y, p ? Math.hypot(p[0] - origin[0], p[1] - origin[1], p[2] - origin[2]) : undefined) ?? null;
  };
  /** Where a building is on the screen (canvas pixels). */
  const middleOf = (s: Standing | null): [number, number] => (s ? [...view.worldToScreen([keyX(s.cell) + 0.5, (keyY(s.cell) + 1) * CELL_H, keyZ(s.cell) + 0.5])] : [0, 0]);
  /** On a phone: the building last tapped, which the turn button beside the bar turns while nothing is in hand. */
  let tapped: Standing | null = null;
  /** (Home 40) Turns a building of hers that stands, a quarter, as one step to undo; where there is no room it shakes its head. False: it is not one that turns. */
  const turnStanding = (s: Standing | null, x: number, y: number): boolean => {
    if (!s || !lightsUi?.turns?.(s.kind) || !game.world.blocks.has(s.cell)) return false;
    const edits = lightsUi.turning?.(s) ?? null;
    if (edits && collector.hand(() => handGame.editRun(edits)) > 0) {
      tally('turned');
      if (s === tapped) tapped = lightsUi.standing?.(x, y) ?? null;
      if (hoverAt) ghostPace.want();
      return true;
    }
    const id = game.shape.structureAt.get(s.cell), r = canvas.getBoundingClientRect();
    if (id !== undefined) wiggle(view.stage, id, s.cell);
    feedback.refuse(lightsUi.words?.noRoom ?? '', x + r.left, y + r.top);
    return true;
  };
  let keysFor: { at: unknown; world: World | null; n: number; s: Standing | null } = { at: null, world: null, n: 0, s: null };
  /** Once a frame: which keys do something where the pointer is. */
  const showKeys = (): void => {
    if (!lightsUi?.keys) return;
    if (!hoverAt || coarse() || hudHidden || dismissing || growth.active || copying || nav?.charting || pressing || (canvas.style.cursor && canvas.style.cursor !== 'pointer')) return lightsUi.keys(null);
    const item = tray.state.item;
    if (!tray.state.idle && (hasFront(item) || turnsWhole(item))) return lightsUi.keys(hoverAt, { turn: true, back: false, of: null, now: true });
    // (Looked for again when the pointer or the town moves, and now and then for the view gliding under a still pointer.)
    if (keysFor.at !== hoverAt || keysFor.world !== game.world || ++keysFor.n > 12) keysFor = { at: hoverAt, world: game.world, n: 0, s: standingAt(hoverAt.x, hoverAt.y) };
    const s = keysFor.s;
    lightsUi.keys(s && hoverAt, s ? { turn: lightsUi.turns?.(s.kind) ?? false, back: true, of: s.cell } : undefined);
  };
  /** The works the last click laid. */
  let laidWorks: Stamp | null = null;
  const stampAt = (item: WorkItemId, seen: { pick: Pick; ctx: ActionContext }): Stamp | null => {
    if (!kit) return null;
    const key = `${worldVersion}|${item}|${seen.pick.target}|${turned.get(item) ?? ''}`;
    if (key !== stampKey) {
      stampKey = key;
      stampWas = kit.stampWorks(item, seen.pick.target, game.world, game.terrain, game.shape.facts, turned.get(item) ?? null, (c) => lightsUi?.kept?.(c) ?? false, onWater(item) ? (lightsUi?.harbour?.() ?? null) : null);
    }
    return stampWas;
  };

  const ghostPace = createGhostPace();
  /** The last square planned for the preview, and what it was planned for. */
  let areaRunKey = '';
  let areaRun: Run | null = null;
  let dressedThisFrame = false;
  /** (Home 18) What the piece in hand would make was said by the pointer this time. */
  let placingSaid = false;
  /** (Home 39) The squares these edits lay something on. */
  const cellsOf = (edits: readonly Edit[]): CellKey[] => edits.flatMap((e) => (e.type === 'placeFloor' || e.type === 'placeBlock' ? [e.cell] : []));
  /** (Home 36) The square the piece in hand is held over, and whether it lies in the dark. */
  let claimAt: { cell: CellKey; dark: boolean } | null = null;
  /** (Home 36) The run on show was refused for the dark (its preview asks no rule of its own). */
  let darkRun = false;
  const updateGhost = (): void => {
    if (placingRun) return;
    if (growth.active) return setGhost(null, '');
    const ghostOf = (): void => {
      if (tray.state.idle) return setGhost(null, '');
      if (!hoverAt || isToolId(tray.state.item)) return setGhost(null, '');
      // Empire (Home 06b5): over the fire no piece's preview: a tap there builds the fire up, never lays the piece.
      if (lightsUi?.noPreview(hoverAt.x, hoverAt.y)) return setGhost(null, '');
      const seen = look(hoverAt.x, hoverAt.y);
      if (!seen) return setGhost(null, '');
      if (isWorkItem(tray.state.item)) {
        const s = stampAt(tray.state.item, seen);
        if (!s) return setGhost(null, '');
        placingSaid = true;
        lightsUi?.works?.placing({ item: s.kind, cell: s.at, stamp: s });
        const key = `${stampKey}|works`;
        if (shownAs(key)) return;
        return ghostNow(() => ghostForRun(s, handGame), key);
      }
      if (isLandTool(tray.state.item)) {
        // Raise, Dig, Level: the ground as it would be, and what it carries.
        const plan = planUse(tool(), seen.pick, seen.ctx);
        const key = `${worldVersion}|${tray.state.item}|${heldLength()}|${plan.at}|${JSON.stringify(plan.tries[0] ?? null)}`;
        if (shownAs(key)) return;
        return ghostNow(() => ghostForLand(plan, handGame), key);
      }
      const length = heldLength();
      if (length !== null && length > 1) {
        // A held run: worked out again only when the target, the direction, the length or the piece changes.
        // A square is many cells to try each frame, so it is planned again only when what it depends on
        // changes: the world, the piece, the size, the cell pointed at and the corner of it the pointer is in.
        const area = growthOf(tray.state.item) === 'area';
        const corner = area ? areaCorner(seen.pick).join() : '';
        const p = seen.pick;
        const areaKey = area ? `${worldVersion}|${tray.state.item}|${tray.state.swatch}|${tray.state.style}|${length}|${p.cell}|${p.target}|${p.normal.join()}|${corner}` : '';
        const planned = (): Run => planRun(tool(), seen.pick, seen.ctx, length);
        const run = area && areaKey === areaRunKey && areaRun ? areaRun : planned();
        if (area) [areaRunKey, areaRun] = [areaKey, run];
        shownRun = run;
        if (lightsUi && run.placed > 0) {
          placingSaid = true;
          lightsUi.works?.placing({ item: tray.state.item, cell: run.at, n: run.placed, cells: cellsOf(run.edits) });
          claimAt = { cell: run.at, dark: false };
        } else if (lightsUi && kit!.refusedByMist(run.refusal)) {
          placingSaid = true;
          lightsUi.works?.placing({ item: tray.state.item, cell: run.at, dark: true });
          claimAt = { cell: run.at, dark: true };
          darkRun = true;
        }
        const key = `${worldVersion}|${tray.state.item}|${tray.state.swatch}|${tray.state.style}|${length}|${run.at}|${run.dir}|${corner}|${JSON.stringify(run.edits[0] ?? run.refusal)}`;
        if (shownAs(key)) return;
        return ghostNow(() => ghostForRun(run, handGame), key);
      }
      const plan = planUse(tool(), seen.pick, seen.ctx);
      // The same piece on the same target in the same world: nothing to work out again.
      const key = `${worldVersion}|${tray.state.item}|${tray.state.swatch}|${tray.state.style}|${plan.at}|${JSON.stringify(plan.tries[0] ?? plan.refusal ?? null)}`;
      if (!shownAs(key)) ghostNow(() => ghostSteps(plan, handGame), key);
      if (lightsUi && !plan.refusal) {
        const no = plan.tries.length > 0 && plan.tries.every((e) => !handGame.can(e).ok), dark = no && kit!.refusedByMist();
        placingSaid = dark || !no || !kit!.refusedByRule();
        if (placingSaid) lightsUi.works?.placing({ item: tray.state.item, cell: plan.at, cells: cellsOf(plan.tries.slice(0, 1)), ...(dark ? { dark } : {}) });
        claimAt = { cell: plan.at, dark };
      }
    };
    shownRun = null;
    placingSaid = false;
    claimAt = null;
    darkRun = false;
    ghostOf();
    lightsUi?.claiming?.(claimAt ? { ...(claimAt as { cell: CellKey; dark: boolean }), item: tray.state.item } : null);
    if (!placingSaid) lightsUi?.works?.placing(null);
    showCount();
  };

  // ── held length (design section 7) ─────────────────────────────────────
  /** Length per piece, for this session; every piece starts at 1. */
  const lengths = new Map<string, number>();
  /** The land tools share one brush. */
  const lengthKey = (item: ItemId): string => (isLandTool(item) ? 'brush' : item);
  // Nothing in hand: no length to set, so the stepper hides and the wheel zooms.
  const heldLength = (): number | null =>
    tray.state.idle || growthOf(tray.state.item) === null ? null : (lengths.get(lengthKey(tray.state.item)) ?? lightsUi?.startLength?.(tray.state.item) ?? 1);
  const showStepper = (): void => {
    if (tray.state.idle || front?.item !== tray.state.item) front = null;
    if (!tray.state.idle) tapped = null;
    turner?.toggleAttribute('hidden', tray.state.idle ? !tapped : !(turnsWhole(tray.state.item) || hasFront(tray.state.item)));
    stepper.show(heldLength(), maxLengthOf(tray.state.item), isLandTool(tray.state.item) ? 'Brush' : !tray.state.idle && growthOf(tray.state.item) === 'area' ? 'Size' : 'Length');
    // Empire: the wheel only zooms (./nav.ts), so the stepper says what sets the size there.
    if (nav) stepper.el.title = t('Shift + scroll, [ and ], or − and +');
  };
  const stepper = createStepper((by) => changeLength(by), lightsUi ? { many: t('How many'), wide: t('How wide') } : null);
  tray.el.append(stepper.el);
  tray.avoid(stepper.el);
  // (Home 19) While what is in hand has a front: turns it, as R does. (Home 42) With undo and redo at the end of the bar's tabs.
  const turner = lightsUi ? iconButton('turn', t('Turn (R)'), { attrs: { 'data-ui': 'turn-works', hidden: '' }, on: { click: () => void (turnWorks() || turnStanding(tapped, ...middleOf(tapped))) } }) : null;
  if (lightsUi && turner) {
    const tools = lightsUi.tools(undoButton, redoButton, turner);
    tray.el.append(tools);
    tray.avoid(tools);
  }
  const scrollSteps = createScrollSteps();
  /** True while a run is being placed: the ghost waits until it is all down. */
  let placingRun = false;

  const changeLength = (by: number): void => {
    const length = heldLength();
    if (length === null) return;
    const next = clampLength(length + by, maxLengthOf(tray.state.item));
    if (next === length) return;
    lengths.set(lengthKey(tray.state.item), next);
    showStepper();
    updateGhost();
    lengthLearned();
  };

  // The first times a piece with a length is picked, a note over the stepper says that scrolling changes
  // it (the owner: "otherwise they don't know that this is a mechanic"). It goes for good once a length
  // has been changed, or after it has been shown a few times.
  let lengthHintsLeft = LENGTH_HINT_TIMES;
  try {
    const seen = localStorage.getItem(LENGTH_HINT_KEY);
    lengthHintsLeft = seen === 'learned' ? 0 : Math.max(0, LENGTH_HINT_TIMES - (Number(seen) || 0));
  } catch {
    // No storage: the note shows a few times per visit.
  }
  // Empire remembers nothing it shows, so it says it once a visit at most, not three times (art-1 fix 16).
  if (lightsUi) lengthHintsLeft = Math.min(1, lengthHintsLeft);
  let lengthHintTimer = 0;
  let lengthHintFor: ItemId | null = null;
  const hideLengthHint = (): void => {
    window.clearTimeout(lengthHintTimer);
    lengthHintFor = null;
    stepper.hint(null);
  };
  const rememberLengthHint = (value: string): void => {
    // Empire writes no Free build key: what it has shown is remembered for this visit only.
    if (lightsUi) return;
    try {
      localStorage.setItem(LENGTH_HINT_KEY, value);
    } catch {
      // as above
    }
  };
  const lengthLearned = (): void => {
    if (lengthHintsLeft > 0) rememberLengthHint('learned');
    lengthHintsLeft = 0;
    hideLengthHint();
  };
  /** After a change of piece: the note for a piece with a length, if it is still owed. */
  const offerLengthHint = (): void => {
    const growth = tray.state.idle ? null : growthOf(tray.state.item);
    if (growth === null || lengthHintsLeft <= 0) return hideLengthHint();
    if (lengthHintFor === tray.state.item) return;
    // (Home 41: not while the guide has her lay it: hidden behind its note, it came up as the note went. The next time she picks one.)
    if (lightsUi?.calls?.()) return;
    window.clearTimeout(lengthHintTimer);
    lengthHintFor = tray.state.item;
    lengthHintsLeft--;
    rememberLengthHint(String(LENGTH_HINT_TIMES - lengthHintsLeft));
    stepper.hint(lengthHint(growth, isCoarsePointer(), nav !== null));
    lengthHintTimer = window.setTimeout(hideLengthHint, LENGTH_HINT_MS);
  };

  /** A plain scroll: changes the length when a piece with one is held over a valid target; otherwise it zooms. */
  const scrollLength = (dy: number, notch: boolean, x: number, y: number): boolean => {
    if (heldLength() === null) return false;
    const seen = look(x, y);
    if (!seen || !planUse(tool(), seen.pick, seen.ctx).tries.some((e) => game.can(e).ok)) {
      scrollSteps.reset();
      return false;
    }
    const steps = scrollSteps.feed(dy, notch);
    if (steps !== 0) changeLength(steps);
    return true;
  };

  /** A click with a piece held longer than 1: the part of the run that fits, as one undo step. */
  const placeRun = (x: number, y: number, seen: { pick: Pick; ctx: ActionContext }, length: number): void => {
    const run = planRun(tool(), seen.pick, seen.ctx, length);
    if (run.edits.length === 0) {
      if (run.refusal || lightsUi) refuse(run.refusal ?? '', x, y);
      return;
    }
    placingRun = true;
    let placed: number;
    try {
      // All of it at once: the town is planned and drawn once for the whole run, not once for every piece of
      // it (36 times over for a square of houses six across, which froze the game for a moment). One undo step.
      placed = handGame.editRun(run.edits);
    } finally {
      placingRun = false;
    }
    // Empire: the gate refused all of it (none left): shown as a single piece's refusal is (design 6.1: the
    // count shakes and its price tag opens). Clicking a square with none left did nothing at all.
    if (placed === 0 && lightsUi) refuse('', x, y);
    if (hoverAt) updateGhost();
  };

  // ── Shift-drag: paint a run (floors, fences, walls, marble) ────────────
  let run: {
    /** The world when the run began: later samples are picked against it, so new pieces do not get in the way. */
    world0: World;
    level: number;
    first: Edit;
    last: CellKey;
    /** The first cell's colour, used for the rest of the run. */
    color: number | 'auto';
    done: Set<number>;
    /** (Home 43) Empire: what the pointer has crossed and is not laid yet, and the frames since the last were. */
    wait: Edit[];
    rest: number;
  } | null = null;
  /**
   * (Home 43) Empire: the squares crossed are laid together, every third frame. One at a time, each was a whole town worked out, and the
   * next had to have the rules look at it first: two or three late frames for each few squares of a row in a big town.
   */
  const RUN_REST = 3;
  const lays = (edits: readonly Edit[]): void => {
    if (lightsUi) run!.wait.push(...edits);
    else if (edits.length > 1) handGame.editAll(edits);
    else handGame.edit(edits[0]!);
  };
  const flushRun = (end = false): void => {
    if (!run || (++run.rest < RUN_REST && !end) || !run.wait.length) return;
    const edits = run.wait.splice(0);
    run.rest = 0;
    collector.hand(() => handGame.editRun(edits) > 0);
  };

  const runStep = (x: number, y: number): void => {
    if (!run) return;
    const seen = look(x, y, run.world0);
    if (!seen) return;
    const first = run.first;
    if (first.type === 'placeEdge') {
      const side = faceZone(seen.pick);
      if (side === null || seen.pick.target === NO_CELL || keyY(seen.pick.target) !== run.level) return;
      const edge = edgeOf(seen.pick.target, side);
      if (edge === NO_CELL || run.done.has(edge)) return;
      run.done.add(edge);
      lays([{ type: 'placeEdge', edge, kind: first.kind }]);
      return;
    }
    const sample = planUse(tool(), seen.pick, { ...seen.ctx, world: run.world0 }).tries[0];
    const cell = sample && 'cell' in sample ? sample.cell : NO_CELL;
    if (cell === NO_CELL || cell === run.last || keyY(cell) !== run.level) return;
    for (const c of lineCells(run.last, cell)) {
      if (run.done.has(c)) continue;
      run.done.add(c);
      if (first.type === 'placeFloor') lays([{ type: 'placeFloor', cell: c, floor: first.floor }]);
      else if (first.type === 'placeBlock') {
        const place: Edit = { type: 'placeBlock', cell: c, kind: first.kind, color: run.color, from: null };
        // A run through trees takes their places.
        lays(treeSwap(game.world, game.terrain, place) ?? [place]);
      }
    }
    run.last = cell;
  };

  // ── Shift-drag with Raise, Dig or Level: a stroke (shaping the land) ───
  // Each column changes at most once per stroke, and the whole stroke is one
  // undo step. Columns gathered while the pointer moves are applied once per
  // frame, in one edit, so a fast stroke over twenty columns costs one
  // resolve and one rebuild a frame rather than one per pointer event.
  let stroke: {
    item: ItemId;
    /** The town when the stroke began: the pointer is picked against it, so the ground does not move under it. */
    world0: World;
    terrain0: Terrain;
    /** Level: the height of the column the stroke began on. */
    levelTo: number;
    brush: number;
    done: Set<number>;
    pending: number[];
    last: { x: number; z: number };
    /** Why some of the stroke could not be done (told once, when it ends). */
    refused: string;
    at: [number, number];
  } | null = null;

  const strokeAt = (x: number, y: number): Pick | null => (stroke ? pickCell(view.screenToRay(x, y), stroke.world0, stroke.terrain0) : null);

  const strokeAdd = (cols: readonly number[]): void => {
    if (!stroke) return;
    for (const c of cols) {
      if (stroke.done.has(c)) continue;
      stroke.done.add(c);
      stroke.pending.push(c);
    }
  };

  /** Applies the columns gathered since the last frame, as one edit (the player's own). Refusals are noted and told once, at the end. */
  const flushStroke = (): void => collector.hand(flushStrokeNow);
  const flushStrokeNow = (): void => {
    if (!stroke || stroke.pending.length === 0) return;
    const cols = stroke.pending;
    stroke.pending = [];
    if (stroke.item === 'level') {
      // Level goes all the way to the stroke's height (design section 6, as the name promises).
      const level = levelSteps(game.world, game.terrain, cols, stroke.levelTo);
      if (level.edits.length > 0) handGame.editAll(level.edits);
      const h = game.terrain.height;
      if (cols.some((c) => h[c] !== stroke!.levelTo)) stroke.refused ||= level.reason;
      return;
    }
    const e: Edit = stroke.item === 'raise' ? { type: 'land', up: cols, down: [] } : { type: 'land', up: [], down: cols };
    const v = handGame.edit(e);
    if (!v.ok) stroke.refused ||= v.reason;
  };

  const strokeStart = (x: number, y: number): boolean => {
    const seen = look(x, y);
    if (!seen) return false;
    const { x: cx, z: cz } = landColumn(seen.pick);
    const brush = heldLength() ?? 1;
    const levelTo = game.terrain.height[columnIndex(cx, cz)]!;
    setGhost(null, '');
    game.begin();
    stroke = { item: tray.state.item, world0: game.world, terrain0: game.terrain, levelTo, brush, done: new Set(), pending: [], last: { x: cx, z: cz }, refused: '', at: [x, y] };
    // The first dab is the brush where the stroke began.
    strokeAdd(brushAt(seen.pick, brush));
    flushStroke();
    return true;
  };

  const strokeMove = (x: number, y: number): void => {
    if (!stroke) return;
    const pick = strokeAt(x, y);
    if (!pick) return;
    const { x: tx, z: tz } = landColumn(pick);
    // Every column between the last sample and this one, so a fast stroke leaves no gaps.
    const from = key(stroke.last.x, 0, stroke.last.z);
    const steps = tx === stroke.last.x && tz === stroke.last.z ? [] : lineCells(from, key(tx, 0, tz));
    for (const c of steps) {
      const at: Pick = { ...pick, cell: key(keyX(c), keyY(pick.cell), keyZ(c)), point: [keyX(c) + (pick.point[0] - tx), pick.point[1], keyZ(c) + (pick.point[2] - tz)] };
      strokeAdd(brushAt(at, stroke.brush));
    }
    strokeAdd(brushAt(pick, stroke.brush));
    stroke.last = { x: tx, z: tz };
    stroke.at = [x, y];
  };

  const strokeEnd = (): void => {
    flushStroke();
    const told = stroke?.refused;
    const at = stroke?.at;
    stroke = null;
    game.end();
    if (told && at) refuse(told, at[0], at[1]);
  };

  // ── the pointer ────────────────────────────────────────────────────────
  /** A press on the town while a pop-up is open only closes it: that click builds nothing. */
  let dismissing = false;
  /** The press that is going on is an Alt-click with the mouse: it copies a look instead of building. */
  let copying = false;
  /** `press`: by a press on the town (Empire's Almanac stays open: Slice 04c). */
  const closePopups = (press = false): boolean => {
    const menuWasOpen = menu.isOpen;
    menu.close();
    const lightsWasOpen = lightsUi?.closeAll(press ? { press } : undefined) ?? false;
    return tray.closePopups() || menuWasOpen || lightsWasOpen;
  };
  /** Closes everything that is open (menu, pop-ups, sliders, the guide); true if anything was. */
  const closeAll = (): boolean => {
    let any = false;
    for (const s of sliders) {
      any ||= s.isOpen;
      s.close();
    }
    any = closePopups() || any;
    return guide.close() || any;
  };
  const onCanvasDown = (e: PointerEvent): void => {
    recentre = null;
    // (Home 43) Empire, a piece in hand: the press puts the card away and the piece is laid all the same. That click did nothing, and said nothing.
    dismissing = closePopups(true) && !(lightsUi && !tray.state.idle && !isToolId(tray.state.item));
    copying = e.altKey && e.pointerType === 'mouse' && e.button === 0;
    lastUse.shift = e.shiftKey;
  };

  /** Alt-click (design section 7, "Copy a look"): the block's kind, colour and style go into the hand. */
  const copyAt = (x: number, y: number): void => {
    const seen = look(x, y);
    const copied = seen && copyLook(seen.pick, seen.ctx);
    if (!copied) return;
    tray.select(copied.item);
    tray.setSwatch(copied.swatch);
    tray.setStyle(copied.style);
  };
  canvas.addEventListener('pointerdown', onCanvasDown, { capture: true });

  /** The interface is put away (Interface.hud.hide): a job or the helm has the screen. */
  let hudHidden = false;
  /** Where a painted run's pointer last was. */
  let runAt: [number, number] = [0, 0];
  // ── Empire: the camera moved as a map (./nav.ts) ───────────────────────
  // Made with the Empire interface and gone with it: while it is there the pointer is read as a map
  // (./gestures.ts 'map'), and the moves, keys, compass and names are its own. Free build never has one.
  const makeNav = (): Nav | null =>
    host.mapControls && view.nav
      ? createNav({
          view,
          canvas,
          root,
          quiet: () => hudHidden || dismissing || fly.active || growth.active || forum?.isOpen === true,
          homeCamera: () => host.homeCamera?.(),
          size: (by) => changeLength(by),
          moved: () => {
            recentre = null;
          },
        })
      : null;
  const sink: GestureSink = {
    use(x, y) {
      if (dismissing || hudHidden) return;
      if (growth.active) return growth.skip();
      if (copying) return copyAt(x, y);
      // Empire: a click on the flat map is the chart's (its card), never the town's hidden under it.
      if (nav?.charting) return;
      // Empire: X held, a click erases (what a right click did in Free build), whatever is in hand.
      if (nav?.erasing) {
        eraseAt(x, y);
        return;
      }
      // Empire (Home 17): nothing in hand (or Auto, or Home 41: a piece she has no Block left for), a click on a tree she may
      // fell chops it down with the axe (./lights/index.ts `axeOn`).
      if (lightsUi?.chop && (tray.state.idle || !isToolId(tray.state.item)) && lightsUi.chop(x, y, treePick)) return;
      // Empire on the one world: a ripe bubble under the click is gathered, not built on (the town's taps).
      if (lightsUi && (tray.state.idle || !isMischiefTool(tray.state.item))) {
        if (lightsUi.tap(view.stage, view.screenToRay(x, y))) return;
      }
      if (tray.state.idle) {
        // Just looking: a click does nothing. (Home 40: on a phone it points at a building of hers, for the turn button.)
        const s = lightsUi && coarse() ? standingAt(x, y) : null;
        tapped = s && lightsUi?.turns?.(s.kind) ? s : null;
        // (Home 41) A thumb beside a tree, on bare ground: that tree. After the bubbles, which it would else take the tap from.
        if (lightsUi && coarse() && !s) lightsUi.chop?.(x, y, treePick, true);
        showStepper();
        return;
      }
      const item = tray.state.item;
      if (isMischiefTool(item)) {
        lastUse = { ...lastUse, x, y };
        const pick = look(x, y)?.pick ?? null;
        if (mischief.use(item, pick, { shift: lastUse.shift })) tally(`mischief_${item}`);
        return;
      }
      const seen = look(x, y);
      if (!seen) return;
      const length = heldLength();
      handAt = [seen.pick.point[0], seen.pick.point[1], seen.pick.point[2]];
      // Empire (Sea 28): a click on a pale square of the shipyard's next part lays the whole part, as one undo step.
      const part = lightsUi?.partRun?.(x, y) ?? null;
      const done = collector.hand(() => {
        if (isWorkItem(item)) {
          const s = stampAt(item, seen);
          if (!s) return false;
          if (s.no) {
            refuse(kit?.noWorksLine(s.no) ?? s.refusal ?? '', x, y);
            return false;
          }
          // The whole of it or nothing (never a house without its kiln).
          if (!lightsUi?.canLay(s.edits) || handGame.editAll(s.edits) === 0) {
            refuse('', x, y);
            return false;
          }
          laidWorks = s;
          return true;
        }
        const first = part && part.length > 1 ? planUse(tool(), seen.pick, seen.ctx).tries[0] : undefined;
        if (part && first?.type === 'placeBlock') {
          // (One colour for the whole part, the clicked square's, so its Houses stand as one house.)
          const color = first.color === 'auto' ? bareGroundColor(game.world.seed, first.cell, first.kind) : first.color;
          const placed = handGame.editRun(part.map((cell) => ({ ...first, cell, color, from: null })));
          if (placed === 0) refuse('', x, y);
          return placed > 0;
        }
        if (length !== null && length > 1 && !isLandTool(item)) {
          placeRun(x, y, seen, length);
          return true;
        }
        if (item === 'erase') {
          const plan = erasing(x, y);
          return plan !== null && givingBack(() => perform(plan, x, y));
        }
        return perform(planUse(tool(), seen.pick, seen.ctx), x, y);
      });
      if (!done) return;
      lightsUi?.works?.laid(item, laidWorks?.house ?? seen.pick.target, laidWorks?.good);
      laidWorks = null;
      tally('uses');
      tally(`use_${item}`);
      if (!isToolId(item)) builtByHand(item);
      if (!isToolId(item) && !isLandTool(item)) {
        tutorial.placed(pieceTop(seen.pick.target));
        dots.placed();
        forumNudge();
      }
      if (item === 'erase') tutorial.undone();
    },
    erase(x, y) {
      // Empire too: a right click (no drag) erases what is under it; a right drag turns the view and never
      // reaches here. Over the flat map nothing is aimed at, so nothing is erased.
      if (dismissing || hudHidden || nav?.charting) return;
      if (growth.active) return growth.skip();
      // Empire (Sea 29): a right click on a ship of hers opens her card. (Home 17: trees are chopped by a left click.)
      const seen = look(x, y, game.world, false);
      if (lightsUi?.fell?.(seen?.pick.hit === 'block' ? seen.pick.cell : null, x, y)) return;
      // Free build, nothing in hand: just looking, no erasing by a stray right click or long press. (Home 40) In Empire a
      // right click takes back what she built, whatever is in hand.
      if (tray.state.idle && (!lightsUi || coarse())) return;
      if (eraseAt(x, y, tray.state.idle)) tutorial.undone();
    },
    orbit(dx, dy) {
      if (hudHidden) return;
      recentre = null;
      if (nav) return nav.orbit(dx, dy);
      view.orbit(-dx * INPUT.orbitYaw, dy * INPUT.orbitPitch);
    },
    pan(dx, dy) {
      if (hudHidden) return;
      recentre = null;
      if (nav) return nav.pan(dx, dy);
      view.pan(dx, dy);
    },
    zoom(factor, x, y) {
      if (hudHidden) return;
      recentre = null;
      if (nav) nav.zoom(factor, x, y);
      else view.zoomBy(factor, x, y);
      if (hoverAt) ghostPace.want();
    },
    scroll: scrollLength,
    scheme: () => (nav ? 'map' : 'build'),
    twist(degrees, x, y) {
      if (hudHidden || !nav) return;
      recentre = null;
      nav.twist(degrees, x, y);
    },
    fling(vx, vy) {
      if (!hudHidden) nav?.fling(vx, vy);
    },
    hover(x, y) {
      if (hudHidden) return;
      // (Over the flat map nothing is aimed at: the island under it is hidden.)
      if (nav?.charting) return sink.hoverEnd();
      hoverAt = { x, y };
      lightsUi?.hover(x, y, treePick);
      if (handHeld()) canvas.style.cursor = hand.hover(x, y) ? 'grab' : '';
      ghostPace.want();
    },
    hoverEnd() {
      lightsUi?.hover(null);
      hand.hoverEnd();
      hoverAt = null;
      shownRun = null;
      setGhost(null, '');
      showCount();
    },
    // A land tool held: a drag that starts on the land shapes it; one that starts on the sea turns the view.
    dragPaints(x, y) {
      if (hudHidden || nav?.charting || tray.state.idle || !isLandTool(tray.state.item) || growth.active || dismissing || copying) return false;
      const seen = look(x, y);
      return seen !== null && seen.pick.hit !== 'water';
    },
    runStart(x, y) {
      if (hudHidden || nav?.charting || dismissing || growth.active || copying || tray.state.idle || !paintsRuns(tray.state.item)) return false;
      if (isLandTool(tray.state.item)) return strokeStart(x, y);
      const seen = look(x, y);
      if (!seen) return false;
      const plan = planUse(tool(), seen.pick, seen.ctx);
      // A run that starts on a tree: the piece taking the tree's place sets the run.
      const first = plan.steps?.at(-1) ?? plan.tries[0];
      if (!first) return false;
      game.begin();
      lightsUi?.works?.painting(tray.state.item, x, y);
      handAt = [seen.pick.point[0], seen.pick.point[1], seen.pick.point[2]];
      const placed = collector.hand(() => perform(plan, x, y));
      if (placed && !isToolId(tray.state.item)) {
        tutorial.placed(pieceTop(seen.pick.target));
        dots.placed();
        forumNudge();
      }
      const cell = 'cell' in first ? first.cell : NO_CELL;
      run = {
        world0: seen.ctx.world,
        level: keyY(first.type === 'placeEdge' ? seen.pick.target : cell),
        first,
        last: cell,
        color: (placed && first.type === 'placeBlock' ? game.world.blocks.get(cell)?.color : undefined) ?? tray.state.swatch,
        done: new Set(first.type === 'placeEdge' ? [first.edge] : [cell]),
        wait: [],
        rest: 0,
      };
      return true;
    },
    grab(x, y) {
      if (hudHidden || nav?.charting || dismissing || copying || !handHeld()) return false;
      if (!hand.grab(x, y, coarse())) return false;
      canvas.style.cursor = 'grabbing';
      handRun = true;
      tally('mischief_hand');
      return true;
    },
    runMove(x, y) {
      runAt = [x, y];
      if (handRun) return hand.move(x, y);
      if (stroke) return strokeMove(x, y);
      lightsUi?.works?.painting(tray.state.item, x, y);
      collector.hand(() => runStep(x, y));
    },
    runEnd() {
      if (handRun) {
        handRun = false;
        if (hand.holding) hand.release();
        canvas.style.cursor = '';
        return;
      }
      if (stroke) return strokeEnd();
      flushRun(true);
      run = null;
      game.end();
      lightsUi?.works?.painting(null);
      // Empire: a run that ran out of blocks on the way says so once, at its end.
      lightsUi?.showRefusal(runAt[0], runAt[1]);
    },
    dragging(on) {
      canvas.style.cursor = on ? 'grabbing' : '';
      nav?.dragging(on);
    },
  };
  const detachPointer = attachPointer(canvas, sink);

  // ── back to the whole island (Escape with nothing open) ────────────────
  /** The glide to the view a new island opens on: from, to, and how far along (0 to 1). */
  let recentre: { from: CameraPose; to: CameraPose; t: number; at: number } | null = null;
  const RECENTRE_SECONDS = 0.8;
  const startRecentre = (to?: CameraPose): void => {
    const home = to ?? host.homeCamera?.();
    if (!home) return;
    const from = view.getCamera();
    // The shorter way round.
    const yaw = from.yaw + ((((home.yaw - from.yaw + 180) % 360) + 360) % 360) - 180;
    recentre = { from, to: { ...home, yaw }, t: 0, at: performance.now() };
  };
  const stepRecentre = (): void => {
    if (!recentre) return;
    const now = performance.now();
    recentre.t = Math.min(1, recentre.t + Math.min(0.1, (now - recentre.at) / 1000) / RECENTRE_SECONDS);
    recentre.at = now;
    const { from, to } = recentre;
    const k = recentre.t * recentre.t * (3 - 2 * recentre.t);
    const mix = (a: number, b: number): number => a + (b - a) * k;
    view.setCamera({
      yaw: mix(from.yaw, to.yaw),
      pitch: mix(from.pitch, to.pitch),
      zoom: Math.exp(mix(Math.log(from.zoom), Math.log(to.zoom))),
      target: [mix(from.target[0], to.target[0]), mix(from.target[1], to.target[1]), mix(from.target[2], to.target[2])],
    });
    if (recentre.t >= 1) recentre = null;
  };

  // ── the keyboard ───────────────────────────────────────────────────────
  /** Mouse buttons held down now: F does nothing in the middle of a drag. */
  let buttons = 0;
  const onButtons = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') buttons = e.buttons;
  };
  window.addEventListener('pointerdown', onButtons, true);
  window.addEventListener('pointerup', onButtons, true);
  const typing = (e: KeyboardEvent): boolean => {
    const target = e.target as HTMLElement | null;
    return !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
  };
  // Escape (design section 7, "Fly mode"): closes whatever is open; with nothing open, back to the
  // whole island. The piece in hand stays in hand. Taken before anything else hears it, because the
  // sliders and the guide close themselves on it and would leave nothing to tell it was open.
  // (While flying, fly mode takes Escape first.)
  const onEscape = (e: KeyboardEvent): void => {
    if (hudHidden) return;
    if (e.key !== 'Escape' || typing(e) || growth.active || fly.active) return;
    // Global Village open: Escape closes what is innermost there (a dialog, a post, the forum) and nothing else.
    if (forum?.isOpen) {
      e.stopPropagation();
      forum.back();
      return;
    }
    // Holding something in the Hand: it is put down, and nothing else happens.
    if (hand.holding) {
      hand.drop();
      canvas.style.cursor = '';
      return;
    }
    if (closeAll()) return;
    // (Home 06c) Esc on a card never moves the view: a card that closes itself on Escape (the shipyard's,
    // listening after this one) is left to do so.
    // (Sea 31, Derek 2026-12-16: "Sometimes I'll click Escape and it'll send me all the way back to the frigate at the
    // start.") Empire: Escape never moves the view at all. It glided to the opening view over the landing (the wreck in
    // chapter 1), so an Escape after leaving the helm (or one too many) threw the view across the world. H goes home.
    // (Home 30) With nothing open it puts the piece in hand back on the bar, so the next click opens what it lands on.
    // (Home 41) On the map it goes back to where the view was, as M does, and as it does on the map at a helm.
    if (nav) {
      if (nav.charting) nav.map();
      else tray.setIdle(true);
      return;
    }
    startRecentre();
  };
  window.addEventListener('keydown', onEscape, true);
  const onKey = (e: KeyboardEvent): void => {
    if (hudHidden) return;
    if (typing(e) || fly.active || forum?.isOpen) return;
    const key = e.key.toLowerCase();
    // (Fighting 48) In Empire F takes the plane on her runway up; without one it does nothing.
    if (lightsUi && key === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (buttons === 0 && !e.repeat && lightsUi.runway?.fly()) e.preventDefault();
      return;
    }
    // F takes off: what is open closes; a growing town goes on growing; not mid-drag.
    if (key === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) {
      if (buttons !== 0) return;
      e.preventDefault();
      fly.enter();
      return;
    }
    if (growth.active && !['shift', 'control', 'alt', 'meta'].includes(key)) {
      // Any key finishes a growing town at once (and does nothing else).
      e.preventDefault();
      growth.skip();
      return;
    }
    if (e.metaKey || e.ctrlKey) {
      if (key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redoNow();
        else undoNow();
      } else if (key === 'y') {
        e.preventDefault();
        redoNow();
      }
      return;
    }
    if (e.altKey) return;
    // (Home 19) R turns the Brickworks or the Factory in hand.
    if (key === 'r' && !e.repeat && turnWorks()) return;
    // (Home 40) With nothing in hand that turns, the building of hers the pointer is on.
    if (key === 'r' && !e.repeat && lightsUi && hoverAt && !nav?.charting && turnStanding(standingAt(hoverAt.x, hoverAt.y), hoverAt.x, hoverAt.y)) return;
    // (Home 31) B: the ship menu, in town as at the helm.
    if (key === 'b' && !e.repeat && lightsUi?.shipMenu?.ready() && !nav?.charting) return lightsUi.shipMenu.toggle();
    if (/^[0-9]$/.test(e.key)) tray.pickNumber(Number(e.key));
  };
  window.addEventListener('keydown', onKey);
  nav = makeNav();

  // The page itself never zooms: a pinch or Ctrl + scroll over the tray or a card does nothing (over the town it zooms the town).
  const noPageZoom = (e: Event): void => {
    if (e.type !== 'wheel' || (e as WheelEvent).ctrlKey) e.preventDefault();
  };
  window.addEventListener('wheel', noPageZoom, { passive: false });
  window.addEventListener('gesturestart', noPageZoom);

  // ── towns in and out ───────────────────────────────────────────────────
  const share = async (): Promise<void> => {
    const link = shareLink(game.world);
    if (link === null) {
      track('town_shared', { via: 'file' });
      downloadTown(game.world);
      feedback.toast(t('This town is too big for a link, so here it is as a file.'));
    } else if (await copyText(link)) {
      track('town_shared', { via: 'link' });
      feedback.toast(t('Link copied. Anyone who opens it gets a copy of this town.'));
    } else {
      track('town_shared', { via: 'link_box' });
      feedback.linkBox(t('Copy this link to share your town:'), link);
    }
  };
  const postcard = async (): Promise<void> => {
    const blob = await makePostcard(canvas, host.renderNow);
    if (blob) {
      track('postcard_saved');
      download(blob, 'little-city-postcard.png');
    } else feedback.toast(t('The postcard could not be made.'));
  };
  const openFile = async (file: File): Promise<void> => {
    const result = await readTownFile(file);
    if (result.ok) growth.stop();
    if (result.ok) track('town_file_opened');
    if (result.ok) host.openTown(result.world);
    else feedback.toast(result.reason);
  };
  const onDragOver = (e: DragEvent): void => {
    if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
  };
  const onDrop = (e: DragEvent): void => {
    const file = e.dataTransfer?.files[0];
    if (!file) return;
    e.preventDefault();
    void openFile(file);
  };
  window.addEventListener('dragover', onDragOver);
  window.addEventListener('drop', onDrop);

  // Shaping the land: the first time a land tool is picked, one line on how it is used.
  let landHintShown = false;
  try {
    landHintShown = localStorage.getItem(LAND_HINT_KEY) === 'seen';
  } catch {
    // No storage: the hint shows once per visit.
  }
  let toldIdle = false;
  tray.onChange((state) => {
    // Another tool (or none): whatever the Hand holds is put down.
    if (state.idle || state.item !== 'hand') {
      hand.drop();
      hand.hoverEnd();
    }
    // (Empire, Home 06b2: not when the Flag's own planting put the hand down; null in Free build.)
    if (state.idle && !toldIdle && !lightsUi?.quietHand) {
      toldIdle = true;
      feedback.toast(t('Nothing in hand: just look around. Pick a piece to build again.'));
    }
    if (!state.idle && isLandTool(tray.state.item) && !landHintShown) {
      landHintShown = true;
      feedback.toast(landHint(nav !== null));
      // (Empire writes no Free build key: seen for this visit only.)
      if (!lightsUi) {
        try {
          localStorage.setItem(LAND_HINT_KEY, 'seen');
        } catch {
          // as above
        }
      }
    }
    ghostKey = '';
    scrollSteps.reset();
    showStepper();
    offerLengthHint();
    updateGhost();
  });
  showStepper();

  // The very first visit, on an empty island: a town grows by itself (see welcome.ts). Not on a shared link,
  // a scenario or ?mischief (which grows its own).
  const firstVisit = ((): boolean => {
    const q = new URLSearchParams(location.search);
    // Never in Empire: its town is the player's from the first block (design 6.4).
    return !lightsUi && !q.has('scenario') && !q.has('mischief') && !q.has('post') && !location.hash.startsWith('#t=');
  })();
  const welcome = firstVisit
    ? maybeWelcome(root, {
        hasTown: () => !onlyStartingTrees(game.world, game.terrain),
        growTown: () => grow([], undefined, isPhone()),
        growing: () => growth.active,
        compact: () => (isPhone() ? tray.el : null),
        skip: () => growth.skip(),
        emptyIsland() {
          // The whole growth is one undo step: leave it where it is, and take it back.
          growth.stop();
          game.undo();
        },
        // The start card offers Empire too, where Empire is on offer (design 9.2).
        ...(empireOffered ? { empire: { label: t('Start an empire'), start: () => startEmpire('start-card') } } : {}),
      })
    : { waiting: false, townChanged() {}, grown() {}, dispose() {} };

  // ── the tutorial hand (./tutorial.ts) ──────────────────────────────────
  /** Where a piece just placed in a cell stands, its top (a block) or its face (a floor). */
  const pieceTop = (cell: CellKey): Vec3 =>
    cell === NO_CELL ? (handAt ?? [24, 1, 24]) : [keyX(cell) + 0.5, (keyY(cell) + (game.world.blocks.has(cell) ? 0.85 : 0)) * CELL_H, keyZ(cell) + 0.5];
  /** The screen area the hand may point into: clear of the corners, the tray and the words over it. */
  const roomy = (x: number, y: number): boolean => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const trayTop = tray.el.getBoundingClientRect().top || h;
    if (x < 40 || x > w - 40 || y < 150 || y > Math.min(h - 40, trayTop - 30)) return false;
    // The spot, and the room above it for the hand and its words, are the town (no card, no button).
    return [0, 50, 100].every((up) => document.elementFromPoint(x, y - up) === canvas);
  };
  /** A column by the town that is empty all round, on screen, in view, where a click would place. */
  const goodSpot = (x: number, z: number): Vec3 | null => {
    const world = game.world, terrain = game.terrain;
    if (!inColumnBounds(x, z)) return null;
    const h = terrain.height[columnIndex(x, z)] ?? 0;
    if (h <= 0) return null;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!inColumnBounds(x + dx, z + dz)) return null;
        const nh = terrain.height[columnIndex(x + dx, z + dz)] ?? 0;
        if (nh <= 0) return null;
        const c = key(x + dx, nh, z + dz);
        if (world.blocks.has(c) || world.floors.has(c)) return null;
      }
    }
    const at: Vec3 = [x + 0.5, h * CELL_H, z + 0.5];
    const [sx, sy] = view.worldToScreen(at);
    if (!roomy(sx, sy)) return null;
    const seen = look(sx, sy);
    if (!seen || seen.pick.hit !== 'terrain' || seen.pick.target !== key(x, h, z)) return null;
    return planUse(tool(), seen.pick, seen.ctx).tries.some((e) => game.can(e).ok) ? at : null;
  };
  /** The nearest good spot to the middle of what is built (or of the view, on an empty island). */
  const findSpot = (): Vec3 | null => {
    let cx = 0, cz = 0, n = 0;
    for (const [cell, b] of game.world.blocks) {
      if (b.kind === 'tree') continue;
      cx += keyX(cell);
      cz += keyZ(cell);
      n++;
    }
    if (n > 0) {
      cx = Math.round(cx / n);
      cz = Math.round(cz / n);
    } else {
      const mid = look(canvas.clientWidth / 2, canvas.clientHeight / 2);
      if (!mid) return null;
      cx = keyX(mid.pick.cell);
      cz = keyZ(mid.pick.cell);
    }
    for (let r = 1; r <= 14; r++) {
      const ring: [number, number, number][] = [];
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          // Nearer the viewer first (lower on the screen): the spot is in front of the town, not behind it.
          ring.push([cx + dx, cz + dz, view.worldToScreen([cx + dx + 0.5, 0, cz + dz + 0.5])[1]]);
        }
      }
      ring.sort((a, b) => b[2] - a[2]);
      for (const [x, z] of ring) {
        const at = goodSpot(x, z);
        if (at) return at;
      }
    }
    return null;
  };
  const tutorialParam = page.get('tutorial');
  const automatedPage = (navigator as { webdriver?: boolean }).webdriver === true;
  const tutorial = createTutorial({
    view,
    storage: store,
    // Not in Empire: its first requests teach it (design 6.3).
    enabled: !lightsUi && !scenarioPage && (!automatedPage || tutorialParam === 'on') && tutorialParam !== 'off',
    forced: tutorialParam === 'on',
    free: () =>
      !(host.visiting?.() ?? false) &&
      !growth.active &&
      !welcome.waiting &&
      !fly.active &&
      !menu.isOpen &&
      !guide.isOpen &&
      !(towns?.isOpen ?? false) &&
      !sliders.some((s) => s.isOpen) &&
      !tray.popupOpen &&
      !hand.holding &&
      !root.classList.contains('lc-flying'),
    canPlace: () => !tray.state.idle && !isToolId(tray.state.item) && !isLandTool(tray.state.item),
    canRemove: () => !tray.state.idle,
    spot: findSpot,
    stillGood: (at) => goodSpot(Math.floor(at[0]), Math.floor(at[2])) !== null,
    undoButton: () => (undoButton.disabled || undoButton.offsetParent === null ? null : undoButton),
    touch: isCoarsePointer,
  });
  root.append(unlockNotes.el, tutorial.el);

  // ── red dots on things to try (./dots.ts) ──────────────────────────────
  const dotsParam = page.get('dots');
  const dots = createDots({
    storage: store,
    // Not in a scenario or a browser test unless the address asks for them (?dots=on, ?dots=reset).
    enabled: !lightsUi && dotsParam !== 'off' && (dotsParam === 'on' || dotsParam === 'reset' || (!scenarioPage && !automatedPage)),
    reset: dotsParam === 'reset',
    known: {
      // The tutorial's place step over, or a building of the almanac built by hand: a piece has been placed.
      placed: tutorial.step !== 'place' || collector.built.size > 0,
      // A Mischief tool used before (its hints were shown): the drawer has been opened.
      mischief: ((): boolean => {
        try {
          const hints = JSON.parse(store?.getItem(MISCHIEF_HINTS_KEY) ?? '{}') as unknown;
          return typeof hints === 'object' && hints !== null && Object.keys(hints).length > 0;
        } catch {
          return false;
        }
      })(),
    },
    buttons: {
      almanac: guide.button,
      fly: fly.button,
      mischief: tray.el.querySelector<HTMLElement>('.lc-tab[data-drawer="mischief"]'),
      menu: menu.button,
      forum: forum?.button ?? null,
    },
    hidden: () => growth.active || welcome.waiting || tutorial.showing || fly.active || root.classList.contains('lc-flying'),
    almanacInMenu: () => phones.matches,
    inUse: () => ({ almanac: guide.isOpen, fly: fly.active, mischief: tray.state.drawer === 'mischief', forum: forum?.isOpen ?? false }),
    placed: () => tutorial.step !== 'place',
  });
  let lastFrame = performance.now();

  // ?mischief: straight to a grown town with the Mischief drawer open, to try it.
  const openMischief = (): void => {
    if (lightsUi || !new URLSearchParams(location.search).has('mischief')) return;
    if (!welcomeHasTown()) {
      grow();
      growth.skip(true);
    }
    tray.select('torch');
  };
  const welcomeHasTown = (): boolean => !onlyStartingTrees(game.world, game.terrain);

  const api: Interface = {
    el: root,
    tray,
    feedback,
    growth,
    guide,
    fly,
    hud: {
      hide(on) {
        if (on === hudHidden) return;
        hudHidden = on;
        if (on) {
          closeAll();
          hoverAt = null;
          shownRun = null;
          setGhost(null, '');
          showCount();
          hand.drop();
        }
        root.classList.toggle('lc-hud-hidden', on);
      },
      get hidden() {
        return hudHidden;
      },
    },
    forum,
    lights: lightsUi,
    dressed(dressing, shape) {
      collector.dressed(shape ?? game.shape, dressing);
      guide.dressed(dressing);
      fly.dressed(dressing);
      ghostPace.heavy();
      dressedThisFrame = true;
      const waiting = dressedWaiters;
      dressedWaiters = [];
      for (const run of waiting) run();
    },
    get gliding() {
      return recentre !== null;
    },
    glideTo(target, zoom) {
      const now = view.getCamera();
      startRecentre({ ...now, target: [target[0], target[1], target[2]], zoom: Math.max(now.zoom, zoom ?? 0) });
    },
    beforeRender() {
      ghostPace.frame(updateGhost, makeOn);
      showKeys();
    },
    frame() {
      stepRecentre();
      nav?.frame();
      for (const s of sliders) s.refresh();
      flushStroke();
      flushRun();
      // One heavy job per frame: a frame that carried a whole-town dressing leaves growth's edit for the
      // next one, which picks up the elapsed time, so the growth rate holds.
      if (!dressedThisFrame) growth.tick(performance.now());
      dressedThisFrame = false;
      markers.update(tray.state.item === 'change' && !tray.state.idle, game.world, game.terrain);
      const now = performance.now();
      tutorial.frame(Math.min(0.25, (now - lastFrame) / 1000));
      lastFrame = now;
      dots.frame();
      const visiting = host.visiting?.() ?? false;
      if (root.classList.contains('lc-visiting') !== visiting) root.classList.toggle('lc-visiting', visiting);
      forum?.frame();
      unlockNotes.frame();
      lightsUi?.frame();
      if (EMPIRE_BETA) askFrame();
    },
    sync() {
      worldVersion++;
      undoButton.disabled = !handGame.canUndo && (lightsUi !== null || !mischief.active);
      redoButton.disabled = !game.canRedo;
      showTime();
      showSeasons();
      collector.changed(game.shape);
      lightsUi?.changed();
      guide.townChanged();
      welcome.townChanged();
      if (hoverAt) ghostPace.want();
    },
    debug: () => ({
      item: tray.state.item,
      drawer: tray.state.drawer,
      swatch: tray.state.swatch,
      style: tray.state.style,
      styles: tray.styles.isOpen,
      time: host.time.holding,
      season: host.seasons?.seasonHolding ?? null,
      weather: host.seasons?.weatherHolding ?? null,
      ghost: ghost ? { show: [...ghost.show], shimmer: [...(ghost.shimmer ?? [])], refuse: ghost.refuse ?? null } : null,
      markers: markers.cells(),
      sound,
      length: heldLength(),
      run: shownRun && ghost ? shownRun.placed : null,
      guide: guide.isOpen,
      fly: fly.phase,
      recentring: recentre !== null,
      built: [...collector.built],
      unlocks: unlockNotes.showing(),
      tutorial: tutorial.debug(),
      dots: dots.debug(),
      lights: lightsUi?.debug() ?? null,
      nav: nav?.debug() ?? null,
    }),
    dispose() {
      window.clearTimeout(lengthHintTimer);
      window.clearTimeout(ghostTimer);
      phones.removeEventListener('change', fitPhone);
      offMischief();
      lightsUi?.dispose();
      nav?.dispose();
      mischief.dispose();
      growth.stop();
      fly.dispose();
      tray.styles.dispose();
      guide.dispose();
      welcome.dispose();
      detachPointer();
      canvas.removeEventListener('pointerdown', onCanvasDown, { capture: true });
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keydown', onEscape, true);
      window.removeEventListener('pointerdown', onButtons, true);
      window.removeEventListener('pointerup', onButtons, true);
      window.removeEventListener('wheel', noPageZoom);
      window.removeEventListener('gesturestart', noPageZoom);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
      view.setGhost(null);
      root.remove();
    },
  };
  api.sync();
  openMischief();
  return api;
}
