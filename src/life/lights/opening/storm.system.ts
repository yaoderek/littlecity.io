// The storm in the game's own hand (Home 04b, 13): her boat on the real sea, by night, until a wave puts her ashore. Owner: Home.
//
// Nothing here runs unless the opening's film (./film.ts) begins it. While it runs, each frame, from the
// film's one clock (./beats.ts, ./surge.ts):
//
//   her boat     the hull the wreck is, whole (./boat.ts), on her course over the real water (./course.ts),
//                labouring over the swells that overtake her (her heave and pitch are the swells' own surface
//                under her, drawn: ./sea-art.ts), spray off her bow; then the great wave rising astern lifts her,
//                carries her surging in and breaks on the strand, its white water running up the sand with her;
//                she slews round to lie as the wreck lies and is set down as it drains away, her mast cracks and
//                goes over the side with its sail and lantern; a second later the hull she was is the wreck itself
//                (the landing's own, hidden until then), the wave drawing back down the sand in foam lace.
//   her lantern  the game's warm light, slot 1 (render/warmlight.ts), borrowed and given back.
//   lightning    three forked bolts from the cloud to the sea or the headland ahead of her, a few frames each
//                (a stroke, a flicker, the return stroke): their white core in a warm-white glow, the ground at
//                their foot lit (warm-light slot 0, free until the landing's fire is lit), the whole picture's light
//                jumping to a cold bright with them through the game's own lightning (the grade and the cloud)
//                and a softer flicker in the cloud after (the thunder's delay).
//   the night    the sky held at the dawn's first dark (the night's picture; never the rules' first night), her clearing in the mist (the view's lamp), the heavy sea
//                (render/cloud.ts `setSeaLook`), and the game's own weather told what the storm is: its rain
//                over the cloud, its wind, its lightning.
//   the view     a steady three-quarter view from astern of her, following her smoothly; after she is down,
//                down and round to the town's usual angle.
//
// It runs after the sea's own frame and the landing (order 42), so what it says of the lamp, the sea and the
// sky is what is drawn. When the film ends everything is released: no mesh, no light, nothing said to the sky.

import { CELL_H, columnIndex, inColumnBounds, SEA_Y } from '@/core/grid';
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
import { ease, FLASHES, OPENING, stormAt } from './beats';
import { STORM_RIG, stormHullMesh, stormMastMesh } from './boat';
import { BOW_REACH, stormCourse, type Course } from './course';
import { boltMesh, flotsamMesh, foamMesh, sprayMesh, waveMesh } from './sea-art';
import { breakAt, greatAt, RUN_UP, runAt, sailAt, surfaceAt, SURGE, SWELL, swellsAt, type Great } from './surge';

/** The view over her: degrees above the horizon, how close, how far ahead of her it looks (columns), and how far round
 * from straight astern it stands (degrees: a three-quarter view, so the swells and the great wave are seen side-on). */
export const STORM_VIEW = { pitch: 31, zoom: 3.2, ahead: 2.2, quarter: 34 } as const;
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
/** White water: patches up the strand with the wave, and round the place it broke. */
const RUN_FOAM = 18, BREAK_FOAM = 10;
/** The great wave is drawn at these heights (the nearest is shown: its shading stays true as it rises), and the swells at theirs. */
const GREAT_BAKES = [0.3, 0.55, 0.8, 1.05].map((h) => ({ w: 5, h, long: 1 }));
const SWELL_BAKE = { w: 7, h: 0.15, long: SWELL.long };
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
  /** (Home 13) The great wave, the swells, white water, spray off her bow, and the bolts (core and glow each). */
  great: InstanceHandle[];
  swells: InstanceHandle[];
  foam: InstanceHandle[];
  spray: InstanceHandle | null;
  flotsam: InstanceHandle[];
  bolts: { core: InstanceHandle; glow: InstanceHandle }[];
  /** How wide the water is either side of her course, every quarter column along it (columns, to the banks). */
  banks: { l: Float32Array; r: Float32Array } | null;
  /** The light at a bolt's foot is in slot 0 (given back when it goes). */
  boltLit: boolean;
  /** Which side of astern the view stands (1 or -1): the side the wind blows across, so the rain is seen leaning. */
  side: number;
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
  for (const h of [st.hull, st.mast, st.sail, st.lamp, st.spray, ...st.great, ...st.swells, ...st.foam, ...st.flotsam]) h?.release();
  for (const b of st.bolts) {
    b.core.release();
    b.glow.release();
  }
  st.hull = st.mast = st.sail = st.lamp = st.spray = null;
  st.great = [];
  st.swells = [];
  st.foam = [];
  st.flotsam = [];
  st.bolts = [];
  st.banks = null;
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
      return st.on && st.hull && !st.wrecked ? { ...st.at } : null;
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

