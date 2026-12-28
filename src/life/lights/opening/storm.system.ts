// The storm in the game's own hand (Home 04b, 13, 14): her boat on the real sea, by night, until a wave puts her ashore. Owner: Home.
//
// Nothing here runs unless the opening's film (./film.ts) begins it. While it runs, each frame, from the
// film's one clock (./beats.ts, ./voyage.ts):
//
//   the sea      the sea itself, told what the storm is (src/render/sea-storm.ts): its own sheet rises and falls in
//                long swells that roll in to the landing, a great wave comes up astern, breaks at the water's edge and
//                runs up the strand in white water, and the next wash after it. No drawing of a wave is laid on the
//                water: the water is the wave (src/render/shaders/storm.ts).
//   her boat     the hull the wreck is, whole (./boat.ts), afloat on that sea (./voyage.ts: her heave, pitch, roll
//                and her way are the water under her), white water along her sides; the great wave lifts her stern,
//                she runs down its face and is carried in on it, over the water's edge; it drains from under her and
//                she grounds and heels, her mast cracks and goes over the side with its sail and lantern; the next
//                wash floats her a moment and pushes her up to where the wreck lies, and from then the hull she was
//                is the wreck itself (the landing's own, hidden until then).
//   her lantern  the game's warm light, slot 1 (render/warmlight.ts), borrowed and given back.
//   lightning    three forked bolts from the cloud to the sea or the headland ahead of her, a few frames each
//                (a stroke, a flicker, the return stroke): their white core in a warm-white glow, the ground at
//                their foot lit (warm-light slot 0, free until the landing's fire is lit), the whole picture's light
//                jumping to a cold bright with them through the game's own lightning (the grade and the cloud)
//                and a softer flicker in the cloud after (the thunder's delay).
//   the night    the sky held at the dawn's first dark (the night's picture; never the rules' first night), her clearing in the mist (the view's lamp), the heavy sea
//                (render/cloud.ts `setSeaLook`), and the game's own weather told what the storm is: its rain
//                over the cloud, its wind, its lightning.
//   the view     (Home 15) from right behind her, through the perspective eye, riding the same sea (./chase.ts): the
//                swells lift the eye and then her, the shore ahead past her sail; once she is aground it comes up and
//                round to her on the strand and out to the town's usual picture.
//
// It runs after the sea's own frame and the landing (order 42), so what it says of the lamp, the sea and the
// sky is what is drawn. When the film ends everything is released: no mesh, no light, nothing said to the sky
// or the sea.

import { CELL_H, columnIndex, inColumnBounds, SEA_Y } from '@/core/grid';
import { AIRBORNE } from '@/gen/airborne';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import type { WeatherSignal } from '@/life/season';
import { warmAudio } from '@/life/sound/context';
import type { CameraPose, EyePose, TownView } from '@/render/api';
import { setSeaLook } from '@/render/cloud';
import { setLampReach } from '@/render/mist';
import { setFilming, setSeaStorm, stormLift, type SeaStorm } from '@/render/sea-storm';
import { useWarmLight } from '@/render/warmlight';
import type { ShapePlan } from '@/resolve/plan';
import { fly, mulInto, place } from '../../motion/pose';
import { MAT } from '@/core/world';
import { landfallFilm } from '../landfall.system';
import { lanternMesh, RIG, sailMesh } from '../sea/meshes';
import { Walker } from '../walker';
import { ease, FLASHES, OPENING, stormAt } from './beats';
import { STORM_RIG, stormHullMesh, stormMastMesh } from './boat';
import { stormCourse, type Course } from './course';
import { boltMesh } from './sea-art';
import { chaseOf, type CHASE, type Chase } from './chase';
import { HELD } from './trailer/crew';
import type { Shore } from './trailer/landing';
import { shoreAway, voyageOf, WASH, type Afloat, type Voyage } from './voyage';

/** How far her lantern's light reaches over the water (columns), and how strong. */
const LANTERN = { reach: 7, strength: 1.25 } as const;
/** A bolt's foot: columns ahead of her and aside (each bolt its own side; mirrored with the view's side), and the light at
 * its foot (warm-light slot 0). */
