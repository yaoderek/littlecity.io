// Analytics (PostHog): how many come, who comes back, how long they play, what they do. Owner: Interface.
//
// Off unless the build carries a project key (VITE_POSTHOG_KEY, in .env.production); off in a
// scenario or with ?analytics=off; and off in dev and under automation (browser tests, captures)
// unless the URL says ?analytics=on. PostHog itself loads after the town is on screen; anything tracked before that
// waits in a queue. Nothing here touches the town.
//
// The events (keep this list and the PostHog dashboards in step):
//   town_opened       {how: shared | shared_visiting | saved | new}
//   playtime          {seconds, uses, use_<item>, erased, mischief_<tool>}: every 30 s of play (the tab on
//                     screen and some input in the last 3 minutes), and whatever is left when the tab hides.
//                     uses: clicks that did something with a piece or a land tool (use_<item> says which).
//                     Clicks are tallied into it rather than sent one by one. Also how it ran: fps (the usual
//                     frame), long_frames (per cent of frames over 50 ms), quality (the sharpness level, 0 best).
//   first_build       {seconds, item}: the first piece this visit placed by hand, and how long after the game appeared
//   piece_refused     {reason, item}: a click that could not be done and why (the first 20 of a visit)
//   building_earned   {role, grown}: a kind of building this browser had never seen, appearing after an
//                     edit (grown: a "grow a town" made it, not the player's hand)
//   building_unlocked {entry, role, group, built}: the player built one of the almanac's buildings by hand for the
//                     first time ever (src/ui/unlock.ts; role is the entry's role, or its id when the dressing proves it;
//                     built: how many they have built now)
//   tutorial_shown    {step: place | undo, touch}: the tutorial hand came up (src/ui/tutorial.ts), once per step a visit
//   tutorial_step     {step: placed | undone | moved-on | timed-out | rested, from, seconds, touch}: what the player
//                     did about it (moved-on: built on instead of undoing; rested: left alone, put away for the visit)
//   dot_cleared       {what: almanac | fly | mischief | grow | forum, after_unlock, on_screen}: the player first used a thing that
//                     carried a red dot (src/ui/dots.ts), or the Almanac after an unlock brought its dot back
//                     (after_unlock); on_screen: the dot was drawn at that moment (not hidden by a growing town)
//   town_grew         {blocks, grown}: this browser's biggest town passed 10, 25, 50, 100, 250, 500 or 1000 blocks
//   town_shared       {via: link | link_box | file}
//   postcard_saved, town_downloaded, town_file_opened, shared_town_kept, shared_town_left,
//   town_grown {new_island}, new_island, guide_opened (the Almanac), fly_started
// Global Village (src/ui/forum-button.ts, src/forum/; never with VITE_FORUM_URL empty):
//   forum_opened      {tab: top | new | mine}: the forum's button pressed
//   post_opened       a post opened (from the feed, a link to the post it was built on, Back to my town)
//   post_visited      {from?: link}: a post's town opened to look at (from: link, by ?post=<id>)
//   post_copied       a post's town made a town of the player's (from the post or the visit's banner)
//   post_published    {caption, built_on}: a town posted; caption: it said something; built_on: a copy of a post
//   post_liked, comment_posted, post_shared (the post's link copied or shown to copy)
//   forum_unreachable {where: top | new | mine | more | retry | post | link}: no answer from the server (once per opening)
//   forum_nudge       {action: shown | post | later}: "Nice town! Share it with Global Village?" after ten pieces by hand (once a town)
//   forum_away        {visits, likes, copies, comments}: "While you were away" shown on opening the game
// Little Empire (2026-12-29: a million events a month is all there is, so an hour of it is some twenty events):
//   empire_started      {from: menu | start-card, back}, empire_left
//   empire_milestone    {what, minutes, count}: the first time in a game (src/ui/lights/milestones.ts): lit:<lighthouse>,
//                       won:<wonder or place>, ship:<kind> launched, boss:<name> beaten; and sunk, each tenth ship lost.
//                       minutes: of play in this game
//   empire_ship_unlocked, empire_plane_built {kind}: once a kind
//   empire_feedback     {fun, confusing, from: menu | asked, and how far she has come}: the beta's form (src/ui/beta/form.ts)
//   empire_worker_given_up {why: shape | answer | failed}: the town worker was given up and the page works the towns out
//                       itself from then on, slower and with far more memory (src/app/town-worker.ts). Once a session (a tab, reloads and all) at most.
//   empire_loaded       {seconds, up, broke, page, fetched, ran, framed, drawn, hidden, tries, files, kb}: the beta's page was up after so long, or
//                       (up: false) left before it was, and where the time went (tools/empire-beta/start.js, once a visit)
//   empire_error        {message, at}: something in the page threw, or the graphics were lost; each once, three a page at most
//   empire_graphics     {back, after, last, idle, hidden, back_from}: after the graphics were lost: whether they came back within a minute,
//                       after how many seconds, and how things stood as they went (as in empire_crashed)
//   empire_crashed      {seconds, and how far she had come}: the page died while an empire was played (out of memory, mostly) and was
//                       opened again in the same tab. last: the eight steps before; heap: MB of the page's memory (Chrome, Edge); idle: seconds
//                       with no hand on it; hidden: it lay behind another tab (the browser may have put it away, no crash); back_from: seconds
//                       since it came back from that, -1 never. Who shuts the tab instead is not counted: there are more than these.
//   empire_journal      {part, from, to, steps, more, at, mission, area, idle, leaving, and how far she has come}: what she did, step by
//                       step with the time of each (./journal.ts): at 1 and 3 minutes, with each playtime, and as she leaves (then
//                       at: town | helm | map | film, mission and idle (s) say where she stopped). more: steps left out
//   (building_earned is not sent there: a new empire's world has most kinds already, and each was told at the first house)
//   playtime            every 5 minutes there, with how far she has come (minutes, gold, blocks, lights, won, ships, best,
//                       sunk), and what is frequent counted into it: n_<event> for every other empire_* event the code tells
//                       (n_bought, n_refused, n_gear_fitted, n_dock_card …). No $autocapture clicks.
// While an empire is played every event also carries mode: empire (playMode); Free build's events are as they were.
// Every event carries build, lang (the language the game is shown in, src/i18n), touch, and (for telling slow devices apart) gpu, cores and memory.
// PostHog adds its own: $pageview, $pageleave, $web_vitals, clicks on the interface (autocapture), and session
// replays (desktops only, and not slow ones, with the town in them; in an empire none, but ?replay=1 records its first ten minutes).
//
// A share link carries the whole town in the URL fragment (#t=...): it is cut from every URL sent.

