// Her ships mending, as it is seen (Sea 48), from ./mends.rules.ts. Owner: Sea.
//
//   in a harbour   small hammers swing at her side, one stroke every STROKE seconds a ship, each setting a plank against
//                  her hull, with the hammer's sound; now and then a saw
//   at sea         nothing but the mark on her bar (./hull-bar.ts)
// The first time ever, one line. At most MOST ships at once are hammered at.

import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { hullOf } from '@/life/lights/sea/boat.system';
import { RIG } from '@/life/lights/sea/meshes';
import { drawnHull } from '@/life/lights/ships/fleet.system';
import { soundAt } from '@/life/lights/sound/hooks';
import { passLine } from '@/life/lights/tag/passing';
import { fly } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { timberMesh } from '@/parts/lights/battle';
import { ZoomedFx } from '../fleet/readable';
import lines from './mends.lines';
import rules from './mends.rules';

const STROKE = 0.55, SAW = 7, MOST = 4;

/** A hammer, 0.5 long: its grip at the origin, its shaft up +Y, its head across it along Z. */
const hammerMesh = (): MeshData =>
  cached('mends-hammer', () => {
    const b = new MeshBuilder({ ink: 'mends-hammer' });
    b.setPattern(PATTERN.planks).setInk('shaft').setColor('#a97a50');
    b.box([-0.022, 0, -0.022], [0.022, 0.46, 0.022]);
    b.setPattern(PATTERN.metal).setInk('head').setColor('#8d8e99');
    b.box([-0.055, 0.4, -0.13], [0.055, 0.52, 0.13]);
    return b.build();
  });

interface State {
  stage: LifeStage;
  fx: ZoomedFx;
  /** Each ship's time to her next stroke, and how many she has had. */
  at: Map<'first' | number, { t: number; n: number }>;
  saw: number;
}

/** Her drawn frame and the size of her side. */
function sideOf(stage: LifeStage, ship: 'first' | number): { m: ArrayLike<number>; stern: number; bow: number; beam: number; rail: number } | null {
  if (ship === 'first') {
    const h = hullOf(stage);
    return h && { m: h.m, stern: RIG.stern, bow: RIG.bow, beam: RIG.beam, rail: RIG.free };
  }
  const h = drawnHull(stage, ship);
  return h && { m: h.m, stern: h.rig.stern, bow: h.rig.bow, beam: h.rig.halfBeam, rail: Math.max(0.4, ...h.rig.masts.map((q) => q.foot)) };
}

function stroke(st: State, ship: 'first' | number, n: number): void {
  const h = sideOf(st.stage, ship);
  if (!h) return;
  // Up and down her length, from side to side, never twice in one place running.
  const side = n % 2 ? 1 : -1, u = 0.2 + 0.55 * ((n * 0.382) % 1), look = n % 3;
  const lx = side * h.beam * 0.98, ly = h.rail * (0.45 + 0.3 * ((n * 0.27) % 1)), lz = h.stern + (h.bow - h.stern) * u, m = h.m;
  const x = m[0]! * lx + m[4]! * ly + m[8]! * lz + m[12]!, y = m[1]! * lx + m[5]! * ly + m[9]! * lz + m[13]!, z = m[2]! * lx + m[6]! * ly + m[10]! * lz + m[14]!;
  // (Out from her side, and along her: yaws of the drawing.)
  const ox = side * m[0]!, oz = side * m[2]!, l = Math.hypot(ox, oz) || 1, out = Math.atan2(ox / l, oz / l), along = Math.atan2(-m[10]!, m[8]!);
  st.fx.grown(x, y, z, () => {
    st.fx.play(`mends-plank${look}`, () => timberMesh(look), 2.4, (t, o) => {
      const k = Math.min(1, t * 9), gone = Math.min(1, (1 - t) * 5), off = 0.05 + 0.25 * (1 - k);
      fly(x + (ox / l) * off, y, z + (oz / l) * off, along, 0, 0, Math.max(0.01, 1.9 * k * gone), o);
    });
    st.fx.play('mends-hammer', hammerMesh, 0.95, (t, o) => {
      // Two blows: up, down, up, down, away.
      const s = Math.min(1, t * 8, (1 - t) * 6), swing = Math.abs(Math.cos(t * Math.PI * 2));
      fly(x + (ox / l) * 0.62, y - 0.1, z + (oz / l) * 0.62, out, -1.25 + 1.05 * swing, 0, Math.max(0.01, 1.25 * s), o);
    });
  });
  soundAt(st.stage, 'hammer', { x, y, z } as Parameters<typeof soundAt>[2], { gain: 0.5 });
}

export default defineSystem<State>({
  id: 'lights.fighting.mends',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, fx: new ZoomedFx(ctx.stage), at: new Map(), saw: SAW / 2 }),
  update(st, dt) {
    st.fx.step(dt);
    const e = empireOf(st.stage), m = e && contentOf(e, rules);
    if (!m || !m.now.length) {
      if (st.at.size) st.at.clear();
      return;
    }
    if (!m.said) {
      m.say();
      passLine(st.stage, { key: 'mends-first', text: lines.line('mends.first') });
    }
    const port = m.now.filter((q) => q.how === 'port').slice(0, MOST);
    for (const k of st.at.keys()) if (!port.some((q) => q.ship === k)) st.at.delete(k);
    for (const q of port) {
      const a = st.at.get(q.ship) ?? { t: 0.1, n: 0 };
      st.at.set(q.ship, a);
      if ((a.t -= dt) > 0) continue;
      a.t = STROKE;
      stroke(st, q.ship, a.n++);
    }
    if (port.length && (st.saw -= dt) <= 0) {
      st.saw = SAW;
      const h = sideOf(st.stage, port[0]!.ship);
      if (h) soundAt(st.stage, 'saw', { x: h.m[12]!, y: h.m[13]!, z: h.m[14]! } as Parameters<typeof soundAt>[2], { gain: 0.4 });
    }
  },
  dispose(st) {
    st.fx.release();
  },
});