const BOLT_AT = [
  { ahead: 9, aside: -6.5 },
  { ahead: 7.5, aside: 7 },
  { ahead: 10, aside: -3.5 },
] as const;
const BOLT_LIGHT = { up: 2, reach: 7, strength: 0.85 } as const;
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The two stepping out of her: how high over her side (when, ./trailer/beats.ts OUT). */
const STEP_OUT = 0.32;
/**
 * (Home 16) A slow device: when, over the last `window` seconds of the film running (not held), `share` of its frames
 * took longer than `frame` seconds, the rest of the film is drawn the cheap way: its white water without cells
 * (shaders/storm.ts), `rain` of its rain, and the view a level of the game's own lower (`level`: the first level drawn
 * at no more than `pixels` device pixels to a CSS pixel, without super-sampling, never a rough one), given back at the
 * hand-over. Not before `after` seconds (the first frames are the shaders' and the stream's). Once cheap, cheap to the
 * end: nothing flips back and forth. `window.__lcOpeningLod = 0 | 1` holds it either way (for pictures).
 */
export const SLOW = { frame: 0.034, window: 1, share: 0.6, after: 0.4, rain: 0.55, pixels: 1.5 } as const;
/**
 * (Platform 35) How far off a phone's stream takes the land to be (columns, src/render/stream.ts `lift`): only what stands round the beach
 * is built in full for the film, the rest are the silhouettes its town is seen in anyway. All of it built held 300 MB more, and went on to.
 */
const REACH = (): number => (Math.min(window.innerWidth, window.innerHeight) < 600 ? 62 : 0);
/** (Slice 09) How large the lantern in the sand is (1: as it hung at her masthead). */
const STOOD = 0.72;
/** An instance's own fourth number that says it floats by its own reckoning (src/render/shaders/storm.ts, SEA_FLOAT). */
const AFLOAT = 0.5;

/** A mesh as a thing of the air (src/gen/airborne.ts): the sea's floor never cuts it off (her hull rides below the
 * sea's level in a trough), and moving it every frame costs no redraw of the grounding. */
const aloft = new WeakMap<MeshData, MeshData>();
function inTheAir(mesh: MeshData): MeshData {
  let m = aloft.get(mesh);
  if (!m) {
    m = { ...mesh, pattern: mesh.pattern.map((p) => p | AIRBORNE) };
    aloft.set(mesh, m);
  }
  return m;
}

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  on: boolean;
  t: number;
  /** (Slice 04b) The film is hurried to its end: no lightning. */
  calm?: boolean;
  view: TownView | null;
  home: CameraPose | null;
  course: Course | null;
  hull: InstanceHandle | null;
  mast: InstanceHandle | null;
  sail: InstanceHandle | null;
  lamp: InstanceHandle | null;
  /** The two aboard (the two who come up the sand after): at her tiller and on her thwart. */
  crew: Walker[];
  bolts: { core: InstanceHandle; glow: InstanceHandle }[];
  /** (Home 14) Her voyage on the storm's sea, what the sea is told of it, and her pose now. */
  voyage: Voyage | null;
  /** (Home 15) The film's view: the eye astern of her, and on to the builder's (./chase.ts). `eyed`: the view's eye is ours. */
  chase: Chase | null;
  chased: unknown;
  eyed: boolean;
  looks: EyePose | null;
  /** The eye's shaders are ready (the film's clock waits for it under the night's veil). */
  ready: boolean;
  sea: SeaStorm;
  pose: Afloat;
  /** The light at a bolt's foot is in slot 0 (given back when it goes). */
  boltLit: boolean;
  /** Which side of her wake the eye stands (1 or -1): the side the builder's view is on. */
  side: number;
  seed: number;
  /** The landing's wreck is drawn (she has struck, and the hull she was is it). */
  wrecked: boolean;
  /** What of the landing's is drawn now (the wreck 2, her things 1): told again only when it changes. */
  shown: number;
  /** The game's weather as the storm last told it (left as the film's end leaves it, skipped or not). */
  weather: WeatherSignal | null;
  /** (Home 16) The last frames' gaps (seconds) while the film ran, and the clock they ran to; cheap once slow. */
  gaps: number[];
  lastT: number;
  cheap: boolean;
  /** (Home 16) The view's level before the film lowered it (null: it did not). */
  levelWas: number | null;
  /** (Slice 09) Where the lantern stands in the sand by the two, lit, from when they are ashore. */
  stood: [number, number, number] | null;
  /** ... where the two stand, and whether they have gone up the sand. */
  beside: { x: number; y: number; z: number }[];
  left: boolean;
  told: Told;
  shore: Shore | null;
  seen: number;
  /** (Home 16) The level it lowered the view to. */
  lowered: number;
  m: number[];
  m2: number[];
  m3: number[];
  m4: number[];
}

