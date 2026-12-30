// The films played (Slice 06): ./film.ts says what a film is. Owner: Slice.
//
//   in        the view leaves her (or the town) and flies into the first shot in one move (./flight.ts); the world slows to a
//             stand as it goes, the hud fades, the film's own light comes up
//   playing   the shots; any key or click ends it
//   out       the last shot flows home the same way, sooner when skipped, and its light with it; the world gathers way and
//             her hands are on the controls as it lands, exactly on the view she would have had
//   after     she plays; what the film showed that has not gone yet goes (a beaten arm slides under)
//
// Seen again from the Almanac it may be the other end of the sea: the view goes there the same way, high over the world
// (./flight.ts `overland`), once what stands there is built. For someone who asks for less motion both ways are a plain
// cross-fade, and the set is `laid` under the last picture.
//
// It is stepped before every other show, so the eye it sets is the one the frame is drawn through and what they draw is
// told by the film. Her helm has set its own eye by then, every frame, held or not: that is the view it leaves and lands on.
// Once a film in a save; another never within FILMS.apart seconds; the Almanac's again at any time.

import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { builderOrbit, glidePose } from '@/empire/jobs/glide';
import { directionOf } from '@/empire/voyage/sailing';
import { defineSystem, type LifeStage, type Signals } from '@/life/api';
import { setLifeFocus } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import { eyeAway } from '@/life/lights/sea/missile/eye-away';
import { lookingOn } from '@/life/lights/fighting/blast/last-hit';
import { flownOn } from '@/life/lights/sea/missile/pilot';
import { seaOf } from '@/life/lights/sea/show';
import type { CameraPose, EyePose } from '@/render/api';
import { eyeMatchingOrbit } from '@/render/eyecam';
import { eyeFocus } from '@/render/stream';
import { setEvening, setHour } from '@/render/evening';
import { appView } from '../view';
import { Ahead, shownIn, type Asks } from './ahead';
import type { Film, FilmKit, Place, Playing } from './film';
import lines from './films.lines';
import rules, { type Films } from './films.rules';
import { FAR_OFF, FLIGHT, flight, flightSeconds, orbitOf, overland, paceAt, smooth, softer, stillToGo } from './flight';
import { t } from '@/i18n';
import { guardHands } from './guard';
import { craftNow, StandIn, type HerCraft } from './her';
import { setFilmHolds, setFilmPace, setFilmShown, setFilmWater } from './hold';
import { FILM_LIST } from './index';
import { mountOverlay, type Overlay } from './overlay';
import { eyeAt, type Frame, type Shot } from './shots';

/** The cross-fade's seconds. */
const FADE = 0.6;
/** (`kept`: seconds one due is kept while she looks at a blast.) Seconds a place seen again is waited for at the most till it is built (she plays on meanwhile), and a still; at the least. */
const WAIT = { again: 6, least: 0.12, kept: 40 } as const;
/** (Look 12) Seconds of the way out of a film that ends elsewhere than it began, to the builder's view there. */
const LAND = { out: 2.6, skipped: 1.6 } as const;
/** Seconds of the still shown to someone who wants less motion. */
const STILL = 2.8;
/** Seconds of the way home the hud takes to come back. */
const HUD = 0.5;
/** What a film showed is gone this long after she plays again, whatever it says (seconds). */
const LINGER = 6;
/** Seen again: how far round it the world is built before the view goes there (columns). */
const AHEAD = 48;
/** Seen again: how far round it the water is lit (columns). */
const LIT = 160;
/** On the way from the map: where on it the map begins to give way to the world, and is gone. */
const MAP = { from: 0.18, till: 0.72 } as const;
/** How far round the film's eye life is awake (columns). */
const AWAKE = 110;

type Phase = 'in' | 'laid' | 'playing' | 'out' | 'after';

interface FilmView {
  getEyeCamera?(): EyePose | null;
  setEyeCamera?(p: EyePose | null): void;
  getCamera?(): CameraPose;
  setCamera?(p: Partial<CameraPose>): void;
  nav?: { shown(): CameraPose; drawn(p: CameraPose): CameraPose; map(): { k: number; moving: boolean } };
  aheadAt?(x: number, z: number, reach?: number): void;
  aheadWhole?(): boolean;
  expectAt?(x: number, z: number, reach: number): void;
  expectWhole?(): boolean;
  canvas?: HTMLCanvasElement;
}

