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
//   the view     low, from the sea, off her quarter: the swells rise between the eye and her, the shore ahead; it
//                follows her smoothly, and once she is aground comes up and round to the town's usual angle.
//
// It runs after the sea's own frame and the landing (order 42), so what it says of the lamp, the sea and the
// sky is what is drawn. When the film ends everything is released: no mesh, no light, nothing said to the sky
// or the sea.

import { CELL_H, columnIndex, inColumnBounds, SEA_Y } from '@/core/grid';
import { AIRBORNE } from '@/gen/airborne';
import type { MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import type { WeatherSignal } from '@/life/season';
import type { CameraPose, TownView } from '@/render/api';
import { setSeaLook } from '@/render/cloud';
import { setLampReach } from '@/render/mist';
import { setSeaStorm, type SeaStorm } from '@/render/sea-storm';
import { useWarmLight } from '@/render/warmlight';
import type { ShapePlan } from '@/resolve/plan';
import { fly, mulInto, place } from '../../motion/pose';
import { landfallFilm } from '../landfall.system';
import { lanternMesh, RIG, sailMesh } from '../sea/meshes';
import { Walker } from '../walker';
import { ASHORE, ease, FLASHES, OPENING, stormAt, WRECKED } from './beats';
import { STORM_RIG, stormHullMesh, stormMastMesh } from './boat';
import { stormCourse, type Course } from './course';
import { boltMesh } from './sea-art';
import { voyageOf, WASH, type Afloat, type Voyage } from './voyage';

/** The view over her: degrees above the horizon, how close, how far ahead of her it looks (columns), and how far round
 * from straight astern it stands (degrees: off her quarter, so the swells are seen along their length, rising). */
export const STORM_VIEW = { pitch: 17, zoom: 3.6, ahead: 2.2, quarter: 62 } as const;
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
/** Her things come into sight up the strand at this pace (columns a second: the white water's own, and on past its reach). */
const THROWN = 4.4;
/** The two stepping out of her: how long each takes (seconds), how long after the first the second goes, and how high over her side. */
const STEP_OUT = { long: 0.55, apart: 0.22, high: 0.32 } as const;
/** An instance's own fourth number that says it floats by its own reckoning (src/render/shaders/storm.ts, SEA_FLOAT). */
const AFLOAT = 0.5;
const DEG = 180 / Math.PI;
/** The shorter way round from one heading to another (any unit, `whole` a full turn). */
const turnTo = (from: number, to: number, whole: number): number => ((((to - from) % whole) + whole * 1.5) % whole) - whole / 2;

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
  sea: SeaStorm;
  pose: Afloat;
  /** The light at a bolt's foot is in slot 0 (given back when it goes). */
  boltLit: boolean;
  /** Which side of astern the view stands (1 or -1): the side the wind blows across, so the rain is seen leaning. */
  side: number;
  seed: number;
  /** The landing's wreck is drawn (she has struck, and the hull she was is it). */
  wrecked: boolean;
  /** What of the landing's is drawn now (the wreck 2, her things 1): told again only when it changes. */
  shown: number;
  /** The game's weather as the storm last told it (left as the film's end leaves it, skipped or not). */
  weather: WeatherSignal | null;
  m: number[];
  m2: number[];
  m3: number[];
  m4: number[];
}

const states = new WeakMap<LifeStage, State>();

