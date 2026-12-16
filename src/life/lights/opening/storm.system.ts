// The storm in the game's own hand (Home 04b): her boat on the real sea, by night, until she strikes. Owner: Home.
//
// Nothing here runs unless the opening's film (./film.ts) begins it. While it runs, each frame, from the
// film's one clock (./beats.ts):
//
//   her boat     the hull the wreck is, whole (./boat.ts), on her course over the real water (./course.ts),
//                climbing a swell higher than a calm day's; when she strikes she is thrown to where the wreck
//                lies and her mast goes over the side with its sail and lantern; a second later the hull she
//                was is the wreck itself (the landing's own, hidden until then).
//   her lantern  the game's warm light, slot 1 (render/warmlight.ts), borrowed and given back.
//   the night    the sky held at the dawn's first dark (the night's picture; never the rules' first night), her clearing in the mist (the view's lamp), the heavy sea
//                (render/cloud.ts `setSeaLook`), and the game's own weather told what the storm is: its rain
//                over the cloud, its wind, its lightning on the grade and the cloud (three flashes).
//   the view     from above and behind her, and after the strike down and round to the town's usual angle.
//
// It runs after the sea's own frame and the landing (order 42), so what it says of the lamp, the sea and the
// sky is what is drawn. When the film ends everything is released: no mesh, no light, nothing said to the sky.

import { columnIndex, inColumnBounds, SEA_Y } from '@/core/grid';
import { defineSystem, type InstanceHandle, type LifeStage, type Signals } from '@/life/api';
import type { WeatherSignal } from '@/life/season';
import type { CameraPose, TownView } from '@/render/api';
import { setSeaLook } from '@/render/cloud';
import { setLampReach } from '@/render/mist';
import { useWarmLight } from '@/render/warmlight';
import type { ShapePlan } from '@/resolve/plan';
import { fly, mulInto, place } from '../../motion/pose';
import { landfallFilm } from '../landfall.system';
import { lanternMesh, RIG, sailMesh } from '../sea/meshes';
import { Walker } from '../walker';
import { OPENING, stormAt } from './beats';
import { STORM_RIG, stormHullMesh, stormMastMesh } from './boat';
import { hullAlong, stormCourse, type Course } from './course';

/** The view over her: degrees above the horizon, how close, how far ahead of her it looks (columns). */
export const STORM_VIEW = { pitch: 38, zoom: 3.1, ahead: 3.5 } as const;
/** How far her lantern's light reaches over the water (columns), and how strong. */
const LANTERN = { reach: 7, strength: 1.25 } as const;
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const DEG = 180 / Math.PI;
/** The shorter way round from one heading to another (any unit, `whole` a full turn). */
const turnTo = (from: number, to: number, whole: number): number => ((((to - from) % whole) + whole * 1.5) % whole) - whole / 2;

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
  seed: number;
  /** The landing's wreck is drawn (she has struck, and the hull she was is it). */
  wrecked: boolean;
  /** The game's weather as the storm last told it (left as the film's end leaves it, skipped or not). */
  weather: WeatherSignal | null;
  /** Where her hull is now, for tests and pictures. */
  at: { x: number; y: number; z: number; yaw: number };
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
  st.hull = st.mast = st.sail = st.lamp = null;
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
      return st.on && st.hull && !st.wrecked ? { ...st.at } : null;
    },
  };
}

/** Her course for a shape and a wreck (the storm's own, and the tests'). */
export function courseFor(shape: ShapePlan, wreck: { x: number; z: number; yaw: number }): Course {
  const h = shape.terrain.height;
  return stormCourse((cx, cz) => !inColumnBounds(cx, cz) || (h[columnIndex(cx, cz)] ?? 0) > 0, wreck);
}