interface Reel {
  film: Film;
  place: Place;
  again: boolean;
  /** How it is come to and left. */
  way: 'flight' | 'fade';
  phase: Phase;
  /** Seconds in the phase, and into the film (before 0: on the way in). */
  pt: number;
  t: number;
  /** Seconds the way in takes, and the way out; how much of the picture was the film's as it turned for home. */
  in: number;
  out: number;
  from: number;
  /** It began in the town: the builder's view then, as drawn; on the map; and whether the film is far from her view (the way there goes high: ./flight.ts `overland`). */
  town: CameraPose | null;
  map: boolean;
  far: boolean;
  /** It is about her ship, which still goes a little on as the world slows: her pace then (columns a second). */
  drift: { along: number } | null;
  frame: Frame;
  playing: Playing | null;
  shots: readonly Shot[];
  path: ((t: number, aspect: number) => EyePose) | null;
  /** She is where it ends (`Playing.lands`). */
  landed: boolean;
  /** (Platform 38) The far places its shots show, made ready before they do. */
  ahead: Ahead | null;
  over: Overlay;
  free: (() => void) | null;
  skipped: boolean;
  title: string;
  /** The builder's camera as it was (seen again, far from it). */
  camera: CameraPose | null;
  eye: boolean;
  /** Seen again: the ship she had then. */
  craft: HerCraft | null;
  her: StandIn | null;
  kit: FilmKit | null;
}

interface State {
  stage: LifeStage;
  reel: Reel | null;
  asked: { id: string; since: number } | null;
  at: number;
  /** (`&filmAt=<s>`, for pictures) It runs in even steps to there and waits; `__lcFilm.seek` sends it on. */
  held: number | null;
  /** (`__lcFilm.first`) One to start now, as though it had just happened. */
  now: { film: Film; at: Place } | null;
  /** One due while she looked at a blast (`passes`), and for how long it has waited (seconds). */
  kept: { film: Film; at: Place; t: number } | null;
}

const states = new WeakMap<LifeStage, State>();

/** The film playing now (its id), or null. */
export const filmPlaying = (stage: LifeStage): string | null => {
  const r = states.get(stage)?.reel;
  return r && r.phase !== 'after' ? r.film.id : null;
};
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
  st.asked = { id, since: performance.now() };
  return true;
}

const lessMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const atHelm = (): boolean => (globalThis as { __lc?: { jobs?: { frame?: { active?: unknown } } } }).__lc?.jobs?.frame?.active === 'helm';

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

const sizeOf = (view: FilmView | undefined): readonly [number, number] => [Math.max(1, view?.canvas?.clientWidth || window.innerWidth), Math.max(1, view?.canvas?.clientHeight || window.innerHeight)];
const shotEye = (r: Reel, view: FilmView | undefined): EyePose => {
  const [w, h] = sizeOf(view), t = r.way === 'fade' ? r.film.still : r.t;
  return r.path ? r.path(t, w / h) : eyeAt(r.shots, t, r.frame, w / h);
};

/** Its set laid: its shots, the side they are seen from, what plays in them. */
function lay(st: State, r: Reel, k: FilmKit): boolean {
  try {
    if (r.craft) {
      r.her = new StandIn(st.stage, r.craft, r.film.her?.(r.place, k) ?? r.place);
      if (r.way === 'fade') setFilmWater({ x: r.place.x, z: r.place.z, reach: LIT, her: r.her.at });
      k = { ...k, kind: r.her.kind };
    }
    if (r.way === 'fade') k = { ...k, still: true };
    r.kit = k;
    r.shots = r.film.shots(k, r.place);
    r.path = r.film.path?.(k, r.place, r.again) ?? null;
    Object.assign(r.frame, r.place, { side: r.film.sided === false ? 1 : (r.film.side?.(k, r.place) ?? sideOf(k, r.shots, r.place)) });
    r.playing = r.film.open(k, r.frame, r.again);
    const [w, h] = sizeOf(appView() as FilmView | undefined);
    r.ahead = new Ahead(r.way === 'fade' ? [] : shownIn(r.shots, r.frame, w / h));
    r.title = r.film.titled?.(k) ?? r.film.name();
    return true;
  } catch (error) {
    console.error(`films: '${r.film.id}' could not be laid`, error);
    return false;
  }
}