import { currentLang } from '@/i18n';
import { justNow, sendJournal, startJournal, step } from './journal';
import type { CaptureResult, PostHog } from 'posthog-js';
import type { ShapePlan } from '@/resolve/plan';

type Props = Record<string, string | number | boolean>;

const KEY = (import.meta.env.VITE_POSTHOG_KEY as string | undefined)?.trim();
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined)?.trim() || 'https://us.i.posthog.com';
/** The commit the build came from (tools/deploy-pages.sh sets it), so versions can be compared. */
const BUILD = (import.meta.env.VITE_BUILD as string | undefined) ?? 'dev';

/** Seconds of play per playtime event. */
const PING = 30;
/** (2026-12-29) The same in an empire, which is played for hours: five minutes. */
const EMPIRE_PING = 300;
/** Of an empire's own events, those worth one each; every other is counted into the next playtime event (`n_<event>`). */
const EMPIRE_OWN: ReadonlySet<string> = new Set(['empire_started', 'empire_left', 'empire_milestone', 'empire_ship_unlocked', 'empire_plane_built', 'empire_worker_given_up', 'empire_error', 'empire_graphics', 'empire_crashed']);
/** Seconds of an empire that ?replay=1 records. */
const REPLAY = 600;
/** No input for this long and the clock stops (someone who walked away from an open tab). */
const IDLE = 180;
const SIZES = [10, 25, 50, 100, 250, 500, 1000];
const ROLES_KEY = 'lc-analytics-roles';
const SIZE_KEY = 'lc-analytics-size';

