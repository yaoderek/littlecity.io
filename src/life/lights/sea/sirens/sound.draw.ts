// What the Sirens sing at her, drawn (Sea 55): the very shapes of ./acts.ts, `t` seconds into the act. Nothing is decided here.
//
//   rings   while she draws breath they tremble about her rock, small, their gaps already where they will be, and the pen draws the
//           ways through over the water; then the wave runs out, a stave's end standing at either side of each gap
//   cone    the wedge fills with lines as she breathes in; then they race down it
//   stones  a shadow on the water growing into its edge, the lump coming down
//
// Asked afresh each frame between `begin` and `end`. Pools only: nothing is made past the first time a thing is wanted.

import { SEA_Y } from '@/core/grid';
import type { Mat4Like } from '@/core/mat4';
import type { MeshData } from '@/gen/mesh';
import type { LifeStage } from '@/life/api';
import { clamp01, easeOut } from '@/life/motion/ease';
import { fly, place } from '@/life/motion/pose';
import { shadeMesh } from '../../fighting/angler/angler.meshes';
import { FOG } from '../../fighting/town-attack/fogbank';
import { Pool } from '../met/kit/signs';
import { reachOf, wrap, type Act, type Cone, type Ring, type Stone } from './acts';
import { VOICES, type Voice } from './place';
import { lumpMesh } from './sirens.meshes';
import { fanMesh, penMesh, postMesh, veilMesh, waveMesh, wayMesh } from './sound.meshes';

const TAU = Math.PI * 2;
/** Radians to a length of a ring at the most (and no longer than 3.2 columns); how many of each thing at most; the pace of a shriek's lines. */
const STEP = 0.17, MOST = { wave: 230, post: 30, pen: 90, one: 8 } as const, RACE = 78;
type Kind = 'wave0' | 'wave1' | 'wave2' | 'wave3' | 'veil' | 'post' | 'pen' | 'fan' | 'way' | 'pen-way' | 'shade' | 'lump0' | 'lump1' | 'lump2';

export class SoundDrawing {
  private readonly pools = new Map<string, Pool>();
  private readonly m = new Array<number>(16).fill(0);
  private readonly todo: (() => void)[];
  constructor(private readonly stage: LifeStage) {
    this.todo = VOICES.flatMap((v) => [...([0, 1, 2, 3] as const).map((q) => () => waveMesh(v, q)), () => veilMesh(v), () => postMesh(v), () => penMesh(v)].map((f) => () => void f()));
    this.todo.push(() => void penMesh('way'), () => void wayMesh(), () => void shadeMesh(), ...[0, 1, 2].map((i) => () => void lumpMesh(i)));
  }
  /** One of its meshes a frame, before any is wanted; true: all there. */
  make(): boolean {
    this.todo.pop()?.();
    return this.todo.length === 0;
  }
  begin(): void {
    for (const p of this.pools.values()) p.begin();
  }
  end(): void {
    for (const p of this.pools.values()) p.end();
  }
  release(): void {
    for (const p of this.pools.values()) p.release();
    this.pools.clear();
  }
  private put(kind: Kind, v: Voice | '', mesh: () => MeshData, m: Mat4Like, a?: number): void {
    const key = kind + v;
    let p = this.pools.get(key);
    if (!p) this.pools.set(key, (p = new Pool(this.stage, mesh, kind.startsWith('wave') || kind === 'veil' ? MOST.wave : kind === 'post' ? MOST.post : kind.startsWith('pen') ? MOST.pen : MOST.one + 4)));
    const h = p.next();
    h?.setMatrix(m);
    if (a !== undefined) h?.setParams(a, 0, FOG, 0);
  }
  /** A stroke of the pen from one point to another. */
  pen(who: Voice | 'way', x0: number, z0: number, x1: number, z1: number, thick = 1): void {
    const dx = x1 - x0, dz = z1 - z0;
    this.put(who === 'way' ? 'pen-way' : 'pen', who === 'way' ? '' : who, () => penMesh(who), place((x0 + x1) / 2, SEA_Y + 0.07, (z0 + z1) / 2, Math.atan2(-dz, dx), Math.hypot(dx, dz), 1, thick, this.m));
  }
  /** A line of sound across from `a` to `b` (radians) about (x, z), `r` out, `high` times its height. */
  private line(v: Voice, x: number, z: number, r: number, a: number, b: number, high: number, light: number, now: number, under = 0): void {
    const n = Math.max(1, Math.ceil((b - a) / Math.min(STEP, 3.2 / r))), d = (b - a) / n, wide = 2 * (r + 0.35) * Math.sin(d / 2) * 1.02, deep = Math.min(1, 0.35 + r * 0.05) * Math.min(1.25, 0.6 + 0.4 * high);
    for (let i = 0; i < n; i++) {
      const q = a + (i + 0.5) * d, rr = r * Math.cos(d / 2), px = x + Math.sin(q) * rr, pz = z + Math.cos(q) * rr;
      // (Notes ride on it, as if it were written.)
      const h = (i * 7 + Math.round(a * 5)) % 9, note = (h === 0 ? 1 : h === 3 ? 2 : h === 5 ? 3 : 0) as 0 | 1 | 2 | 3;
      // (A note keeps its shape however long its piece of the ring is: a longer ring has more pieces, not wider ones.)
      // (And the whole of it runs in waves along itself, as sound does: each length slopes to meet the next.)
      const sway = (w: number): number => 0.24 * Math.min(1, high) * (1 + Math.sin(w * Math.min(26, 0.75 * r) - now * 9)), y0 = sway(q - d / 2), y1 = sway(q + d / 2), m = place(px, SEA_Y + 0.02 - under + (y0 + y1) / 2, pz, q, wide, Math.max(0.02, high), deep, this.m);
      m[1] = y1 - y0;
      this.put(`wave${note}`, v, () => waveMesh(v, note), m);
      if (light > 0.02) this.put('veil', v, () => veilMesh(v), m, 2.4 * light);
    }
  }
  private post(v: Voice, x: number, z: number, r: number, a: number, gapSide: 1 | -1, size: number): void {
    // (Its +x points round the ring the way angles grow.)
    this.put('post', v, () => postMesh(v), place(x + Math.sin(a) * r, SEA_Y, z + Math.cos(a) * r, a, size * gapSide, size, size * gapSide, this.m));
  }