function begin(st: State, films: Films, film: Film, place: Place, again: HerCraft | null, k: FilmKit): void {
  const ui = document.querySelector<HTMLElement>('.lc-ui') ?? document.body, view = appView() as FilmView | undefined;
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, helm = atHelm();
  const reel: Reel = {
    film, place: { ...place }, again: !!again, way: lessMotion() ? 'fade' : 'flight', phase: 'in', pt: 0, t: 0, in: 0, out: 0, from: 1, town: null, map: false, far: false, drift: null,
    frame: { ...place, side: 1 }, playing: null, shots: [], path: null, landed: false, ahead: null, over: mountOverlay(document.body, getComputedStyle(ui).fontFamily, touch ? lines.line('films.skip-tap') : t('Skip')),
    free: null, skipped: false, title: '', camera: null, eye: false, craft: again, her: null, kit: null,
  };
  if (!again) films.begin(film.id, { ...place, ...craftNow(k.voyage) });
  st.reel = reel;
  if (reel.way === 'flight') {
    // (The builder's view as shown, not where an ease still under way is going: src/empire/jobs/frame.ts.)
    if (!helm && view?.getCamera) {
      view.setCamera?.((reel.town = view.nav?.shown() ?? view.getCamera()));
      reel.map = (view.nav?.map().k ?? 0) > 0.5;
      // (An eye looks no straighter down than this.)
      if (reel.map) reel.town = { ...view.nav!.drawn(reel.town!), pitch: 89 };
    }
    const b = k.voyage.boat;
    if (helm && !again && Math.hypot(b.x - place.x, b.z - place.z) < 0.01) reel.drift = { along: Math.abs(b.speed) > 0.05 ? b.speed : 0 };
    settle(reel, k, 0);
    if (!lay(st, reel, k)) return end(st);
    const play = helm ? view?.getEyeCamera?.() : null;
    const first = shotEye(reel, view), here = play?.eye ?? (reel.town ? [reel.town.target[0], 0, reel.town.target[2]] : first.eye);
    reel.far = reel.map || Math.hypot(here[0]! - first.eye[0], here[2]! - first.eye[2]) > FAR_OFF;
    reel.in = Math.min(film.way?.in ?? Infinity, play ? flightSeconds(play, first) : FLIGHT.most - 0.2);
    reel.t = -reel.in;
  } else if (reel.way === 'fade' && view?.canvas) reel.over.hold(view.canvas);
  reel.free = guardHands(() => (reel.skipped = true), film.firm);
  setFilmHolds(true);
  setFilmPace(reel.way === 'flight' && st.held === null ? 1 : 0);
  document.documentElement.classList.add('lc-filming');
}

/** A film about her is told from where she comes to a stand. */
function settle(r: Reel, k: FilmKit, t: number): void {
  if (!r.drift) return;
  const b = k.voyage.boat, [dx, dz] = directionOf(b.heading), go = r.drift.along * stillToGo(t);
  r.frame.x = r.place.x = b.x + dx * go;
  r.frame.z = r.place.z = b.z + dz * go;
  r.frame.heading = r.place.heading = b.heading;
}

/** The set struck and the view given back. */
function strike(st: State, r: Reel): void {
  r.playing?.close();
  r.playing = null;
  r.her?.release();
  r.her = null;
  setFilmWater(null);
  if (r.camera) (appView() as FilmView | undefined)?.setCamera?.(r.camera);
  r.camera = null;
  letGo(r);
}
/** The picture is play's again: its light, its eye. (At a helm the job gives its own in its next step.) */
function letGo(r: Reel): void {
  setFilmShown(0);
  r.over.shade(0, 0);
  setEvening(0);
  setHour(null);
  if (r.eye && !atHelm()) (appView() as FilmView | undefined)?.setEyeCamera?.(null);
  r.eye = false;
  document.documentElement.classList.remove('lc-filming');
}