function frame(st: State, dt: number, signals: Signals): void {
  const film = landfallFilm(st.stage), beach = film?.beach, view = st.view;
  if (!film || !beach || !st.shape || !view) return;
  const W = beach.wreck;
  if (!st.course) {
    st.course = courseFor(st.shape, W);
    st.hull = st.stage.spawnMesh(stormHullMesh(), HIDDEN);
    st.mast = st.stage.spawnMesh(stormMastMesh(), HIDDEN);
    st.sail = st.stage.spawnMesh(sailMesh(), HIDDEN);
    st.lamp = st.stage.spawnMesh(lanternMesh(), HIDDEN);
    st.crew = [0, 1].map((i) => {
      const c = new Walker(st.stage, st.seed, i);
      c.still = 'sit';
      return c;
    });
    st.wrecked = false;
    film.wreck(false);
  }
  const b = stormAt(st.t), course = st.course;

  // The sky, and the game's own weather told what the storm is.
  film.sky(b.sky);
  const w = (signals as { weather?: WeatherSignal }).weather;
  if (w && !Object.isFrozen(w)) {
    st.weather = w;
    w.rain = b.rain;
    w.gust = b.gust;
    w.cloud = b.cloud;
    w.flash = st.calm ? 0 : b.flash;
  }

  // Her hull: riding the swell on her course as far as the water's edge; struck, thrown up the strand to where the wreck lies.
  // (Thrown: fast at first, then settling. Home 05e: afloat, her bow stays off the sand; see hullAlong.)
  const k = 1 - (1 - b.struck) * (1 - b.struck);
  const s = hullAlong(course, b.sail, b.struck);
  const p = course.at(s);
  const ph = st.t * 2.3 + (p.x * 0.844 + p.z * 0.537) * 0.35, hv = b.heavy * (1 - b.struck);
  const pitch = hv * (Math.sin(ph * 1.13) * 0.11 + Math.sin(ph * 0.61 + 1.1) * 0.04);
  const roll = hv * (Math.sin(ph * 0.83 + 0.7) * 0.09 + Math.sin(ph * 1.71 + 2) * 0.03);
  const heave = hv * (Math.sin(ph * 1.13 - 1.3) * 0.13 + Math.sin(ph * 0.61) * 0.06);
  const at = st.at;
  at.x = p.x;
  at.z = p.z;
  at.y = SEA_Y - 0.03 + heave + (W.y - (SEA_Y - 0.03)) * k;
  at.yaw = p.yaw + turnTo(p.yaw, W.yaw, Math.PI * 2) * k;
  fly(at.x, at.y, at.z, at.yaw, pitch + (W.pitch - pitch) * k, roll + (W.roll - roll) * k, 1, st.m);

  if (b.wrecked !== st.wrecked) {
    st.wrecked = b.wrecked;
    film.wreck(b.wrecked);
    if (b.wrecked) for (const h of [st.hull, st.mast, st.sail, st.lamp]) h?.setMatrix(HIDDEN);
  }
  // The two aboard, until she is thrown (they are next seen coming up the sand).
  st.crew.forEach((c, i) => {
    if (b.struck > 0.5) {
      if (c.shown) c.hide();
      return;
    }
    const lz = RIG.seat.z + i * 0.95, ly = RIG.seat.y + 0.02;
    c.at({ x: st.m[12]! + st.m[4]! * ly + st.m[8]! * lz, y: st.m[13]! + st.m[5]! * ly + st.m[9]! * lz, z: st.m[14]! + st.m[6]! * ly + st.m[10]! * lz }, at.yaw);
    c.update(dt);
  });
  let lit = 0, gx = 0, gy = 0, gz = 0;
  if (!b.wrecked) {
    st.hull!.setMatrix(st.m);
    // The mast's top, going over the side from the break: slowly, then all at once.
    const f = b.fall * b.fall;
    const R = STORM_RIG, fore = 0.064;
    mulInto(st.m3, st.m, fly(f * 0.3, R.breakY - f * 0.35, R.mastZ, 0, -f * 0.5, -f * 1.85, 1, st.m2));
    st.mast!.setMatrix(st.m3);
    // Its yard and sail, full of the wind until it goes; her lantern at the masthead.
    const fill = 1 + 0.25 * Math.sin(st.t * 9) * (1 - f);
    st.sail!.setMatrix(mulInto(st.m4, st.m3, place(0, R.yardUp, fore, 0, 1, 1 - 0.45 * f, fill, st.m2)));
    mulInto(st.m4, st.m3, place(0, R.headUp, fore, 0, 1, 1, 1, st.m2));
    lit = b.lantern;
    st.lamp!.setMatrix(lit > 0.05 ? st.m4 : HIDDEN);
    gx = st.m4[12]! - st.m4[4]! * 0.22;
    gy = st.m4[13]! - st.m4[5]! * 0.22;
    gz = st.m4[14]! - st.m4[6]! * 0.22;
  }
  // Her lantern is a light in the picture: on her sail, her hull and the water round her.
  const flicker = 0.93 + 0.07 * Math.sin(st.t * 17) * Math.sin(st.t * 7.3);
  useWarmLight(1, lit > 0.01 ? { x: gx, y: gy + 0.2, z: gz, reach: LANTERN.reach, strength: LANTERN.strength * lit * flicker } : null);

  // Her clearing in the mist, and the heavy sea, while the storm stands.
  if (b.lamp > 0.001) {
    view.setLamp?.({ x: at.x, z: at.z, heading: at.yaw });
    setLampReach(b.lamp);
  }
  if (b.heavy > 0.001) setSeaLook({ lights: [{ x: at.x, z: at.z, reach: 30 }, { x: beach.fire.x, z: beach.fire.z, reach: 30 }], heavy: b.heavy });

  // The view: from above and behind her, looking where she is bound; after the strike, down and round to the town.
  const home = st.home!;
  const a = course.at(s - 3), c = course.at(Math.min(course.length, s + 6));
  let dx = c.x - a.x, dz = c.z - a.z;
  const l = Math.hypot(dx, dz);
  if (l > 0.01) {
    dx /= l;
    dz /= l;
  } else {
    dx = Math.sin(p.yaw);
    dz = Math.cos(p.yaw);
  }
  const yaw = Math.atan2(-dx, -dz) * DEG;
  const tx = p.x + dx * STORM_VIEW.ahead, tz = p.z + dz * STORM_VIEW.ahead;
  const u = b.turn;
  view.setCamera({
    yaw: yaw + turnTo(yaw, home.yaw, 360) * u,
    pitch: STORM_VIEW.pitch + (home.pitch - STORM_VIEW.pitch) * u,
    zoom: STORM_VIEW.zoom + (home.zoom - STORM_VIEW.zoom) * u,
    target: [tx + (home.target[0] - tx) * u, 0.5 + (home.target[1] - 0.5) * u, tz + (home.target[2] - tz) * u],
  });
}

export default defineSystem<State>({
  id: 'lights.opening.storm',
  order: 42,
  create(ctx) {
    const m = (): number[] => new Array<number>(16).fill(0);
    const st: State = { stage: ctx.stage, shape: null, on: false, t: 0, view: null, home: null, course: null, hull: null, mast: null, sail: null, lamp: null, crew: [], seed: ctx.seed, wrecked: true, weather: null, at: { x: 0, y: 0, z: 0, yaw: 0 }, m: m(), m2: m(), m3: m(), m4: m() };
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