let on = false;
let ph: PostHog | null = null;
const queue: [string, Props | undefined][] = [];
const tallies = new Map<string, number>();
let growing: () => boolean = () => false;
/** What draws the town (`chip`). */
let gpuName = '';
/** 'empire' while an empire is played (every event says so); null: never set, as Free build always was. */
let mode: 'free' | 'empire' | null = null;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function remember(key: string, value: string): void {
  try {
    storage()?.setItem(key, value);
  } catch {
    // Storage full or refused: it is only forgotten next time.
  }
}

/** Sends an event (or queues it until PostHog has loaded). Does nothing when analytics is off. */
export function track(event: string, props?: Props): void {
  if (!on) return;
  if (mode === 'empire' && event !== 'first_build') step([event.replace(/^empire_/, ''), ...Object.values(props ?? {}).slice(0, 3)].join(' ').slice(0, 80));
  if (event.startsWith('empire_') && !EMPIRE_OWN.has(event)) return tally(`n_${event.slice(7)}`);
  if (ph) ph.capture(event, props);
  else queue.push([event, props]);
}

/** An event sent once a session at most: not again in this tab, however often the page is loaded. */
export function trackOnce(event: string, props?: Props): void {
  if (!on) return;
  try {
    if (sessionStorage.getItem(`lc-told-${event}`)) return;
    sessionStorage.setItem(`lc-told-${event}`, '1');
  } catch {
    // Storage refused: once a page, then.
  }
  track(event, props);
}

/** Counts something frequent into the next playtime event instead of sending it on its own. */
export function tally(name: string, n = 1): void {
  if (!on) return;
  tallies.set(name, (tallies.get(name) ?? 0) + n);
  if (mode === 'empire' && !/^(n_|uses$)/.test(name)) step(name.replace(/^use_/, ''));
}

/** The way of playing, carried on every event from now on (called by the interface in Empire, and when it is left). */
export function playMode(m: 'free' | 'empire'): void {
  // (Put on each event as it goes, in `scrub`, never registered: PostHog keeps what is registered in the browser, and the
  // beta's page would leave 'empire' on every event of the live game after it.)
  mode = m;
}

/** Lets the town's changes say whether "grow a town" made them. */
export function watchGrowth(isGrowing: () => boolean): void {
  growing = isGrowing;
}

/** The device could hardly draw the town: it is spared the recorder (its pictures of the canvas, its watching). */
let slow = false;
export function slowDevice(): void {
  if (slow) return;
  slow = true;
  ph?.stopSessionRecording();
}

/** The chip's name out of what a browser says of its graphics ("ANGLE (Intel, Intel(R) UHD Graphics 620 …)"). */
export function chip(gpu: string): string {
  const angle = /^ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?(.*?)(?: Direct3D| \(0x|, |\)$)/.exec(gpu);
  return (angle?.[1] ?? gpu).slice(0, 48);
}

// ── how it runs ──────────────────────────────────────────────────────────
/** Frames since the last playtime event, by their length in 4 ms steps. */
const STEP = 4;
const frames = new Uint32Array(64);
let level = 0;
/** Once a frame: how long since the last (ms), and the sharpness level it was drawn at. */
export function frameDrawn(gap: number, quality: number): void {
  if (!on || gap > 2000) return; // a hidden tab
  frames[Math.min(frames.length - 1, Math.max(0, Math.round(gap / STEP)))]!++;
  level = quality;
}

/** The usual frame's rate and the share of long frames, and starts counting over. */
function running(): Props {
  let all = 0, long = 0;
  for (let i = 0; i < frames.length; i++) {
    all += frames[i]!;
    if (i * STEP > 50) long += frames[i]!;
  }
  if (all < 30) return {};
  let half = 0, median = 0;
  while (half * 2 < all) half += frames[median++]!;
  frames.fill(0);
  return { fps: Math.round(1000 / Math.max(STEP, (median - 1) * STEP)), long_frames: Math.round((long / all) * 100), quality: level };
}

