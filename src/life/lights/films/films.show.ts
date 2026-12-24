// The films played (Slice 06): ./film.ts says what a film is. Owner: Slice.
//
//   closing   0.3 s: the paper closes over the picture; the world is held from its first frame (./hold.ts)
//   dark      the film lays its set behind the paper; it parts once all it shows is made (never long: WAIT)
//   playing   the shots, between two thin bars; the hud is away; any key or click ends it
//   leaving   0.26 s: the paper closes; the set is struck, the view given back exactly
//   parting   0.45 s: the paper leaves; the world goes on, and for a moment nothing hurts her (./films.rules.ts)
//
// It is stepped before every other show, so the eye it sets is the one the frame is drawn through and what they draw is
// told by the film. Once a film in a save; another never within FILMS.apart seconds; the Almanac's again at any time.

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage, type Signals } from '@/life/api';
import { setLifeFocus } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import { seaOf } from '@/life/lights/sea/show';
import type { CameraPose, EyePose } from '@/render/api';
import { setEvening } from '@/render/evening';
import { appView } from '../view';
import { mountBars, type Bars } from './bars';
import type { Film, FilmKit, Place, Playing } from './film';
import lines from './films.lines';
import rules, { type Films } from './films.rules';
import { guardHands } from './guard';
import { craftNow, StandIn, type HerCraft } from './her';
import { setFilmHolds, setFilmLaid, setFilmWater } from './hold';
import { FILM_LIST } from './index';
import { eyeAt, type Frame, type Shot } from './shots';

export const PAPER = { close: 0.3, leave: 0.26, part: 0.5, off: 0.45 } as const;
/** Seconds the paper stays shut at the most, where it happened and seen again (a far place is laid out first), and at the least. */
const WAIT = { here: 1.6, again: 7, least: 0.12 } as const;
/** Frames each shot is drawn for behind the paper. */
const TRIED = 3;
/** Seconds of the still shown to someone who wants less motion. */
const STILL = 2.8;
/** Seen again: how far round it the water is lit (columns). */
const LIT = 160;
/** How far round the film's eye life is awake (columns). */
const AWAKE = 110;

type Phase = 'closing' | 'dark' | 'playing' | 'leaving' | 'parting';

interface FilmView {
  getEyeCamera?(): EyePose | null;
  setEyeCamera?(p: EyePose | null): void;
  getCamera?(): CameraPose;
  setCamera?(p: Partial<CameraPose>): void;
  aheadAt?(x: number, z: number): void;
  canvas?: { clientWidth: number; clientHeight: number };
}

interface Reel {
  film: Film;
  place: Place;
  again: boolean;
  phase: Phase;
  /** Seconds in the phase, and into the film. */
  pt: number;
  t: number;
  frame: Frame;
  playing: Playing | null;
  shots: readonly Shot[];
  bars: Bars;
  still: boolean;
  free: () => void;
  skipped: boolean;
  title: string;
  /** The builder's camera as it was (seen again, far from it). */
  camera: CameraPose | null;
  eye: boolean;
  /** Seen again: the ship she had then. */
  craft: HerCraft | null;
  her: StandIn | null;
  kit: FilmKit | null;
  /** Frames drawn behind the paper of the shots to come. */
  tried: number;
}

interface State {
  stage: LifeStage;
  reel: Reel | null;
  asked: string | null;
  at: number;
  /** (`&filmAt=<s>`, for pictures) It runs in even steps to there and waits; `__lcFilm.seek` sends it on. */
  held: number | null;
}

const states = new WeakMap<LifeStage, State>();