/** The picture `s` of the way (0 to 1) from play's to the film's: its eye, its light. */
function look(r: Reel, s: number): void {
  const view = appView() as FilmView | undefined;
  if (!r.playing || !view?.setEyeCamera) return;
  const film = shotEye(r, view), play = r.way === 'flight' && !r.landed && atHelm() ? view.getEyeCamera?.() : null, town = r.town;
  let e = film;
  const [w, h] = sizeOf(view);
  if (r.far && (play || town)) {
    // (On the first and the last frame it is her own view, to the hair.)
    const from = town ? builderOrbit((fov) => eyeMatchingOrbit(town, fov, w, h, r.map)) : orbitOf(play!);
    e = s >= 1 ? film : s <= 0 && play ? play : overland(from, orbitOf(film), s);
    e = { ...e, ...bothEnds(r, view, s, town ? [town.target[0], town.target[2], 0] : eyeFocus(play!.eye, play!.yaw), film) };
  } else if (s < 1 && play) e = flight(play, film, s, r.frame);
  else if (s < 1 && town) {
    e = glidePose((fov) => eyeMatchingOrbit(town, fov, w, h), film, s, [town.target[0], town.target[2]]);
  }
  view.setEyeCamera(e);
  r.eye = true;
  // (The water where it is seen again is lit as it was then, once the view is nearer to it than to her.)
  if (r.her && r.way === 'flight') setFilmWater(s > 0.45 ? { x: r.place.x, z: r.place.z, reach: LIT, her: r.her.at } : null);
  // (From the town the eye comes from far over it: life is awake round what it looks at.)
  const at = r.far && s > 0.4 ? film.eye : null;
  const x = at ? at[0] : town ? town.target[0] + (film.eye[0] - town.target[0]) * s : e.eye[0], z = at ? at[2] : town ? town.target[2] + (film.eye[2] - town.target[2]) * s : e.eye[2];
  setLifeFocus(x, z, AWAKE);
  setFilmShown(s);
  const t = r.way === 'fade' ? r.film.still : r.t, dark = r.playing.shade?.(t);
  if (dark) r.over.shade(dark[0] * s, dark[1]);
  setEvening((r.playing.evening?.(t) ?? 0) * s);
  setHour(r.playing.hour?.(t) ?? null, s);
}

/**
 * A long way: the world stays built at both its ends the whole time (the stream centres on the nearer, and holds the other
 * as a place about to be come to), so nothing comes in late at either. From the map, the map itself lies over the sea till
 * the eye is low enough for the world to be read.
 */
function bothEnds(r: Reel, view: FilmView, s: number, hers: readonly [number, number, number], film: EyePose): Pick<EyePose, 'stream' | 'map'> {
  const there = eyeFocus(film.eye, film.yaw), near = s < 0.5 && !r.map ? hers : there, other = near === there ? hers : there;
  if (!r.map) view.aheadAt?.(other[0], other[1]);
  return { stream: [near[0], near[1], 0], ...(r.map ? { map: 1 - smooth((s - MAP.from) / (MAP.till - MAP.from)) } : {}) };
}

