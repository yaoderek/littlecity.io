// (Fighting 51) The sea about so great a thing as it comes and goes: heaped up over it before it breaks the surface, closing over it
// as it goes down, and swells running out from there that lift every ship they pass under (../wonder-fights/swell.ts).
import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { clamp01 } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { mixColor } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';
import type { Crest } from '../wonder-fights/fights';
import { ringsBy } from '../wonder-fights/swell';
import { Waves } from '../wonder-fights/water';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const SEA = { low: '#6fb0dd', high: '#8cc3ea' } as const;
/** A hill of water, 1 wide (its radius) and 1 high: smooth, white strands running down it from a torn white crown. */
export function heapMesh(): MeshData {
  return cached('angler-heap', () => {
    const b = new MeshBuilder({ ink: 'angler-heap' }), n = 64, m = 18;
    b.setPattern(airborne(PATTERN.none)).setInk('heap');
    const y = (u: number): number => (0.5 + 0.5 * Math.cos(Math.PI * u)) ** 1.25;
    const p = (i: number, j: number): Vec3 => {
      const a = (i / n) * Math.PI * 2, u = j / m, r = u * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7));
      return [Math.sin(a) * r, y(u), Math.cos(a) * r];
    };
    const nor = (i: number, j: number): Vec3 => {
      const a = (i / n) * Math.PI * 2, u = j / m, d = (y(Math.min(1, u + 0.02)) - y(Math.max(0, u - 0.02))) / 0.04, l = Math.hypot(d, 1);
      return [(-d * Math.sin(a)) / l, 1 / l, (-d * Math.cos(a)) / l];
    };
    // (Strands: each has its own length down the slope.)
    const strand = (i: number): number => [0.62, 0, 0.34, 0.9, 0, 0.5, 0.2, 0.74, 0][(i * 5) % 9]!;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const u = (j + 0.5) / m, white = u < 0.16 + 0.06 * Math.sin(i * 1.9) || (u > 0.2 && u < strand(i));
      b.setColor(white ? PALETTE.foam : mixColor(SEA.high, SEA.low, u));
      b.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), { normals: [nor(i, j), nor(i, j + 1), nor(i + 1, j + 1), nor(i + 1, j)] });
    }
    return b.build();
  });
}

interface Swell extends Crest {
  t: number;
  from: number;
  tall: number;
}
/** A swell's pace (columns a second), and how long it lives (seconds). */
const RUNS = 8.5, LIVES = 7;

export class Heap {
  private readonly hill: InstanceHandle;
  private readonly waves: Waves;
  private swells: Swell[] = [];
  private high = 0;
  private readonly m = new Array<number>(16).fill(0);
  constructor(private readonly stage: LifeStage, open: (x: number, z: number) => boolean) {
    this.hill = stage.spawnMesh(heapMesh(), HIDDEN);
    this.waves = new Waves(stage, open);
    ringsBy(stage, () => this.swells);
  }
  /** A swell runs out from (x, z), `tall` at its first. */
  swell(x: number, z: number, tall: number, from = 9): void {
    if (this.swells.length > 3) this.swells.shift();
    this.swells.push({ x, z, r: from, from, tall, high: 0, t: 0 });
  }
  /** `top`: how high the top of it is over the sea; `v`: how fast it rises (under 0: goes down). */
  draw(at: { x: number; z: number; top: number; v: number; wide: number } | null, dt: number): void {
    // It heaps as it nears the surface, and falls away off it once it is through.
    let want = 0;
    if (at) {
      const under = -at.top;
      want = at.v > 0.4 ? 4.4 * clamp01(1 - under / 13) * clamp01(1 + at.top / -5) * clamp01(at.v / 2.5) : at.v < -0.4 ? 1.8 * clamp01(1 - Math.abs(under - 1) / 5) : 0;
    }
    this.high += (want - this.high) * (1 - Math.exp(-(want > this.high ? 2.2 : 3) * dt));
    if (at && this.high > 0.06) this.hill.setMatrix(place(at.x, SEA_Y - 0.02, at.z, 0, at.wide * (1 + 0.1 * this.high), this.high, at.wide * (1 + 0.1 * this.high), this.m));
    else this.hill.setMatrix(HIDDEN);
    for (const w of this.swells) {
      w.t += dt;
      w.r = w.from + RUNS * w.t;
      const u = w.t / LIVES;
      w.high = w.tall * clamp01(w.t / 0.7) * (1 - u) ** 1.4;
    }
    this.swells = this.swells.filter((w) => w.t < LIVES);
    // (The two greatest are drawn.)
    this.waves.draw([...this.swells].sort((a, b) => b.high - a.high).filter((w) => w.high > 0.08));
  }
  get still(): boolean {
    return !this.swells.length && this.high < 0.06;
  }
  release(): void {
    this.hill.release();
    this.waves.release();
    ringsBy(this.stage, null);
  }
}