const states = new WeakMap<LifeStage, State>();

/** (Slice 09) What of the beach the drawn film leaves to the game. */
export interface Told {
  /** The eye (null: the beach's own view). */
  eye: EyePose | null;
  /** She is the game's own hull now (before: the film draws her). */
  hers: boolean;
  /** How far each of the two has climbed out of her (0 aboard, 1 on the sand beside her). */
  out: readonly number[];
  /** How strong her lantern's light falls on the sand (0 to 1). */
  light: number;
  /** How far up the sand the water has come (columns past its edge): her things lie where it has been. */
  come: number;
}
const LANDED: Told = { eye: null, hers: true, out: [1, 1], light: 1, come: 99 };
/** The beach's weather is the morning's own from the first of it that is seen: as the storm leaves it by this moment of its clock. */
const CLEARED = 10.15;

/** What the film asks of the storm. */
export interface StormFilm {
  /** The storm begins: the view it moves, and the pose the view is handed over in. */
  begin(view: TownView, home: CameraPose): void;
  /** The film's clock, each frame. */
  /** (Slice 04b) `calm`: the film is being hurried to its end: no lightning (a flash a frame long would flicker). */
  at(t: number, calm?: boolean): void;
  /** (Home 16) 1 once the film is drawn the cheap way on a slow device (SLOW), else 0. */
  readonly lod: number;
  /** Ended (the hand-over, or a skip): everything given back, the wreck on the beach. */
  end(): void;
  /** (Home 15) The view's eye is ready to draw (its shaders made): the film's clock starts then. */
  readonly ready: boolean;
  /** (Slice 07) How the view looks now (null: the town's own picture). */
  readonly eye: EyePose | null;
  /** (Slice 09) The beach as the drawn film must meet it (./trailer/landing.ts; null: not there yet). */
  readonly shore: Shore | null;
  /** (Slice 09) What the drawn film has the beach show now. */
  tell(o: Told): void;
  /** When it was last brought up to date (performance.now). */
  readonly seen: number;
  /** (Slice 09) Where the two stand beside her on the sand; and they go from there (the landing's two take over: landfall.system.ts `ashore`). */
  readonly stand: { x: number; y: number; z: number }[];
  leave(): void;
  /** Her boat is on the water. */
  readonly afloat: boolean;
  /** Where her hull is (null: not drawn). */
  readonly boat: { x: number; y: number; z: number; yaw: number } | null;
}

function release(st: State): void {
  for (const h of [st.hull, st.mast, st.sail, st.lamp]) h?.release();
  for (const b of st.bolts) {
    b.core.release();
    b.glow.release();
  }
  st.hull = st.mast = st.sail = st.lamp = null;
  st.bolts = [];
  st.voyage = null;
  st.chase = null;
  if (st.eyed) st.view?.setEyeCamera(null);
  st.eyed = false;
  setSeaStorm(null);
  setFilming(false);
  // (Home 16) The view's level given back, unless something else has set it since.
  if (st.levelWas !== null && st.view?.quality && st.view.setQuality && st.view.quality().level === st.lowered) st.view.setQuality(st.levelWas);
  st.levelWas = null;
  if (st.boltLit) useWarmLight(0, null);
  st.boltLit = false;
  for (const c of st.crew) c.release();
  st.crew = [];
  st.course = null;
  st.stood = null;
  st.beside = [];
  st.left = false;
  st.shore = null;
  st.told = LANDED;
  useWarmLight(1, null);
}

