// The wall of water in the first storm's film (Slice 08): one great sea that stands up behind her, comes on, lifts her on its
// crest and sinks away under her; and lesser ones far behind it. Real in the world while it lasts: her ship rides it as it
// rides a wonder's great wave (../../fighting/wonder-fights/swell.ts). Owner: Slice.

import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { easeInOut, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { PALETTE } from '@/style/palette';
import { liftedBy } from '../../fighting/wonder-fights/swell';
import { dropMesh, hash, Many, share } from '../wonders/stagecraft';

const HIDDEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Its back and its face, in its own heights from the crest. */
const BACK = 3.1, FACE = 1.65;
/** How high its water stands `d` heights before its crest (its back: less than 0), of its height. */
export function wallAt(d: number): number {
  if (d <= -BACK || d >= FACE) return 0;
  if (d <= 0) return (0.5 + 0.5 * Math.cos((d / BACK) * Math.PI)) ** 1.15;
  // (Hollow: steepest under the crest, running out along the water.)
  return (1 - d / FACE) ** 2.1;
}
const SEA = { back: '#6a9fc6', lip: '#8dbbd9', deep: '#2f6390', face: '#447cab', low: '#5a92bd', foam: PALETTE.foam } as const;

/** Half as long as it is, 1 along X; heights along Y and Z; it runs toward +Z. */
export function wallMesh(look: number): MeshData {
  return cached(`storm-wall-3-${look}`, () => {
    const b = new MeshBuilder({ ink: 'storm-wall' }), n = 220;
    b.setPattern(PATTERN.none).setInk('wall');
    /** Even where her ship is on it, uneven from there on, gone at its ends; and how its crest wanders. */
    const wild = (x: number): number => easeInOut(Math.min(1, Math.max(0, (Math.abs(x) - 0.1) / 0.3)));
    const tall = (x: number): number => easeInOut(Math.min(1, (1 - Math.abs(x)) / 0.55)) * (0.96 + wild(x) * (0.07 * Math.sin(x * 9 + look * 2) + 0.04 * Math.sin(x * 23 + look) - 0.04));
    const bend = (x: number): number => wild(x) * (0.2 * Math.sin(x * 5.3 + look * 1.7) + 0.07 * Math.sin(x * 14 + look)) - 0.5 * x * x;
    /** White water along the crest, hanging down the face in pointed tongues; and threads of it lower down, coming and going. */
    const hang = (x: number): number => 0.09 + 0.05 * Math.sin(x * 17 + look) + (0.1 + 0.34 * (0.5 + 0.5 * Math.sin(x * 7.7 + look * 3))) * Math.abs(Math.sin(x * 29 + 1.3 * Math.sin(x * 6 + look))) ** 3;
    const thread = (x: number, a: number): number => 0.003 + 0.042 * Math.max(0, Math.sin(x * 19 + a * 9 + look)) ** 2;
    /** The rows down it at `x`, and what lies between each and the next. */
    const back = [-BACK, -2.5, -2, -1.55, -1.15, -0.8, -0.5, -0.28], faces = [SEA.lip, SEA.deep, SEA.deep, SEA.foam, SEA.deep, SEA.face, SEA.face, SEA.foam, SEA.face, SEA.low, SEA.low];
    const colours = [...back.map((_, i) => (i === back.length - 2 ? SEA.lip : i === back.length - 1 ? SEA.foam : SEA.back)), SEA.foam, SEA.foam, ...faces];
    const rows = (x: number): number[] => {
      const h = Math.min(0.5, hang(x)), one = 0.66 + 0.05 * Math.sin(x * 13 + look), two = 1.02 + 0.06 * Math.sin(x * 10 + 2 + look);
      return [...back, -0.1, h * 0.45, h, h + 0.05, (h + 0.05 + one) / 2, one, one + thread(x, 1), 0.78, 0.9, two, two + thread(x, 2), 1.22, 1.42, FACE];
    };
    const p = (x: number, d: number): Vec3 => {
      const h = tall(x);
      return [x, wallAt(d) * h, d * (0.35 + 0.65 * h) + bend(x) * h];
    };
    const nor = (d: number): Vec3 => {
      const s = (wallAt(d + 0.05) - wallAt(d - 0.05)) / 0.1, l = Math.hypot(1, s);
      return [0, 1 / l, -s / l];
    };
    for (let j = 0; j < n; j++) {
      const x0 = (j / n) * 2 - 1, x1 = ((j + 1) / n) * 2 - 1, r0 = rows(x0), r1 = rows(x1);
      for (let i = 0; i + 1 < r0.length; i++) {
        const a = r0[i]!, c = r0[i + 1]!, d = r1[i + 1]!, e = r1[i]!;
        b.setColor(colours[i]!);
        b.quad(p(x0, a), p(x0, c), p(x1, d), p(x1, e), { normals: [nor(a), nor(c), nor(d), nor(e)] });
      }
    }
    return b.build();
  });
}

/** What a wall `H` tall, standing `high` now, does to a ship `d` heights before its crest: it lifts her, and pitches and rolls her as she lies across its way. */
export function rideWall(d: number, H: number, high: number, wx: number, wz: number, yaw: number, out: { heave: number; pitch: number; roll: number }): void {
  // (Her hull lies over some of it, not on a point.)
  const y = (e: number): number => wallAt(d + e) * high, slope = (y(0.16) - y(-0.16)) / (0.32 * H), lean = Math.max(-0.42, Math.min(0.42, Math.atan(slope) * 0.6));
  // (As low as the water on its lower side: she is in it, never over it.)
  out.heave += (y(0) + 2 * y(0.12)) / 3 - 0.12 * Math.min(1, y(0));
  const along = Math.sin(yaw) * wx + Math.cos(yaw) * wz, across = Math.cos(yaw) * wx - Math.sin(yaw) * wz;
  out.pitch -= lean * along;
  out.roll += lean * across;
}

export const WALL = {
  /** Seconds into the film: it begins to stand, its crest is under her, it is gone. */
  stands: 4.0,
  under: 7.1,
  gone: 9.3,
  /** Heights behind her it stands up; what it goes on past her. */
  from: 3.4,
  past: 0.55,
} as const;
/** Lesser seas behind it: heights farther back, along it, how high, how long, when. */
const LESSER = [[3.4, -5, 0.42, 0.9, 0.3], [5.6, 6, 0.55, 1.1, 0], [8.6, -9, 0.6, 1.3, -0.4]] as const;
const DROPS = 90;

export class WallOfWater {
  private readonly walls: InstanceHandle[];
  private readonly drops: Many;
  private readonly m = new Array<number>(16).fill(0);
  private high = 0;
  private crest = 0;
  /** 1, or on its way to 0 once the film is left. */
  private left = 1;
  private leaving = 0;

  /** `way`: the unit way it runs; `tall`: its height; `half`: half its length (columns). */
  constructor(private readonly stage: LifeStage, private readonly her: { readonly x: number; readonly z: number }, private readonly way: { readonly x: number; readonly z: number }, private readonly tall: number, private readonly half: number) {
    this.walls = [0, ...LESSER].map((_, i) => stage.spawnMesh(wallMesh(i % 3), HIDDEN));
    this.drops = new Many(stage, dropMesh(), DROPS);
    liftedBy(stage, (x, z, yaw, out) => {
      if (this.high <= 0.01) return;
      const { way: w, tall: H } = this;
      rideWall(((x - this.her.x) * w.x + (z - this.her.z) * w.z - this.crest) / H, H, this.high, w.x, w.z, yaw, out);
    });
  }

  step(t: number, dt: number): void {
    if (this.leaving) this.left = Math.max(0, this.left - dt / this.leaving);
    const { way: w, tall: H, her } = this, left = easeInOut(this.left);
    const u = share(t, WALL.stands, WALL.under), on = share(t, WALL.under, WALL.gone);
    this.high = H * easeOut(share(t, WALL.stands - 0.6, WALL.stands + 1.4)) * (1 - easeInOut(share(t, WALL.under + 0.35, WALL.gone))) * left;
    this.crest = H * (u < 1 ? -WALL.from * (1 - u) ** 1.15 : WALL.past * easeOut(on));
    const yaw = Math.atan2(w.x, w.z), put = (i: number, back: number, along: number, high: number, half: number): void => {
      if (high < 0.02) return void this.walls[i]!.setMatrix(HIDDEN);
      this.walls[i]!.setMatrix(place(her.x + w.x * back + w.z * along, SEA_Y - 0.03, her.z + w.z * back - w.x * along, yaw, half, high, H * (0.5 + 0.5 * Math.min(1, high / H)), this.m));
    };
    // (Drawn as deep as it is felt: along its way it is always as long as at its full height.)
    this.walls[0]!.setMatrix(this.high < 0.02 ? HIDDEN : place(her.x + w.x * this.crest, SEA_Y - 0.03, her.z + w.z * this.crest, yaw, this.half, this.high, H, this.m));
    LESSER.forEach(([back, along, high, half, late], i) => {
      const s = t + late - WALL.stands, k = easeInOut(share(s, -1, 1.6)) * (1 - easeInOut(share(t, WALL.under + 0.6, WALL.gone)));
      put(i + 1, -H * back + Math.max(0, s) * H * 0.3, along, H * high * k * left, this.half * half * 0.7);
    });
    // Spray torn off its crest and blown on before it.
    for (let i = 0; i < DROPS; i++) {
      const long = 0.7 + 0.5 * hash(i, 2), s = t + hash(i, 4) * long, n = Math.floor(s / long), v = (s - n * long) / long, x = (hash(i, n) * 2 - 1) * this.half * 0.5;
      if (this.high < H * 0.45) {
        this.drops.hide(i);
        continue;
      }
      const out = this.crest + H * 0.12 + v * (2.2 + 2.4 * hash(n, i)), up = this.high * 0.93 + (1.7 * v - 3.2 * v * v) * (0.6 + hash(i, 7)), r = (0.025 + 0.05 * hash(i, 9) ** 2) * Math.sin(Math.PI * Math.min(1, v * 1.2 + 0.1));
      this.drops.put(i, her.x + w.x * out + w.z * x, Math.max(SEA_Y, SEA_Y + up), her.z + w.z * out - w.x * x, yaw, r, r, r * 2.4);
    }
  }
  /** It sinks away within so many seconds. */
  leave(seconds: number): void {
    this.leaving = seconds;
  }
  get gone(): boolean {
    return this.left <= 0 || this.high <= 0.01;
  }
  release(): void {
    liftedBy(this.stage, null);
    for (const h of this.walls) h.release();
    this.drops.release();
  }
}