/** The film playing now (its id), or null. */
export const filmPlaying = (stage: LifeStage): string | null => states.get(stage)?.reel?.film.id ?? null;
/** The Almanac: every film she has seen, in the order seen, by the name it had. */
export function filmsSeen(stage: LifeStage): { id: string; name: string }[] {
  const st = states.get(stage), k = st ? kitOf(st) : null, films = k ? contentOf(k.empire, rules) : null;
  if (!k || !films) return [];
  return films.all.flatMap((id) => {
    const f = FILM_LIST.find((x) => x.id === id);
    return f ? [{ id, name: f.titled?.(k) ?? f.name() }] : [];
  });
}
/** The Almanac: shows a film seen before, again. False: one plays, or it was never seen. */
export function playAgain(stage: LifeStage, id: string): boolean {
  const st = states.get(stage), e = empireOf(stage);
  if (!st || st.reel || !e || !contentOf(e, rules)?.seen(id) || !FILM_LIST.some((f) => f.id === id)) return false;
  st.asked = id;
  return true;
}

const lessMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number): number => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};
const easeIn = (t: number): number => Math.max(0, Math.min(1, t)) ** 2;

function kitOf(st: State): FilmKit | null {
  const empire = empireOf(st.stage) as Empire | null, voyage = seaOf(st.stage)?.voyage;
  return empire && voyage ? { stage: st.stage, empire, voyage, kind: voyage.craft.kind } : null;
}

/** The side of the place its eyes stand clear on: no land over them, no hull in them. */
function sideOf(k: FilmKit, shots: readonly Shot[], at: Place): 1 | -1 {
  let best: 1 | -1 = 1, least = Infinity;
  const hulls = k.voyage.hulls();
  for (const side of [1, -1] as const) {
    let bad = 0;
    for (let i = 0; i <= 12; i++) {
      const last = shots[shots.length - 1]!.till;
      const e = eyeAt(shots, (last * i) / 12.01, { ...at, side }, 1.6).eye;
      if (k.voyage.solid(e[0], e[2])) bad += 1;
      for (const h of hulls) if (Math.hypot(h.x - e[0], h.z - e[2]) < h.long / 2 + 1.2) bad += 0.5;
    }
    if (bad < least - 1e-6) [best, least] = [side, bad];
  }
  return best;
}

function begin(st: State, films: Films, film: Film, place: Place, again: HerCraft | null, k: FilmKit): void {
  const ui = document.querySelector<HTMLElement>('.lc-ui') ?? document.body;
  const still = lessMotion(), touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const reel: Reel = {
    film, place, again: !!again, craft: again, her: null, kit: null, tried: 0, phase: 'closing', pt: 0, t: 0, frame: { ...place, side: 1 }, playing: null, shots: [], still, skipped: false, title: '', camera: null, eye: false,
    bars: mountBars(document.body, getComputedStyle(ui).fontFamily, lines.line(touch ? 'films.skip-tap' : 'films.skip'), still),
    free: () => {},
  };
  reel.free = guardHands(() => (reel.skipped = true));
  if (still) {
    reel.bars.set(2);
    reel.bars.fade(0);
  }
  setFilmHolds(true);
  document.documentElement.classList.add('lc-filming');
  st.reel = reel;
  if (!again) films.begin(film.id, { ...place, ...craftNow(k.voyage) });
}

/** The set struck and the view given back. */
function strike(st: State, r: Reel): void {
  setFilmLaid(false);
  r.playing?.close();
  r.playing = null;
  r.her?.release();
  r.her = null;
  setFilmWater(null);
  r.bars.shade(0, 0);
  setEvening(0);
  const view = appView() as FilmView | undefined;
  // (At a helm the job gives its own eye again in its next step; in the town there is none.)
  if (r.camera) view?.setCamera?.(r.camera);
  if (r.eye && !(globalThis as { __lc?: { jobs?: { frame?: { active?: unknown } } } }).__lc?.jobs?.frame?.active) view?.setEyeCamera?.(null);
  r.eye = false;
  document.documentElement.classList.remove('lc-filming');
}

