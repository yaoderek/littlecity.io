// The swordfish as they are seen (Sea 36), drawn from their rules (./swordfish.rules.ts): steel-blue fish leaping across her
// bow; on the ring each a tall fin and a V of white water over its own dark shape; one that turns on her lies nose on with
// its back out of the sea, shivering, its lane drawn on the water; its dart throws up a line of spray. Shot, it leaps,
// rolls over, floats belly up a moment and sinks. Going, they slip under and their shapes fade. Nothing pops.
//
// Cheap: five fish at most, four small meshes each, nothing made a frame.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { wakeRing } from '@/life/lights/sea/wake.show';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { seenOnScreen } from '@/life/lights/sea/eye';
import { sayAtSea } from '@/life/lights/sea/show';
import { soundAt } from '@/life/lights/sound/hooks';
import { appView } from '@/life/lights/view';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { fly, mulInto, place } from '@/life/motion/pose';
import { splash } from '../../life/splash';
import { Rounds } from '../kit/body';
import { HIDDEN, Signs } from '../kit/signs';
import lines from './swordfish.lines';
import { cutMesh, SWORD_HINGE, swordfishMesh, swordfishTailMesh, swordfishUnderMesh } from './swordfish.meshes';
import swordfish, { SWORD, type Sword, type SwordTold } from './swordfish.rules';

/** Drawn this much bigger than the mesh, so it reads from her helm. */
const SIZE = 1.25;

interface Drawn {
  body: InstanceHandle;
  tail: InstanceHandle;
  under: InstanceHandle;
  cut: InstanceHandle;
  /** Its middle's height over the sea, its pitch and roll, each eased. */
  y: number;
  pitch: number;
  roll: number;
  out: boolean;
  spray: number;
}
interface State {
  stage: LifeStage;
  fx: Fx;
  fish: Drawn[];
  signs: Signs;
  rounds: Rounds;
  n: number;
  said: WeakSet<SwordTold>;
  turnSaid: boolean;
  m: Mat4;
  m2: Mat4;
  m3: Mat4;
  shown: boolean;
}

function hide(st: State): void {
  if (!st.shown) return;
  st.shown = false;
  for (const d of st.fish) for (const h of [d.body, d.tail, d.under, d.cut]) h.setMatrix(HIDDEN);
  st.signs.begin();
  st.signs.end();
  st.rounds.begin();
  st.rounds.end();
}

/** Where its middle should be over the sea, and its nose up, its roll. */
function pose(f: Sword, leaving: number, t: number): [y: number, pitch: number, roll: number] {
  if (f.phase === 'dead') {
    // Up out of the water once more, over onto its back, afloat a moment, then down.
    const p = f.pt, up = clamp01(p / 0.95), sink = clamp01((p - 2.8) / (SWORD.dies - 2.8));
    if (up < 1) return [-0.05 + 1.7 * 4 * up * (1 - up), 0.9 * (1 - 2 * up), Math.PI * easeInOut(up)];
    return [0.07 + 0.03 * Math.sin(p * 4) - 1.1 * sink * sink, -0.35 * sink, Math.PI + 0.12 * Math.sin(p * 3)];
  }
  if (leaving > 0) return [-0.12 - 0.75 * easeInOut(leaving), -0.15, 0];
  if (f.leap >= 0) {
    const k = f.leap / SWORD.leap;
    return [-0.15 + (SWORD.high + 0.15) * 4 * k * (1 - k), Math.atan2((SWORD.high * 4 * (1 - 2 * k)) / SWORD.leap, Math.max(3, f.v)), 0];
  }
  switch (f.phase) {
    case 'come':
      return [-0.18, 0, 0];
    case 'turn':
      return [0.04, 0.1 + 0.02 * Math.sin(t * 31), 0.05 * Math.sin(t * 27)];
    case 'dart':
      return [0.06, 0.05, 0];
    case 'past':
      return [f.pt < SWORD.away - 0.9 ? -0.55 : -0.12, 0, 0];
    default:
      return [-0.1, 0, 0.12 * Math.sin(t * 1.4 + f.i)];
  }
}

