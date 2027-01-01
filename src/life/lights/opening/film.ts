// The opening (Home 04 to 16; Slice 07): once, for a new Empire. Owner: Slice.
//
// A drawn film (./trailer/: its clock is ./trailer/beats.ts), one unbroken way of the eye: a great lamp's beam goes round over black water
// and one small boat, finds what stands in the water about her, and goes out; the storm opens where it died; one wave falls behind her and
// carries her in, and the storm tears open on the game's own beach ahead of her: the wreck, the two, the lantern in the sand, the morning,
// the title. The eye comes down to the town's own view and the game begins, no cut.
//
// The film is on a canvas of its own, and while it covers the page the game's picture is not drawn (render/sea-storm.ts setCovered). From
// the wave's fall on both are drawn, through one eye: what the drawn picture has let go of shows the game's (./trailer/landing.ts).
// The beach under it is made ready first, under the night's veil, as it always was; then it waits (./storm.system.ts, Home's: the wreck,
// the two and the hand-over are as they were).
//
// A tap or a key after the first second skips it (./trailer/beats.ts SKIP): it goes softly over to the beach, and the eye goes straight down
// to the town, no title; in the morning the same from there. A second one hands over at once. Reduced motion: the still night, no storm, the
// morning (./trailer/beats.ts calmly).
//
// Loaded only by src/app/lights.ts for a new Empire (its own chunk). `&openingAt=<seconds>` holds the film at one moment (for pictures;
// `__lcOpening.seek(t)` then moves it). `window.__lcOpening` says where it is.

import type { TownView } from '@/render/api';
import { setCovered } from '@/render/sea-storm';
import { setAtHelm } from '../at-helm/at-helm';
import { landfallFilm, landfallOn } from '../landfall.system';
import { DAWN_AT } from './beats';
import { type StormFilm, stormFilm } from './storm.system';
import { FilmSound } from '../films/sound';
import { soundRoom } from '../sound/sound.show';
import { CALM, calmly, FILM, LEAVE, OUT, shore, SKIP, skipped } from './trailer/beats';
import { resting } from './trailer/landing';
import { Morning } from './trailer/morning';
import { SCORE } from './trailer/score';
import { Trailer } from './trailer/trailer';
import { AT } from './trailer/way';

export { DAWN_AT, OPENING } from './beats';
export { FILM } from './trailer/beats';
export { sendForInk } from '../films/ink/stage';
export { sendForTower } from './trailer/tower';

