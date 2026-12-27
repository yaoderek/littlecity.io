// The Firecracker's deck and what her fleet self sends up, as they are seen (Fighting 44). Owner: Fighting.
//
//   the fan      her tubes, on their turntable: at her helm they turn to where she looks, in the fleet to what she fires at,
//                at rest ahead. A tube fired stands empty; the next fills, its rocket pushed up from below
//                (src/parts/actors/ships/boats/firecracker draws them, ./rack.rules.ts counts them)
//   by herself   her rockets go up in a high arc, sparks and a thread of smoke after them, and open over what she fights,
//                smaller than one flown by hand (../../fighting/fleet/fleet.rules.ts `rocket`, ../firework/firework.show.ts)
//
// One flown by hand is the firework's own to draw. Where a tube's mouth is now is told to the helm (./fan.ts).

import { SEA_Y } from '@/core/grid';
import { multiply, rotationY, transformPoint, translation, type Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import fleetRules, { type FleetBall, type FleetFall } from '@/life/lights/fighting/fleet/fleet.rules';
import { empireOf } from '@/life/lights/empire';
import { seaOf } from '@/life/lights/sea/show';
import { drawnHull, fleetOf } from '@/life/lights/ships/fleet.system';
import { soonAt, soundAt } from '@/life/lights/sound/hooks';
import { appView } from '@/life/lights/view';
import { smokeMesh } from '@/life/mischief/meshes';
import { arc } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { hasTubes } from '@/empire/lights/sea/boats';
import { drawFan, FAN, tubeAt } from '@/parts/actors/ships/boats/firecracker/firecracker';
import { cached } from '@/parts/lights/art';
import { powderSmokeMesh } from '@/parts/lights/battle';
import { Fx } from '../acts/gun.show';
import { rocketMesh, starletMesh } from '../firework/art';
import { burstOn, shellSoon } from '../firework/told';
import { TUBED } from '../firework/tune';
import { flownOn } from '../missile/pilot';
import { mouthOf, rankOf, tellMouths, tubeOf } from './fan';
import rack from './rack.rules';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** The fan: how fast it turns (radians a second), how far round it goes (her mast stands aft), seconds it stays on what she fired at. */
const TURN = { pace: 3.4, most: 2, holds: 7 } as const;
/** A rocket in its tube: how far under the mouth its middle is, how far it is pushed up as it is loaded, and how fast. */
const LOAD = { under: 0.15, up: 0.5, pace: 2.6 } as const;
/** One she sends: its size, how high its arc goes (and a column of the way more), sparks and puffs a second; how large its shell opens. */
const SENT = { size: 0.8, high: 4.6, by: 0.13, sparks: 26, puffs: 7, shell: 0.56 } as const;

const fanMesh = (n: number): MeshData =>
  cached(`firecracker-fan-${n}`, () => {
    const b = new MeshBuilder({ ink: 'firecracker-fan' });
    drawFan(b, n);
    return b.build();
  });

interface Deck {
  n: number;
  fan: InstanceHandle;
  noses: { h: InstanceHandle; up: number }[];
  /** The fan's turn on her deck now; the way it is held to (a yaw of the world), and seconds it still is. */
  turn: number;
  aim: number | null;
  holds: number;
  m: Mat4;
}
interface Sent {
  ball: FleetBall;
  h: InstanceHandle;
  from: { x: number; y: number; z: number };
  age: number;
  sparks: number;
  puffs: number;
}
interface State {
  stage: LifeStage;
  fx: Fx;
  decks: Map<number, Deck>;
  sent: Sent[];
  spare: InstanceHandle[];
  balls: WeakSet<FleetBall>;
  falls: WeakSet<FleetFall>;
  i: number;
  m: number[];
}

const wrap = (a: number): number => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
const drop = (d: Deck): void => {
  d.fan.release();
  for (const q of d.noses) q.h.release();
};

/** Her fan and the rockets in it. */
function stepDeck(st: State, id: number, m: Mat4, look: number | null, most: number, left: number, dt: number): void {
  let d = st.decks.get(id);
  if (d && d.n !== most) {
    drop(d);
    d = undefined;
  }
  if (!d) {
    d = { n: most, fan: st.stage.spawnMesh(fanMesh(most), HIDDEN), noses: Array.from({ length: most }, (_, i) => ({ h: st.stage.spawnMesh(rocketMesh(), HIDDEN), up: rankOf(i, most) < left ? 1 : 0 })), turn: 0, aim: null, holds: 0, m: [...HIDDEN] };
    st.decks.set(id, d);
  }
  d.holds -= dt;
  const way = look ?? (d.holds > 0 ? d.aim : null), want = way === null ? 0 : Math.max(-TURN.most, Math.min(TURN.most, wrap(way - Math.atan2(m[8]!, m[10]!))));
  d.turn += Math.max(-TURN.pace * dt, Math.min(TURN.pace * dt, want - d.turn));
  d.m = multiply(multiply(m, translation(0, FAN.y, FAN.z)), rotationY(d.turn));
  d.fan.setMatrix(d.m);
  d.noses.forEach((q, i) => {
    q.up = rankOf(i, most) < left ? Math.min(1, q.up + dt * LOAD.pace) : 0;
    if (q.up <= 0) return q.h.setMatrix(HIDDEN);
    const t = tubeAt(i, most), under = LOAD.under + LOAD.up * (1 - q.up) ** 2;
    q.h.setMatrix(multiply(d.m, fly(t.mouth[0] - t.dir[0] * under, t.mouth[1] - t.dir[1] * under, t.mouth[2] - t.dir[2] * under, t.yaw, t.up, 0, TUBED, st.m)));
  });
}

/** Powder smoke at a tube's mouth as one leaves. */
function puffAt(st: State, p: { x: number; y: number; z: number }): void {
  for (let i = 0; i < 3; i++) {
    const a = (st.i + i) * 2.4, look = (st.i + i) % 4;
    st.fx.play(`tube-smoke${look}`, () => powderSmokeMesh(look), 0.9 + 0.2 * i, (t, m) => {
      const s = (0.3 + 0.5 * Math.sqrt(t)) * Math.min(1, t * 12) * Math.min(1, (1 - t) * 2);
      place(p.x + Math.cos(a) * 0.35 * t, p.y + 0.1 + 0.6 * t, p.z + Math.sin(a) * 0.35 * t, a, s, s, s, m);
    });
  }
}

/** What she sent up by herself, on its way: a high arc, its nose along it. */
function stepSent(st: State, dt: number): void {
  let kept = 0;
  for (const s of st.sent) {
    s.age += dt;
    const { from, ball: b } = s, long = Math.max(0.2, b.lands - b.fired), u = s.age / long;
    if (u >= 1) {
      s.h.setMatrix(HIDDEN);
      st.spare.push(s.h);
      continue;
    }
    st.sent[kept++] = s;
    const far = Math.hypot(b.x - from.x, b.z - from.z), high = SENT.high + far * SENT.by, to = SEA_Y + 1.6;
    const at = (k: number): [number, number, number] => [from.x + (b.x - from.x) * k, from.y + (to - from.y) * k + arc(k) * high, from.z + (b.z - from.z) * k];
    const p = at(u), q = at(Math.max(0, u - 0.01)), r = u < 0.01 ? at(0.01) : p, dx = r[0] - q[0], dy = r[1] - q[1], dz = r[2] - q[2], l = Math.hypot(dx, dy, dz) || 1;
    s.h.setMatrix(fly(p[0], p[1], p[2], Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz)), s.age * 5, SENT.size, st.m));
    const tail = [p[0] - (dx / l) * 0.5, p[1] - (dy / l) * 0.5, p[2] - (dz / l) * 0.5] as const;
    for (s.sparks += dt * SENT.sparks; s.sparks >= 1; s.sparks--) {
      const i = st.i++, a = i * 2.4, w = 0.5 + ((i * 0.382) % 1), k = 0.12 + 0.12 * ((i * 0.618) % 1);
      st.fx.play('tube-spark', () => starletMesh(0, -1), 0.6, (t, m) => {
        const size = k * (1 - t * t);
        fly(tail[0] + Math.cos(a) * w * 0.6 * t - (dx / l) * t, tail[1] - 1.6 * t * t - (dy / l) * t * 0.6, tail[2] + Math.sin(a) * w * 0.6 * t - (dz / l) * t, a + t * 6, t * 5, 0, size, m);
      });
    }
    for (s.puffs += dt * SENT.puffs; s.puffs >= 1; s.puffs--) {
      const i = st.i++ % 3;
      st.fx.play(`tube-trail${i}`, () => smokeMesh(true, i), 1.7, (t, m) => {
        const size = 0.36 * (0.35 + 0.85 * Math.sqrt(t)) * Math.min(1, (1 - t) * 1.7);
        place(tail[0], tail[1] + t * 0.4, tail[2], i * 2 + s.age, size, size, size, m);
      });
    }
  }
  st.sent.length = kept;
}

