// The rank's festival as seen from the whole island (design 6.4): bunting strung right across the
// square (its edges and both diagonals) and along the main street out of it, on poles taller than the
// houses; confetti and hats thrown well above the roofs. The crowd itself is the gift system's.
//
// Caps: strings of bunting 16 on a desktop, 10 on a phone, 4 at the rough levels; confetti in the air
// 220 / 90 / none. Taken down with a puff at each pole, never faded.

import { CELL_H, DIR4, keyX, keyY, keyZ, neighbor, NO_CELL, type CellKey, type Dir4 } from '@/core/grid';
import { rand } from '@/core/rand';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { confettiMesh, garlandMesh } from '@/parts/empire/art';
import type { ShapePlan, StructureId } from '@/resolve/plan';
import { fxOf } from '../fx/fx';
import { place } from '../motion/pose';
import { capFor, MeshPool, zoomScale } from './view';

const PUFF = { actor: 'puff', variant: 'dust' } as const;
/** How high the bunting hangs: over a two-storey house. */
const HIGH = 2.3;

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  c: number;
  age: number;
  floor: number;
}

interface P3 {
  x: number;
  y: number;
  z: number;
}

/** The biggest plaza of the town, or null. */
function plazaOf(shape: ShapePlan): { id: StructureId; cells: readonly CellKey[] } | null {
  let best: { id: StructureId; cells: readonly CellKey[] } | null = null;
  for (const s of shape.structures.values()) if (s.kind === 'plaza' && (!best || s.cells.length > best.cells.length)) best = { id: s.id, cells: s.cells };
  return best;
}

/** Where the strings of bunting go: pairs of points (their poles' feet). Pure. */
export function buntingLines(shape: ShapePlan, centre: P3, most: number): [P3, P3][] {
  const out: [P3, P3][] = [];
  const plaza = plazaOf(shape);
  const floorY = (c: CellKey): number => keyY(c) * CELL_H + 0.02;
  if (plaza && plaza.cells.length >= 4) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const c of plaza.cells) {
      x0 = Math.min(x0, keyX(c));
      x1 = Math.max(x1, keyX(c));
      z0 = Math.min(z0, keyZ(c));
      z1 = Math.max(z1, keyZ(c));
    }
    const y = floorY(plaza.cells[0]!);
    const c = [
      { x: x0 + 0.15, y, z: z0 + 0.15 },
      { x: x1 + 0.85, y, z: z0 + 0.15 },
      { x: x1 + 0.85, y, z: z1 + 0.85 },
      { x: x0 + 0.15, y, z: z1 + 0.85 },
    ];
    out.push([c[0]!, c[2]!], [c[1]!, c[3]!], [c[0]!, c[1]!], [c[1]!, c[2]!], [c[2]!, c[3]!], [c[3]!, c[0]!]);
    // The main street: the longest run of path out of the square, followed cell to cell.
    const isPath = (k: CellKey): boolean => {
      const sid = shape.floorAt.get(k);
      return sid !== undefined && shape.structures.get(sid)?.kind === 'path';
    };
    const start: CellKey[] = [];
    for (const k of plaza.cells) for (let d = 0; d < 4; d++) {
      const n = neighbor(k, d as Dir4);
      if (n !== NO_CELL && isPath(n)) start.push(n);
    }
    const via = new Map<CellKey, CellKey | null>();
    const dist = new Map<CellKey, number>();
    const queue = [...start];
    for (const s of start) {
      via.set(s, null);
      dist.set(s, 0);
    }
    let far: CellKey | null = null;
    while (queue.length) {
      const k = queue.shift()!;
      const dk = dist.get(k)!;
      if (!far || dk > dist.get(far)!) far = k;
      if (dk >= 18) continue;
      for (let d = 0; d < 4; d++) {
        const n = neighbor(k, d as Dir4);
        if (n === NO_CELL || via.has(n) || !isPath(n)) continue;
        via.set(n, k);
        dist.set(n, dk + 1);
        queue.push(n);
      }
    }
    if (far !== null && dist.get(far)! >= 4) {
      const chain: CellKey[] = [];
      for (let k: CellKey | null = far; k !== null; k = via.get(k) ?? null) chain.push(k);
      chain.reverse();
      const pts: P3[] = [];
      for (let i = 0; i < chain.length; i += 4) pts.push({ x: keyX(chain[i]!) + 0.5, y: floorY(chain[i]!), z: keyZ(chain[i]!) + 0.5 });
      if (chain.length % 4 !== 1) pts.push({ x: keyX(far) + 0.5, y: floorY(far), z: keyZ(far) + 0.5 });
      for (let i = 0; i + 1 < pts.length; i++) out.push([pts[i]!, pts[i + 1]!]);
    }
  } else {
    // No square: a cross of bunting over the middle of the town.
    for (const [dx, dz] of [DIR4[0]!, DIR4[1]!]) out.push([{ x: centre.x - dx * 3, y: centre.y, z: centre.z - dz * 3 }, { x: centre.x + dx * 3, y: centre.y, z: centre.z + dz * 3 }]);
  }
  return out.slice(0, most);
}