function look(st: State, r: Reel, t: number): void {
  const view = appView() as FilmView | undefined;
  if (!r.playing || !view?.setEyeCamera) return;
  const c = view.canvas, e = eyeAt(r.shots, t, r.frame, (c?.clientWidth ?? 16) / Math.max(1, c?.clientHeight ?? 10));
  view.setEyeCamera(e);
  r.eye = true;
  setLifeFocus(e.eye[0], e.eye[2], AWAKE);
  const dark = r.playing.shade?.(t);
  if (dark) r.bars.shade(dark[0], dark[1]);
  setEvening(r.playing.evening?.(t) ?? 0);
}

function step(st: State, r: Reel, k: FilmKit, films: Films, dt: number, signals: Signals): void {
  r.pt += dt;
  k = r.kit ?? k;
  r.her?.step(signals);
  const go = (p: Phase): void => {
    r.phase = p;
    r.pt = 0;
  };
  const paper = (k01: number): void => (r.still ? r.bars.fade(k01) : r.bars.set(2 * k01));
  switch (r.phase) {
    case 'closing': {
      paper(easeIn(r.pt / PAPER.close));
      if (r.pt < PAPER.close) return;
      paper(1);
      setFilmLaid(true);
      if (r.again) {
        const view = appView() as FilmView | undefined;
        r.camera = view?.getCamera?.() ?? null;
        view?.setCamera?.({ target: [r.place.x, 0.5, r.place.z] });
      }
      try {
        if (r.craft) {
          r.her = new StandIn(st.stage, r.craft, r.film.her?.(r.place, k) ?? r.place);
          setFilmWater({ x: r.place.x, z: r.place.z, reach: LIT, her: r.her.at });
          k = r.kit = { ...k, kind: r.her.kind };
        }
        r.shots = r.film.shots(k, r.place);
        r.frame = { ...r.place, side: r.film.sided === false ? 1 : sideOf(k, r.shots, r.place) };
        r.playing = r.film.open(k, r.frame, r.again);
      } catch (error) {
        console.error(`films: '${r.film.id}' could not be laid`, error);
        r.skipped = true;
        go('leaving');
        r.pt = PAPER.leave;
        return;
      }
      go('dark');
      return;
    }
    case 'dark': {
      r.title = r.film.titled?.(k) ?? r.film.name();
      r.playing!.step(r.still ? r.film.still : 0, dt, signals);
      look(st, r, r.still ? r.film.still : 0);
      if (r.skipped) {
        go('leaving');
        r.pt = PAPER.leave;
        return;
      }
      if (r.pt < WAIT.least || (r.playing!.ready?.() === false && r.pt < (r.again ? WAIT.again : WAIT.here))) return;
      // (Each shot is drawn a moment behind the paper first: what a cut shows is on the card before it is cut to.)
      if (!r.still && r.tried < r.shots.length * TRIED) {
        const i = Math.floor(r.tried++ / TRIED) + 1;
        look(st, r, i < r.shots.length ? r.shots[i - 1]!.till + 0.01 : 0);
        return;
      }
      if (r.still) r.bars.set(1);
      go('playing');
      return;
    }
    case 'playing': {
      r.t += dt;
      const t = r.still ? r.film.still : r.t, end = r.still ? STILL : r.film.seconds;
      r.playing!.step(t, dt, signals);
      look(st, r, t);
      if (!r.still) r.bars.set(1 + (1 - ease(r.t / PAPER.part)));
      const named = r.still ? 0.2 : r.film.named;
      r.bars.name(r.title, ease((r.t - named) / 0.5));
      r.bars.skip(0.75 * ease((r.t - 0.5) / 0.5));
      if (r.skipped || r.t >= end) go('leaving');
      return;
    }
    case 'leaving': {
      // (The last shot goes on behind the closing paper.)
      if (r.playing && r.pt < PAPER.leave) {
        if (!r.still) r.t += dt;
        // (Less motion: the still stays as it is under the paper.)
        r.playing.step(r.still ? r.film.still : r.t, dt, signals);
        look(st, r, r.still ? r.film.still : Math.min(r.t, r.film.seconds + PAPER.leave));
        paper(0.5 + 0.5 * easeIn(r.pt / PAPER.leave));
        const gone = 1 - ease(r.pt / (PAPER.leave * 0.6));
        r.bars.name(r.title, Math.min(1, gone));
        r.bars.skip(0.75 * gone);
        return;
      }
      if (r.still) r.bars.set(2);
      paper(1);
      r.bars.name(r.title, 0);
      r.bars.skip(0);
      strike(st, r);
      films.ended();
      go('parting');
      return;
    }
    case 'parting': {
      // (One frame behind the paper, so the first picture seen is hers again.)
      if (r.pt > 0.05) setFilmHolds(false);
      paper(1 - ease((r.pt - 0.05) / PAPER.off));
      if (r.pt < PAPER.off + 0.06) return;
      end(st);
    }
  }
}