/** What the film asks of the storm. */
export interface StormFilm {
  /** The storm begins: the view it moves, and the pose the view is handed over in. */
  begin(view: TownView, home: CameraPose): void;
  /** The film's clock, each frame. */
  /** (Slice 04b) `calm`: the film is being hurried to its end: no lightning (a flash a frame long would flicker). */
  at(t: number, calm?: boolean): void;
  /** Ended (the hand-over, or a skip): everything given back, the wreck on the beach. */
  end(): void;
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
  setSeaStorm(null);
  if (st.boltLit) useWarmLight(0, null);
  st.boltLit = false;
  for (const c of st.crew) c.release();
  st.crew = [];
  st.course = null;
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
    // The view's side: whichever sees the wind more across the picture (rain blown toward or away from the view falls
    // straight down the page; across it, it leans).
    const a = st.course.at(0), wind = signals.wind(a.x, a.z);
    const along = Math.atan2(st.voyage.dir.x, st.voyage.dir.z);
    const across = (q: number): number => {
      const v = along + q * (STORM_VIEW.quarter * Math.PI) / 180;
      return Math.abs(Math.sin(v) * wind.dirZ - Math.cos(v) * wind.dirX);
    };
    st.side = across(-1) > across(1) ? -1 : 1;
  }
  const t = st.t, b = stormAt(t), voyage = st.voyage;

  // The sky, and the game's own weather told what the storm is.
  // (For pictures, a held film looked at another way: its view, and the sky and the rain held.)
  const tune = (globalThis as { __lcOpeningLook?: Partial<typeof STORM_VIEW> & { sky?: number; rain?: number } }).__lcOpeningLook;
  film.sky(tune?.sky ?? b.sky);
  const w = (signals as { weather?: WeatherSignal }).weather;
  if (w && !Object.isFrozen(w)) {
    st.weather = w;
    w.rain = tune?.rain ?? b.rain;
    w.gust = b.gust;
    w.cloud = b.cloud;
    w.flash = st.calm ? 0 : b.flash;
  }

  // Her hull, where the sea has her; and the sea told of her (the white water along her sides, more the faster she is
  // driven, none once the ground has her).
  const at = voyage.at(t, st.pose);
  const sea = voyage.sea(t, b.heavy, st.sea);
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
  // (They come into sight one after another, each as the white water's front has passed over it and on up the sand.)
  const thrown = (t - (OPENING.strike + WASH.one.from)) * THROWN;
  const coming = !b.things && thrown > 0;
  const shown = (b.wrecked ? 2 : 0) + (b.things ? 1 : 0);
  if (shown !== st.shown || coming) {
    st.shown = shown;
    st.wrecked = b.wrecked;
    const L = voyage.landing, D = voyage.dir;
    film.wreck(b.wrecked, coming ? (x, z) => (x - L.x) * D.x + (z - L.z) * D.z < thrown - 0.5 : b.things);
    if (b.wrecked) for (const h of [st.hull, st.mast, st.sail, st.lamp]) h?.setMatrix(HIDDEN);
  }
  // The two aboard: at her tiller and on her thwart; once the first wash has drained from under her they step out
  // over her side onto the sand, one after the other, to where the landing's two then stand (the same two: from
  // there they are the landing's, coming up the sand).
  const out = film.comes();
  st.crew.forEach((c, i) => {
    if (b.ashore) {
      if (c.shown) c.hide();
      return;
    }
    const lz = RIG.seat.z + i * 0.95, ly = RIG.seat.y + 0.02;
    const seat = { x: st.m[12]! + st.m[4]! * ly + st.m[8]! * lz, y: st.m[13]! + st.m[5]! * ly + st.m[9]! * lz, z: st.m[14]! + st.m[6]! * ly + st.m[10]! * lz };
    const to = out[i];
    const k = to ? ease((t - (OPENING.strike + ASHORE - STEP_OUT.long - (1 - i) * STEP_OUT.apart)) / STEP_OUT.long) : 0;
    if (k <= 0 || !to) {
      c.still = 'sit';
      c.at(seat, at.yaw);
    } else {
      // Up and over the gunwale and down onto the sand.
      c.still = k < 1 ? 'leap' : 'stand';
      c.at({ x: seat.x + (to.x - seat.x) * k, y: seat.y + (to.y - seat.y) * k + STEP_OUT.high * Math.sin(Math.PI * k), z: seat.z + (to.z - seat.z) * k }, Math.atan2(to.x - seat.x, to.z - seat.z));
    }
    c.update(dt);
  });
  let lit = 0, gx = 0, gy = 0, gz = 0;
  if (!b.wrecked) {
    st.hull!.setMatrix(st.m);
    // The mast's top, cracking as she grounds and going over the side: slowly, then all at once.
    const f = b.fall * b.fall;
    const R = STORM_RIG, fore = 0.064;
    mulInto(st.m3, st.m, fly(f * 0.3, R.breakY - f * 0.35, R.mastZ, 0, -f * 0.5, -f * 1.85, 1, st.m2));
    st.mast!.setMatrix(st.m3);
    // Its yard and sail, full of the wind until it goes; her lantern at the masthead.
    const fill = 1 + 0.25 * Math.sin(t * 9) * (1 - f);
    st.sail!.setMatrix(mulInto(st.m4, st.m3, place(0, R.yardUp, fore, 0, 1, 1 - 0.45 * f, fill, st.m2)));
    mulInto(st.m4, st.m3, place(0, R.headUp, fore, 0, 1, 1, 1, st.m2));
    lit = b.lantern;
    st.lamp!.setMatrix(lit > 0.05 ? st.m4 : HIDDEN);
    gx = st.m4[12]! - st.m4[4]! * 0.22;
    gy = st.m4[13]! - st.m4[5]! * 0.22;
    gz = st.m4[14]! - st.m4[6]! * 0.22;
  }
  // Her lantern is a light in the picture: on her sail, her hull and the water round her.
  const flicker = 0.93 + 0.07 * Math.sin(t * 17) * Math.sin(t * 7.3);
  useWarmLight(1, lit > 0.01 ? { x: gx, y: gy + 0.2, z: gz, reach: LANTERN.reach, strength: LANTERN.strength * lit * flicker } : null);

  // The view: low, from the sea, off her quarter, looking the way the swells run; after she is aground, up and round
  // to the town. It follows where she is on average over a second and a bit (so it eases into her run on the great
  // wave and out of it, and never jerks with her on a swell).
  const home = st.home!;
  const dx = voyage.dir.x, dz = voyage.dir.z;
  const V = { ...STORM_VIEW, ...tune };
  const yaw = Math.atan2(-dx, -dz) * DEG + V.quarter * st.side;
  let lx = 0, lz = 0;
  for (let k = -4; k <= 4; k++) {
    const q = voyage.at(Math.min(Math.max(0, t + k * 0.16), OPENING.strike + WRECKED), LOOK);
    lx += q.x / 9;
    lz += q.z / 9;
  }
  const tx = lx + dx * V.ahead, tz = lz + dz * V.ahead;
  const u = b.turn;
  view.setCamera({
    yaw: yaw + turnTo(yaw, home.yaw, 360) * u,
    pitch: V.pitch + (home.pitch - V.pitch) * u,
    zoom: V.zoom + (home.zoom - V.zoom) * u,
    target: [tx + (home.target[0] - tx) * u, 0.5 + (home.target[1] - 0.5) * u, tz + (home.target[2] - tz) * u],
  });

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
    const st: State = { stage: ctx.stage, shape: null, on: false, t: 0, view: null, home: null, course: null, hull: null, mast: null, sail: null, lamp: null, crew: [], bolts: [], voyage: null, sea: {} as SeaStorm, pose: {} as Afloat, boltLit: false, side: 1, seed: ctx.seed, wrecked: true, shown: 3, weather: null, m: m(), m2: m(), m3: m(), m4: m() };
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