function step(st: State, r: Reel, k: FilmKit, films: Films, dt: number, signals: Signals): void {
  r.pt += dt;
  k = r.kit ?? k;
  r.her?.step(signals);
  const view = appView() as FilmView | undefined;
  if (r.phase === 'in' || r.phase === 'playing') r.ahead?.step(view as Asks | undefined);
  const go = (p: Phase): void => {
    r.phase = p;
    r.pt = 0;
  };
  const flies = r.way === 'flight';
  /** It ends elsewhere than it began: she is there, and the view goes home to the builder's. */
  const land = (): void => {
    if (r.landed || !r.playing?.lands) return;
    r.landed = true;
    r.playing.lands(signals);
    // (Her helm may still be easing out under the picture: the builder's view is where it goes.)
    r.town = flies ? (view?.getCamera?.() ?? null) : null;
    r.map = false;
    if (r.town) r.far = Math.hypot(r.town.target[0] - shotEye(r, view).eye[0], r.town.target[2] - shotEye(r, view).eye[2]) > FAR_OFF;
  };
  /** Turns for home, from a picture `s` the film's. */
  const home = (s: number): void => {
    r.from = s;
    land();
    const play = flies && !r.landed && atHelm() ? view?.getEyeCamera?.() : null;
    r.out = !flies ? 0 : r.landed ? (r.skipped ? LAND.skipped : LAND.out) : Math.min(r.film.way?.out ?? Infinity, play ? flightSeconds(play, shotEye(r, view), r.skipped) : r.skipped ? FLIGHT.skipped + 0.15 : FLIGHT.most - 0.4);
    r.playing?.leave?.(r.skipped);
    if (r.way === 'fade' && view?.canvas) r.over.hold(view.canvas);
    go('out');
  };
  /** The film's clock, its actors, and its words (`said`: how much of them shows). */
  const play = (said: number): void => {
    r.t += dt;
    r.playing!.step(r.way === 'fade' ? r.film.still : r.t, dt, signals);
    const named = r.way === 'fade' && r.film.named < Infinity ? 0.2 : r.film.named;
    r.over.name(r.title, smooth((r.t - named) / 0.5) * said);
    r.over.skip(0.85 * smooth((r.t - 0.5) / 0.5) * said);
  };
  switch (r.phase) {
    case 'in': {
      if (flies) {
        if (st.held === null) setFilmPace(paceAt(r.pt));
        if (r.pt <= FLIGHT.slows) settle(r, k, r.pt);
        play(0);
        const s = (r.far ? softer : smooth)((r.t + r.in) / r.in);
        look(r, s);
        if (r.skipped) home(s);
        else if (r.t >= 0) go('playing');
        return;
      }
      if (!r.over.held) return r.over.fade(1);
      r.over.fade(1);
      setFilmShown(1);
      if (r.again) {
        r.camera = view?.getCamera?.() ?? null;
        view?.setCamera?.({ target: [r.place.x, 0.5, r.place.z] });
      }
      if (!lay(st, r, k)) {
        strike(st, r);
        films.ended();
        setFilmHolds(false);
        return go('after');
      }
      return go('laid');
    }
    case 'laid': {
      r.playing!.step(r.film.still, dt, signals);
      look(r, 1);
      if (!r.skipped && (r.pt < WAIT.least || (r.playing!.ready?.() === false && r.pt < WAIT.again))) return;
      r.t = 0;
      go('playing');
      return;
    }
    case 'playing': {
      play(1);
      if (r.t >= (r.playing!.landsAt ?? Infinity)) land();
      look(r, 1);
      if (!flies) r.over.fade(1 - r.pt / FADE);
      if (r.skipped || r.t >= (r.way === 'fade' ? STILL : r.film.seconds)) home(1);
      return;
    }
    case 'out': {
      // (The last shot goes on as it is left.)
      play(1 - smooth(r.pt / Math.min(0.35, r.out || 1)));
      if (flies) {
        const left = r.out - r.pt, slows = Math.min(FLIGHT.slows, r.out * 0.7);
        look(r, r.from * (1 - (r.far ? softer : smooth)(r.pt / r.out)));
        if (left < HUD) document.documentElement.classList.remove('lc-filming');
        if (left < slows) {
          if (st.held === null) setFilmPace(paceAt(left, slows));
          r.free?.();
          r.free = null;
        }
        if (left > 0) return;
        letGo(r);
        films.ended();
        setFilmHolds(false);
        return go('after');
      }
      look(r, 1);
      if (!r.over.held) return r.over.fade(0);
      r.over.fade(1);
      strike(st, r);
      films.ended();
      go('after');
      return;
    }
    case 'after': {
      if (flies) {
        r.playing?.step(r.t += dt, dt, signals);
        if (r.pt < LINGER && r.playing?.after?.()) return;
        return end(st);
      }
      // (One frame under the last picture, so the first one seen is hers again.)
      if (r.pt > 0.05) setFilmHolds(false);
      const words = 1 - smooth(r.pt / 0.25);
      r.over.name(r.title, words);
      r.over.skip(0.85 * words);
      r.over.fade(1 - (r.pt - 0.05) / FADE);
      if (r.pt > 0.3) {
        r.free?.();
        r.free = null;
      }
      if (r.pt >= FADE + 0.06) end(st);
    }
  }
}

function end(st: State): void {
  const r = st.reel;
  if (!r) return;
  st.reel = null;
  if (r.phase === 'after' && r.playing) {
    // (She has had her view back since it landed.)
    r.playing.close();
    r.playing = null;
    r.her?.release();
    r.her = null;
    setFilmWater(null);
  } else if (r.phase !== 'after') strike(st, r);
  setFilmHolds(false);
  document.documentElement.classList.remove('lc-filming');
  r.free?.();
  r.over.remove();
}

/** Ended where it broke: what it may no longer be able to put away itself is left, the rest given back. */
function broken(st: State, r: Reel): void {
  try {
    r.playing?.close();
  } catch {
    // (told of already)
  }
  r.playing = null;
  end(st);
}

