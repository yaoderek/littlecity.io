// The Living Heart's ship mending (Fighting 31, 33): each hole that grows shut lets a little green light and a handful of leaves and petals go up out of
// her side; and now and then a petal falls from her crown.
import { SEA_Y } from '@/core/grid';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { fly, place } from '@/life/motion/pose';
import { gleamMesh } from '@/life/lights/sea/met/kit/beasts.meshes';
import { lying } from '@/life/lights/sea/life/sealife.meshes';
import { cached } from '@/parts/lights/art';
import { hullBy, out, type Kit, type P3 } from '../draw';

/** A leaf (0) or a petal (1), 1 long, folded a little along its middle. */
export const leafMesh = (look: 0 | 1): MeshData =>
  cached(`gift-leaf-${look}`, () => {
    const b = new MeshBuilder({ ink: `gift-leaf-${look}` });
    b.setPattern(airborne(PATTERN.none)).setInk('leaf').setColor(look ? '#f3a9c0' : '#8bbb5c');
    const w = look ? 0.36 : 0.26, up = 0.1;
    for (const s of [1, -1]) {
      const q = [[0, 0, -0.5], [s * w, up, -0.05], [0, 0, 0.5]] as const;
      b.tri(q[0], q[1], q[2]);
      b.tri(q[2], q[1], q[0]);
    }
    return b.build();
  });

/** Green light lying on the water: 1 in radius, brighter in the middle (MIST). */
export const greenMesh = (): MeshData =>
  cached('gift-green-pool', () => {
    const b = new MeshBuilder({ ink: 'sea36-halo' });
    b.setPattern(MIST).setInk('halo').setColor('#c3e3a6');
    for (const [r, y] of [[1, 0], [0.72, 0.004], [0.45, 0.008]] as const) lying(b, Array.from({ length: 26 }, (_, i) => [Math.sin((i / 26) * Math.PI * 2) * r, Math.cos((i / 26) * Math.PI * 2) * r] as [number, number]), y);
    return b.build();
  });

/** A handful of leaves and petals let go at a point, up and out, then down on the air. */
export function leaves(k: Kit, x: number, y: number, z: number, n: number, wide: number, high: number, life = 2.4): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + x, r = wide * (0.5 + 0.5 * ((i * 7) % 5) / 4), look = (i % 3 === 0 ? 1 : 0) as 0 | 1, up = high * (0.6 + 0.4 * ((i * 3) % 4) / 3);
    k.fx.play(`gift-leaf${look}`, () => leafMesh(look), life, (u, m) => {
      const o = r * (1 - (1 - u) ** 2), s = 0.52 * Math.min(1, u * 9, (1 - u) * 5);
      fly(x + Math.sin(a) * o + 0.15 * Math.sin(u * 9 + i), Math.max(SEA_Y + 0.05, y + up * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) - (y - SEA_Y + up * 0.6) * u ** 3), z + Math.cos(a) * o, a + u * 5, u * 6 + i, u * 4, Math.max(0.01, s), m);
    }, (i % 4) * 0.05);
  }
}

export class Leaves {
  private readonly seen = new WeakSet<object>();
  private readonly at: P3 = [0, 0, 0];
  private fall = 0;

  draw(k: Kit, ship: number | null): void {
    for (const q of k.api.mends) {
      if (this.seen.has(q)) continue;
      this.seen.add(q);
      const h = hullBy(k, q.ship);
      if (!h) continue;
      const side = Math.round(q.at * 10) % 2 ? 1 : -1;
      out(h.m, side * h.rig.halfBeam * 0.8, 0.55, (((q.at * 7) % 10) / 10 - 0.5) * (h.rig.bow - h.rig.stern) * 0.6, this.at);
      const [x, y, z] = this.at;
      leaves(k, x, y, z, 8, 0.9, 1.5);
      k.fx.play('gift-green', gleamMesh, 1.1, (u, m) => {
        const s = 0.85 * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.05)) + 0.01;
        place(x, y + 0.6 * u, z, 0, s, s, s, m);
      });
    }
    this.fall += k.dt;
    if (this.fall < 1.7) return;
    this.fall = 0;
    const h = ship === null ? null : hullBy(k, ship);
    if (h) {
      const m = h.rig.masts[0]!;
      out(h.m, 0.7 * Math.sin(k.t * 3), m.head - 0.3, m.z + 0.7 * Math.cos(k.t * 3), this.at);
      leaves(k, this.at[0], this.at[1], this.at[2], 1, 0.9, 0.1, 3.6);
    }
  }
}