export function stormFilm(stage: LifeStage): StormFilm | null {
  const st = states.get(stage);
  if (!st) return null;
  return {
    begin(view, home) {
      st.on = true;
      st.t = 0;
      st.view = view;
      st.home = { ...home };
      setFilming(true);
      // (Home 16) The page's sound is made now, under the night's veil while the eye's shaders are (the clock waits):
      // made at its own idle moment it froze the film's first second for 100 to 300 ms.
      warmAudio();
      st.gaps = [];
      st.lastT = -1;
      st.cheap = false;
      st.levelWas = null;
      // (Home 15) The film is seen through the perspective eye: its shaders are made now, under the night's veil.
      st.ready = !view.prepareEye;
      void view.prepareEye?.().then(() => {
        st.ready = true;
      });
    },
    at(t, calm = false) {
      st.t = t;
      st.calm = calm;
    },
    end() {
      if (!st.on) return;
      st.on = false;
      release(st);
      // The weather is left as the film's last frame leaves it, so a skip is the same morning: no rain, no
      // lightning, the last of the cloud going.
      if (st.weather) {
        const last = stormAt(OPENING.length);
        st.weather.rain = last.rain;
        st.weather.gust = last.gust;
        st.weather.cloud = last.cloud;
        st.weather.flash = 0;
        st.weather = null;
      }
      st.view?.setLamp?.(null);
      setLampReach(null);
      st.view = null;
      landfallFilm(stage)?.wreck(true);
      st.wrecked = true;
    },
    get ready() {
      return st.ready;
    },
    get lod() {
      return st.cheap ? 1 : 0;
    },
    get eye() {
      return st.eyed ? st.looks : null;
    },
    get shore(): StormFilm['shore'] {
      return st.shore;
    },
    tell(o) {
      st.told = o;
    },
    get seen() {
      return st.seen;
    },
    get stand() {
      return st.beside;
    },
    leave() {
      st.left = true;
    },
    get afloat() {
      return st.on && !!st.hull && !st.wrecked;
    },
    get boat() {
      return st.on && st.hull && !st.wrecked && st.voyage ? { x: st.pose.x, y: st.pose.y, z: st.pose.z, yaw: st.pose.yaw } : null;
    },
  };
}

/** Her course for a shape and a wreck (the storm's own, and the tests'). */
export function courseFor(shape: ShapePlan, wreck: { x: number; z: number; yaw: number }): Course {
  const h = shape.terrain.height;
  return stormCourse((cx, cz) => !inColumnBounds(cx, cz) || (h[columnIndex(cx, cz)] ?? 0) > 0, wreck);
}

/** The top of the ground at (x, z): the land's, or the sea's level over water. */
function groundAt(shape: ShapePlan, x: number, z: number): number {
  const cx = Math.floor(x), cz = Math.floor(z);
  const h = inColumnBounds(cx, cz) ? (shape.terrain.height[columnIndex(cx, cz)] ?? 0) : 0;
  return h > 0 ? h * CELL_H : SEA_Y;
}

/** (Home 16) The film's frames watched while it runs: a second of slow ones and the rest of it is drawn the cheap way (SLOW). */
function watchSlow(st: State, dt: number, view: TownView): void {
  const force = (globalThis as { __lcOpeningLod?: number }).__lcOpeningLod;
  const running = st.t > st.lastT + 1e-4;
  st.lastT = st.t;
  if (force === 0 || force === 1) {
    if ((force === 1) !== st.cheap) cheapen(st, view, force === 1);
    return;
  }
  if (st.cheap || !running || st.t < SLOW.after || !st.ready) return;
  st.gaps.push(dt);
  let sum = 0, slow = 0, n = 0;
  for (let i = st.gaps.length - 1; i >= 0 && sum < SLOW.window; i--, n++) {
    sum += st.gaps[i]!;
    if (st.gaps[i]! > SLOW.frame) slow++;
  }
  if (st.gaps.length > n) st.gaps.splice(0, st.gaps.length - n);
  if (sum >= SLOW.window && slow >= SLOW.share * n) cheapen(st, view, true);
}