function end(st: State): void {
  const r = st.reel;
  if (!r) return;
  st.reel = null;
  if (r.playing) strike(st, r);
  setFilmLaid(false);
  setFilmHolds(false);
  document.documentElement.classList.remove('lc-filming');
  r.free();
  r.bars.remove();
}

/** The world is on the screen, and nothing else has the view: a film may begin. */
function open(): boolean {
  if (document.hidden || document.querySelector('.lc-loading:not([data-state="done"])') || document.querySelector('[data-ui="opening-veil"]')) return false;
  return (globalThis as { __lc?: { jobs?: { frame?: { gliding?: boolean } } } }).__lc?.jobs?.frame?.gliding !== true;
}

export default defineSystem<State>({
  id: 'lights.films',
  order: -50,
  create(ctx) {
    const st: State = { stage: ctx.stage, reel: null, asked: null, at: 0, held: null };
    states.set(ctx.stage, st);
    if (typeof window !== 'undefined') {
      const at = new URLSearchParams(window.location?.search ?? '').get('filmAt');
      if (at !== null) st.held = Number(at);
      // (For pictures and tests: where it is, and to have it wait at a moment.)
      (window as unknown as { __lcFilm?: unknown }).__lcFilm = {
        now: () => (st.reel ? { id: st.reel.film.id, phase: st.reel.phase, t: st.reel.t, side: st.reel.frame.side } : null),
        seek: (t: number | null) => void (st.held = t),
        again: (id: string) => playAgain(st.stage, id),
        // (As though its first had just happened to the ship she steers now.)
        first: (id: string) => {
          const k = kitOf(st), films = k ? contentOf(k.empire, rules) : null, film = FILM_LIST.find((f) => f.id === id);
          if (!k || !films || !film || st.reel) return false;
          const b = k.voyage.boat;
          begin(st, films, film, { x: b.x, z: b.z, heading: b.heading }, null, k);
          return true;
        },
      };
    }
    return st;
  },
  update(st, _dt, signals) {
    if (typeof document === 'undefined') return;
    const now = performance.now();
    let dt = Math.max(0, Math.min(0.05, (now - st.at) / 1000));
    st.at = now;
    if (st.held !== null && st.reel?.phase === 'playing') dt = st.reel.t < st.held - 1e-6 ? Math.min(1 / 30, st.held - st.reel.t) : 0;
    const k = kitOf(st), films = k ? contentOf(k.empire, rules) : null;
    if (!k || !films) {
      end(st);
      return;
    }
    if (st.reel) return step(st, st.reel, k, films, dt, signals);
    if (st.asked) {
      const film = FILM_LIST.find((f) => f.id === st.asked), at = film ? films.seen(film.id) : null;
      st.asked = null;
      if (film && at) begin(st, films, film, at, { kind: at.kind ?? k.voyage.craft.kind, look: at.look ?? 0 }, k);
      return;
    }
    if (!films.may) return;
    for (const film of FILM_LIST) {
      if (!film.due || films.seen(film.id)) continue;
      const at = film.due(k);
      if (at && open()) return begin(st, films, film, at, null, k);
    }
  },
  dispose(st) {
    end(st);
    states.delete(st.stage);
  },
});
