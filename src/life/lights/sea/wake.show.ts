// (Look 09) A ring left on the water, the Empire's: behind a ship under way, round what falls in or comes up. Free build's
// (src/life/boats/afloat.ts, for boats a column long) is a drawing of five straight steps a stroke, and laid eight columns wide
// round a galleon it was a tangle of thick cornered hooks. This one is drawn finer, and a wide one has thinner strokes.
// It fades as the other does: the band is a low ridge, and the sea closes over it as it ages (ringPose).

import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type LifeStage } from '@/life/api';
import { ringPose, wakeRing as smallRing } from '@/life/boats/afloat';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { seaInk } from '@/parts/actors/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';

/** Half the band's width as a share of the ring's radius, by how wide it grows (columns): a stroke is never much over a fifth of a column. */
const BANDS = [[1.4, 0.085], [2.6, 0.05], [Infinity, 0.03]] as const;

function ringMesh(k: number, turn: number): MeshData {
  return cached(`sea-ring-${k}-${turn}`, () => {
    const b = new MeshBuilder({ ink: 'sea-ring' }), band = BANDS[k]![1], up: Vec3 = [0, 1, 0], normals = [up, up, up, up];
    b.setColor(PALETTE.foam).setInkId(seaInk());
    const at = (a: number, r: number, y: number): Vec3 => [Math.cos(a) * r, y, -Math.sin(a) * r];
    // Four strokes, no two of a length, each tapering to its ends like a brush lifted off the paper.
    let a0 = turn * 1.3;
    for (const [long, gap] of [[1.5, 0.3], [0.85, 0.42], [1.2, 0.36], [0.95, 0.7]] as const) {
      const n = Math.ceil(long * 12), wide = (i: number): number => band * Math.sin((Math.PI * i) / n);
      for (let i = 0; i < n; i++) {
        const p = a0 + (long * i) / n, q = a0 + (long * (i + 1)) / n, wp = wide(i), wq = wide(i + 1);
        b.quad(at(p, 1 - wp, 0), at(p, 1, 1), at(q, 1, 1), at(q, 1 - wq, 0), { normals });
        b.quad(at(p, 1, 1), at(p, 1 + wp, 0), at(q, 1 + wq, 0), at(q, 1, 1), { normals });
      }
      a0 += long + gap;
    }
    return b.build();
  });
}

const rings = new WeakMap<LifeStage, Fx>();
let laid = 0;

/** A round ring left on the water: `radius` as it starts, `grow` times that at its end, `life` seconds. */
export function wakeRing(stage: LifeStage, x: number, z: number, radius: number, grow: number, life: number): void {
  const fx = rings.get(stage);
  if (!fx) return smallRing(stage, x, z, radius, grow, life);
  const k = BANDS.findIndex(([most]) => radius * grow <= most), turn = laid++ % 3, yaw = x * 7.3 + z * 3.1;
  fx.play(`ring-${k}-${turn}`, () => ringMesh(k, turn), life, (t, m) => ringPose(t, x, z, yaw, radius, radius, grow, m));
}

export default defineSystem<Fx>({
  id: 'lights.sea.wakes',
  order: 48,
  create: (ctx) => {
    const fx = new Fx(ctx.stage);
    rings.set(ctx.stage, fx);
    return fx;
  },
  update: (fx, dt) => fx.step(dt),
  dispose: (fx) => fx.release(),
});
