// (Neighbours 04) Her town's standing seen at the player's shore, drawn by ./towns.system.ts. Owner: Towns.
//
//   her pennant   while she lies at her berth, her town's banner (by its stance: wary, neutral, friendly) on a short
//                 pole on the pier's end beside her, run up as she ties up and down as she casts off
//   her boats     while her town is friendly, two of its small boats fish off the player's shore, beside her way
//                 in: a hand in each, the boat swinging slowly on the swell, a ring spreading now and then where the
//                 line goes in
//
// Out of view costs nothing: nothing here is drawn when the show has no trader.

import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { SEA_Y } from '@/core/grid';
import type { InstanceHandle, LifeStage, Signals } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { clamp01, easeOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { BANNER_TOP, POLE_FOOT, townBannerMesh, townPoleMesh, type BannerBand } from '@/parts/lights/towns';
import { dinghyMesh } from '../sea/meshes';
import births from '../births/births.rules';
import { empireOf } from '../empire';
import { rough } from '../view';
import { Walker } from '../walker';
import type { TownsShow } from './show';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Her pennant's pole and banner, drawn this size (smaller than her town's own pole: a mark on the pier). */
const PENNANT_SCALE = 0.7;
/** Seconds to run her pennant up (or down). */
const PENNANT_TIME = 1.2;
/** Her boats are drawn this size (the dinghy is about 1.1 long: a fishing boat about 1.9). */
const BOAT_SCALE = 1.7;

interface Fisher {
  /** Where it fishes. */
  at: { x: number; z: number; heading: number };
  boat: InstanceHandle;
  hand: Walker;
  swell: Swell;
  ring: number;
  phase: number;
}

interface PierLifeState {
  pole: InstanceHandle | null;
  flag: { band: BannerBand; h: InstanceHandle } | null;
  up: number;
  /** The first frame is past. */
  opened: boolean;
  fishers: Fisher[];
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
}

const states = new WeakMap<LifeStage, PierLifeState>();

function stateOf(stage: LifeStage): PierLifeState {
  let st = states.get(stage);
  if (!st) states.set(stage, (st = { pole: null, flag: null, up: 0, opened: false, fishers: [], m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0) }));
  return st;
}

/** Her pennant and her town's boats, a frame. */
export function stepPierLife(stage: LifeStage, show: TownsShow, dt: number, signals: Signals): void {
  const st = stateOf(stage);
  const tr = show.trader;
  // ── her pennant at her berth ──
  const at = tr?.pennant ?? null;
  const band = tr ? show.banner(tr.town.id) : null;
  const flying = !!at && !!band && band !== 'ally' && tr!.boat.state === 'moored';
  st.up = clamp01(st.up + (flying ? dt : -dt) / PENNANT_TIME);
  if (at && st.up > 0) {
    st.pole ??= stage.spawnMesh(townPoleMesh(), HIDDEN);
    st.pole.setMatrix(place(at.x, at.y, at.z, 0, PENNANT_SCALE, PENNANT_SCALE, PENNANT_SCALE, st.m));
    if (band && band !== 'ally' && st.flag?.band !== band) {
      st.flag?.h.release();
      st.flag = { band, h: stage.spawnMesh(townBannerMesh(band, show.own(tr!.town.id)), HIDDEN) };
    }
    if (st.flag) {
      const w = signals.wind(at.x, at.z);
      const yaw = -Math.atan2(w.dirZ, w.dirX);
      const k = easeOut(st.up);
      const top = at.y + (POLE_FOOT + BANNER_TOP) * PENNANT_SCALE;
      const y = top - (BANNER_TOP - 0.5) * PENNANT_SCALE * (1 - k);
      const s = PENNANT_SCALE * Math.min(1, k * 4);
      st.flag.h.setMatrix(place(at.x, y, at.z, yaw, s, s, s, st.m));
    }
  } else releasePennant(st);
  // ── her town's boats, while it is friendly ──
  const spots = show.fishers ?? [];
  const fishing = !!tr && (show.pierLife?.()?.fishers ?? false) && spots.length > 0;
  // (Sea 52) A boat takes its place, or another, only where nobody sees it do so: there from the start as the game opens.
  const eyes = contentOf(empireOf(stage)!, births), seen = (p: { x: number; z: number }): boolean => st.opened && !!eyes?.inSight(p.x, p.z, 1.2);
  if (!fishing) {
    st.opened = true;
    if (st.fishers.length && !st.fishers.some((f) => seen(f.at))) releaseFishers(st);
  }
  while (fishing && st.fishers.length < spots.length && !seen(spots[st.fishers.length]!)) {
    const i = st.fishers.length;
    const hand = new Walker(stage, 0x7a1f5, i + 21);
    st.fishers.push({ at: spots[i]!, boat: stage.spawnMesh(dinghyMesh(), HIDDEN), hand, swell: { heave: 0, roll: 0, pitch: 0 }, ring: 2 + i * 3.3, phase: i * 1.9 });
  }
  st.opened = true;
  st.fishers.forEach((f, i) => {
    const to = spots[i];
    if (to && to !== f.at && !seen(f.at) && !seen(to)) f.at = to;
    const p = f.at;
    const w = signals.wind(p.x, p.z);
    swellAt(signals.time.seconds + f.phase, 0.3, 1.1 * BOAT_SCALE, w.strength, f.swell);
    // Swinging slowly about her line, a little either way.
    const yaw = (p.heading * Math.PI) / 180 + Math.sin(signals.time.seconds * 0.11 + f.phase) * 0.35;
    fly(p.x, SEA_Y + f.swell.heave * 0.6, p.z, yaw, f.swell.pitch * 0.6, f.swell.roll * 0.6, BOAT_SCALE, st.m);
    f.boat.setMatrix(st.m);
    // Her hand stands amidships, facing over the side, the line out.
    const on = mulInto(st.m3, st.m, place(0, 0.08, -0.05, 0, 1 / BOAT_SCALE, 1 / BOAT_SCALE, 1 / BOAT_SCALE, st.m2));
    f.hand.at({ x: on[12]!, y: on[13]!, z: on[14]! }, yaw + Math.PI / 2);
    f.hand.update(dt);
    // Where the line goes in: a ring now and then.
    f.ring -= dt;
    if (f.ring <= 0) {
      f.ring = 4 + ((i * 2.7 + signals.time.seconds) % 3);
      if (!rough()) wakeRing(stage, p.x + Math.cos(yaw) * 1.1, p.z - Math.sin(yaw) * 1.1, 0.15, 0.9, 2.2);
    }
  });
}

function releasePennant(st: PierLifeState): void {
  st.pole?.release();
  st.pole = null;
  st.flag?.h.release();
  st.flag = null;
}

function releaseFishers(st: PierLifeState): void {
  for (const f of st.fishers) {
    f.boat.release();
    f.hand.release();
  }
  st.fishers = [];
}

/** Everything of hers drawn here goes (the show went, or the system with it). */
export function releasePierLife(stage: LifeStage): void {
  const st = states.get(stage);
  if (!st) return;
  releasePennant(st);
  releaseFishers(st);
  states.delete(stage);
}

/** Tests: whether her pennant flies and how many of her town's boats fish. */
export function pierLifeDrawn(stage: LifeStage): { pennant: boolean; fishers: number } {
  const st = states.get(stage);
  return { pennant: !!st?.flag && st.up > 0, fishers: st?.fishers.length ?? 0 };
}
