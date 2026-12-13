// The boat that is coming, and her lantern (Home 05, 05b: the night asks for something throughout). Owner: Shore.
//
// After the third spar of the first night a boat is promised, and she is seen: the settlers' own skiff, a lit
// lantern on a post at her bow, two people aboard (the boatman at the stern, and one with a bundle come to stay). She sails
// in out of the dark as her lantern lights and lies far out on open water, inside the picture; with each spar
// after it she comes nearer. At dawn she comes in to anchor off the strand and her lantern goes out, and
// there she waits: when the rules send a boat for an empty home she is that boat (the settlers' system takes
// her as she lies, src/life/lights/shore/promised.ts), and her people come ashore from her.
//
// She rides the line the settlers' skiffs come in by (their landfall), so nothing moves at the hand-over.
// The fire went out before the third spar: no boat was promised, and nothing here is drawn. Her lantern's
// glow and its light on the water are laid on the page with the firelight (src/ui/lights/firelight.ts),
// which asks `lanternOn` each frame. The promise is kept with the save (Home 05d, ./promised.rules.ts): a
// town opened again in that night has her out there under her lantern, and opened again on that morning has
// her at anchor, until the rules have sent a boat for a home; after that its boats come as boats do.

import { SEA_Y } from '@/core/grid';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { SKIFF_SEATS, skiffMesh } from '@/parts/lights/landfall';
import type { Empire } from '@/empire/lights-api';
import { fly } from '../../motion/pose';
import { onTwos } from '../../motion/twos';
import { empireOf, landingOf } from '../empire';
import { FAR, settlersOn, type Landfall } from '../settlers.system';
import { useWarmLight } from '@/render/warmlight';
import { appView } from '../view';
import { Walker } from '../walker';
import { firstNight } from './fire';
import { darkOn, sparsBurnt } from './firepool.system';
import { contentOf } from '@/empire/lights/shared/content';
import { bowLanternMesh, INSIDE, LAMP_AT, offerPromised, onRun, PROMISED_AFTER, stations } from './promised';
import promisedRules from './promised.rules';

/** Spars burnt before the lantern shows. */
export const LANTERN_AFTER = PROMISED_AFTER;
/** She comes in from this far beyond her first place as her lantern lights, at this speed (columns, columns a second). */
const LEAD = 5, SAIL = 0.9;
/** Her lantern is lit in this long, and goes out with the dawn in this long, seconds. */
const LIGHTS = 1.5, GOES_OUT = 5;
/** The tray along the foot of the page: she first shows clear of it as well, px. */
const FOOT = 60;
/** How far her lantern's light reaches, columns: her own bow and sail, and a little water. */
const LAMP_REACH = 2.6;
const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);

type LanternEmpire = Pick<Empire, 'chapter' | 'night'> & Partial<Pick<Empire, 'glow' | 'spars'>>;

/** True once the boat is promised and her lantern is to show: the first night, three spars burnt (pure). */
export function lanternWanted(e: LanternEmpire): boolean {
  return firstNight(e) && sparsBurnt(e) >= LANTERN_AFTER;
}

interface Boat {
  run: Landfall;
  at: { spar: readonly [number, number, number]; anchor: number };
  /** Columns along her run. */
  s: number;
  hull: InstanceHandle;
  boatman: Walker;
  people: Walker[];
  seed: number;
  /** The settlers' system sails her now: only her lantern is still ours. */
  handed: boolean;
}

interface State {
  stage: LifeStage;
  seed: number;
  boat: Boat | null;
  /** She came, and her people are ashore: no second promise. */
  done: boolean;
  lamp: InstanceHandle | null;
  /** How brightly her lantern burns, 0 to 1, and where its glass is. */
  lit: number;
  glass: { x: number; y: number; z: number };
}

const states = new WeakMap<LifeStage, State>();

/** Her lantern as it is now: where its glass is and how bright, 0 to 1 (null: none, or out). */
export function lanternOn(stage: LifeStage): { x: number; y: number; z: number; strength: number } | null {
  const st = states.get(stage);
  return st && st.boat && st.lit > 0.01 ? { ...st.glass, strength: st.lit } : null;
}

/** The promised boat as she is (tests, the pictures, the guide's note): coming by night, at anchor, or her people going ashore. Null: none. */
export function promisedOn(stage: LifeStage): { phase: 'coming' | 'anchor' | 'landing'; x: number; z: number; aboard: number } | null {
  const b = states.get(stage)?.boat;
  if (!b) return null;
  const p = onRun(b.run, b.s, FAR);
  return { phase: b.handed ? 'landing' : b.s >= b.at.anchor - 0.05 ? 'anchor' : 'coming', x: p.x, z: p.z, aboard: b.people.length + 1 };
}

/** Her lantern goes with her hull: `hull` is the hull's world matrix this frame. */
function poseLamp(st: State, hull: readonly number[]): void {
  st.lamp?.setMatrix(hull as number[]);
  st.glass.x = hull[12]! + hull[4]! * LAMP_AT.y + hull[8]! * LAMP_AT.z;
  st.glass.y = hull[13]! + hull[5]! * LAMP_AT.y + hull[9]! * LAMP_AT.z;
  st.glass.z = hull[14]! + hull[6]! * LAMP_AT.y + hull[10]! * LAMP_AT.z;
}

/** The saved promise says she lies at anchor (a town opened again on that morning; null where the rules are not loaded). */
function waitsAtAnchor(e: object): boolean {
  try {
    return contentOf(e, promisedRules)?.phase() === 'waits';
  } catch {
    return false;
  }
}