export default defineSystem<State>({
  id: 'lights.sea.firecracker',
  // (After her hull is posed for the frame.)
  order: 48,
  create(ctx) {
    const st: State = { stage: ctx.stage, fx: new Fx(ctx.stage), decks: new Map(), sent: [], spare: [], balls: new WeakSet(), falls: new WeakSet(), i: 0, m: [...HIDDEN] };
    tellMouths(ctx.stage, (ship, tube) => {
      const d = st.decks.get(ship);
      if (!d) return null;
      const t = tubeAt(tube, d.n), [x, y, z] = transformPoint(d.m, [t.mouth[0] - t.dir[0] * LOAD.under, t.mouth[1] - t.dir[1] * LOAD.under, t.mouth[2] - t.dir[2] * LOAD.under]);
      return { x, y, z };
    });
    return st;
  },
  update(st, dt) {
    if (st.fx.count) st.fx.step(dt);
    const e = empireOf(st.stage), hers = e ? fleetOf(st.stage).filter((s) => hasTubes(s.kind)) : [];
    for (const [id, d] of st.decks) if (!hers.some((s) => s.id === id)) {
      drop(d);
      st.decks.delete(id);
    }
    if (!e || (!hers.length && !st.sent.length)) return;
    const racks = contentOf(e, rack), fleet = contentOf(e, fleetRules), v = seaOf(st.stage)?.voyage, flown = flownOn(st.stage);
    // What they send: up from the tube it left, and open where it comes down.
    for (const b of fleet?.balls ?? []) {
      if (b.rocket === undefined || st.balls.has(b)) continue;
      st.balls.add(b);
      const id = Number(b.ship.slice(b.ship.lastIndexOf('-') + 1)), d = st.decks.get(id);
      if (d) [d.aim, d.holds] = [Math.atan2(b.x - b.fromX, b.z - b.fromZ), TURN.holds];
      const from = (d && mouthOf(st.stage, id, tubeOf(racks?.left(id) ?? 0, d.n))) ?? { x: b.fromX, y: SEA_Y + 1.2, z: b.fromZ };
      st.sent.push({ ball: b, h: st.spare.pop() ?? st.stage.spawnMesh(rocketMesh(), HIDDEN), from, age: 0, sparks: 0, puffs: 0 });
      st.i++;
      puffAt(st, from);
      shellSoon(st.stage, b.rocket);
      soonAt(st.stage, 'firework');
      soundAt(st.stage, 'firework-up', from, { gain: 0.6 });
    }
    for (const f of fleet?.falls ?? []) {
      if (!f.rocket || st.falls.has(f)) continue;
      st.falls.add(f);
      const y = SEA_Y + (f.hit ? 2.4 : 1.8);
      burstOn(st.stage, { ...f.rocket.did, x: f.x, y, z: f.z, dir: [0, 0], struck: f.hit ? 'hull' : 'sea', n: f.rocket.n, size: SENT.shell });
    }
    stepSent(st, dt);
    for (const s of hers) {
      const hull = drawnHull(st.stage, s.id), most = racks?.most(s.id) ?? 0;
      if (!hull || !most) {
        const d = st.decks.get(s.id);
        if (d) {
          drop(d);
          st.decks.delete(s.id);
        }
        continue;
      }
      // (At her helm: where she looks; one of them in the air, the way it left.)
      const steered = !!v?.helm && v.craft.ship === s.id, eye = steered && !flown ? (appView()?.getEyeCamera?.() as { yaw: number } | null | undefined) : null, d = st.decks.get(s.id);
      const look = eye ? (eye.yaw * Math.PI) / 180 + Math.PI : null;
      if (d && look !== null) [d.aim, d.holds] = [look, 1.5];
      else if (d && steered && flown?.tube) d.holds = 1.5;
      stepDeck(st, s.id, hull.m, look, most, racks!.left(s.id), dt);
    }
  },
  dispose(st) {
    tellMouths(st.stage, null);
    for (const d of st.decks.values()) drop(d);
    for (const s of st.sent) s.h.release();
    for (const h of st.spare) h.release();
    st.fx.release();
  },
});
