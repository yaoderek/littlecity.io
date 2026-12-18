// The opening (Home 04, 04b, 13, 14, 15): fourteen seconds, once, for a new Empire. Owner: Home.
//
//   0 to 7 s    the game's own world at night, seen from right behind her through the perspective eye (Home 15,
//               ./chase.ts: the eye rides the same sea astern of her, on her own wake): the real sea off her island
//               rising and falling in long swells that roll in to the shore (the sea itself: src/render/shaders/storm.ts),
//               her boat tossed on them (./voyage.ts: she floats on that water), her lantern lit, the game's rain
//               slanting over it, the real shore ahead. "Welcome to Empire mode" on a small paper note in the lower
//               third, gone by 3 s. Three forked bolts of lightning strike ahead of her (Home 13), each a few frames.
//   4.5 to 7 s  a great wave, risen astern, takes her: her stern lifts, she runs down its face and is carried in on it
//   7 s         it reaches the water's edge with her and breaks round her; its white water runs up the strand, throwing
//               her things up it; she grounds, slews and heels as it drains, her mast goes over the side
//   9 to 11 s   the two step out of her onto the sand and hurry up it; the next wash floats her a moment and pushes her
//               up to where the wreck lies, and from 10.8 s the hull she was is the wreck (./storm.system.ts draws all
//               of it, from the clock of ./beats.ts)
//   7.4 to 14 s no cut: the view comes up and round to her on the strand, then out to the town's usual picture (the
//               eye given back for the builder's camera at 13.6 s, the two pictures alike) while the rain thins and dawn rises,
//               one kneels and the fire catches (src/life/lights/landfall.system.ts, `landfallFilm`)
//   14 s        the hand-over: the interface rises. The same whether the film ran, was hurried (any tap
//               or key after the first second) or was never played (`&opening=0`, `ready=landfall`).
//
// (Slice 04b, Derek: "if you do click it, it should just transition smoothly instead of abruptly") A tap no
// longer cuts: the rest of the film plays, the same frames faster, over HURRY seconds, its clock easing from
// the film's own speed into the hand-over, so the storm blends into the morning and nothing jumps.
//
// Nothing of the storm is a picture laid over the page: this file only keeps the clock, the words, the skip
// and the hand-over. Loaded only by src/app/lights.ts for a new Empire (its own chunk).
// `&openingAt=<seconds>` holds the film at one moment (for pictures; `__lcOpening.seek(t)` then moves it, and
// `window.__lcOpeningLook = { back, aside, up, ahead, lookUp, fov, sky, rain }` looks at it another way: ./storm.system.ts).
// `window.__lcOpening` says where it is.

import { t } from '@/i18n';
import type { TownView } from '@/render/api';
import { setAtHelm } from '../at-helm/at-helm';
import { landfallFilm, landfallOn } from '../landfall.system';
import { ASHORE, DAWN_AT, ease, OPENING, WORDS } from './beats';
import lines from './opening.lines';
import { stormFilm } from './storm.system';

export { DAWN_AT, FLASHES, FLASH_SECONDS, OPENING } from './beats';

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
  /** (Home 16) 1 once the film is drawn the cheap way on a slow device (storm.system.ts SLOW). */
  readonly lod: number;
  /** (Home 13) Held (`&openingAt=`): moves the held moment, for a sequence of pictures. */
  seek?(t: number): void;
}

/** What is kept from the game while the film plays, and what follows the tap that skips it. */
const GUARDED = ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'click', 'dblclick', 'contextmenu', 'wheel', 'keydown', 'keyup'] as const;
const TAIL = ['pointerup', 'click', 'pointerdown'] as const;
/** (Slice 04b) Seconds a tap takes the rest of the film to the hand-over in. Less than this left: it plays on as it is. */
export const HURRY = 1.5;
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
  const left = OPENING.length - from;
  if (left <= 0) return OPENING.length;
  const u = Math.min(1, Math.max(0, s / HURRY));
  // Hermite from (0, from) with the film's speed (HURRY/left, in u) to (1, end) at rest.
  const k = Math.min(3, HURRY / left);
  const g = (u * u * u - 2 * u * u + u) * k + (3 * u * u - 2 * u * u * u);
  return u >= 1 ? OPENING.length : from + left * g;
}

