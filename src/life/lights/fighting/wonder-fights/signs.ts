// The signs of a wonder's blows, drawn on the water in the serpent's and the kraken's own manner (Fighting 25): a warm wash that
// fills as the time runs out, inside the foe's red strokes; foam chevrons for a way to go. Owner: Fighting.
//
//   const signs = new Signs(stage);
//   signs.begin(); signs.lane(x, z, r, from, to, half, e); signs.round(x, z, r, e); signs.end();   // each frame
//
// `e` is how much of the sign's time is gone (0 to 1). What is not drawn in a frame is hidden by `end`.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import { MIST } from '@/gen/airborne';
import { MeshBuilder, type MeshData } from '@/gen/mesh';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { easeOut } from '@/life/motion/ease';
import { lying } from '@/life/lights/sea/life/sealife.meshes';
import { place } from '@/life/motion/pose';
import { cached } from '@/parts/lights/art';
import { strokeMesh } from '../kraken/kraken.meshes';
import { chevronMesh, discMesh, HUE, washMesh } from '../serpent/serpent.meshes';
import { clamp01 } from './fights';

export const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
const TAU = Math.PI * 2;
const LIFT = { shade: 0.025, wash: 0.035, stroke: 0.06, chevron: 0.07 } as const;

/** A pool of one mesh: taken one after another each frame, the rest hidden. */
export class Pool {
  private readonly list: InstanceHandle[] = [];
  private n = 0;
  private shown = 0;
  constructor(private readonly stage: LifeStage, private readonly mesh: () => MeshData, private readonly cap: number) {}
  begin(): void {
    this.n = 0;
  }
  next(): InstanceHandle | null {
    if (this.n >= this.cap) return null;
    const i = this.n++;
    return (this.list[i] ??= this.stage.spawnMesh(this.mesh(), HIDDEN));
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

/** A lane's wash comes in pieces this wide (radians); a lane is a whole number of them long. */
export const LANE_PIECE = 0.06;
/** One piece of a curved lane's wash about the origin, its outer edge at 1 along +Z, `k` of that wide: its neighbours meet it edge to edge. */
const pieceMesh = (k: number): MeshData =>
  cached(`fight-lane-${k}`, () => {
    const b = new MeshBuilder({ ink: 'serpent-wash' });
    b.setColor(HUE.glow).setPattern(MIST).setInk('wash');
    const p = (a: number, r: number): readonly [number, number] => [Math.sin(a) * r, Math.cos(a) * r], h = LANE_PIECE / 2;
    lying(b, [p(-h, 1 - k), p(-h, 1), p(h, 1), p(h, 1 - k)]);
    return b.build();
  });

/** (Fighting 60) A round shadow on the water, 1 across its half, its edge paler: of what hangs over it. (It was the serpent's own coil.) */
const shadeMesh = (): MeshData =>
  cached('fight-shade', () => {
    const b = new MeshBuilder({ ink: 'fight-shade' }), n = 28;
    b.setColor(HUE.shade).setPattern(MIST).setInk('shade');
    for (const [r, y] of [[1, 0], [0.8, 0.004]] as const) lying(b, Array.from({ length: n }, (_, i): readonly [number, number] => [Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r]), y);
    return b.build();
  });
/** A great open hand's shadow, its palm's middle at the origin, its fingers out along −Z, about its size in columns. */
const handMesh = (): MeshData =>
  cached('fight-hand-shade', () => {
    const b = new MeshBuilder({ ink: 'fight-hand' });
    b.setColor(HUE.shade).setPattern(MIST).setInk('shade');
    /** A length from a to b, round at both ends, `w` wide at the one and `v` at the other. */
    const bar = (ax: number, az: number, bx: number, bz: number, w: number, v: number): void => {
      const to = Math.atan2(bx - ax, bz - az), at = (x: number, z: number, r: number, a: number): readonly [number, number] => [x + Math.sin(to + a) * r, z + Math.cos(to + a) * r], half = Math.PI / 2;
      lying(b, [...Array.from({ length: 9 }, (_, i) => at(bx, bz, v, half - (i / 8) * Math.PI)), ...Array.from({ length: 9 }, (_, i) => at(ax, az, w, -half - (i / 8) * Math.PI))].reverse());
    };
    bar(0, 1.6, 0, -0.5, 1.7, 2.1);
    for (const [x, a, l] of [[-1.5, 0.32, 3.2], [-0.55, 0.1, 3.8], [0.55, -0.1, 3.7], [1.5, -0.36, 3]] as const) bar(x, -1.3, x - Math.sin(a) * l, -1.3 - Math.cos(a) * l, 0.55, 0.42);
    bar(-1.5, 0.6, -3.6, -0.9, 0.7, 0.45);
    return b.build();
  });

/** How strong the wash is at `u` (0 to 1) of what it covers, `e` of the sign gone. */
const fill = (u: number, e: number): number => 0.4 * clamp01(e * 6) + 0.45 * clamp01((e - u) * 7 + 0.5);

export class Signs {
  private readonly strokes: Pool;
  private readonly washes: Pool;
  /** A lane's pieces, by how wide they are for its bend. */
  private readonly pieces = new Map<number, Pool>();
  private readonly discs: Pool;
  private readonly shades: Pool;
  private readonly hands: Pool;
  private readonly chevrons: Pool;
  private readonly m = new Array<number>(16).fill(0);

  constructor(private readonly stage: LifeStage) {
    this.strokes = new Pool(stage, strokeMesh, 340);
    this.washes = new Pool(stage, washMesh, 60);
    this.discs = new Pool(stage, discMesh, 18);
    this.shades = new Pool(stage, shadeMesh, 6);
    this.hands = new Pool(stage, handMesh, 1);
    this.chevrons = new Pool(stage, chevronMesh, 14);
  }
  private all(): Pool[] {
    return [this.strokes, this.washes, this.discs, this.shades, this.hands, this.chevrons, ...this.pieces.values()];
  }
  begin(): void {
    for (const p of this.all()) p.begin();
  }
  end(): void {
    for (const p of this.all()) p.end();
  }
  release(): void {
    for (const p of this.all()) p.release();
  }

  stroke(x0: number, z0: number, x1: number, z1: number, wide = 2): void {
    const dx = x1 - x0, dz = z1 - z0;
    this.strokes.next()?.setMatrix(place((x0 + x1) / 2, SEA_Y + LIFT.stroke, (z0 + z1) / 2, Math.atan2(-dz, dx), Math.hypot(dx, dz), 1, wide, this.m));
  }
  /** Strokes along an arc from angle `a` to `b` (sin x, cos z), `r` out; `dash` under 1 leaves gaps. */
  arc(x: number, z: number, r: number, a: number, b: number, n: number, dash = 1.04): void {
    for (let j = 0; j < n; j++) {
      const a0 = a + ((b - a) * j) / n, a1 = a + ((b - a) * (j + dash)) / n;
      this.stroke(x + Math.sin(a0) * r, z + Math.cos(a0) * r, x + Math.sin(a1) * r, z + Math.cos(a1) * r);
    }
  }
  wash(x0: number, z0: number, x1: number, z1: number, wide: number, a: number): void {
    const h = this.washes.next(), dx = x1 - x0, dz = z1 - z0;
    h?.setMatrix(place(x0, SEA_Y + LIFT.wash, z0, Math.atan2(dx, dz), wide, 1, Math.hypot(dx, dz), this.m));
    h?.setParams(a);
  }

  /** A curved lane about (x, z), `half` to either side of `r`, filling from `from` to `to`; `gone`: the share the blow has passed; `both`: it comes back the same way after. */
  lane(x: number, z: number, r: number, from: number, to: number, half: number, e: number, gone = 0, both = false): void {
    const n = Math.max(1, Math.round(Math.abs(to - from) / LANE_PIECE)), drawn = easeOut(clamp01(e * 2.6)), at = (u: number): number => from + (to - from) * u;
    const out = r + half, k = Math.round(((half * 2) / out) * 50) / 50;
    let pool = this.pieces.get(k);
    if (!pool) this.pieces.set(k, (pool = new Pool(this.stage, () => pieceMesh(k), 60)));
    for (let j = 0; j < n; j++) {
      const u0 = j / n, u1 = (j + 1) / n;
      if (u0 >= drawn || u1 < gone) continue;
      const a0 = at(u0), a1 = at(u1);
      const h = pool.next();
      h?.setMatrix(place(x, SEA_Y + LIFT.wash, z, (a0 + a1) / 2, out, 1, out, this.m));
      h?.setParams(fill(u0, e));
      for (const o of [-half, half]) this.arc(x, z, r + o, a0, a0 + (a1 - a0) * 0.72, 1, 1);
    }
    const way = Math.sign(to - from);
    if (drawn >= 1) {
      // Its round end.
      const cx = x + Math.sin(to) * r, cz = z + Math.cos(to) * r, along = to + (way * Math.PI) / 2;
      this.arc(cx, cz, half, along - Math.PI / 2, along + Math.PI / 2, 8);
    }
    // The way the blow comes: chevrons running along it.
    for (let j = 0; j < 3; j++) {
      const u = ((e * 1.6 + j / 3) % 1) * drawn, a = at(u);
      if (u < gone) continue;
      this.chevron(x + Math.sin(a) * r, z + Math.cos(a) * r, a + (way * Math.PI) / 2, 0.95 * Math.sin(u * Math.PI) ** 0.5);
      if (!both) continue;
      const b = at(drawn - u);
      this.chevron(x + Math.sin(b) * (r - half * 0.55), z + Math.cos(b) * (r - half * 0.55), b - (way * Math.PI) / 2, 0.75 * Math.sin(u * Math.PI) ** 0.5);
    }
  }

  /** A round where a blow falls; two rings draw in on it, the second closing as it falls. `shade`: the shadow of what hangs over it. */
  round(x: number, z: number, r: number, e: number, shade = 0): void {
    const big = r * easeOut(clamp01(e * 4)), d = this.discs.next();
    d?.setMatrix(place(x, SEA_Y + LIFT.wash, z, 0, big, 1, big, this.m));
    d?.setParams(0.3 + 0.45 * e);
    if (shade > 0) this.shade(x, z, shade, 0.35 + 0.4 * e);
    this.arc(x, z, r, 0, TAU * easeOut(clamp01(e * 3)), 26);
    for (let j = 0; j < 2; j++) {
      const on = clamp01(e * 2 - j);
      if (on > 0 && on < 1) this.arc(x, z, r * 2.1 + (r - r * 2.1) * on, e, e + TAU, 26, 0.55);
    }
  }
  /** One of many small rounds: its edge, its wash filling, a dashed ring growing in it, out to its edge as its time runs out (so neighbours stay clear). */
  mark(x: number, z: number, r: number, e: number): void {
    const big = r * easeOut(clamp01(e * 5)), d = this.discs.next();
    d?.setMatrix(place(x, SEA_Y + LIFT.wash, z, 0, big, 1, big, this.m));
    d?.setParams(0.35 + 0.6 * e);
    this.arc(x, z, r, 0, TAU * easeOut(clamp01(e * 4)), r > 2.4 ? 22 : 14);
    if (e > 0.25 && e < 1) this.arc(x, z, r * (0.2 + (0.7 * (e - 0.25)) / 0.75), e, e + TAU, r > 2.4 ? 9 : 6, 0.55);
  }
  /** A soft dark round on the water. */
  shade(x: number, z: number, r: number, a: number): void {
    const h = this.shades.next();
    h?.setMatrix(place(x, SEA_Y + LIFT.shade, z, 0, r, 1, r, this.m));
    h?.setParams(a);
  }
  /** The shadow of a great open hand, `yaw` the way it points (radians, from −Z to the west). */
  hand(x: number, z: number, yaw: number, big: number, a: number): void {
    const h = this.hands.next();
    h?.setMatrix(place(x, SEA_Y + LIFT.wash + 0.008, z, yaw, big, 1, big, this.m));
    h?.setParams(a);
  }
  /** A foam chevron on the water, pointing along `yaw`. */
  chevron(x: number, z: number, yaw: number, size: number): void {
    this.chevrons.next()?.setMatrix(place(x, SEA_Y + LIFT.chevron, z, yaw, size, 1, size, this.m));
  }
}