const STEP = 0.25, BANK_CAP = 4.5;
/** How wide the water is either side of her course (columns), every STEP along it: so a wave reaches from bank to bank. */
export function banksOf(course: Course, land: (cx: number, cz: number) => boolean): { l: Float32Array; r: Float32Array } {
  const n = Math.floor(course.length / STEP) + 1;
  const l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = course.at(i * STEP), nx = Math.cos(p.yaw), nz = -Math.sin(p.yaw);
    let a = 0, b = 0;
    while (a < BANK_CAP && !land(Math.floor(p.x + nx * a), Math.floor(p.z + nz * a))) a += 0.25;
    while (b < BANK_CAP && !land(Math.floor(p.x - nx * b), Math.floor(p.z - nz * b))) b += 0.25;
    l[i] = a;
    r[i] = b;
  }
  // Smoothed along (a bank's columns are steps; the wave's width is not).
  const sm = (v: Float32Array): Float32Array => v.map((_, i) => {
    let sum = 0, k = 0;
    for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++, k++) sum += v[j]!;
    return sum / k;
  });
  return { l: sm(l), r: sm(r) };
}

/** A wave's matrix: its crest across the water at `s` along her course, `height` tall, `long` its length, leaning `lean` forward. */
function waveAt(st: State, s: number, height: number, long: number, lean: number, out: number[]): number[] {
  const c = st.course!, banks = st.banks!;
  const p = c.at(s), i = Math.min(banks.l.length - 1, Math.max(0, Math.round(s / STEP)));
  const l = banks.l[i]!, r = banks.r[i]!;
  const nx = Math.cos(p.yaw), nz = -Math.sin(p.yaw), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
  const w = Math.max(0.8, l + r + 0.5), off = (l - r) / 2;
  out[0] = nx * w; out[1] = 0; out[2] = nz * w; out[3] = 0;
  out[4] = fx * lean * height; out[5] = height; out[6] = fz * lean * height; out[7] = 0;
  out[8] = fx * long; out[9] = 0; out[10] = fz * long; out[11] = 0;
  out[12] = p.x + nx * off; out[13] = SEA_Y - 0.015; out[14] = p.z + nz * off; out[15] = 1;
  return out;
}

/** Her pose on the sea at `t` (before the wave breaks): heave, pitch (bow up +) and roll from the water under her. */
function onTheSea(c: Course, t: number, heavy: number, g: Great): { s: number; y: number; pitch: number; roll: number } {
  const s = sailAt(c, t);
  const under = surfaceAt(c, t, s, heavy, g).y;
  const fore = surfaceAt(c, t, s + BOW_REACH * 0.8, heavy, g).y, aft = surfaceAt(c, t, s - BOW_REACH * 0.8, heavy, g).y;
  // A cross sea under the swell: a slow roll of her own, and a little heave that is not the swells'.
  const ph = t * 2.1;
  const roll = heavy * (Math.sin(ph * 0.83 + 0.7) * 0.07 + Math.sin(ph * 1.71 + 2) * 0.025);
  return { s, y: SEA_Y - 0.03 + (under + fore + aft) / 3 + heavy * 0.025 * Math.sin(ph * 1.3), pitch: Math.atan2(fore - aft, BOW_REACH * 1.6) * 0.9, roll };
}

