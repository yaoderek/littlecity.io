// The opening (Home 04 to 16; Slice 07): once, for a new Empire. Owner: Slice.
//
// A drawn film (./trailer/: its clock is ./trailer/beats.ts): a great lamp's beam goes round over black water and one small boat, finds
// what stands in the water about her, and goes out; the storm; one wave. The paper goes white, and is washed away from the game's own
// beach: the wreck, the two, the morning, the title. The eye comes down to the town's own view and the game begins, no cut.
//
// The film is on a canvas of its own, and while it covers the page the game's picture is not drawn (render/sea-storm.ts setCovered).
// The beach under it is made ready first, under the night's veil, as it always was; then it waits (./storm.system.ts, Home's: the wreck,
// the two and the hand-over are as they were).
//
// A tap or a key after the first second brings the paper over it at once and goes on from the morning; in the morning it takes the
// rest to the hand-over in HURRY seconds. Reduced motion: the still night, no storm, the morning (./trailer/beats.ts calmly).
//
// Loaded only by src/app/lights.ts for a new Empire (its own chunk). `&openingAt=<seconds>` holds the film at one moment (for pictures;
// `__lcOpening.seek(t)` then moves it). `window.__lcOpening` says where it is.

import type { TownView } from '@/render/api';
import { setCovered } from '@/render/sea-storm';
import { setAtHelm } from '../at-helm/at-helm';
import { landfallFilm, landfallOn } from '../landfall.system';
import { ASHORE, DAWN_AT, OPENING } from './beats';
import { stormFilm } from './storm.system';
import { FilmSound } from '../films/sound';
import { soundRoom } from '../sound/sound.show';
import { calmly, FILM, shore } from './trailer/beats';
import { Morning } from './trailer/morning';
import { NIGHT } from './trailer/night';
import { SCORE } from './trailer/score';
import { Trailer } from './trailer/trailer';

export { DAWN_AT, OPENING } from './beats';
export { FILM } from './trailer/beats';

export interface OpeningHandle {
  /** Seconds into the film. */
  t: number;
  /** The hand-over has been reached. */
  over: boolean;
  /** The film's own slowest frame of work after its first second, ms (the storm is the game's frame: `__lc.costs()`). */
  worst: number;
  /** Where the two people are (for tests and pictures). */
  who(): unknown;
  /** Where her boat is on the water (null: not drawn). */
  boat(): unknown;
  /** What the film has on the page now (nothing after the hand-over). */
  left(): number;
  /** Held: the moment asked for can be drawn. */
  up(): boolean;
  /** Where the title and the tower stand on the morning's picture (pixels), once they are painted; for tests and pictures. */
  readonly placed: Morning['placed'];
  /** How large the film's pictures are drawn against the page (Trailer.pace), for tests. */
  readonly scale: number;
  /** (Home 16) 1 once the beach is drawn the cheap way on a slow device (storm.system.ts SLOW). */
  readonly lod: number;
  /** (Home 13) Held (`&openingAt=`): moves the held moment, for a sequence of pictures. */
  seek?(t: number): void;
}

/** What is kept from the game while the film plays, and what follows the tap that skips it. */
const GUARDED = ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'click', 'dblclick', 'contextmenu', 'wheel', 'keydown', 'keyup'] as const;
const TAIL = ['pointerup', 'click', 'pointerdown'] as const;
/** (Slice 04b) Seconds a tap takes the rest of the film to the hand-over in. Less than this left: it plays on as it is. */
export const HURRY = 1.5;
/** Seconds a tap in the night or the storm takes to bring the paper over it. */
export const PAPER = 0.4;
/** Seconds, at most, the film is waited for before it begins, and its lighthouse once it has: then the morning comes without it. */
const PATIENCE = { begin: 8, tower: 7 } as const;
/** (Home 15) Seconds, at most, the film's clock waits for the view's eye to be made ready before it starts. */
const WAIT = 6;
/**
 * (Home 16) And then for this many frames in a row drawn through the eye at an even pace (each under `gap` ms after the
 * last): the card makes what it draws with on its first frames (a third of a second, after the shaders), and that is
 * better spent under the veil than in the film's first second. Within WAIT all the same.
 */
