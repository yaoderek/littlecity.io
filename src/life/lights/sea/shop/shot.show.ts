// What her shot does, seen (Sea 29): a foe her fire shot set burning has flames licking up off its deck and a thread of
// dark smoke while it burns; one whose sails her chain shot tore sheds scraps of canvas that flutter down into the sea
// while it is slowed. Drawn from the gun's rules (`burning`, `torn`), nothing else. Owner: Sea.

import { SEA_Y } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { fireLobeMesh, smokeMesh } from '@/life/mischief/meshes';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';
import { Fx } from '../acts/gun.show';
import gun from '../acts/gun.rules';

/** A scrap of torn canvas, about 1 across. */
function ragMesh(): MeshData {
  return cached('shot-rag', () => {
    const b = new MeshBuilder({ ink: 'shot-rag' });
    b.with({ color: '#efe7d6', pattern: PATTERN.none }, () => {
      b.quad([-0.5, 0, -0.3], [0.4, 0.1, -0.4], [0.5, 0, 0.3], [-0.3, -0.1, 0.45]);
      b.quad([-0.3, -0.1, 0.45], [0.5, 0, 0.3], [0.4, 0.1, -0.4], [-0.5, 0, -0.3]);
    });
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  fx: Fx;
  next: Map<string, number>;
  t: number;
}

export default defineSystem<State>({
  id: 'lights.sea.shot',
  order: 47,
  create: (ctx) => ({ stage: ctx.stage, fx: new Fx(ctx.stage), next: new Map(), t: 0 }),
  update(st, dt) {
    st.t += dt;
    st.fx.step(dt);
    const e = empireOf(st.stage);
    const g = e ? contentOf(e, gun) : null;
    if (!g) return;
    const burning = g.burning(), torn = g.torn();
    if (!burning.length && !torn.length) return;
    for (const b of burning) {
      const k = `b:${b.id}`;
      if ((st.next.get(k) ?? 0) > st.t) continue;
      st.next.set(k, st.t + 0.22);
      const n = Math.floor(st.t * 10), ox = Math.sin(n * 2.3) * 0.5, oz = Math.cos(n * 1.7) * 0.5, tone = 1 + (n % 3);
      st.fx.play(`shot-fire${n % 3}${tone}`, () => fireLobeMesh(n % 3, tone), 0.7, (t, m) => {
        const s = 0.42 * (t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8);
        place(b.x + ox, SEA_Y + 0.7 + 1.1 * easeOut(t), b.z + oz, n, s, s * 1.3, s, m);
      });
      if (n % 2 === 0)
        st.fx.play('shot-smoke', () => smokeMesh(false, 1, 0), 1.6, (t, m) => {
          const s = 0.35 * (0.6 + t) * (1 - t);
          place(b.x + ox + t * 0.6, SEA_Y + 1.6 + 2.2 * t, b.z + oz, n, s, s, s, m);
        });
    }
    for (const r of torn) {
      const k = `t:${r.id}`;
      if ((st.next.get(k) ?? 0) > st.t) continue;
      st.next.set(k, st.t + 0.45);
      const n = Math.floor(st.t * 7), a = n * 2.4;
      st.fx.play('shot-rag', ragMesh, 1.6, (t, m) => {
        const s = 0.3 * (t > 0.85 ? (1 - t) / 0.15 : 1);
        place(r.x + Math.cos(a) * (0.4 + t), SEA_Y + 2.6 - 2.4 * t + Math.sin(t * 9) * 0.15, r.z + Math.sin(a) * (0.4 + t), a + t * 5, s, s, s, m);
      });
    }
  },
  dispose(st) {
    st.fx.release();
  },
});