// ── finding one's way ────────────────────────────────────────────────────
let opened = 0;
let built = false;
let refusals = 0;
/** A piece went down by the player's own hand. */
export function builtByHand(item: string): void {
  if (built) return;
  built = true;
  track('first_build', { seconds: Math.round((performance.now() - opened) / 1000), item });
}
/** A click that could not be done. */
export function refused(reason: string, item: string): void {
  if (refusals++ < 20) track('piece_refused', { reason, item });
}

/** Turns analytics on for this page, if it should be. Call once, after the town is set up. */
export function startAnalytics(opts: { scenario: boolean; gpu?: string }): void {
  gpuName = chip(opts.gpu ?? '');
  const asked = new URLSearchParams(location.search).get('analytics');
  const automated = (navigator as { webdriver?: boolean }).webdriver === true;
  if (on || !KEY || asked === 'off' || opts.scenario) return;
  // ?analytics=on is how a test or a developer turns it on where it would otherwise stay off.
  if (asked !== 'on' && (automated || !import.meta.env.PROD)) return;
  on = true;
  opened = performance.now();
  // (Off unless the address asks for it: what it costs a game is measured before anyone is given it.)
  const replayed = new URLSearchParams(location.search).get('replay') === '1';
  if (mode === 'empire') {
    startJournal((p, leaving) => {
      const props = { ...p, ...standsNow() };
      if (ph) ph.capture('empire_journal', props, leaving ? { transport: 'sendBeacon' } : undefined);
      else queue.push(['empire_journal', props]);
    });
    watchEmpire();
  }
  startClock();
  const load = (): void => {
    import('posthog-js')
      .then(({ default: posthog }) => {
        // Replays are recorded on desktops (a fine pointer) only, and not on slow ones: a phone is spared the recorder altogether (its
        // download, its watching of the page, the pictures and their upload). Phones still send events.
        //
        // A desktop replay carries the town (a WebGL canvas) as two pictures a second.
        // This works because the renderer made its WebGL context before PostHog loaded: the recorder forces
        // preserveDrawingBuffer only on contexts made after it, and for a context it saw being made without
        // it, it clears the canvas before each picture (a blank frame, and a flicker in the game). So nothing
        // may call canvas.getContext('webgl2') on the town's canvas while the game runs; the renderer's own
        // renderer.getContext() is fine. Each picture is taken in a frame callback after the game's own,
        // while the frame just drawn is still in the canvas.
        const desktop = window.matchMedia('(pointer: fine)').matches;
        posthog.init(KEY, {
          api_host: HOST,
          defaults: '2026-05-30',
          persistence: 'localStorage',
          person_profiles: 'always',
          respect_dnt: true,
          before_send: scrub,
          // PostHog drops browsers that look automated; a test that asked for analytics wants its events.
          opt_out_useragent_filter: asked === 'on',
          // (Nor in an empire: two pictures of its canvas a second, for hours, is memory it has not got.)
          disable_session_recording: !desktop || slow || (mode === 'empire' && !replayed),
          session_recording: {
            maskAllInputs: true,
            captureCanvas: { recordCanvas: true, canvasFps: 2, canvasQuality: '0.4' },
          },
        });
        const nav = navigator as { hardwareConcurrency?: number; deviceMemory?: number };
        posthog.register({ build: BUILD, lang: currentLang(), touch: !desktop, gpu: gpuName, cores: nav.hardwareConcurrency ?? 0, memory: nav.deviceMemory ?? 0 });
        ph = posthog;
        if (mode === 'empire' && replayed) setTimeout(() => posthog.stopSessionRecording(), REPLAY * 1000);
        for (const [event, props] of queue.splice(0)) posthog.capture(event, props);
      })
      .catch(() => {
        // Blocked (an ad blocker) or offline: analytics stays off for this page.
        on = false;
        queue.length = 0;
      });
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 4000 });
  else setTimeout(load, 1500);
}

/** Cuts a share link's town out of a URL. */
function cut(v: unknown): unknown {
  if (typeof v !== 'string') return v;
  const at = v.indexOf('#t=');
  return at < 0 ? v : v.slice(0, at);
}