/** Starts the opening (or goes straight to its hand-over). */
export function playOpening(o: { view: TownView; parent: HTMLElement; hud?: { hide(on: boolean): void; readonly hidden?: boolean } | undefined }): void {
  const params = new URLSearchParams(window.location.search);
  const stage = o.view.stage;
  const made: HTMLElement[] = [];
  const handle: OpeningHandle = {
    t: 0,
    over: false,
    worst: 0,
    who: () => landfallOn(stage)?.settlers ?? null,
    boat: () => stormFilm(stage)?.boat ?? null,
    left: () => made.filter((el) => el.isConnected).length,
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
  const handOver = (rise: boolean): void => {
    if (handle.over) return;
    handle.over = true;
    handle.t = OPENING.length;
    stormFilm(stage)?.end();
    const film = landfallFilm(stage);
    film?.sky(DAWN_AT);
    film?.done();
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
    if (handle.t < OPENING.noSkip || held !== null) return;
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
    if (!hurry && OPENING.length - handle.t > HURRY) hurry = { at: performance.now(), from: handle.t };
  };
  // The page left mid-film: nothing keeps running.
  const leave = (): void => {
    stopped = true;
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
  // The words: small, on the guide's paper, in the lower third.
  const note = document.createElement('div');
  note.dataset.ui = 'opening';
  note.className = 'lc-card';
  note.setAttribute('role', 'status');
  note.textContent = lines.line('opening.welcome') || t('Welcome to Empire mode');
  note.style.cssText = `position:fixed;left:50%;top:79%;z-index:2147483000;pointer-events:none;opacity:0;padding:7px 14px;font:14px/1.35 ${getComputedStyle(o.parent).fontFamily || 'sans-serif'};white-space:nowrap;background:var(--lc-card,#f7f0df);color:var(--lc-ink,#3a2a22);transform:translate(-50%,0) rotate(-1.2deg);`;
  document.body.append(veil, note);
  made.push(veil, note);

  let t0 = performance.now();
  const born = t0;
  let begun = false, isHeld = false, ashore = false;
  let settled = 0, lastAt = t0;
  const frame = (): void => {
    if (stopped || handle.over) return;
    const at = performance.now();
    // (Home 15) The clock waits, under the night's veil, for the landing and for the view's eye to be ready to draw
    // (never long: WAIT at most), so the film's first second is seen.
    if (stormFilm(stage)?.ready === false && at - born < WAIT * 1000) t0 = at;
    else if (settled < SETTLE.frames && begun && held === null && at - born < WAIT * 1000) {
      settled = at - lastAt < SETTLE.gap ? settled + 1 : 0;
      t0 = at;
    }
    lastAt = at;
    const t = held !== null ? held : hurry ? hurried(hurry.from, (at - hurry.at) / 1000) : (at - t0) / 1000;
    handle.t = t;
    const film = landfallFilm(stage), storm = stormFilm(stage);
    if (film?.beach) {
      if (!isHeld) {
        isHeld = true;
        film.hold();
      }
      if (!begun && storm) {
        begun = true;
        storm.begin(o.view, home);
      }
      storm?.at(t, hurry !== null);
      if (!ashore && t >= OPENING.strike + ASHORE) {
        ashore = true;
        film.ashore();
      }
    }
    if (t >= OPENING.length) {
      handOver(true);
      return;
    }
    // The veil lifts once her boat is on the water; the note comes and goes.
    const lift = (storm?.afloat && (settled >= SETTLE.frames || held !== null || at - born >= WAIT * 1000)) || t > OPENING.strike ? 1 : 0;
    veil.style.opacity = String(Math.max(0, Number(veil.style.opacity) - (lift ? 0.045 : 0)));
    if (held !== null && lift) veil.style.opacity = '0';
    const shown = ease((t - WORDS.in) / WORDS.fade) * (1 - ease((t - (WORDS.out - WORDS.fade)) / WORDS.fade));
    note.style.opacity = shown.toFixed(3);
    note.style.transform = `translate(-50%,${((1 - shown) * 8).toFixed(1)}px) rotate(-1.2deg)`;
    if (t > 1) handle.worst = Math.max(handle.worst, performance.now() - at);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