const SETTLE = { frames: 6, gap: 50 } as const;

/**
 * (Slice 04b) The film's clock `s` seconds after a tap at `from` (the film running at its own speed then): it eases
 * from that speed into the hand-over over HURRY seconds (a cubic: the film's own pace at the tap, at rest at the
 * end), never back. At or past HURRY it is the film's end.
 */
export function hurried(from: number, s: number): number {
  const left = FILM.length - from;
  if (left <= 0) return FILM.length;
  const u = Math.min(1, Math.max(0, s / HURRY));
  // Hermite from (0, from) with the film's speed (HURRY/left, in u) to (1, end) at rest.
  const k = Math.min(3, HURRY / left);
  const g = (u * u * u - 2 * u * u + u) * k + (3 * u * u - 2 * u * u * u);
  return u >= 1 ? FILM.length : from + left * g;
}

/** Starts the opening (or goes straight to its hand-over). */
export function playOpening(o: { view: TownView; parent: HTMLElement; hud?: { hide(on: boolean): void; readonly hidden?: boolean } | undefined }): void {
  const params = new URLSearchParams(window.location.search);
  const stage = o.view.stage;
  const made: HTMLElement[] = [];
  let film: Trailer | null = null, morning: Morning | null = null, sound: FilmSound | null = null;
  const handle: OpeningHandle = {
    t: 0,
    over: false,
    worst: 0,
    who: () => landfallOn(stage)?.settlers ?? null,
    boat: () => stormFilm(stage)?.boat ?? null,
    left: () => made.filter((el) => el.isConnected).length,
    up: () => !!film?.ready() && film.whole() && !!stormFilm(stage)?.eye,
    get placed() {
      return morning?.placed ?? null;
    },
    get scale() {
      return film?.ink.scale ?? 0;
    },
    get lod() {
      return stormFilm(stage)?.lod ?? 0;
    },
  };
  (window as unknown as { __lcOpening?: OpeningHandle }).__lcOpening = handle;
  const home = o.view.getCamera();
  const none = params.get('opening') === '0' || params.get('ready') === 'landfall';
  let held = params.has('openingAt') ? Number(params.get('openingAt')) : null;
  if (held !== null) handle.seek = (t: number): void => {
    held = t;
  };

  let stopped = false;
  /** (Slice 04b) The tap that hurries the film: when (performance.now) and where the film's clock was. */
  let hurry: { at: number; from: number } | null = null;
  /** ... and the tap before the morning, that brings the paper over the storm: when, and where the clock was. */
  let paper: { at: number; from: number } | null = null;
  const handOver = (rise: boolean): void => {
    if (handle.over) return;
    handle.over = true;
    handle.t = FILM.length;
    setCovered(false);
    film?.release();
    morning?.release();
    film = morning = null;
    sound?.release();
    sound = null;
    soundRoom(stage, false);
    stormFilm(stage)?.end();
    const beach = landfallFilm(stage);
    beach?.sky(DAWN_AT);
    beach?.done();
    o.view.setCamera(home);
    for (const el of made) el.remove();
    made.length = 0;
    for (const k of GUARDED) window.removeEventListener(k, guard, true);
    window.removeEventListener('pagehide', leave);
    setAtHelm(false);
    if (!o.hud?.hidden) o.parent.classList.remove('lc-hud-hidden');
    o.parent.style.visibility = '';
    // The build bar rises with the House in hand.
    if (rise) o.parent.animate?.([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  };
  // Nothing the player does reaches the game under the film (no block set down, no view moved, by a tap in
  // the storm); a tap or a key after the first second hurries it to its end (HURRY), smoothly.
  const guard = (e: Event): void => {
    if (handle.over) return;
    e.stopImmediatePropagation();
    if (e.type !== 'pointerdown' && e.type !== 'keydown') return;
    if (handle.t < FILM.noSkip || held !== null) return;
    if (e.type === 'pointerdown') {
      // The tap that skipped is not also a tap on the town: its release and its click are swallowed too.
      e.preventDefault();
      const tail = (u: Event): void => {
        if (u.type !== 'pointerdown') u.stopImmediatePropagation();
        if (u.type === 'pointerup') return;
        for (const k of TAIL) window.removeEventListener(k, tail, true);
      };
      for (const k of TAIL) window.addEventListener(k, tail, true);
    }
    // (Less than the hurry's own length left: the film plays on as it is.)
    if (handle.t < FILM.white) {
      if (!paper) sound?.still(PAPER);
      paper ??= { at: performance.now(), from: handle.t };
    } else if (!hurry && FILM.length - handle.t > HURRY) hurry = { at: performance.now(), from: handle.t };
  };
  // The page left mid-film: nothing keeps running.
  const leave = (): void => {
    stopped = true;
    sound?.release();
    sound = null;
    setCovered(false);
  };

  // (Home 05e) The night is already over the page: laid with the page itself (src/app/lights.ts, startLightsJobs),
  // so the town is never seen before the film; the film takes it as its own veil.
  const early = typeof document.querySelector === 'function' ? document.querySelector<HTMLDivElement>('[data-ui="opening-veil"]') : null;
  if (none) {
    early?.remove();
    // No film: the hand-over as soon as the landing is up.
    const wait = (n: number): void => {
      if (landfallFilm(stage)?.beach || n > 600) handOver(false);
      else requestAnimationFrame(() => wait(n + 1));
    };
    wait(0);
    return;
  }

  // The interface, the guide's note and the chapter's card wait for the hand-over (as at a helm: Platform 07).
  o.parent.style.visibility = 'hidden';
  o.parent.classList.add('lc-hud-hidden');
  setAtHelm(true);
  for (const k of GUARDED) window.addEventListener(k, guard, true);
  window.addEventListener('pagehide', leave, { once: true });
  // The night falls over the page as the film begins (no cut from the loading page), in the night's own plum.
  const veil = early ?? document.createElement('div');
  veil.dataset.ui = 'opening-veil';
  veil.style.cssText = 'position:fixed;inset:0;z-index:2147482990;pointer-events:none;background:#2a1a3e;opacity:1;';
  document.body.append(veil);
  made.push(veil);
  // (A device that cannot draw it goes from the veil straight to the morning.)
  try {
    film = new Trailer(document.body, params.has('seed') ? Number(params.get('seed')) : 7);
    made.push(film.ink.canvas);
  } catch (error) {
    console.warn('the opening film cannot be drawn here', error);
  }
  morning = new Morning(document.body);
  made.push(morning.canvas);
  sound = new FilmSound(SCORE);
  soundRoom(stage, true);
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  let t0 = performance.now();
  // (Where its clock begins: at the morning, on a device that cannot draw the film. Not asked of `film` itself, which is let go when the paper is.)
  let from = film ? 0 : FILM.white;
  const born = t0;
  let begun = false, isHeld = false, ashore = false;
  let settled = 0, lastAt = t0, towerFor = 0;
  /** The film cannot go on (its card, its programs, its lighthouse): the paper is over it and the morning comes, from here. */
  const drop = (at: number): void => {
    console.warn('the opening film goes straight to its morning');
    const f = film;
    film = null;
    setCovered(false);
    t0 = at;
    from = FILM.white;
    sound?.still();
    try {
      f?.release();
    } catch {
      // its card is gone already
    }
  };
  let faults = 0;
  const frame = (): void => {
    if (stopped || handle.over) return;
    // (Nothing that goes wrong in a frame of the film may keep the player from the game.)
    try {
      step();
    } catch (error) {
      console.warn('the opening film', error);
      if (faults++ > 1) handOver(true);
      else drop(performance.now());
    }
    if (!stopped && !handle.over) requestAnimationFrame(frame);
  };
  const step = (): void => {
    const at = performance.now();
    if (film && (film.lost() || (!film.ready() && at - born > PATIENCE.begin * 1000) || (calm && !film.whole() && at - born > (PATIENCE.begin + PATIENCE.tower) * 1000))) drop(at);
    // The clock waits, under the night's veil, for the film to be ready to draw, and for the beach under it to have been drawn through the
    // eye at an even pace (Home 15, 16): never longer than WAIT.
    const beach = landfallFilm(stage), storm = stormFilm(stage), late = at - born >= WAIT * 1000;
    if ((storm?.ready === false && !late) || (film && (!film.ready() || (calm && !film.whole())))) t0 = at;
    else if (settled < SETTLE.frames && begun && held === null && !late) {
      settled = at - lastAt < SETTLE.gap ? settled + 1 : 0;
      t0 = at;
    }
    // Her lantern may be lit before the lighthouse is built: then she rocks in the dark a little longer, the clock held, the water not.
    if (film && !film.whole() && !paper && held === null && !calm && at - t0 > (NIGHT.lit[0] - 0.1) * 1000) {
      const d = at - lastAt;
      t0 += d;
      film.night.rock += d / 1000;
      if ((towerFor += d) > PATIENCE.tower * 1000) paper = { at, from: NIGHT.lit[0] - 0.1 };
    }
    let t: number, white = 0;
    const s = (at - t0) / 1000;
    if (held !== null) t = held;
    else if (hurry) t = hurried(hurry.from, (at - hurry.at) / 1000);
    else if (paper) {
      const k = (at - paper.at) / 1000;
      white = Math.min(1, k / PAPER);
      t = k < PAPER ? paper.from + k : FILM.white + (k - PAPER);
    } else if (from > 0) t = from + s;
    else if (calm) ({ t, white } = calmly(s));
    else t = s;
    handle.t = t;
    if (beach?.beach) {
      if (!isHeld) {
        isHeld = true;
        beach.hold();
      }
      if (!begun && storm) {
        begun = true;
        storm.begin(o.view, home);
      }
      storm?.at(shore(t), true);
      if (!ashore && t >= FILM.white && shore(t) >= OPENING.strike + ASHORE) {
        ashore = true;
        beach.ashore();
      }
    }
    if (t >= FILM.length) {
      handOver(true);
      return;
    }
    // The veil lifts once there is a picture under it.
    const lift = (!film || film.ready()) && (settled >= SETTLE.frames || held !== null || late) ? 1 : 0;
    veil.style.opacity = String(Math.max(0, held !== null && lift ? 0 : Number(veil.style.opacity) - (lift ? 0.045 : 0)));
    // The film, while it covers the page (the game's own picture is not drawn under it until just before the paper opens).
    const drawn = !!film?.ready() && t < FILM.wash[1];
    setCovered(!!lift && drawn && t < FILM.wash[0] - 0.35);
    if (film && drawn) {
      if (t < FILM.white) film.draw(t, white);
      else film.paper(Math.max(0, (t - FILM.wash[0]) / (FILM.wash[1] - FILM.wash[0])));
      if (held === null && t < FILM.white) film.pace(at - lastAt);
    } else if (film && t >= FILM.wash[1] && held === null) {
      film.release();
      film = null;
    } else if (film && t >= FILM.wash[1]) film.paper(1);
    morning?.draw(t < FILM.white ? 0 : t, storm?.eye ?? null, '#46284a');
    if (held === null && (settled >= SETTLE.frames || late)) sound?.at(t, t < FILM.white ? 1 - white : 1);
    lastAt = at;
    if (t > 1) handle.worst = Math.max(handle.worst, performance.now() - at);
  };
  requestAnimationFrame(frame);
}