/** Every URL in an event without a share link's town (exported for the test). */
export function scrub(r: CaptureResult | null): CaptureResult | null {
  if (!r) return r;
  // (An empire is hours of clicks: PostHog's own event for each is left out of it.)
  if (mode === 'empire' && (r.event === '$autocapture' || r.event === '$rageclick' || r.event === '$dead_click')) return null;
  if (mode && r.properties) r.properties.mode = mode;
  for (const bag of [r.properties, r.$set, r.$set_once]) {
    if (!bag) continue;
    for (const k of Object.keys(bag)) bag[k] = cut(bag[k]);
  }
  return r;
}

// ── when an empire breaks ────────────────────────────────────────────────
const ALIVE_KEY = 'lc-empire-alive';
/** What went wrong last time in this tab, if the page never got to say goodbye (exported for the test). */
export function diedPlaying(store: Pick<Storage, 'getItem' | 'removeItem'>): Props | null {
  try {
    const left = store.getItem(ALIVE_KEY);
    if (!left) return null;
    store.removeItem(ALIVE_KEY);
    return JSON.parse(left) as Props;
  } catch {
    return null;
  }
}

/** Tells of a crash the last time, and of what throws from now on. */
function watchEmpire(): void {
  let store: Storage;
  try {
    store = window.sessionStorage;
  } catch {
    return;
  }
  const died = diedPlaying(store);
  if (died) track('empire_crashed', died);
  const since = performance.now();
  const standing = (): Props => {
    const { back, ...now } = justNow();
    return { ...now, back_from: back };
  };
  const alive = (): void => {
    try {
      const heap = (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
      store.setItem(ALIVE_KEY, JSON.stringify({ seconds: Math.round((performance.now() - since) / 1000), ...standsNow(), ...standing(), ...(heap ? { heap: Math.round(heap / 1e6) } : {}) }));
    } catch {
      // Storage refused, or the empire is not up yet: a crash now goes untold.
    }
  };
  setInterval(() => {
    if (document.visibilityState === 'visible') alive();
  }, 5000);
  // (As it is hidden, too: the record says so then.)
  document.addEventListener('visibilitychange', alive);
  window.addEventListener('pagehide', () => {
    try {
      store.removeItem(ALIVE_KEY);
    } catch {
      // As above.
    }
  });
  const told = new Set<string>();
  const tell = (message: string, at: string): void => {
    if (told.size >= 3 || told.has(message) || /ResizeObserver|^Script error/.test(message)) return;
    told.add(message);
    track('empire_error', { message: message.slice(0, 200), at: at.slice(0, 300) });
  };
  // (Only the game's own files: a browser's extensions throw too.)
  const ours = (at: string): boolean => at.includes(location.origin);
  window.addEventListener('error', (e) => {
    const at = (e.error as Error | null)?.stack ?? e.filename ?? '';
    if (ours(at)) tell(e.message, at);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const why = e.reason as Error | null, at = why?.stack ?? '';
    if (ours(at)) tell(String(why?.message), at);
  });
  let lost: { at: number; how: Props; wait: number } | null = null;
  const settled = (back: boolean): void => {
    if (!lost) return;
    window.clearTimeout(lost.wait);
    track('empire_graphics', { back, after: Math.round((performance.now() - lost.at) / 1000), ...lost.how });
    lost = null;
  };
  // (The town's own canvas; once a page, as the error is.)
  let graphicsTold = false;
  window.addEventListener('webglcontextlost', () => {
    if (!graphicsTold) lost = { at: performance.now(), how: standing(), wait: window.setTimeout(() => settled(false), 60_000) };
    graphicsTold = true;
    tell('graphics lost', '');
  }, true);
  window.addEventListener('webglcontextrestored', () => settled(true), true);
}

// ── playtime ─────────────────────────────────────────────────────────────
/** Seconds of play not yet sent. */
let played = 0;
let lastInput = 0;
let lastTick = 0;

function startClock(): void {
  lastInput = lastTick = performance.now();
  const touched = (): void => {
    lastInput = performance.now();
  };
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) window.addEventListener(type, touched, { passive: true, capture: true });
  // The time between ticks, not the number of ticks: a busy page (a slow phone) ticks late. A gap of
  // more than 15 s is a computer that was asleep, and counts as nothing.
  setInterval(() => {
    const now = performance.now();
    const step = (now - lastTick) / 1000;
    lastTick = now;
    if (step > 15 || document.visibilityState !== 'visible' || now - lastInput > IDLE * 1000) return;
    played += step;
    if (played >= (mode === 'empire' ? EMPIRE_PING : PING)) ping(false);
  }, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') ping(true);
    else lastTick = performance.now();
  });
  window.addEventListener('pagehide', () => ping(true));
}