  ring(g: Readonly<Ring>, t: number, sign: number, now: number, her: Readonly<{ x: number; z: number }> | null): void {
    const v = VOICES[g.by]!, out = t >= g.at, r = out ? reachOf(g, t) : g.from + 0.22 * Math.sin(now * 19 + g.by), k = clamp01(t / Math.max(0.1, sign));
    if (r > g.far) return;
    const gaps = [...g.gaps].sort((p, q) => wrap(p.a) - wrap(q.a)), fade = clamp01((g.far - r) / 7), high = out ? 0.55 + 0.6 * clamp01((r - g.from) / 5) : 0.5 * easeOut(k) * (1 + 0.15 * Math.sin(now * 27)), light = out ? 0.62 * fade : 0.4 * k;
    gaps.forEach((p, i) => {
      const q = gaps[(i + 1) % gaps.length]!, a = wrap(p.a) + p.half;
      let b = wrap(q.a) - q.half;
      if (b <= a) b += TAU;
      this.line(v, g.x, g.z, r, a, b, high, light, now, out ? 3.6 * (1 - fade) : 0);
      this.post(v, g.x, g.z, r, a, -1, (out ? 0.35 + 0.85 * fade : 0.55 * k) * Math.min(1, 0.55 + r * 0.05));
      this.post(v, g.x, g.z, r, b, 1, (out ? 0.35 + 0.85 * fade : 0.55 * k) * Math.min(1, 0.55 + r * 0.05));
    });
    // The way through, by the gap nearest to her, from the wave to just past her; till the wave has gone by her.
    if (!her) return;
    const hx = her.x - g.x, hz = her.z - g.z, d = Math.hypot(hx, hz), to = Math.atan2(hx, hz), r0 = Math.max(r + 1.5, Math.min(15, d - 8)), r1 = Math.min(g.far, d + 5);
    if (r > d + 2 || r1 - r0 < 2) return;
    const p = [...g.gaps].sort((q, o) => Math.abs(wrap(q.a - to)) - Math.abs(wrap(o.a - to)))[0]!, drawn = easeOut(clamp01(t / 0.9)), n = Math.ceil((r1 - r0) / 3.4), len = (r1 - r0) / n;
    for (let j = 0; j < n && j / n <= drawn; j++) for (const s of [-1, 1]) {
      const a = p.a + s * p.half, a0 = r0 + len * j, a1 = a0 + len * 0.52;
      this.pen('way', g.x + Math.sin(a) * a0, g.z + Math.cos(a) * a0, g.x + Math.sin(a) * a1, g.z + Math.cos(a) * a1, 0.9);
    }
    const mid = (r0 + r1) / 2;
    this.put('way', '', wayMesh, place(g.x + Math.sin(p.a) * mid, SEA_Y + 0.05, g.z + Math.cos(p.a) * mid, p.a, 2 * mid * Math.sin(p.half) * 0.95, 1, (r1 - r0) * 1.1, this.m), 1.1 * drawn);
  }