function told(st: State, all: readonly SwordTold[]): void {
  for (const q of all) {
    if (st.said.has(q)) continue;
    st.said.add(q);
    const at = { x: q.x, z: q.z };
    if (q.what === 'up') sayAtSea({ ui: 'swordfish-up', text: lines.line('swordfish.up'), x: q.x, y: SEA_Y, z: q.z, life: 3 }, st.stage);
    if (q.what === 'up') st.turnSaid = !q.first;
    if (q.what === 'turn') {
      soundAt(st.stage, 'serpent-warn', at, { gain: 0.4, rate: 1.7 });
      wakeRing(st.stage, q.x, q.z, 0.3, 2.4, 1.1);
      if (!st.turnSaid) {
        st.turnSaid = true;
        sayAtSea({ ui: 'swordfish-turn', text: lines.line('swordfish.turn'), x: q.x, y: SEA_Y, z: q.z, life: 4 }, st.stage);
      }
    }
    if (q.what === 'dart') soundAt(st.stage, 'splash', at, { gain: 0.7, rate: 1.5 });
    if (q.what === 'bite') {
      soundAt(st.stage, 'hit-wood', at, { gain: 0.6, rate: 1.35 });
      splash(st.fx, st.stage, q.x, q.z, 0.55);
    }
    if (q.what === 'shot') {
      splash(st.fx, st.stage, q.x, q.z, 0.85);
      soundAt(st.stage, 'splash-big', at, { gain: 0.6, rate: 1.4 });
    }
  }
}

