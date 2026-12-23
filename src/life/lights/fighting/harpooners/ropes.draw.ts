// Ropes with a sag and a strain (Fighting 27): a pool of short lengths laid along a hanging curve, for the Harpooners'
// ropes and hers. Owner: Fighting.
//
//   const ropes = new Ropes(stage, 120);
//   ropes.begin(); ropes.lay(a, c, sag, { n: 16, hum }); ropes.end();     // each frame
//
// `sag`: how far its middle hangs (columns), never deeper than just under the water: a slack rope dips into the sea.
// `hum`: how hard it strains (0 to 1): drawn thinner, and shivering.

import { SEA_Y } from '@/core/grid';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { fly, mulInto, place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { stick } from '@/parts/actors/boats/hull';

export interface Point {
  x: number;
  y: number;
  z: number;
}

/** A length of the Harpooners' tarred cable, a unit long along +Z: two strands seen, so it reads against the sea. */
function cableMesh(): MeshData {
  return cached('harpooners:cable', () => {
    const b = new MeshBuilder({ ink: 'cable' });
    b.setColor('#d9b271').setPattern(airborne(PATTERN.none)).setInk('cable');
    stick(b, [0, 0, 0], [0, 0, 1], 0.034);
    return b.build();
  });
}

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

export class Ropes {
  private readonly list: InstanceHandle[] = [];
  private n = 0;
  private shown = 0;
  private readonly m = new Array<number>(16).fill(0);
  private readonly m2 = new Array<number>(16).fill(0);
  private readonly m3 = new Array<number>(16).fill(0);
  constructor(private readonly stage: LifeStage, private readonly cap: number) {}

  begin(): void {
    this.n = 0;
  }
  lay(a: Point, c: Point, sag: number, o: { n?: number; hum?: number; t?: number; wide?: number } = {}): void {
    const n = o.n ?? 14, hum = o.hum ?? 0, wide = (o.wide ?? 1) * (1 - 0.25 * hum), flat = Math.hypot(c.x - a.x, c.z - a.z) || 1e-6;
    const sx = -(c.z - a.z) / flat, sz = (c.x - a.x) / flat, shake = hum * 0.035 * Math.sin((o.t ?? 0) * 58);
    let px = a.x, py = a.y, pz = a.z;
    for (let i = 1; i <= n; i++) {
      const u = i / n, belly = 4 * u * (1 - u), wave = shake * Math.sin(u * Math.PI * 3);
      const qx = a.x + (c.x - a.x) * u + sx * wave, qz = a.z + (c.z - a.z) * u + sz * wave;
      const hang = a.y + (c.y - a.y) * u - sag * belly;
      const qy = i === n ? c.y : Math.max(Math.min(SEA_Y - 0.03, a.y + (c.y - a.y) * u), hang);
      const h = this.n < this.cap ? (this.list[this.n] ??= this.stage.spawnMesh(cableMesh(), HIDDEN)) : null;
      if (!h) return;
      this.n++;
      const dx = qx - px, dy = qy - py, dz = qz - pz, f = Math.hypot(dx, dz);
      mulInto(this.m3, fly(px, py, pz, Math.atan2(dx, dz), Math.atan2(dy, f || 1e-6), 0, 1, this.m), place(0, 0, 0, 0, wide, wide, Math.max(0.001, Math.hypot(f, dy)) * 1.02, this.m2));
      h.setMatrix(this.m3);
      [px, py, pz] = [qx, qy, qz];
    }
  }
  end(): void {
    for (let i = this.n; i < this.shown; i++) this.list[i]!.setMatrix(HIDDEN);
    this.shown = this.n;
  }
  release(): void {
    for (const h of this.list) h.release();
    this.list.length = this.n = this.shown = 0;
  }
}