/** The world is on the screen, and nothing else has the view: a film may begin. */
function open(): boolean {
  if (document.hidden || document.querySelector('.lc-loading:not([data-state="done"])') || document.querySelector('[data-ui="opening-veil"]')) return false;
  // (Nor while the view turns over into the map or out of it.)
  if ((appView() as FilmView | undefined)?.nav?.map().moving) return false;
  return (globalThis as { __lc?: { jobs?: { frame?: { gliding?: boolean } } } }).__lc?.jobs?.frame?.gliding !== true;
}

export default defineSystem<State>({
  id: 'lights.films',
  order: -50,
  create(ctx) {
    const st: State = { stage: ctx.stage, reel: null, asked: null, at: 0, held: null, now: null, kept: null };
    states.set(ctx.stage, st);
    if (typeof window !== 'undefined') {
      const at = new URLSearchParams(window.location?.search ?? '').get('filmAt');
      if (at !== null) st.held = Number(at);
      // (For pictures and tests: where it is, and to have it wait at a moment.)
      (window as unknown as { __lcFilm?: unknown }).__lcFilm = {
        now: () => (st.reel ? { id: st.reel.film.id, phase: st.reel.phase, t: st.reel.t, side: st.reel.frame.side, in: st.reel.in, out: st.reel.out, way: st.reel.way } : null),
        seek: (t: number | null) => void (st.held = t),
        again: (id: string) => playAgain(st.stage, id),
        // (As though its first had just happened to the ship she steers now.)
        first: (id: string) => {
          const k = kitOf(st), films = k ? contentOf(k.empire, rules) : null, film = FILM_LIST.find((f) => f.id === id);
          if (!k || !films || !film || st.reel) return false;
          const b = k.voyage.boat;
          st.now = { film, at: { x: b.x, z: b.z, heading: b.heading } };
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
    const r = st.reel;
    if (st.held !== null && r && r.phase !== 'after' && (r.phase === 'playing' || r.way === 'flight')) dt = r.t < st.held - 1e-6 ? Math.min(1 / 30, st.held - r.t) : 0;
    const looks = lookingOn(st.stage, dt);
    const k = kitOf(st), films = k ? contentOf(k.empire, rules) : null;
    if (!k || !films) {
      end(st);
      return;
    }
    if (r) {
      try {
        return step(st, r, k, films, dt, signals);
      } catch (error) {
        // (Platform 37) A film that breaks is over, and play is hers again: switched off with its film still up, this
        // left the world standing still and her buttons away for good.
        console.error(`films: '${r.film.id}' broke and is over`, error);
        films.ended();
        return broken(st, r);
      }
    }
    if (st.now) {
      const { film, at } = st.now;
      st.now = null;
      return begin(st, films, film, at, null, k);
    }
    if (st.asked) {
      const { id, since } = st.asked, film = FILM_LIST.find((f) => f.id === id), at = film ? films.seen(film.id) : null;
      // (What stands there is built first, while she still has her own view.)
      const view = appView() as FilmView | undefined;
      if (film && at) {
        view?.aheadAt?.(at.x, at.z, AHEAD);
        if ((view?.aheadWhole?.() === false || !open()) && now - since < WAIT.again * 1000) return;
      }
      st.asked = null;
      if (film && at) begin(st, films, film, at, { kind: at.kind ?? k.voyage.craft.kind, look: at.look ?? 0 }, k);
      return;
    }
    if (st.kept && (st.kept.t += dt) > WAIT.kept) st.kept = null;
    for (const film of FILM_LIST) {
      if (!film.owed || !film.due) continue;
      const at = film.due(k);
      if (at && open()) return begin(st, films, film, at, null, k);
    }
    if (!films.may) return;
    // (Platform 37) Nor while she flies something herself, a missile, a rocket or a plane: a film took the view from her
    // in mid-flight. Nor over an explosion, till it has been looked at. It comes after, if it is still to come then.
    if (flownOn(st.stage) || eyeAway(k.empire) || looks) {
      for (const film of FILM_LIST) {
        if (!film.passes || !film.due || films.seen(film.id) || st.kept) continue;
        const at = film.due(k);
        if (at) st.kept = { film, at, t: 0 };
      }
      return;
    }
    if (st.kept && k.voyage.helm) {
      if (!open()) return;
      const { film, at } = st.kept, b = k.voyage.boat;
      st.kept = null;
      return begin(st, films, film, { ...at, x: b.x, z: b.z, heading: b.heading }, null, k);
    }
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
