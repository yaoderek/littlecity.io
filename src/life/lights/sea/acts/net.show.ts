// The net as it is seen (Sea, order 04): thrown from her side, it opens in the air and falls over the shoal,
// lies on the water a moment, then is drawn back aboard as the rules pay its fish (./net.rules.ts). While it is
// out, three more gulls come down from high up to wheel low over it, and climb away once it is aboard.
// Caps: one net; gulls 3/2/0.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { contentOf } from '@/empire/lights/shared/content';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type InstanceHandle, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { seaOf } from '@/life/lights/sea/show';
import { capFor } from '@/life/lights/view';
import { arc, easeInOut, easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { onTwos } from '@/life/motion/twos';
import { mixColor, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { flyingGullMesh } from '@/parts/lights/finds';
import { PALETTE } from '@/style/palette';
import net from './net.rules';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const M = new Array<number>(16).fill(0);
/** Parts of the haul: in the air until `thrown`, lying until `lain`, then drawn back. */
const THROWN = 0.3, LAIN = 0.62;
/** Seconds the gulls take to come down, and to climb away after. */
const GULLS = 1.6;

/** A round cast net about two columns across, lying flat: a weighted rim, spokes and two rings of twine. */
function netMesh(): MeshData {
  return cached('sea-cast-net', () => {
    const b = new MeshBuilder({ ink: 'net' });
    const ring = (r: number, w: number): void => {
      const pts: [number, number, number][] = [];
      for (let i = 0; i <= 20; i++) pts.push([Math.cos((i / 20) * Math.PI * 2) * r, 0, Math.sin((i / 20) * Math.PI * 2) * r]);
      tube(b, pts, w, { seg: 5 });
    };
    b.with({ color: mixColor(PALETTE.wood, '#e9dcc0', 0.55), ink: 'twine' }, () => {
      ring(1, 0.035);
      ring(0.66, 0.018);
      ring(0.33, 0.018);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        tube(b, [[0, 0, 0], [Math.cos(a), 0, Math.sin(a)]], 0.016, { seg: 4 });
      }
    });
    return b.build();
  });
}

interface State {
  stage: LifeStage;
  net: InstanceHandle | null;
  gulls: { h: [InstanceHandle, InstanceHandle]; phase: number }[];
  /** Where the net last lay, and how near the gulls are (0 away, 1 down over it). */
  over: { x: number; z: number } | null;
  down: number;
}

export default defineSystem<State>({
  id: 'lights.sea.net',
  create: (ctx) => ({ stage: ctx.stage, net: null, gulls: [], over: null, down: 0 }),
  update(st, dt, signals) {
    const empire = empireOf(st.stage);
    const out = empire ? contentOf(empire, net)?.out ?? null : null;
    const boat = seaOf(st.stage)?.voyage.boat;
    if (out && boat) {
      const x = out.x + 0.5, z = out.z + 0.5;
      st.over = { x, z };
      const h = (st.net ??= st.stage.spawnMesh(netMesh(), HIDDEN));
      const k = out.k;
      if (k < THROWN) {
        // Thrown: out from her side in an arc, opening as it flies, turning a little.
        const u = k / THROWN, e = easeOut(u);
        h.setMatrix(place(boat.x + (x - boat.x) * e, SEA_Y + 0.5 + arc(u) * 1.6 - u * 0.44, boat.z + (z - boat.z) * e, u * 2.2, 0.2 + 1.5 * e, 1, 0.2 + 1.5 * e, M));
      } else if (k < LAIN) {
        // Lying over the shoal, settling into the water.
        const u = (k - THROWN) / (LAIN - THROWN);
        h.setMatrix(place(x, SEA_Y + 0.06 - u * 0.05, z, 2.2, 1.7, 1, 1.7, M));
      } else {
        // Drawn back aboard, closing as it comes.
        const u = easeInOut((k - LAIN) / (1 - LAIN));
        h.setMatrix(place(x + (boat.x - x) * u, SEA_Y + 0.02 + arc(u) * 0.5 + u * 0.4, z + (boat.z - z) * u, 2.2 - u, 1.7 - 1.4 * u, 1, 1.7 - 1.4 * u, M));
      }
    } else st.net?.setMatrix(HIDDEN);
    // The gulls: down while the net is out, away after.
    st.down = Math.max(0, Math.min(1, st.down + (out ? dt : -dt) / GULLS));
    if (st.down <= 0 || !st.over) {
      for (const g of st.gulls) for (const h of g.h) h.setMatrix(HIDDEN);
      return;
    }
    while (st.gulls.length < capFor(3, 2, 0)) st.gulls.push({ h: [st.stage.spawnMesh(flyingGullMesh(0), HIDDEN), st.stage.spawnMesh(flyingGullMesh(1), HIDDEN)], phase: st.gulls.length * 2.1 });
    const t = signals.time.seconds;
    const beat = Math.floor(onTwos(t) * 4) % 2;
    const d = easeInOut(st.down);
    st.gulls.forEach((g, i) => {
      const a = g.phase + t * (0.7 + i * 0.12);
      const r = 0.9 + i * 0.35 + (1 - d) * 5;
      const m = fly(st.over!.x + Math.cos(a) * r, SEA_Y + 1.1 + i * 0.3 + (1 - d) * 4 + 0.12 * Math.sin(a * 2), st.over!.z + Math.sin(a) * r, Math.atan2(-Math.sin(a), Math.cos(a)), 0, 0.3, 1.8, M);
      g.h[beat]!.setMatrix(m);
      g.h[1 - beat]!.setMatrix(HIDDEN);
    });
  },
  dispose(st) {
    st.net?.release();
    for (const g of st.gulls) for (const h of g.h) h.release();
  },
});
