// The fleet lesson as it is seen (Home 34), from its rules (./fleet-lesson.rules.ts); its words and hand are
// src/ui/lights/fleet-lesson.ts.
//
//   the boat    a little red fishing boat lying to beside the longship, its two fishers waving for help; free, they
//               cheer, then set sail for home
//   the sight   as they are first there the mist lifts round them, and the helm's eye is drawn once to them and back
//   the helm    her ship out of the fight: a beat on her as she is, then the other ship's helm is hers
//
// Anything else going on (a raid, a storm, a boss, a film) puts the lesson to rest. Caps: one boat, two people.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { Empire } from '@/empire/lights-api';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, drawingOf } from '@/empire/voyage/sailing';
import { defineSystem, type LifeStage } from '@/life/api';
import { swellAt, type Swell } from '@/life/boats/afloat';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { asleepAt } from '@/life/focus';
import { empireOf } from '@/life/lights/empire';
import { filmHolds, filmShown } from '@/life/lights/films/hold';
import { roughPace } from '@/life/lights/sea/hostile/carry';
import { seaOf } from '@/life/lights/sea/show';
import { hushPassing } from '@/life/lights/tag/passing';
import { Walker } from '@/life/lights/walker';
import { fly } from '@/life/motion/pose';
import { ShipBody } from '@/life/ships/body';
import { helmOf } from '../command/command.show';
import fleet from '../fleet/fleet.rules';
import townAttack from '../town-attack/town-attack.rules';
import { inGreatFight } from '../wonder-fights/quiet.show';
import lesson, { type FleetLesson, type Robbed } from './fleet-lesson.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Seconds the view stays on her ship that is out of it; the eye's draw to the two of them, and how wide it takes in. */
export const LESSON_SHOW = { beat: 1.3, sight: 3.4, across: 9, mist: 16 } as const;

export const lessonOf = (stage: LifeStage): FleetLesson | null => {
  const e = empireOf(stage);
  return e ? contentOf(e, lesson) : null;
};

/** Something that wants all of her is on: the lesson waits. */
export function lessonWaits(stage: LifeStage): boolean {
  const e = empireOf(stage) as Empire | null;
  if (!e) return true;
  const v = seaOf(stage)?.voyage;
  return e.raiding !== null || !!contentOf(e, townAttack)?.now || filmHolds() || filmShown() > 0 || inGreatFight(stage) || (!!v?.helm && roughPace(e, v.boat.x, v.boat.z) < 1);
}

interface State {
  stage: LifeStage;
  body: ShipBody | null;
  men: Walker[];
  scale: number;
  swell: Swell;
  m: number[];
  wake: number;
  /** The longship the eye was drawn to (each is shown once). */
  shown: string;
  /** Seconds her ship has been out of it, the helm not passed yet. */
  beat: number;
}

function put(st: State, b: Robbed, dt: number, t: number, wind: { dirX: number; dirZ: number; strength: number }): void {
  if (!st.body) {
    const g = drawingOf('smack');
    st.scale = g.scale;
    // (The Free game's plain paint: a fisher's boat, not one of hers.)
    st.body = new ShipBody(st.stage, g.hull, 0, HIDDEN, 0.3);
    st.men = [new Walker(st.stage, 0xf154, 3), new Walker(st.stage, 0xf155, 9)];
  }
  const { body, m } = st, [fx, fz] = directionOf(b.heading), yaw = Math.atan2(fx, fz), way = b.is === 'away' ? 1 : 0;
  const lee = wind.dirX * Math.cos(yaw) - wind.dirZ * Math.sin(yaw);
  body.setAll(b.is === 'away' ? 1 : 0.25);
  body.trim(dt, { lee, along: wind.dirX * Math.sin(yaw) + wind.dirZ * Math.cos(yaw), strength: wind.strength }, 1.2);
  swellAt(t, 0.37, 1.3, wind.strength + 0.2, st.swell);
  const mid = ((body.rig.bow + body.rig.stern) / 2) * st.scale;
  fly(b.x - Math.sin(yaw) * mid, SEA_Y + st.swell.heave * 0.5, b.z - Math.cos(yaw) * mid, yaw, st.swell.pitch * 0.5, st.swell.roll * 0.7, st.scale, m);
  body.pose(m, Math.atan2(wind.dirX, wind.dirZ), 1);
  st.men.forEach((w, i) => {
    const [cx, y, cz] = body.rig.crew[i] ?? [0, 0.3, 0];
    w.still = b.is === 'free' ? 'cheer' : b.is === 'away' ? 'wave' : i ? 'panic' : 'wave';
    w.at({ x: m[0]! * cx + m[4]! * y + m[8]! * cz + m[12]!, y: m[1]! * cx + m[5]! * y + m[9]! * cz + m[13]!, z: m[2]! * cx + m[6]! * y + m[10]! * cz + m[14]! }, yaw + (i ? 0.9 : -0.7));
    const v = seaOf(st.stage)?.voyage;
    if (v?.helm) w.face(v.boat.x, v.boat.z);
    w.update(dt);
  });
  if (way && (st.wake -= dt) <= 0) {
    st.wake = 0.4;
    wakeRing(st.stage, b.x - fx * 1.2, b.z - fz * 1.2, 0.25, 2, 1.4);
  }
}