  cone(c: Readonly<Cone>, t: number, now: number): void {
    const v = VOICES[c.by]!, k = clamp01(t / c.at), s = t - c.at, on = s >= 0;
    const at = (a: number, r: number): [number, number] => [c.x + Math.sin(c.yaw + a) * r, c.z + Math.cos(c.yaw + a) * r];
    if (s > c.lasts) return;
    this.put('fan', v, () => fanMesh(v, c.half), place(c.x, SEA_Y + 0.05, c.z, c.yaw, c.far, 1, c.far, this.m), on ? 2 * (1 - s / c.lasts) : 0.35 + 0.9 * k);
    // Its two sides, drawn out to its end.
    const drawn = c.far * easeOut(clamp01(k * 2.4));
    for (const q of [-1, 1]) for (let r = 5; r < drawn; r += 4.6) {
      const [x0, z0] = at(q * c.half, r), [x1, z1] = at(q * c.half, Math.min(drawn, r + 3));
      this.pen(v, x0, z0, x1, z1, 1.9);
    }
    if (!on) {
      // The lines gather toward her as she breathes in, closer and closer, trembling.
      for (let j = 0; j < 7; j++) {
        const u = (j / 7 - now * (0.25 + 0.5 * k) + 40) % 1, r = 5 + (c.far - 8) * u * k ** 0.5, w = c.half * 0.9;
        if (r > drawn) continue;
        for (let i = 0; i < 4; i++) {
          const a0 = -w + (i / 4) * 2 * w, a1 = a0 + (2 * w) / 4 * 0.8, sh = 0.25 * k * Math.sin(now * 40 + j * 2 + i), [x0, z0] = at(a0, r + sh), [x1, z1] = at(a1, r + sh);
          this.pen(v, x0, z0, x1, z1, 0.8 + 0.8 * k);
        }
      }
      return;
    }
    for (let j = 0; j < 6; j++) {
      const r = 4 + s * RACE - j * 6.5;
      if (r < 4 || r > c.far) continue;
      this.line(v, c.x, c.z, r, c.yaw - c.half * 0.96, c.yaw + c.half * 0.96, 1.25 * (1 - 0.5 * (r / c.far)), 0.7 * (1 - 0.6 * (r / c.far)), now);
    }
  }

  stone(q: Readonly<Stone>, i: number, t: number, high = 'high' as Voice): void {
    if (t < q.from || t >= q.at) return;
    const e = clamp01((t - q.from) / (q.at - q.from)), k = q.r * (0.25 + 0.75 * e);
    this.put('shade', '', shadeMesh, place(q.x, SEA_Y + 0.055, q.z, i, k, 1, k, this.m), 0.45 + 0.5 * e);
    // (Its edge, drawn round as the shadow fills it.)
    const n = 9, shown = n * clamp01(e * 2.5);
    for (let j = 0; j < shown; j++) {
      const a0 = (j / n) * TAU + i, a1 = a0 + (TAU / n) * 0.66;
      this.pen(high, q.x + Math.sin(a0) * q.r, q.z + Math.cos(a0) * q.r, q.x + Math.sin(a1) * q.r, q.z + Math.cos(a1) * q.r, 0.9);
    }
    const left = q.at - t, falls = 1.05;
    if (left < falls) {
      const u = 1 - left / falls;
      this.put(`lump${i % 3}` as Kind, '', () => lumpMesh(i % 3), fly(q.x, SEA_Y + 25 * (1 - u * u), q.z, i + t * 3, t * 4 + i, t * 2, 1.25 + 0.3 * (i % 2), this.m));
    }
  }

  act(a: Readonly<Act>, t: number, now: number, her: Readonly<{ x: number; z: number }>): void {
    for (const g of a.rings) this.ring(g, t, a.sign, now, her);
    if (a.cone) this.cone(a.cone, t, now);
    a.stones.forEach((q, i) => this.stone(q, i, t));
  }
}
