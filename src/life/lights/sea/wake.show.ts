// (Look 09) A ring left on the water, the Empire's: round what falls in or comes up. Free build's
// (src/life/boats/afloat.ts, for boats a column long) is a drawing of five straight steps a stroke, and laid eight columns wide
// round a galleon it was a tangle of thick cornered hooks. This one is drawn finer, and a wide one has thinner strokes.
// It fades as the other does: the band is a low ridge, and the sea closes over it as it ages (ringPose).
// A ship under way leaves no rings but the V her own boat has (./boat.system.ts): strokes off the bow, a trail astern. (Rings
// were laid astern of every other ship, and lay about on the open water after it had gone by: Derek's "random, circular white things".)

import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { defineSystem, type LifeStage } from '@/life/api';
import { ringPose, wakeRing as smallRing } from '@/life/boats/afloat';
import { place } from '@/life/motion/pose';
import { rough } from '@/life/lights/view';
import { Fx } from '@/life/lights/sea/acts/gun.show';
import { strokeMesh } from '@/life/lights/sea/meshes';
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
const wakes = new WeakMap<LifeStage, Fx>();
let laid = 0;

/** A round ring left on the water: `radius` as it starts, `grow` times that at its end, `life` seconds. */
export function wakeRing(stage: LifeStage, x: number, z: number, radius: number, grow: number, life: number): void {
  const fx = rings.get(stage);
  if (!fx) return smallRing(stage, x, z, radius, grow, life);
  const k = BANDS.findIndex(([most]) => radius * grow <= most), turn = laid++ % 3, yaw = x * 7.3 + z * 3.1;
  fx.play(`ring-${k}-${turn}`, () => ringMesh(k, turn), life, (t, m) => ringPose(t, x, z, yaw, radius, radius, grow, m));
}

/**
 * The wake of a ship `long` columns over all under way at (x, z), her bow along `yaw`, at `way` (0 to 1) of her pace: laid
 * by its caller every column or so it makes. As the first boat's: a stroke off either side of the bow, drifting out, and one astern.
 */
export function shipWake(stage: LifeStage, x: number, z: number, yaw: number, long: number, way: number): void {
  const fx = wakes.get(stage);
  if (!fx || rough()) return;
  const k = Math.max(0.35, Math.min(1.7, long / 4.4)), sin = Math.sin(yaw), cos = Math.cos(yaw), w = Math.min(1, way);
  const lay = (x0: number, z0: number, turn: number, len: number, vx: number, vz: number): void =>
    fx.play('wake', strokeMesh, 2, (t, m) => {
      // In over the first fifth, then sinking under the water as it goes (it never pops).
      const y = SEA_Y + 0.012 - (1 - Math.min(1, t * 5)) * 0.03 - t * t * 0.045;
      place(x0 + vx * t * 2, y, z0 + vz * t * 2, turn, 0.07 * Math.sqrt(k) * (1 - t * 0.5), 1, len * (0.8 + t * 0.6), m);
    });
  const out = 0.25 + w * 0.25, bow = long * 0.36, beam = 0.35 * k;
  for (const side of [1, -1]) lay(x + sin * bow + cos * side * beam, z + cos * bow - sin * side * beam, yaw + Math.PI + side * 0.6, (0.5 + w * 0.5) * k, cos * side * out, -sin * side * out);
  lay(x - sin * long * 0.46, z - cos * long * 0.46, yaw + Math.PI, (0.6 + w * 0.6) * k, 0, 0);
}

export default defineSystem<{ rings: Fx; wakes: Fx }>({
  id: 'lights.sea.wakes',
  order: 48,
  create: (ctx) => {
    const st = { rings: new Fx(ctx.stage), wakes: new Fx(ctx.stage) };
    rings.set(ctx.stage, st.rings);
    wakes.set(ctx.stage, st.wakes);
    return st;
  },
  update: (st, dt) => {
    st.rings.step(dt);
    st.wakes.step(dt);
  },
  dispose: (st) => {
    st.rings.release();
    st.wakes.release();
  },
});