/** `atAnchor`: she is made where she lies in the morning (a town opened again), not out beyond her first place. */
function build(st: State, atAnchor = false): Boat | null {
  const run = settlersOn(st.stage)?.landfall, l = landingOf(st.stage);
  if (!run || !l) return null;
  // Far out, and inside the picture as it is looked at now: never at its edge, never under a button.
  const view = appView();
  const w = view?.canvas?.clientWidth ?? 0, h = view?.canvas?.clientHeight ?? 0;
  const seen = view?.worldToScreen && w > 0 && h > 0
    ? (p: { x: number; z: number }): boolean => {
      const c = view.worldToScreen!([p.x, SEA_Y + LAMP_AT.y, p.z]);
      return c[0] >= INSIDE && c[0] <= w - INSIDE && c[1] >= INSIDE && c[1] <= h - INSIDE - FOOT;
    }
    : null;
  const at = stations(run, FAR, { x: l.fire.x + 0.5, z: l.fire.z + 0.5 }, seen);
  const seed = st.seed + 31337;
  const boatman = new Walker(st.stage, seed, 0);
  boatman.still = 'sit';
  // Two aboard: the boatman at the stern, who sails her home again, and one with a bundle who has come to stay
  // (a House is one home, so one comes ashore for one roof: what is seen is what the count says).
  const settler = new Walker(st.stage, seed, 1);
  settler.still = 'sit';
  settler.load = 'sack';
  const people = [settler];
  st.lamp = st.stage.spawnMesh(bowLanternMesh(), HIDDEN);
  st.lamp.setParams(0);
  return { run, at, s: atAnchor ? at.anchor : Math.max(0, at.spar[0] - LEAD), hull: st.stage.spawnMesh(skiffMesh(), HIDDEN), boatman, people, seed, handed: false };
}

/** Hull, lantern and everyone aboard, where she is on her run (bobbing and heeling a little, posed on twos, as the settlers' skiffs are). */
function pose(st: State, b: Boat, dt: number, seconds: number, under: boolean): void {
  const p = onRun(b.run, b.s, FAR), yaw = b.run.yaw;
  const t = onTwos(seconds, b.seed * 0.37);
  const bob = Math.sin(t * 2.1) * 0.02, heel = Math.sin(t * 1.3) * 0.04 + (under ? 0.05 : 0);
  b.hull.setMatrix(fly(p.x, SEA_Y - 0.02 + bob, p.z, yaw, 0, heel, 1, M));
  poseLamp(st, M);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const seat = (w: Walker, i: number): void => {
    const [sx, sz] = SKIFF_SEATS[i] ?? [0, -0.6];
    w.at({ x: p.x + c * sx + s * sz, y: SEA_Y + 0.1 + bob, z: p.z - s * sx + c * sz }, yaw);
    w.update(dt);
  };
  seat(b.boatman, SKIFF_SEATS.length - 1);
  b.people.forEach(seat);
}

function letGo(st: State): void {
  useWarmLight(1, null);
  const b = st.boat;
  if (b && !b.handed) {
    b.hull.release();
    b.boatman.release();
    for (const p of b.people) p.release();
  }
  st.lamp?.release();
  st.lamp = null;
  st.boat = null;
}

export default defineSystem<State>({
  id: 'lights.shore.lantern',
  order: 39,
  create(ctx) {
    const st: State = { stage: ctx.stage, seed: ctx.seed, boat: null, done: false, lamp: null, lit: 0, glass: { x: 0, y: 0, z: 0 } };
    states.set(ctx.stage, st);
    offerPromised(ctx.stage, () => {
      const b = st.boat;
      if (!b || b.handed) return null;
      b.handed = true;
      return {
        run: b.run, s: b.s, hull: b.hull, boatman: b.boatman, people: b.people,
        lamp: {
          pose: (hull) => poseLamp(st, hull),
          release: () => {
            st.done = true;
            letGo(st);
          },
        },
      };
    });
    return st;
  },
  update(st, dt, signals, ctx) {
    const e = empireOf(ctx.stage) as (LanternEmpire & object) | null;
    if (!e) {
      if (st.boat) letGo(st);
      st.done = false;
      return;
    }
    if (!st.boat && !st.done) {
      if (lanternWanted(e) && darkOn(ctx.stage) > 0.3) st.boat = build(st);
      else if (waitsAtAnchor(e)) st.boat = build(st, true);
    }
    const b = st.boat;
    if (!b) {
      st.lit = 0;
      return;
    }
    // Lit in about a second and a half as she shows; out with the dawn. Steady in between.
    const dark = !signals.time.isDay && !signals.time.isDawn;
    st.lit = Math.max(0, Math.min(1, st.lit + (dark ? dt / LIGHTS : -dt / GOES_OUT)));
    st.lamp?.setParams(st.lit);
    // Her lantern is a light in the picture: on her bow, her sail and the water under her (render/warmlight.ts).
    useWarmLight(1, st.lit > 0.01 ? { x: st.glass.x, y: st.glass.y + 0.25, z: st.glass.z, reach: LAMP_REACH, strength: st.lit * 0.8 } : null);
    if (b.handed) return;
    // Nearer with each spar; at anchor once the night is over. She eases up to each place and lies there.
    const target = firstNight(e) ? b.at.spar[Math.max(0, Math.min(2, sparsBurnt(e) - LANTERN_AFTER))]! : b.at.anchor;
    const left = target - b.s;
    if (left > 0) b.s = Math.min(target, b.s + dt * SAIL * Math.max(0.15, Math.min(1, left / 3)));
    pose(st, b, dt, signals.time.seconds, left > 0.05);
  },
  dispose(st) {
    letGo(st);
    offerPromised(st.stage, null);
    states.delete(st.stage);
  },
});
