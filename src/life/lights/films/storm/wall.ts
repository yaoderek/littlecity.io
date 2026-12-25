// The wall of water in the first storm's film (Slice 08): one great sea that stands up behind her, comes on, lifts her on its
// crest and sinks away under her; and lesser ones far behind it. Real in the world while it lasts: her ship rides it as it
// rides a wonder's great wave (../../fighting/wonder-fights/swell.ts). Owner: Slice.

import { SEA_Y } from '@/core/grid';
import type { Vec3 } from '@/core/mat4';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { easeInOut, easeOut } from '@/life/motion/ease';
import { place } from '@/life/motion/pose';
import { mixColor } from '@/parts/ground/kit';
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
const SEA = { back: '#7fb2d6', face: '#5b95c2', deep: '#457fae', foam: PALETTE.foam } as const;

/** Half as long as it is, 1 along X; heights along Y and Z; it runs toward +Z. */
function wallMesh(look: number): MeshData {
  return cached(`storm-wall-${look}`, () => {
    const b = new MeshBuilder({ ink: 'storm-wall' }), n = 44;
    b.setPattern(PATTERN.none).setInk('wall');
    const at = [-BACK, -2.4, -1.75, -1.2, -0.75, -0.4, -0.16, 0, 0.1, 0.24, 0.42, 0.65, 0.95, 1.3, FACE];
    /** Its height along it, uneven, gone at its ends; and how its crest wanders. */
    const tall = (x: number): number => easeInOut(Math.min(1, (1 - Math.abs(x)) / 0.55)) * (0.9 + 0.07 * Math.sin(x * 9 + look * 2) + 0.04 * Math.sin(x * 23 + look));
    const bend = (x: number): number => 0.22 * Math.sin(x * 5.3 + look * 1.7) + 0.08 * Math.sin(x * 14 + look) - 0.5 * x * x;
    const p = (i: number, j: number): Vec3 => {
      const x = (j / n) * 2 - 1, h = tall(x), d = at[i]!;
      return [x, wallAt(d) * h, d * (0.35 + 0.65 * h) + bend(x) * h];
    };
    const nor = (i: number): Vec3 => {
      const d = at[i]!, s = (wallAt(d + 0.05) - wallAt(d - 0.05)) / 0.1, l = Math.hypot(1, s);
      return [0, 1 / l, -s / l];
    };
    /** White water: all along the crest, hanging down the face in tongues. */
    const hang = (j: number): number => 0.1 + 0.32 * hash(j, look + 3) * hash(j >> 1, look + 9) + (j % 5 === 0 ? 0.24 : 0);
    for (let i = 0; i + 1 < at.length; i++) for (let j = 0; j < n; j++) {
      const mid = (at[i]! + at[i + 1]!) / 2, streak = hash(j, 21 + look) > 0.72 && mid > 0 && mid < 1.1, lace = mid < 0 && mid > -0.9 && hash(j * 3 + i, look) > 0.62;
      b.setColor(mid > -0.17 && mid < hang(j) ? SEA.foam : streak ? mixColor(SEA.face, SEA.foam, 0.45) : lace ? mixColor(SEA.back, SEA.foam, 0.6) : mid < 0 ? SEA.back : mid < 0.5 ? SEA.deep : SEA.face);
      b.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), { normals: [nor(i), nor(i + 1), nor(i + 1), nor(i)] });
    }
    return b.build();
  });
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
const DROPS = 54;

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
      const { way: w, tall: H } = this, d = ((x - this.her.x) * w.x + (z - this.her.z) * w.z - this.crest) / H;
      // (Her hull lies over some of it, not on a point.)
      const y = (e: number): number => wallAt(d + e) * this.high, slope = (y(0.16) - y(-0.16)) / (0.32 * H), lean = Math.max(-0.42, Math.min(0.42, Math.atan(slope) * 0.6));
      out.heave += (y(-0.14) + y(0) + y(0.14)) / 3;
      const along = Math.sin(yaw) * w.x + Math.cos(yaw) * w.z, across = Math.cos(yaw) * w.x - Math.sin(yaw) * w.z;
      out.pitch -= lean * along;
      out.roll += lean * across;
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
      const out = this.crest + H * 0.12 + v * (2.2 + 2.4 * hash(n, i)), up = this.high * 0.93 + (1.7 * v - 3.2 * v * v) * (0.6 + hash(i, 7)), r = (0.07 + 0.11 * hash(i, 9)) * Math.sin(Math.PI * Math.min(1, v * 1.2 + 0.1));
      this.drops.put(i, her.x + w.x * out + w.z * x, Math.max(SEA_Y, SEA_Y + up), her.z + w.z * out - w.x * x, yaw, r, r, r * 1.5);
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