/**
 * (Home 16) The level a slow device's film is drawn at: the first below `level` with no super-sampling and at most
 * SLOW.pixels device pixels to a CSS pixel, else the next one down; never a rough one (−1: none lower).
 */
export function cheapLevel(levels: readonly { pixelRatio: number; superSample: number; rough?: true }[], level: number): number {
  const lower = levels.findIndex((l, i) => i > level && !l.rough && l.superSample <= 1 && l.pixelRatio <= SLOW.pixels);
  return lower >= 0 ? lower : levels.findIndex((l, i) => i > level && !l.rough);
}

/** (Home 16) The film drawn the cheap way (or back): the sea's white water and the rain (read each frame), and the view's level. */
function cheapen(st: State, view: TownView, on: boolean): void {
  st.cheap = on;
  const q = view.quality?.();
  if (!q || !view.setQuality) return;
  if (on) {
    const at = cheapLevel(q.levels, q.level);
    if (at < 0) return;
    st.levelWas ??= q.level;
    st.lowered = at;
    view.setQuality(at);
  } else if (st.levelWas !== null) {
    if (q.level === st.lowered) view.setQuality(st.levelWas);
    st.levelWas = null;
  }
}

function frame(st: State, dt: number, signals: Signals): void {
  const film = landfallFilm(st.stage), beach = film?.beach, view = st.view, shape = st.shape;
  if (!film || !beach || !shape || !view) return;
  const W = beach.wreck;
  if (!st.course || !st.voyage) {
    const h = shape.terrain.height;
    const land = (cx: number, cz: number): boolean => !inColumnBounds(cx, cz) || (h[columnIndex(cx, cz)] ?? 0) > 0;
    st.course = courseFor(shape, W);
    st.voyage = voyageOf(st.course, { land }, W);
    // (Everything of hers floats by her own reckoning, ./voyage.ts: the renderer is told so, AFLOAT, and neither lifts
    // it with the swell a second time nor hides what of her hull rides below the sea's level in a trough.)
    const afloat = (mesh: MeshData): InstanceHandle => {
      const h = st.stage.spawnMesh(inTheAir(mesh), HIDDEN);
      h.setParams(1, 0, 0, AFLOAT);
      return h;
    };
    st.hull = afloat(stormHullMesh());
    st.mast = afloat(stormMastMesh());
    st.sail = afloat(sailMesh());
    st.lamp = afloat(lanternMesh());
    st.bolts = FLASHES.map((_, k) => ({ glow: st.stage.spawnMesh(boltMesh(k, true), HIDDEN), core: st.stage.spawnMesh(boltMesh(k, false), HIDDEN) }));
    // (The two aboard are things of the air too, as her hull is: nothing that stands on the ground moves while the
    // storm plays, so the grounding is not drawn again for it, the dearest pass of a frame.)
    const air: LifeStage = { ...st.stage, spawnMesh: afloat };
    st.crew = [0, 1].map((i) => {
      const c = new Walker(air, st.seed, i);
      c.still = 'sit';
      return c;
    });
    st.wrecked = false;
    st.shown = 0;
    film.wreck(false);
    // The side of her wake the eye stands on: the side it will come round to (toward where the builder's view stands),
    // so its move up to the beach carries on the way it already leans.
    const D = st.voyage.dir, hy = (st.home!.yaw * Math.PI) / 180;
    st.side = D.z * Math.sin(hy) - D.x * Math.cos(hy) >= 0 ? 1 : -1;
  }
  const t = st.t, b = stormAt(Math.max(t, CLEARED)), voyage = st.voyage, told = st.told;
  st.seen = performance.now();
  watchSlow(st, dt, view);

  // The sky, and the game's own weather told what the storm is.
  // (For pictures, a held film looked at another way: its view, and the sky and the rain held.)
  const tune = (globalThis as { __lcOpeningLook?: Partial<typeof CHASE> & { sky?: number; rain?: number } }).__lcOpeningLook;
  film.sky(tune?.sky ?? b.sky);
  const w = (signals as { weather?: WeatherSignal }).weather;
  if (w && !Object.isFrozen(w)) {
    st.weather = w;
    w.rain = (tune?.rain ?? b.rain) * (st.cheap ? SLOW.rain : 1);
    w.gust = b.gust;
    w.cloud = b.cloud;
    w.flash = st.calm ? 0 : b.flash;
  }

  // Her hull, where the sea has her; and the sea told of her (the white water along her sides, more the faster she is
  // driven, none once the ground has her).
  const at = voyage.at(t, st.pose);
  const sea = voyage.sea(t, b.heavy, st.sea);
  sea.cheap = st.cheap ? 1 : 0;
  if (!b.wrecked) {
    sea.hullX = at.x;
    sea.hullZ = at.z;
    sea.hullYaw = at.yaw;
    sea.hullK = (1 - at.aground) * Math.min(1, 0.3 + at.speed / 5);
  }
  // (Told until the sand has dried: the washes outlast her.)
  setSeaStorm(t < OPENING.strike + WASH.dry ? sea : null);
  fly(at.x, at.y, at.z, at.yaw, at.pitch, at.roll, 1, st.m);

  // The hull she was is the wreck once she lies as it lies; her things are on the strand from when the great wave has
  // thrown them up it (under its white water as they come).
  // (They lie where the wave's white water has been.)
  const coming = told.come < 9;
  const shown = (b.wrecked ? 2 : 0) + (coming ? 0 : 1);
  if (shown !== st.shown || coming) {
    st.shown = shown;
    st.wrecked = b.wrecked;
    const L = voyage.landing, D = voyage.dir;
    film.wreck(b.wrecked, coming ? (x, z) => (x - L.x) * D.x + (z - L.z) * D.z < told.come - 1 : true);
    if (b.wrecked) for (const h of [st.hull, st.mast, st.sail]) h?.setMatrix(HIDDEN);
  }
  // (Slice 09) The two are aboard as the sand takes her; then they climb over her side, one after the other, with their lantern, to stand
  // beside her on the eye's side of her, until the film sends them up to the fire.
  const out = film.comes(), rests = st.chase ? st.chase.at(CLEARED) : null;
  if (!st.stood && out[0] && rests) {
    const F = beach.fire, D = voyage.dir, unitTo = (x: number, z: number): [number, number] => [(x - W.x) / (Math.hypot(x - W.x, z - W.z) || 1), (z - W.z) / (Math.hypot(x - W.x, z - W.z) || 1)], e = unitTo(rests.eye[0], rests.eye[2]), f = unitTo(F.x, F.z);
    const spot = (toEye: number, toFire: number): { x: number; y: number; z: number } => {
      let x = W.x + e[0] * toEye + f[0] * toFire, z = W.z + e[1] * toEye + f[1] * toFire;
      // (Never in the water: up the sand until it is dry.)
      for (let i = 0; i < 12 && (x - voyage.landing.x) * D.x + (z - voyage.landing.z) * D.z < 1.1; i++) [x, z] = [x + D.x * 0.25, z + D.z * 0.25];
      return { x, y: groundAt(shape, x, z) + 0.02, z };
    };
    // (Closer in on a narrow picture.)
    const near = window.innerWidth < window.innerHeight ? 0.8 : 0;
    st.beside = [spot(2.7, 1.75 - near), spot(2.9, 2.5 - near)].slice(0, out.length);
    const l = spot(3.05, 2.1 - near);
    st.stood = [l.x, l.y - 0.02, l.z];
  }
  st.crew.forEach((c, i) => {
    const by = st.beside[i], k = ease(told.out[i] ?? 1);
    if (!told.hers || st.left || !by || !rests) {
      if (c.shown) c.hide();
      return;
    }
    // (Home 32) Each on a bench of hers, hips on the wood, as she lies; where the drawn two sat (./trailer/props.ts seats).
    const b0 = { x: 0, y: RIG.sits[i]!.y, z: RIG.seat.z + i * 0.95 }, faces = Math.atan2(rests.eye[0] - by.x, rests.eye[2] - by.z) + (i ? 0.7 : -0.9);
    if (k < 1) c.sitAboard(st.m, b0.x, b0.y, b0.z);
    if (k > 0) {
      const from = k < 1 ? { x: c.x, y: c.y, z: c.z } : by;
      c.still = k < 1 ? 'leap' : i ? 'chat' : 'look';
      c.at({ x: from.x + (by.x - from.x) * k, y: from.y + (by.y - from.y) * k + STEP_OUT * Math.sin(Math.PI * k), z: from.z + (by.z - from.z) * k }, k < 1 ? Math.atan2(by.x - from.x, by.z - from.z) : faces);
    }
    c.update(dt);
  });
  let lit = 0, gx = 0, gy = 0, gz = 0;
  if (!told.hers) for (const h of [st.hull, st.mast, st.sail, st.lamp]) h?.setMatrix(HIDDEN);
  else if (!b.wrecked) {
    st.hull!.setMatrix(st.m);
    // The mast's top, cracking as she grounds and going over the side: slowly, then all at once.
    const f = b.fall * b.fall;
    const R = STORM_RIG, fore = 0.064;
    mulInto(st.m3, st.m, fly(f * 0.3, R.breakY - f * 0.35, R.mastZ, 0, -f * 0.5, -f * 1.85, 1, st.m2));
    st.mast!.setMatrix(st.m3);
    // Its yard and sail, full of the wind until it goes; her lantern at the masthead.
    const fill = 1 + 0.25 * Math.sin(t * 9) * (1 - f);
    // (Home 15: as the top goes over, its yard swings round to lie along her side, so the sail is cloth draped
    // over her gunwale and down to the sand, not a sheet stood on its edge across her: seen close now.)
    st.sail!.setMatrix(mulInto(st.m4, st.m3, place(0, R.yardUp, fore, -f * 1.25, 1, 1 - 0.45 * f, fill * (1 - 0.6 * f), st.m2)));
  }
  if (st.stood) {
    // (From the hand that held it aboard to the sand, with the first of them: the one who sat by it.)
    const k = ease(told.out[1] ?? 1), [x, y, z] = st.stood, h = HELD, hx = st.m[0]! * h[0] + st.m[4]! * h[1] + st.m[8]! * h[2] + st.m[12]!, hy = st.m[1]! * h[0] + st.m[5]! * h[1] + st.m[9]! * h[2] + st.m[13]!, hz = st.m[2]! * h[0] + st.m[6]! * h[1] + st.m[10]! * h[2] + st.m[14]!;
    const lx = hx + (x - hx) * k, ly = hy - 0.25 * STOOD + (y - hy + 0.25 * STOOD) * k + STEP_OUT * Math.sin(Math.PI * k), lz = hz + (z - hz) * k, size = 1 + (STOOD - 1) * k;
    if (told.hers) st.lamp!.setMatrix(fly(lx, ly + 0.25 * size, lz, 0.5, 0.06, 0.12, size, st.m4));
    [lit, gx, gy, gz] = [0.7 * told.light, lx, ly + 0.5, lz];
  }
  // Her lantern is a light in the picture: on her sail, her hull and the water round her.
  const flicker = 0.93 + 0.07 * Math.sin(t * 17) * Math.sin(t * 7.3);
  useWarmLight(1, lit > 0.01 ? { x: gx, y: gy + 0.2, z: gz, reach: LANTERN.reach, strength: LANTERN.strength * lit * flicker } : null);

  // The view (Home 15, ./chase.ts): from right behind her, riding the same sea; once she has struck, up and round
  // to her on the strand, and out to the builder's own picture, where the eye is given back.
  const home = st.home!;
  const dx = voyage.dir.x, dz = voyage.dir.z;
  if (!st.chase || st.chased !== tune) {
    const tmp = {} as SeaStorm;
    const h = shape.terrain.height;
    const world = { land: (cx: number, cz: number): boolean => !inColumnBounds(cx, cz) || (h[columnIndex(cx, cz)] ?? 0) > 0 };
    st.chased = tune;
    st.chase = chaseOf(
      st.course!,
      voyage,
      {
        water: (at, x, z) => (at < OPENING.strike + WASH.dry ? stormLift(voyage.sea(at, stormAt(at).heavy, tmp), x, z, shoreAway(world, x, z)) : 0),
        ground: (x, z) => groundAt(shape, x, z),
      },
      W,
      home,
      st.side,
      tune,
    );
  }
  const chase = st.chase;
  st.shore ??= {
    eye: (at) => chase.at(at),
    her: (at) => ({ ...voyage.at(at, {} as Afloat) }),
    edge: voyage.landing, dir: voyage.dir, sea: SEA_Y, strand: groundAt(shape, W.x, W.z), ground: (x, z) => (groundAt(shape, x, z) <= SEA_Y ? 0 : shape.terrain.material[columnIndex(Math.floor(x), Math.floor(z))] === MAT.sand ? 1 : 2),
  };
  const own = chase.at(t), eye: EyePose = { ...(told.eye ?? own) };
  if (own.stream) eye.stream = [own.stream[0], own.stream[1], REACH()];
  const yaw = eye.yaw;
  if (b.turn >= 1) {
    if (st.eyed) view.setEyeCamera(null);
    st.eyed = false;
    view.setCamera(home);
  } else {
    view.setEyeCamera(eye);
    st.looks = eye;
    st.eyed = true;
  }

  // The lightning: its bolt between the cloud and the sea or the headland ahead of her, facing the view.
  const bolt = st.calm ? null : b.bolt;
  st.bolts.forEach((h, k) => {
    if (!bolt || bolt.k !== k) {
      h.core.setMatrix(HIDDEN);
      h.glow.setMatrix(HIDDEN);
    }
  });
  if (bolt) {
    const spot = BOLT_AT[bolt.k]!, f = FLASHES[bolt.k]!;
    const her = voyage.at(f, LOOK);
    const aside = spot.aside * st.side, fx = her.x + dx * spot.ahead - dz * aside, fz = her.z + dz * spot.ahead + dx * aside;
    const fy = groundAt(shape, fx, fz);
    const face = (yaw * Math.PI) / 180;
    const h = st.bolts[bolt.k]!;
    h.core.setMatrix(bolt.on > 0.2 ? place(fx, fy, fz, face, 1, 1, 1, st.m2) : HIDDEN);
    h.glow.setMatrix(bolt.on > 0.55 ? place(fx, fy, fz, face, 1, 1, 1, st.m2) : HIDDEN);
    useWarmLight(0, { x: fx, y: fy + BOLT_LIGHT.up, z: fz, reach: BOLT_LIGHT.reach, strength: BOLT_LIGHT.strength * bolt.on });
    st.boltLit = true;
  } else if (st.boltLit) {
    useWarmLight(0, null);
    st.boltLit = false;
  }

  // Her clearing in the mist, and the heavy sea, while the storm stands.
  if (b.lamp > 0.001) {
    view.setLamp?.({ x: at.x, z: at.z, heading: at.yaw });
    setLampReach(b.lamp);
  }
  // (No swell told to the cloud's own veil: the sea itself carries the swell now, and the veil's soft bands crossed it.)
  if (b.heavy > 0.001) setSeaLook({ lights: [{ x: at.x, z: at.z, reach: 30 }, { x: beach.fire.x, z: beach.fire.z, reach: 30 }], heavy: 0 });
}
const LOOK = {} as Afloat;

export default defineSystem<State>({
  id: 'lights.opening.storm',
  order: 42,
  create(ctx) {
    const m = (): number[] => new Array<number>(16).fill(0);
    const st: State = { stage: ctx.stage, shape: null, on: false, t: 0, view: null, home: null, course: null, hull: null, mast: null, sail: null, lamp: null, crew: [], bolts: [], voyage: null, chase: null, chased: null, eyed: false, looks: null, told: LANDED, shore: null, seen: 0, ready: false, sea: {} as SeaStorm, pose: {} as Afloat, boltLit: false, side: 1, seed: ctx.seed, wrecked: true, shown: 3, weather: null, gaps: [], lastT: -1, cheap: false, levelWas: null, stood: null, beside: [], left: false, lowered: -1, m: m(), m2: m(), m3: m(), m4: m() };
    states.set(ctx.stage, st);
    return st;
  },
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt, signals) {
    if (st.on) frame(st, dt, signals);
  },
  dispose(st) {
    if (st.on || st.hull) release(st);
    st.on = false;
    states.delete(st.stage);
  },
});
