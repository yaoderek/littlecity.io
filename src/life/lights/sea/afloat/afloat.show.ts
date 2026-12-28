// Gold on the water as it is seen (Sea 49, ./afloat.rules.ts): barrels lashed together, crates half under, a rowboat nobody is
// in, coins standing on the water in a row round a shore. All rock on the swell and now and then catch the light: that glint
// is how any of them is known from far off as something to have. Sailed through, it goes under in a small splash and its
// coins fly to the count (the `earned` event's own, ../../gold.system.ts).
//
// Cheap: what is within sight only, one drawing for each kind, a fixed most of them.

import { SEA_Y } from '@/core/grid';
import { rand } from '@/core/rand';
import type { Mat4, Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { PATTERN, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { splash } from '@/life/lights/sea/life/splash';
import { dinghyMesh } from '@/life/lights/sea/meshes';
import { barrelMesh } from '@/life/lights/sea/rescue/meshes';
import { glintMesh } from '@/life/lights/sea/treasure/glint';
import { glintMesh as starMesh } from '@/life/lights/sea/treasure/haul';
import { soundAt } from '@/life/lights/sound/hooks';
import { capFor, facingCamera } from '@/life/lights/view';
import { fly } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { coinMesh } from '@/parts/lights/coins';
import { crateMesh } from '@/parts/lights/towns';
import afloat, { type AfloatKind, type AfloatTaken } from './afloat.rules';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
type Look = 'barrel' | 'crate' | 'boat' | 'coin' | 'glint';
/** (Look 09) A coin that keeps its gold by night, as a lamp's glass does: they stood on the dark water as brown slabs. */
const goldMesh = (): MeshData =>
  cached('afloat-coin', () => {
    const m = coinMesh(true);
    // (Its +Z is the sky's side as it stands: half its light comes from there whichever way it turns, or by day and dusk a
    // coin on edge is all shade, and gold in the shade is brown.)
    const normal = m.normal.slice();
    for (let i = 0; i < normal.length; i += 3) {
      const x = normal[i]! * 0.55, y = normal[i + 1]! * 0.55, z = normal[i + 2]! * 0.55 + 0.85, l = Math.hypot(x, y, z);
      normal[i] = x / l;
      normal[i + 1] = y / l;
      normal[i + 2] = z / l;
    }
    return { ...m, normal, pattern: new Uint8Array(m.pattern.length).fill(PATTERN.glow) };
  });
/** How much of its own light it keeps (0 to 1). */
const GOLD_LIT = 0.8;
/** ... and by day and dusk, before the lamps are lit. */
const GOLD_KEPT = 0.3;
const MESH: Readonly<Record<Look, () => MeshData>> = { barrel: barrelMesh, crate: crateMesh, boat: dinghyMesh, coin: goldMesh, glint: starMesh };
/** What each thing is made of: which, where from its middle (columns), its turn, how high it rides, its size. */
const MADE: Readonly<Record<AfloatKind, readonly (readonly [Look, number, number, number, number, number])[]>> = {
  barrels: [['barrel', 0, 0, 0.3, 0.12, 3], ['barrel', 0.75, 0.55, 1.5, 0.08, 2.7], ['barrel', -0.7, 0.6, 2.6, 0.1, 2.8]],
  crates: [['crate', 0, 0, 0.5, -0.35, 3.4], ['crate', 1.05, 0.5, 1.2, -0.3, 2.6], ['barrel', -0.85, 0.7, 2.2, 0.08, 2.7]],
  rowboat: [['boat', 0, 0, 0.8, 0.05, 2.3], ['barrel', 1.5, 0.9, 1.1, 0.08, 2.5]],
  coin: [['coin', 0, 0, 0, 0.42, 2.7]],
};

interface State {
  stage: LifeStage;
  fx: Fx;
  pool: Map<Look, InstanceHandle[]>;
  said: WeakSet<AfloatTaken>;
  m: Mat4;
}

export default defineSystem<State>({
  id: 'lights.sea.afloat',
  order: 46,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), pool: new Map(), said: new WeakSet(), m: new Array<number>(16).fill(0) }),
  update(st, dt, signals) {
    const e = empireOf(st.stage), api = e && contentOf(e, afloat);
    if (!api) return;
    const t = signals.time.seconds, n = new Map<Look, number>();
    const draw = (look: Look, m: Mat4Like): void => {
      let own = st.pool.get(look);
      if (!own) st.pool.set(look, (own = []));
      const k = n.get(look) ?? 0;
      n.set(look, k + 1);
      if (!own[k]) {
        own[k] = st.stage.spawnMesh(MESH[look](), HIDDEN);
        if (look === 'coin') own[k].setParams(GOLD_LIT, GOLD_KEPT);
      }
      own[k].setMatrix(m);
    };
    for (const { piece: p } of api.near.slice(0, capFor(24, 18, 14))) {
      const own = rand(Math.floor(p.x), Math.floor(p.z), 'afloat'), turn = own * 6.28, c = Math.cos(turn), s = Math.sin(turn);
      MADE[p.what].forEach(([look, ox, oz, yaw, up, size], i) => {
        const wave = Math.sin(t * 1.5 + own * 9 + i * 1.7), x = p.x + ox * c + oz * s, z = p.z + oz * c - ox * s;
        if (look === 'coin') draw(look, fly(x, SEA_Y + up + 0.08 * wave, z, t * 1.4 + own * 6, Math.PI / 2, 0, size, st.m));
        else draw(look, fly(x, SEA_Y + up + 0.04 * wave, z, turn + yaw + 0.1 * Math.sin(t * 0.4 + own * 7), 0.07 * wave, 0.09 * Math.sin(t * 1.1 + i + own * 5), size, st.m));
      });
      // The glint: a quick star over it every few seconds, each in its own time.
      const g = (t / 3.4 + own * 3) % 1;
      if (g < 0.2) draw('glint', facingCamera(p.x, SEA_Y + 1.15, p.z, 0.95 * Math.sin((g / 0.2) * Math.PI) + 0.001, st.m));
    }
    for (const [look, own] of st.pool) for (let k = n.get(look) ?? 0; k < own.length; k++) own[k]!.setMatrix(HIDDEN);
    for (const got of api.taken) {
      if (st.said.has(got)) continue;
      st.said.add(got);
      const { what, x, z } = got.piece;
      if (what !== 'coin') {
        splash(st.fx, st.stage, x, z, 0.7);
        soundAt(st.stage, 'splash', { x, z });
      }
    }
    st.fx.step(dt);
  },
  dispose(st) {
    st.fx.release();
    for (const own of st.pool.values()) for (const h of own) h.release();
  },
});