export default defineSystem<State>({
  id: 'lights.sea.swordfish',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), fish: [], signs: new Signs(ctx.stage, { strokes: 30, washes: 12, discs: 0 }), rounds: new Rounds(ctx.stage, 'swordfish'), n: 0, said: new WeakSet(), turnSaid: true, m: new Array<number>(16).fill(0), m2: new Array<number>(16).fill(0), m3: new Array<number>(16).fill(0), shown: false }),
  update(st, dt, signals) {
    st.fx.step(dt);
    const e = empireOf(st.stage), api = e ? contentOf(e, swordfish) : null;
    if (!api) return hide(st);
    told(st, api.told);
    const k = api.now;
    if (!k) return hide(st);
    const lc = (globalThis as { __lc?: Record<string, unknown> }).__lc;
    if (lc && lc.swordfish !== api) lc.swordfish = api;
    while (st.fish.length < k.fish.length) {
      const s = st.stage;
      st.fish.push({ body: s.spawnMesh(swordfishMesh(), HIDDEN), tail: s.spawnMesh(swordfishTailMesh(), HIDDEN), under: s.spawnMesh(swordfishUnderMesh(), HIDDEN), cut: s.spawnMesh(cutMesh(), HIDDEN), y: -0.6, pitch: 0, roll: 0, out: false, spray: 0 });
    }
    const fresh = st.n !== k.n;
    st.n = k.n;
    st.shown = true;
    const t = signals.time.seconds, view = appView(), away = k.leaving ? clamp01(k.lt / (SWORD.leaves - 0.7)) : 0;
    st.signs.begin();
    st.rounds.begin();
    st.fish.forEach((d, i) => {
      const f = k.fish[i];
      if (!f || f.phase === 'gone') {
        for (const h of [d.body, d.tail, d.under, d.cut]) h.setMatrix(HIDDEN);
        return;
      }
      const [y, pitch, roll] = pose(f, f.phase === 'dead' ? 0 : away, t);
      if (fresh) Object.assign(d, { y: -0.7, pitch: 0, roll: 0, out: false });
      const quick = 1 - Math.exp(-dt * (f.leap >= 0 || f.phase === 'dead' ? 26 : 6));
      d.y += (y - d.y) * quick;
      d.pitch += (pitch - d.pitch) * quick;
      d.roll += (roll - d.roll) * quick;
      // Its body, and its tail beating from side to side as fast as it swims.
      const body = fly(f.x, SEA_Y + d.y * SIZE, f.z, f.yaw, d.pitch, d.roll, SIZE, st.m);
      d.body.setMatrix(body);
      const beat = f.phase === 'dead' ? 0.12 * Math.sin(t * 5) * (1 - clamp01(f.pt / 2)) : (f.phase === 'turn' ? 0.42 : 0.3) * Math.sin(t * (f.phase === 'dart' ? 34 : f.phase === 'turn' ? 22 : 13) + i * 2);
      mulInto(st.m2, body, fly(SWORD_HINGE[0], SWORD_HINGE[1], SWORD_HINGE[2], beat, 0, 0, 1, st.m3));
      d.tail.setMatrix(st.m2);
      // Its shape on the water while it is under; the V behind its fin while it cuts the sea.
      const gone = f.phase === 'dead' ? clamp01((f.pt - 3.1) / 0.9) : away, under = clamp01((0.1 - d.y) / 0.2);
      d.under.setMatrix(place(f.x, SEA_Y + 0.028, f.z, f.yaw, SIZE, 1, SIZE, st.m));
      d.under.setParams((0.08 + 0.34 * under) * (1 - gone) * Math.min(1, k.t / 0.6));
      const cuts = f.phase !== 'dead' && d.y > -0.3 && d.y < 0.25 && f.v > 1 ? clamp01(f.v / 4) * (1 - away) : 0;
      d.cut.setMatrix(cuts > 0.02 ? place(f.x + Math.sin(f.yaw) * 0.25, SEA_Y + 0.045, f.z + Math.cos(f.yaw) * 0.25, f.yaw, SIZE * (0.8 + f.v * 0.05), 1, SIZE * (0.6 + f.v * 0.2), st.m) : HIDDEN);
      d.cut.setParams(0.75 * cuts);
      // White water where it breaks the surface, and all down its dart.
      const out = d.y > 0.12;
      if (out !== d.out) {
        d.out = out;
        if (f.leap >= 0 || f.phase === 'dead') {
          splash(st.fx, st.stage, f.x, f.z, out ? 0.34 : 0.5, 0, f.yaw);
          if (!out) soundAt(st.stage, 'splash', { x: f.x, z: f.z }, { gain: 0.3, rate: 1.4 });
        }
      }
      if (f.phase === 'dart' && (d.spray -= dt) <= 0) {
        d.spray = 0.09;
        splash(st.fx, st.stage, f.x, f.z, 0.3, 0, f.yaw);
      }
      if (f.lane) st.signs.lane(f.lane.x0, f.lane.z0, f.lane.x1, f.lane.z1, SWORD.width, f.phase === 'dart' ? 1 : clamp01(f.pt / SWORD.sign), f.phase === 'dart' ? clamp01(Math.hypot(f.x - f.lane.x0, f.z - f.lane.z0) / Math.hypot(f.lane.x1 - f.lane.x0, f.lane.z1 - f.lane.z0)) : 0);
      if (f.phase !== 'dead' && !k.leaving) st.rounds.add(f.x, SEA_Y + Math.max(0, d.y) * SIZE + 0.1, f.z, 0.75);
      // (None turns on her from off her screen.)
      if (view?.worldToScreen && view.canvas) {
        const q = seenOnScreen(view as Parameters<typeof seenOnScreen>[0], [f.x, SEA_Y + 0.3, f.z]), c = view.canvas;
        api.seen(i, q[0] > 20 && q[1] > 20 && q[0] < c.clientWidth - 20 && q[1] < c.clientHeight - 20);
      }
    });
    st.signs.end();
    st.rounds.end();
  },
  dispose(st) {
    for (const d of st.fish) for (const h of [d.body, d.tail, d.under, d.cut]) h.release();
    st.signs.release();
    st.rounds.release();
    st.fx.release();
  },
});