function away(st: State): void {
  st.body?.release();
  for (const w of st.men) w.release();
  st.body = null;
  st.men = [];
}

export default defineSystem<State>({
  id: 'lights.fighting.fleet-lesson',
  // (Before command: the lesson passes the helm itself.)
  order: 39,
  create(ctx) {
    hushPassing(ctx.stage, (key) => {
      const p = lessonOf(ctx.stage)?.phase ?? null;
      return (p === 'target' || p === 'fight') && key !== 'fleet-lesson';
    }, 'fleet-lesson');
    return { stage: ctx.stage, body: null, men: [], scale: 1, swell: { heave: 0, roll: 0, pitch: 0 }, m: new Array<number>(16).fill(0), wake: 0, shown: '', beat: 0 };
  },
  update(st, dt, signals) {
    const e = empireOf(st.stage), l = e ? contentOf(e, lesson) : null;
    if (!e || !l) return;
    const sea = seaOf(st.stage), v = sea?.voyage;
    if (l.phase !== null && l.phase !== 'won' && l.phase !== 'helm' && lessonWaits(st.stage)) l.rest();

    const foe = l.foe;
    if (foe && l.phase === 'target' && v?.helm) {
      const at = `${l.robbed?.x},${l.robbed?.z}`;
      if (st.shown !== at) {
        st.shown = at;
        sea?.look?.(foe.x, foe.z, LESSON_SHOW.mist);
        sea?.look?.((foe.x + v.boat.x) / 2, (foe.z + v.boat.z) / 2, LESSON_SHOW.mist);
        sea?.showLight?.({ x: foe.x, z: foe.z, top: SEA_Y + 2.4, across: LESSON_SHOW.across, seconds: LESSON_SHOW.sight });
      }
    }

    const o = l.out;
    st.beat = o ? st.beat + dt : 0;
    if (o && v && st.beat >= LESSON_SHOW.beat) {
      const s = contentOf(e, fleet)?.ships().find((x) => x.key === o.to);
      const now = v.craft.kind === 'first' || v.craft.kind === 'dinghy' ? v.craft.kind : `${v.craft.kind}-${v.craft.ship ?? 0}`;
      if (!v.helm || !s) l.rest();
      else if (now !== o.from || v.takeHelm(helmOf(o.to), { x: s.x, z: s.z, heading: s.heading })) l.passed();
    }

    const b = l.robbed;
    if (!b) {
      if (st.body) away(st);
      return;
    }
    // Left, or known already, and out of sight: gone.
    if (l.phase === null && (l.state === 'done' || !foe) && asleepAt(b.x, b.z)) return l.clear();
    put(st, b, dt, signals.time.seconds, signals.wind(b.x, b.z));
  },
  dispose(st) {
    away(st);
    hushPassing(st.stage, null, 'fleet-lesson');
  },
});