export class Fest {
  private strings: { h: InstanceHandle; a: P3; b: P3 }[] = [];
  private bits: Bit[] = [];
  private pool: MeshPool;
  private hats: { h: InstanceHandle; x: number; y: number; z: number; t: number; spin: number }[] = [];
  private seq = 0;

  constructor(private stage: LifeStage, shape: ShapePlan, centre: P3, seed: number) {
    this.pool = new MeshPool(stage);
    const fx = fxOf(stage);
    for (const [a, b] of buntingLines(shape, centre, capFor(16, 10, 4))) {
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 0.8) continue;
      const h = stage.spawnMesh(garlandMesh(len, HIGH), place(a.x, a.y, a.z, Math.atan2(b.x - a.x, b.z - a.z)));
      this.strings.push({ h, a, b });
      fx.play(PUFF, 0.5, (t, out) => place(a.x, a.y + 0.4, a.z, 0, 0.5 + t, 0.5 + t, 0.5 + t, out));
    }
    void seed;
  }

  /** A handful of confetti thrown from (x, y, z), well up over the roofs. */
  confetti(x: number, y: number, z: number, n: number): void {
    const room = capFor(220, 90, 0) - this.bits.length;
    for (let i = 0; i < Math.min(n, room); i++) {
      const s = ++this.seq;
      const a = rand(s, 'conf-a') * Math.PI * 2, r = 0.6 + rand(s, 'conf-r') * 1.4;
      this.bits.push({ x, y: y + 0.4, z, vx: Math.cos(a) * r, vy: 5.5 + rand(s, 'conf-up') * 2.5, vz: Math.sin(a) * r, spin: rand(s, 'conf-s') * 6, c: s % 6, age: 0, floor: y });
    }
  }

  /** A hat thrown from a head, up over the roofs and back down into the hand. */
  hat(h: InstanceHandle, x: number, y: number, z: number, spin: number): void {
    this.hats.push({ h, x, y, z, t: 0, spin });
  }

  update(dt: number): void {
    this.pool.begin();
    const k = zoomScale(1, 2.6);
    let kept = 0;
    for (const b of this.bits) {
      b.age += dt;
      // Up fast, then fluttering down slowly, drifting.
      b.vy = Math.max(-0.55, b.vy - 6 * dt);
      b.vx *= Math.exp(-0.8 * dt);
      b.vz *= Math.exp(-0.8 * dt);
      b.x += (b.vx + Math.sin(b.age * 3 + b.spin) * 0.25) * dt;
      b.z += (b.vz + Math.cos(b.age * 2.6 + b.spin) * 0.25) * dt;
      b.y += b.vy * dt;
      if (b.y <= b.floor || b.age > 12) continue;
      this.bits[kept++] = b;
      this.pool.draw(`c${b.c}`, () => confettiMesh(b.c), place(b.x, b.y, b.z, b.spin + b.age * 5, k, k * Math.abs(Math.cos(b.age * 7 + b.spin)) + 0.2 * k, k));
    }
    this.bits.length = kept;
    this.pool.end();
    for (let i = this.hats.length - 1; i >= 0; i--) {
      const h = this.hats[i]!;
      h.t += dt;
      const u = Math.min(1, h.t / 2.4);
      // Up over the roofs and back down into the hand that threw it.
      h.h.setMatrix(place(h.x, h.y + 4 * 3.4 * u * (1 - u), h.z, h.spin * h.t, 2.2, 2.2, 2.2));
      if (u >= 1) {
        h.h.release();
        this.hats.splice(i, 1);
      }
    }
  }

  /** The bunting comes down, a puff at each pole. */
  fold(): void {
    const fx = fxOf(this.stage);
    for (const s of this.strings) {
      for (const p of [s.a, s.b]) fx.play(PUFF, 0.6, (t, out) => place(p.x, p.y + 1.2, p.z, 0, 0.8 + t, 0.8 + t, 0.8 + t, out));
      s.h.release();
    }
    this.strings = [];
  }

  get up(): boolean {
    return this.strings.length > 0;
  }

  release(): void {
    this.fold();
    this.pool.release();
    for (const h of this.hats) h.h.release();
    this.hats = [];
    this.bits = [];
  }
}
