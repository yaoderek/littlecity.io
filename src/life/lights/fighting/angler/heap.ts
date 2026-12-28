// (Fighting 51) The sea about so great a thing as it comes and goes: heaped up over it before it breaks the surface, closing over it
// as it goes down, and swells running out from there that lift every ship they pass under (../wonder-fights/swell.ts).
import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { clamp01 } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { seaInk } from '@/parts/actors/kit';
import { PALETTE } from '@/style/palette';
import type { Crest } from '../wonder-fights/fights';
import { wakeRing } from '../../sea/wake.show';
import { ringsBy } from '../wonder-fights/swell';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** (As the sea about it looks once it is lit: its rim runs into it, its sides a little deeper, its top catching the light.) */
const SEA = { high: '#a9d2f0', face: '#6ba4da', low: '#7cb2e4', foam: PALETTE.foam } as const;
/** A hill of water, 1 wide (its radius) and 1 high: a cap of white water boiling at its top, broken threads of it lower. */
export function heapMesh(): MeshData {
  return cached('angler-heap', () => {
    const b = new MeshBuilder({ ink: 'angler-heap' }), n = 168, TAU = Math.PI * 2;
    b.setPattern(airborne(PATTERN.none)).setInkId(seaInk());
    const y = (u: number): number => (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, u))) ** 1.15;
    const hang = (a: number): number => 0.12 + 0.03 * Math.sin(a * 3 + 1) + 0.022 * Math.sin(a * 7) + 0.014 * Math.sin(a * 13 + 2);
    const thread = (a: number, k: number): number => 0.002 + 0.03 * Math.max(0, Math.sin(a * 6 + k * 9 + Math.sin(a * 3))) ** 2;
    const rows = (a: number): number[] => {
      const h = hang(a), one = 0.53 + 0.03 * Math.sin(a * 4), two = 0.74 + 0.03 * Math.sin(a * 5 + 2);
      return [0, h * 0.5, h, h + 0.02, (h + one) / 2, one, one + thread(a, 1), two, two + thread(a, 2), 0.87, 1];
    };
    const colours = [SEA.foam, SEA.foam, SEA.high, SEA.face, SEA.face, SEA.foam, SEA.face, SEA.foam, SEA.low, SEA.low];
    const p = (a: number, u: number): Vec3 => {
      const r = u * (1 + 0.04 * Math.sin(a * 3 + 1));
      return [Math.sin(a) * r, y(u), Math.cos(a) * r];
    };
    const nor = (a: number, u: number): Vec3 => {
      const d = (y(u + 0.02) - y(Math.max(0, u - 0.02))) * 25 * 0.4, l = Math.hypot(d, 1);
      return [(-d * Math.sin(a)) / l, 1 / l, (-d * Math.cos(a)) / l];
    };
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, r0 = rows(a0), r1 = rows(i + 1 === n ? 0 : a1);
      for (let j = 0; j + 1 < r0.length; j++) {
        b.setColor(colours[j]!);
        b.quad(p(a0, r0[j]!), p(a0, r0[j + 1]!), p(a1, r1[j + 1]!), p(a1, r1[j]!), { normals: [nor(a0, r0[j]!), nor(a0, r0[j + 1]!), nor(a1, r1[j + 1]!), nor(a1, r1[j]!)] });
      }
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
  private swells: Swell[] = [];
  private high = 0;
  private readonly m = new Array<number>(16).fill(0);
  constructor(private readonly stage: LifeStage) {
    this.hill = stage.spawnMesh(heapMesh(), HIDDEN);
    ringsBy(stage, () => this.swells);
  }
  /** A swell runs out from (x, z), `tall` at its first. */
  swell(x: number, z: number, tall: number, from = 9): void {
    if (this.swells.length > 3) this.swells.shift();
    this.swells.push({ x, z, r: from, from, tall, high: 0, t: 0 });
    // (Its line on the water: two broken rings, going out with it.)
    for (const q of [0, 2.4]) wakeRing(this.stage, x, z, from - q, 1 + (RUNS * LIVES * 0.5) / from, LIVES * 0.5);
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
  }
  release(): void {
    this.hill.release();
    ringsBy(this.stage, null);
  }
}