export interface OpeningHandle {
  /** Seconds into the film. */
  t: number;
  /** The hand-over has been reached. */
  over: boolean;
  /** She tapped it away. */
  readonly skipped: boolean;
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
/** Seconds the title takes to go after a tap. */
const HUSH = 0.3;
/** Seconds, at most, the loading drawing waits for the film's first picture (or, held at one moment by a tool, for all of it); the dark for what comes after it: then the film goes on without what is missing; the wave for the beach; the loading drawing, once the film could begin, for the game under it. */
const PATIENCE = { begin: 8, held: 40, dark: 2, beach: 3, programs: 33, game: 3 } as const;
/** Seconds the loading page takes to go down into the dark, and the dark to come off the film. */
const DARK = 0.35, OFF = 0.15;
/** The film's second, just before the great lamp is lit, at which its clock waits for what is not built yet. */
const DARK_TILL = AT.lit[0] - 0.1;
/** Nothing of the picture is lit: what is seen later can be made ready under it, unseen. */
const unlit = (t: number): boolean => t < AT.lit[0] || (t > AT.out + 0.1 && t < AT.wind);
/** Frames of the game's own beach drawn under the dark, along the way the eye will come to it, before the lamp is lit: what its card makes for them is made there, not under the wave. */
const REHEARSED = 12;
/**
 * How many pixels the game is drawn with: under the drawn picture, whose eye never rests (and before that, unseen); and from the sand on, when
 * it is all there is. (On a large screen the two pictures together were twice what a card draws in a sixtieth of a second.)
 */
const PIXELS = { under: 1.3e6, sand: 2.4e6 } as const;
/** The page's paper, and the night (or, with no film, the morning's own paper) it goes into. */
const PAGE = [242, 237, 227], NIGHT_IS = [1, 2, 8], WHITE_IS = [255, 253, 246];
/**
 * The game has already drawn its picture for this frame of the page, with the eye it was given in the last one (which of the two comes first
 * in a frame is the browser's to say): the film is then drawn at that moment too, or the two would slide on one another.
 */
const ran = (storm: StormFilm | null, tick: number): boolean => !!storm && storm.seen >= tick;
/** Starts the opening (or goes straight to its hand-over). */
export function playOpening(o: { view: TownView; parent: HTMLElement; hud?: { hide(on: boolean): void; readonly hidden?: boolean } | undefined }): void {
  const params = new URLSearchParams(window.location.search);
  const stage = o.view.stage;
  const made: HTMLElement[] = [];
  let film: Trailer | null = null, morning: Morning | null = null, sound: FilmSound | null = null;
  const handle: OpeningHandle = {
    t: 0,
    over: false,
    get skipped() {
      return !!skip;
    },
    worst: 0,
    who: () => landfallOn(stage)?.settlers ?? null,
    boat: () => stormFilm(stage)?.boat ?? null,
    left: () => made.filter((el) => el.isConnected).length,
    up: () => (!film || film.whole()) && !!stormFilm(stage)?.eye,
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

  // The loading drawing, on the page's own paper, stays until there is a first picture to follow it.
  const drawing = typeof document.querySelector === 'function' ? document.querySelector<HTMLElement>('.lc-loading') : null;
  let stopped = false;
  /** The tap that skips the film: when (performance.now) and where its clock was; and a second one: the game now. */
  let skip: { at: number; from: number } | null = null, now = false;
  const lift = (f: Trailer): void => {
    let n = 0;
    const wait = (): void => {
      if (++n < 3) return void requestAnimationFrame(wait);
      const goes = f.ink.canvas.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      if (goes) goes.onfinish = () => f.release();
      else f.release();
    };
    requestAnimationFrame(wait);
  };
  const handOver = (rise: boolean, soft = false): void => {
    if (handle.over) return;
    // (Cut short: the film's last picture stays over the game until the game has drawn the town, and goes.)
    const cloth = soft && film ? film : null;
    if (cloth) made.splice(made.indexOf(cloth.ink.canvas), 1);
    // (Seen to its end, its last chord rings on into the town, and the town's own music waits for that.)
    const whole = !skip && handle.t > FILM.length - 1;
    handle.over = true;
    handle.t = FILM.length;
    setCovered(false);
    if (cloth) lift(cloth);
    else film?.release();
    morning?.release();
    film = morning = null;
    sound?.release(!whole);
    sound = null;
    drawing?.remove();
    soundRoom(stage, false, whole ? 7 : 1);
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
    o.view.setFilmPixels?.(null);
    if (!o.hud?.hidden) o.parent.classList.remove('lc-hud-hidden');
    o.parent.style.visibility = '';
    // The build bar rises with the House in hand.
    if (rise) o.parent.animate?.([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  };
  // Nothing the player does reaches the game under the film (no block set down, no view moved, by a tap in
  // the storm); a tap or a key after the first second skips it (SKIP), a second one ends it.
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
    // (A key held down is one press.)
    if ((e as KeyboardEvent).repeat) return;
    if (skip) now = true;
    else {
      if (handle.t < FILM.sand) sound?.still(SKIP.over);
      skip = { at: performance.now(), from: handle.t };
    }
  };
  // The page left mid-film: nothing keeps running.
  const leave = (): void => {
    stopped = true;
    sound?.release(true);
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
  /** The game itself is up (its own first picture drawn): only then may it stop drawing under the film. */
  const gameUp = (): boolean => !drawing || drawing.dataset.state === 'done';
  const veil = early ?? document.createElement('div');
  veil.dataset.ui = 'opening-veil';
  veil.style.cssText = 'position:fixed;inset:0;z-index:2147482990;pointer-events:none;background:#f2ede3;opacity:1;';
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
  // (Where its clock begins: at the morning, on a device that cannot draw the film. Not asked of `film` itself, which is let go when nothing of it is left.)
  let from = film ? 0 : FILM.sand;
  const born = t0;
  let begun = false, isHeld = false, rested = false, ashore = false, started = false;
  let firstAt = 0, lastAt = t0, inDark = 0, inWait = 0, drawnAt = 0, rehearsed = 0, tried = false;
  /** The film cannot go on (its card, its programs, its lighthouse): the morning comes, from here. */
  const drop = (at: number): void => {
    console.warn('the opening film goes straight to its morning');
    const f = film;
    film = null;
    setCovered(false);
    t0 = at;
    if (!skip) from = FILM.sand;
    sound?.still();
    try {
      f?.release();
    } catch {
      // its card is gone already
    }
  };
  let faults = 0, begunAt = 0, mirrored = false;
  /** The beach is made ready under it, as soon as it is there. */
  const begin = (beach: ReturnType<typeof landfallFilm>, storm: ReturnType<typeof stormFilm>): void => {
    if (!beach?.beach) return;
    if (!isHeld) {
      isHeld = true;
      beach.hold();
    }
    if (!begun && storm) {
      begun = true;
      storm.begin(o.view, home);
    }
  };
  const frame = (tick = Infinity): void => {
    if (stopped || handle.over) return;
    // (Nothing that goes wrong in a frame of the film may keep the player from the game.)
    try {
      step(tick);
    } catch (error) {
      console.warn('the opening film', error);
      if (faults++ > 1) handOver(true);
      else drop(performance.now());
    }
    if (!stopped && !handle.over) requestAnimationFrame(frame);
  };
  const step = (tick: number): void => {
    const at = performance.now();
    const beach = landfallFilm(stage), storm = stormFilm(stage), d = at - lastAt;
    // (Platform 44) A rehearsal the game drew nothing for, its shaders not built yet (Direct3D), was none: it is tried again.
    if (tried && o.view.drew?.() === false) rehearsed--;
    tried = false;
    const shoreUp = !!beach?.beach && !!storm && storm.ready !== false, all = calm || held !== null;
    film?.land(storm?.shore ?? null, handle.t);
    if (film && (film.lost() || (!started && !firstAt && at - born > (held !== null ? PATIENCE.held : PATIENCE.begin) * 1000))) drop(at);
    // It begins as soon as its first shot can be drawn: the rest is built behind that. (With no film: when the beach can be seen.)
    if (!started) {
      if (film && (all || firstAt)) film.behind();
      // (Platform 38: her lantern is lit before the great lamp is, and on a first visit all that the game was still making under it held
      // the picture up there. The loading drawing stands till the game is up and has drawn its shaders once.)
      if (film?.first()) firstAt ||= at;
      const under = held !== null || !!skip || (!!firstAt && at - firstAt > PATIENCE.game * 1000) || (gameUp() && (rested ||= o.view.drawRest?.() ?? true));
      started = film ? under && (all ? film.whole() || (held === null && at - born > PATIENCE.dark * 1000 && film.first()) : film.first()) : shoreUp || at - born > (PATIENCE.begin + PATIENCE.beach) * 1000;
      t0 = at;
      if (!started) {
        lastAt = at;
        begin(beach, storm);
        return;
      }
      begunAt = at;
    }
    // (Platform 38: if the loading drawing did not wait so long, the shaders the game keeps for later are drawn once here, in the dark: each
    // holds up the picture on a first visit, and the first came as she stepped ashore: under the film the game draws nothing.)
    if (!rested && film && held === null && !skip && gameUp() && at - begunAt > DARK * 1000 && unlit(handle.t)) rested = o.view.drawRest?.() ?? true;
    // In the dark before the great lamp is lit the clock waits a moment for what follows; the water does not.
    if (film && inDark < PATIENCE.dark * 1000 && (!film.whole() || !gameUp() || !film.shore || rehearsed < REHEARSED || !rested) && !skip && !all && at - t0 > DARK_TILL * 1000 && at - t0 < AT.lit[0] * 1000 + d) {
      t0 += d;
      film.world.rock += d / 1000;
      inDark += d;
    }
    // (Platform 44) The beach, a moment; the game's own programs, half a minute more: Direct3D takes seconds over each, and with none there is nothing under the wave.
    const wait = (gameUp() && storm?.ready !== false ? PATIENCE.beach : PATIENCE.programs) * 1000;
    const clock = (): { t: number; white: number } => {
      const s = (at - t0) / 1000;
      if (held !== null) return { t: held, white: 0 };
      if (skip) return skipped(skip.from, (at - skip.at) / 1000);
      if (from > 0) return { t: from + s, white: 0 };
      return calm ? calmly(s) : { t: s, white: 0 };
    };
    // (Less motion: the beach is there before the night goes over to it.)
    if (calm && film && held === null && !shoreUp && !skip && at - t0 > CALM.hold * 1000 && inWait < PATIENCE.beach * 1000) {
      inWait += d;
      t0 += d;
    }
    let { t, white } = clock();
    // It waits for the beach and the game's own first picture, if they are not up: in the breath under the wave, or as it was when a tap came.
    if (held === null && !(shoreUp && gameUp() && (!film || film.shore)) && (white > 0 || !film ? t < FILM.sand + 0.1 : t >= FILM.under - 0.1 && t < FILM.under) && inWait < wait) {
      inWait += d;
      if (film && !skip) film.world.rock += d / 1000;
      t0 += d;
      if (skip) skip.at += d;
      ({ t, white } = clock());
    }
    handle.t = t;
    begin(beach, storm);
    // What of the beach is seen: all of it, once the drawn picture goes softly over to it; or what that has let go of, through its eye.
    const soft = white > 0 && t < FILM.sand, b = soft ? FILM.sand : t;
    // (Rehearsed under the dark, every other picture with her in it: before the lamp is lit, and what was not up by then once it has gone out.)
    // (And once more under the drawing that is held as the wave has her: the game has not drawn for twenty seconds, and its first picture after that is slow.)
    const may = held === null && !calm && !skip && !!film?.shore && gameUp();
    tried = may && unlit(t) && rehearsed < REHEARSED;
    const trial = tried ? FILM.under + ((FILM.sand - 0.1 - FILM.under) * rehearsed++) / (REHEARSED - 1) : may && t >= AT.lands && t < AT.lands + 0.08 ? FILM.under + 0.05 : null;
    if (beach?.beach) {
      storm?.at(shore(trial ?? b), true);
      storm?.tell({ eye: soft || !storm.shore ? null : (film?.view(trial ?? t) ?? ((trial ?? t) >= FILM.sand ? resting(storm.shore, mirrored, trial ?? t) : null)), hers: (trial ?? b) >= FILM.hers, out: [0, 1].map((i) => (white > 0 ? 1 : (b - OUT.from - (1 - i) * OUT.each) / OUT.long)), light: Math.max(0, Math.min(1, (b - FILM.hers) / 0.4)), come: (b - FILM.touch) * 5 });
      if (!ashore && t >= LEAVE) {
        ashore = true;
        storm?.leave();
        beach.ashore(storm?.stand);
      }
    }
    if (t >= FILM.length || (now && shoreUp && gameUp())) {
      handOver(true, t < FILM.length);
      return;
    }
    // The loading page goes down into the dark, and the dark comes off the film (whose own first moment is as dark).
    const on = (at - begunAt) / 1000, into = film || from === 0 ? NIGHT_IS : WHITE_IS, k = Math.min(1, on / DARK);
    if (drawing?.isConnected) {
      drawing.style.opacity = String(held !== null ? 0 : Math.max(0, 1 - k * 1.3));
      // (Out of the page once the game has said it is up: it says so on the drawing, src/app/loader.ts.)
      if ((k >= 1 || held !== null) && gameUp()) drawing.remove();
    }
    veil.style.background = `rgb(${PAGE.map((c, i) => Math.round(c + (into[i]! - c) * k)).join()})`;
    veil.style.opacity = String(held !== null ? 0 : Math.max(0, Math.min(1, 1 - (on - DARK) / OFF)));
    // (Finer once the picture is mostly its own: under the spray, not as the last of the drawing goes.)
    o.view.setFilmPixels?.((t < FILM.hers && film ? PIXELS.under : PIXELS.sand) * (storm?.lod ? 0.5 : 1));
    // The film, while any of it is seen (the game's own picture is drawn under it from just before).
    const drawn = !!film && t < FILM.sand && white < 1;
    mirrored = film?.flip ?? mirrored;
    if (film?.world.outline && (t >= AT.falls || white > 0)) morning?.stand(film.world.outline, '#46284a', mirrored);
    setCovered(drawn && gameUp() && on > DARK && t < (calm ? CALM.hold : FILM.under) && trial === null && !skip);
    if (film && drawn) {
      if (held !== null) film.ink.canvas.style.visibility = '';
      if (!film.whole() && (all || unlit(t))) film.behind();
      film.ink.canvas.style.opacity = String(1 - white);
      film.draw(t >= FILM.under && ran(storm, tick) ? drawnAt : t);
      drawnAt = t;
      if (held === null && t > AT.falls && !skip) film.world.spent();
      // (Its size is found by its own frames, not by the game's start under it.)
      if (held === null && t > AT.lit[0]) film.pace(at - lastAt);
    } else if (film && held === null) {
      film.release();
      film = null;
    } else if (film) film.ink.canvas.style.visibility = 'hidden';
    // (After a tap the title stands as it was, and is soon gone; none is begun.)
    const hush = skip ? Math.max(0, 1 - (at - skip.at) / 1000 / HUSH) : 1;
    morning?.draw(b < FILM.under ? 0 : b, storm?.eye ?? null, '#46284a', mirrored ? 1 : -1, skip?.from ?? t, hush);
    if (held === null) sound?.at(t, t < FILM.sand ? 1 - white : 1, !skip);
    lastAt = at;
    if (t > 1) handle.worst = Math.max(handle.worst, performance.now() - at);
  };
  requestAnimationFrame(frame);
}