/** (2026-12-29) How far her empire has come, on each of its playtime events: where players stop is read off the last. */
let standing: (() => Props) | null = null;
export function empireStands(read: () => Props): void {
  standing = read;
}

/** How far she has come, now. */
export const standsNow = (): Props => standing?.() ?? {};

/**
 * The beta's feedback form (src/ui/beta/form.ts): sent on its own and answered for, so the player knows whether it went (PostHog's
 * own sending says nothing of an ad blocker). Asked for by the player: it goes whether or not the page's analytics is on.
 */
export async function sendFeedback(said: Props): Promise<boolean> {
  if (!KEY) return false;
  const nav = navigator as { hardwareConcurrency?: number; deviceMemory?: number };
  try {
    const answer = await fetch(`${HOST}/i/v0/e/`, {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        api_key: KEY,
        event: 'empire_feedback',
        distinct_id: ph?.get_distinct_id() ?? `feedback-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
        properties: { ...standsNow(), ...said, mode: 'empire', build: BUILD, lang: currentLang(), browser: navigator.userAgent, gpu: gpuName, cores: nav.hardwareConcurrency ?? 0, memory: nav.deviceMemory ?? 0 },
      }),
    });
    return answer.ok;
  } catch {
    return false;
  }
}

function ping(leaving: boolean): void {
  const seconds = Math.round(played);
  // (In an empire a glance at another tab is no event of its own: what was played waits for the next.)
  if (leaving && mode === 'empire' && seconds < 20) return;
  if (seconds === 0 && tallies.size === 0) return;
  const props: Props = { seconds, ...running(), ...Object.fromEntries(tallies), ...(mode === 'empire' ? standing?.() : {}) };
  played = 0;
  tallies.clear();
  if (mode === 'empire' && !leaving) sendJournal(false);
  // Leaving: a beacon, which the browser still sends after the page has gone.
  if (ph) ph.capture('playtime', props, leaving ? { transport: 'sendBeacon' } : undefined);
  else queue.push(['playtime', props]);
}

// ── what the town has come to ────────────────────────────────────────────
let seenRoles: Set<string> | null = null;
let biggest = -1;

/**
 * The town on screen changed. `edited`: an edit changed it (the player's hand, or a growing town), as
 * opposed to a town being opened, an undo or a redo: only an edit counts as earning something.
 */
export function townShown(shape: ShapePlan, edited: boolean): void {
  if (!on) return;
  const store = storage();
  if (seenRoles === null) {
    seenRoles = new Set(store?.getItem(ROLES_KEY)?.split(',').filter(Boolean) ?? []);
    biggest = Number(store?.getItem(SIZE_KEY)) || 0;
  }
  const grown = growing();
  let newRoles = false;
  for (const { role } of shape.roles.values()) {
    if (seenRoles.has(role)) continue;
    seenRoles.add(role);
    newRoles = true;
    if (edited && mode !== 'empire') track('building_earned', { role, grown });
  }
  if (newRoles) remember(ROLES_KEY, [...seenRoles].join(','));
  const blocks = shape.world.blocks.size;
  if (blocks > biggest) {
    if (edited) for (const size of SIZES) if (size > biggest && size <= blocks) track('town_grew', { blocks: size, grown });
    biggest = blocks;
    remember(SIZE_KEY, String(blocks));
  }
}