function frame(st: State, dt: number, signals: Signals): void {
  const film = landfallFilm(st.stage), beach = film?.beach, view = st.view, shape = st.shape;
  if (!film || !beach || !shape || !view) return;
  const W = beach.wreck;
  if (!st.course) {
    st.course = courseFor(shape, W);
    const h = shape.terrain.height;
    st.banks = banksOf(st.course, (cx, cz) => !inColumnBounds(cx, cz) || (h[columnIndex(cx, cz)] ?? 0) > 0);
    st.hull = st.stage.spawnMesh(stormHullMesh(), HIDDEN);
    st.mast = st.stage.spawnMesh(stormMastMesh(), HIDDEN);
    st.sail = st.stage.spawnMesh(sailMesh(), HIDDEN);
    st.lamp = st.stage.spawnMesh(lanternMesh(), HIDDEN);
    st.great = GREAT_BAKES.map((k) => st.stage.spawnMesh(waveMesh(k), HIDDEN));
    st.swells = [0, 1, 2, 3].map(() => st.stage.spawnMesh(waveMesh(SWELL_BAKE), HIDDEN));
    st.foam = Array.from({ length: RUN_FOAM + BREAK_FOAM }, (_, i) => st.stage.spawnMesh(foamMesh(i), HIDDEN));
    st.spray = st.stage.spawnMesh(sprayMesh(), HIDDEN);
    st.flotsam = [0, 1, 2, 3].map((i) => st.stage.spawnMesh(flotsamMesh(i), HIDDEN));
    st.bolts = FLASHES.map((_, k) => ({ glow: st.stage.spawnMesh(boltMesh(k, true), HIDDEN), core: st.stage.spawnMesh(boltMesh(k, false), HIDDEN) }));
    st.crew = [0, 1].map((i) => {
      const c = new Walker(st.stage, st.seed, i);
      c.still = 'sit';
      return c;
    });
    st.wrecked = false;
    film.wreck(false);
    // The view's side: whichever sees the wind more across the picture (rain blown toward or away from the view falls
    // straight down the page; across it, it leans).
    const a = st.course.at(0), e = st.course.at(st.course.length), wind = signals.wind(a.x, a.z);
    const along = Math.atan2(e.x - a.x, e.z - a.z);
    const across = (q: number): number => {
      const v = along + q * (STORM_VIEW.quarter * Math.PI) / 180;
      return Math.abs(Math.sin(v) * wind.dirZ - Math.cos(v) * wind.dirX);
    };
    st.side = across(-1) > across(1) ? -1 : 1;
  }
  const t = st.t, b = stormAt(t), course = st.course;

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

  // Her hull. On the sea: where the water under her puts her. From the wave's break: carried on up the strand in its white
  // water, slewing round to lie as the wreck lies, and set down as it drains (from the break's own pose, so nothing jumps).
  const g = greatAt(course, t);
  const at = st.at;
  let pitch: number, roll: number;
  const p = course.at(sailAt(course, t));
  at.x = p.x;
  at.z = p.z;
  if (t <= SURGE.breaks) {
    const o = onTheSea(course, t, b.heavy, g);
    at.y = o.y;
    pitch = o.pitch;
    roll = o.roll;
  } else {
    const o = onTheSea(course, SURGE.breaks, stormAt(SURGE.breaks).heavy, greatAt(course, SURGE.breaks));
    const k = ease((t - SURGE.breaks) / (SURGE.down - SURGE.breaks));
    const kp = ease((t - SURGE.breaks) / (SURGE.down + 0.3 - SURGE.breaks));
    at.y = o.y + (W.y - o.y) * k;
    pitch = o.pitch + (W.pitch - o.pitch) * kp;
    roll = o.roll + (W.roll - o.roll) * kp;
  }
  // She slews round as the wave takes her in (a broach), to lie as the wreck lies.
  const ky = ease((t - (SURGE.breaks - 0.4)) / (SURGE.ashore - SURGE.breaks + 0.4));
  at.yaw = p.yaw + turnTo(p.yaw, W.yaw, Math.PI * 2) * ky;
  fly(at.x, at.y, at.z, at.yaw, pitch, roll, 1, st.m);

  if (b.wrecked !== st.wrecked) {
    st.wrecked = b.wrecked;
    film.wreck(b.wrecked);
    if (b.wrecked) for (const h of [st.hull, st.mast, st.sail, st.lamp]) h?.setMatrix(HIDDEN);
  }
  // The two aboard, until she is set down (they are next seen coming up the sand).
  st.crew.forEach((c, i) => {
    if (b.struck >= 1) {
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
    // The mast's top, cracking at the break and going over the side: slowly, then all at once.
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

  sea(st, t, b.heavy, g);

  // The view: a steady three-quarter view from astern of her, at her, looking the way she is bound overall; after she
  // is down, down and round to the town.
  const home = st.home!;
  const a0 = course.at(0), a1 = course.at(course.length);
  let dx = a1.x - a0.x, dz = a1.z - a0.z;
  const l = Math.hypot(dx, dz) || 1;
  dx /= l;
  dz /= l;
  const yaw = Math.atan2(-dx, -dz) * DEG + STORM_VIEW.quarter * st.side;
  // Where she will be a moment on, not where she is: the view leads her a little and so never jerks.
  // (Her places over the next 0.6 s, averaged: the view eases into her surge and out of it, it never jerks.)
  let lx = 0, lz = 0;
  for (let k = 0; k < 5; k++) {
    const q = course.at(sailAt(course, t + k * 0.15));
    lx += q.x / 5;
    lz += q.z / 5;
  }
  const tx = lx + dx * STORM_VIEW.ahead, tz = lz + dz * STORM_VIEW.ahead;
  const u = b.turn;
  view.setCamera({
    yaw: yaw + turnTo(yaw, home.yaw, 360) * u,
    pitch: STORM_VIEW.pitch + (home.pitch - STORM_VIEW.pitch) * u,
    zoom: STORM_VIEW.zoom + (home.zoom - STORM_VIEW.zoom) * u,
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
    const her = course.at(sailAt(course, f));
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
  if (b.heavy > 0.001) setSeaLook({ lights: [{ x: at.x, z: at.z, reach: 30 }, { x: beach.fire.x, z: beach.fire.z, reach: 30 }], heavy: b.heavy });
}

/** The sea's own drawings this frame: the swells and the great wave, white water, and spray off her bow. */
function sea(st: State, t: number, heavy: number, g: Great): void {
  const c = st.course!, shape = st.shape!;
  // The swells overtaking her.
  const ws = swellsAt(c, t, heavy);
  st.swells.forEach((h, i) => {
    const w = ws[i];
    h.setMatrix(w && w.height > 0.01 ? waveAt(st, w.at, w.height, SWELL.long, 0, st.m2) : HIDDEN);
  });
  // The great wave: rising astern of her, under her, then pitching its lip forward as it breaks.
  let near = 0;
  GREAT_BAKES.forEach((k, i) => {
    if (Math.abs(k.h - g.height) < Math.abs(GREAT_BAKES[near]!.h - g.height)) near = i;
  });
  st.great.forEach((h, i) => h.setMatrix(g.height > 0.01 && i === near ? waveAt(st, g.crest, g.height, 1, 0.15 + 0.9 * g.broken, st.m2) : HIDDEN));
  // White water up the strand with the wave, and drawing back down it; and round where the wave broke.
  const run = runAt(c, t);
  const top = c.length + RUN_UP;
  for (let i = 0; i < RUN_FOAM; i++) {
    const h = st.foam[i]!;
    const along = c.afloat - 0.6 + ((i + 0.5) / RUN_FOAM) * (top - c.afloat + 0.6);
    const size = Math.min(1, Math.max(0, (run.to - along) / 0.8)) * run.left;
    if (size < 0.04) {
      h.setMatrix(HIDDEN);
      continue;
    }
    const q = c.at(Math.min(c.length, along) - run.back * 0.5), aside = (((i * 0.618) % 1) - 0.5) * (along > c.afloat ? 5.2 : 3.6);
    const x = q.x + Math.cos(q.yaw) * aside + (along > c.length ? Math.sin(q.yaw) * (along - c.length) : 0);
    const z = q.z - Math.sin(q.yaw) * aside + (along > c.length ? Math.cos(q.yaw) * (along - c.length) : 0);
    const r = (1.5 + 0.7 * ((i * 0.37) % 1)) * size;
    // (The wave runs up the strand, never over a bank above it.)
    const y = groundAt(shape, x, z);
    h.setMatrix(y <= CELL_H + 0.01 ? place(x, y + 0.015, z, i * 1.7, r, 1, r, st.m2) : HIDDEN);
  }
  const b0 = breakAt(c);
  for (let j = 0; j < BREAK_FOAM; j++) {
    const h = st.foam[RUN_FOAM + j]!;
    const u = t - SURGE.breaks + 0.15 - j * 0.04;
    const life = 1.9 + 0.3 * ((j * 0.53) % 1);
    if (u <= 0 || u >= life) {
      h.setMatrix(HIDDEN);
      continue;
    }
    const size = ease(u / 0.35) * (1 - ease((u - life * 0.4) / (life * 0.6)));
    const q = c.at(b0 - 2.2 + (j / BREAK_FOAM) * 3.4 + u * 0.5), aside = (j % 2 ? 1 : -1) * (0.4 + ((j * 0.71) % 1) * 1.3);
    const x = q.x + Math.cos(q.yaw) * aside, z = q.z - Math.sin(q.yaw) * aside;
    const r = (1.3 + 0.6 * ((j * 0.29) % 1)) * size;
    h.setMatrix(size > 0.04 ? place(x, groundAt(shape, x, z) + 0.02, z, j * 2.3, r, 1, r, st.m2) : HIDDEN);
  }
  // Her odds and ends: they come up out of the water where the wave broke, wash up the strand behind its front, are
  // carried back down into the water by the backwash, and drift there, sinking, as the morning comes.
  const water = CELL_H + 0.06 - (CELL_H + 0.06 - SEA_Y) * ease((t - SURGE.back) / (SURGE.gone - SURGE.back));
  st.flotsam.forEach((h, i) => {
    const u = t - SURGE.breaks - 0.05 - i * 0.07;
    if (u <= 0 || st.calm) {
      h.setMatrix(HIDDEN);
      return;
    }
    const edge = c.afloat;
    const along = edge - 1.2 - i * 0.45 + Math.max(0, run.to - edge + 1.2) * (0.62 - i * 0.06) - 2.2 * ease((t - SURGE.back) / 1.6);
    const q = c.at(Math.min(c.length + 1, along)), aside = [-1.1, 0.9, 0.2, -0.4][i]!;
    const x = q.x + Math.cos(q.yaw) * aside, z = q.z - Math.sin(q.yaw) * aside;
    // The ground under it, smoothed over a column (it is carried up over the bank, not lifted onto it in a frame).
    let ground = 0;
    for (let k = -2; k <= 2; k++) ground += groundAt(shape, x + Math.sin(q.yaw) * k * 0.25, z + Math.cos(q.yaw) * k * 0.25) / 5;
    const rise = ease(u / 0.35), sink = ease((t - SURGE.gone) / 2.2);
    // (The white water stands high only over the strand; over the creek it is the sea's own level.)
    const level = SEA_Y + 0.03 + (water - SEA_Y - 0.03) * ease((along - edge + 1.5) / 1.5);
    const y = Math.max(ground + 0.05, level + 0.015 * Math.sin(t * 3 + i * 2)) - 0.2 * (1 - rise) - 0.3 * sink;
    h.setMatrix(fly(x, y, z, i * 1.3 + u * 0.5 * (i % 2 ? 1 : -1), 0.08 * Math.sin(t * 2.3 + i), 0.1 * Math.sin(t * 1.9 + i * 1.7), 1, st.m2));
  });
  // Spray off her bow: as each swell lifts her bow and lets it fall, and all the while she is on the great wave's face.
  let spray = 0;
  const s = sailAt(c, Math.min(t, SURGE.breaks));
  for (const w of ws) {
    const v = (w.at - s) / BOW_REACH;
    if (v > 0 && v < 1) spray = Math.max(spray, Math.sin(Math.PI * v) * (w.height / SWELL.height));
  }
  if (t > SURGE.lift && t < SURGE.breaks + 0.25) spray = Math.max(spray, ease((t - SURGE.lift) / 0.5) * (1 - ease((t - SURGE.breaks) / 0.25)) * (0.85 + 0.15 * Math.sin(t * 11)));
  if (spray > 0.06 && !st.wrecked) {
    const m = st.m, k = BOW_REACH * 0.95;
    const x = m[12]! + m[8]! * k, y = m[13]! + m[9]! * k, z = m[14]! + m[10]! * k;
    const sc = 0.7 + 0.8 * spray;
    st.spray!.setMatrix(place(x, Math.max(SEA_Y, y - 0.08), z, st.at.yaw, sc * 1.4, sc * spray * 1.2, sc, st.m3));
  } else st.spray!.setMatrix(HIDDEN);
}

export default defineSystem<State>({
  id: 'lights.opening.storm',
  order: 42,
  create(ctx) {
    const m = (): number[] => new Array<number>(16).fill(0);
    const st: State = { stage: ctx.stage, shape: null, on: false, t: 0, view: null, home: null, course: null, hull: null, mast: null, sail: null, lamp: null, crew: [], great: [], flotsam: [], swells: [], foam: [], spray: null, bolts: [], banks: null, boltLit: false, side: 1, seed: ctx.seed, wrecked: true, weather: null, at: { x: 0, y: 0, z: 0, yaw: 0 }, m: m(), m2: m(), m3: m(), m4: m() };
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
    if (st.on || st.hull || st.great.length) release(st);
    st.on = false;
    states.delete(st.stage);
  },
});
