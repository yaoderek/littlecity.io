// The Sirens on their rocks as they stand and move (Sea 55): posed from what ./sirens.show.ts says of each, nothing decided here.
//
// Each: a body, a head (one of three faces), two arms and two wings of two lengths. All of it moved by matrices; nothing is made in a frame.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { hullPieces } from './hung';
import { bankMesh } from '../met/kit/beasts.meshes';
import { mulInto, place } from '@/life/motion/pose';
import { HUNG, PERCHES, TEETH, VOICES, type Voice } from './place';
import { armMesh, bodyMesh, fogPoolMesh, footMesh, headMesh, JOINT, ledgeOf, LOOKS, rockMesh, wingMesh, type Face } from './sirens.meshes';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

/** How a Siren holds herself now. */
export interface Pose {
  face: Face;
  /** The way she faces (radians, sin x cos z). */
  yaw: number;
  /** Her wings, 0 folded to 1 thrown wide; and their beat (radians, up). */
  spread: number;
  beat: number;
  /** Her head thrown back (radians) and turned; her arms: 0 at her sides, 1 held out to her. */
  back: number;
  turn: number;
  arms: number;
  /** Swaying, a breath's swell (0 to 1). */
  sway: number;
  breath: number;
  /** From her ledge (columns, world units): falling, or flown up. */
  lift?: readonly [number, number, number];
  /** How brightly she is lit from within by night (0 to 1; most when she sings alone). */
  glow?: number;
  /** 0: she is not there. */
  size: number;
}

const rot = (ax: 'x' | 'y' | 'z', a: number, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx): Mat4 => {
  const c = Math.cos(a), s = Math.sin(a);
  if (ax === 'x') return [sx, 0, 0, 0, 0, c * sy, s * sy, 0, 0, -s * sz, c * sz, 0, x, y, z, 1];
  if (ax === 'y') return [c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, x, y, z, 1];
  return [c * sx, s * sx, 0, 0, -s * sy, c * sy, 0, 0, 0, 0, sz, 0, x, y, z, 1];
};
const times = (...ms: Mat4[]): Mat4 => ms.reduce((a, m) => mulInto(new Array<number>(16) as Mat4, a, m));
/** The left side's: mirrored across her middle. */
const MIRROR: Mat4 = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

interface Figure {
  body: InstanceHandle;
  heads: Record<Face, InstanceHandle>;
  arms: InstanceHandle[];
  wings: InstanceHandle[];
  face: Face | null;
  glow: number;
}

export class SirenFigure {
  private f: Figure | null = null;
  constructor(private readonly stage: LifeStage, readonly voice: Voice) {}

  /** `at`: her ledge (world). */
  draw(at: readonly [number, number, number], p: Pose): void {
    const L = LOOKS[this.voice], st = this.stage, v = this.voice;
    const f = (this.f ??= {
      body: st.spawnMesh(bodyMesh(v), HIDDEN),
      heads: { calm: st.spawnMesh(headMesh(v, 'calm'), HIDDEN), sing: st.spawnMesh(headMesh(v, 'sing'), HIDDEN), shriek: st.spawnMesh(headMesh(v, 'shriek'), HIDDEN) },
      arms: [0, 1].map(() => st.spawnMesh(armMesh(v), HIDDEN)),
      wings: [0, 1, 2, 3].map((i) => st.spawnMesh(wingMesh(v, i > 1), HIDDEN)),
      face: null,
      glow: -1,
    });
    const g = p.glow ?? 0.8;
    if (Math.abs(g - f.glow) > 0.02) {
      f.glow = g;
      f.body.setParams(0.55 * g);
      for (const h of Object.values(f.heads)) h.setParams(g);
      for (const h of f.arms) h.setParams(0.7 * g);
      for (const h of f.wings) h.setParams(0.6 * g);
    }
    const [lx, ly, lz] = p.lift ?? [0, 0, 0];
    const root = place(at[0] + lx, at[1] + ly, at[2] + lz, p.yaw, L.wide * p.size, L.tall * p.size, L.wide * p.size);
    const lean = times(root, rot('z', 0.035 * p.sway), rot('x', -0.1 * p.back));
    f.body.setMatrix(times(lean, rot('y', 0, 0, 0, 0, 1 + 0.03 * p.breath, 1 + 0.012 * p.breath, 1 + 0.04 * p.breath)));
    for (const k of ['calm', 'sing', 'shriek'] as const) if (k !== p.face && f.face !== p.face) f.heads[k].setMatrix(HIDDEN);
    f.face = p.face;
    const [nx, ny, nz] = JOINT.neck;
    // (Her head is not squashed with her: broad or narrow, it is the same head.)
    const even = (L.wide + L.tall) / 2;
    f.heads[p.face].setMatrix(times(lean, rot('y', p.turn, nx, ny + 0.05 * p.breath, nz, even / L.wide, even / L.tall, even / L.wide), rot('x', -p.back), rot('z', 0.06 * p.sway)));
    for (const s of [0, 1]) {
      const side = s ? times(lean, MIRROR) : lean;
      const [ax, ay, az] = JOINT.arm;
      // At her sides they hang; held out they reach forward to her, palms up. One a little behind the other.
      const k = p.arms * (s ? 0.86 : 1);
      f.arms[s]!.setMatrix(times(side, rot('y', -0.35 - 0.75 * k, ax, ay, az), rot('z', -1.18 + 1.2 * k + 0.04 * p.sway), rot('x', -0.5 * k)));
      const [wx, wy, wz] = JOINT.wing, o = p.spread;
      // Folded they stand up behind her like a cloak; spread they are a sail.
      const inner = times(side, rot('y', 1.3 - 1.14 * o, wx, wy, wz), rot('z', -0.2 + 0.6 * o + p.beat));
      f.wings[s]!.setMatrix(inner);
      f.wings[s + 2]!.setMatrix(times(inner, rot('z', -1.0 + 1.03 * o + p.beat * 0.8, L.wing[0], 0.05, -0.02), rot('y', 0.42 - 0.34 * o)));
    }
  }
  hide(): void {
    const f = this.f;
    if (!f || f.face === null) return;
    for (const h of [f.body, ...Object.values(f.heads), ...f.arms, ...f.wings]) h.setMatrix(HIDDEN);
    f.face = null;
  }
  release(): void {
    if (this.f) for (const h of [this.f.body, ...Object.values(this.f.heads), ...this.f.arms, ...this.f.wings]) h.release();
    this.f = null;
  }
}

/** The rocks, what hangs on them and the foam at their feet. `sunk`: how far under they still are (world units: they rise out of the fog, or have gone). */
export class RocksDrawing {
  private rocks: InstanceHandle[] = [];
  private perches: { h: InstanceHandle; k: string }[] = [];
  private feet: InstanceHandle[] = [];
  private hung: { h: InstanceHandle; m: Mat4 }[] = [];
  private key = '';
  constructor(private readonly stage: LifeStage) {}

  /** `states`: each perch's cracks (0 to 2), 3 broken. Drawn anew only when something of it changed. */
  draw(x: number, z: number, sunk: number, states: readonly number[]): void {
    const key = `${x},${z},${sunk.toFixed(3)},${states.join()}`;
    if (key === this.key) return;
    this.key = key;
    const y = SEA_Y - sunk;
    TEETH.forEach((r, i) => (this.rocks[i] ??= this.stage.spawnMesh(rockMesh(r), HIDDEN)).setMatrix(place(x + r.x, y, z + r.z)));
    PERCHES.forEach((r, i) => {
      const s = states[i] ?? 0, k = `${s}`;
      const was = this.perches[i];
      if (was?.k !== k) {
        was?.h.release();
        this.perches[i] = { k, h: this.stage.spawnMesh(s >= 3 ? rockMesh(r, { stump: true }) : rockMesh(r, { perch: true, cracks: Math.max(0, Math.min(2, s)) as 0 | 1 | 2 }), HIDDEN) };
      }
      this.perches[i]!.h.setMatrix(place(x + r.x, y, z + r.z));
    });
    [...PERCHES, ...TEETH].forEach((r, i) => {
      const k = r.r * 1.12 * Math.max(0.01, 1 - sunk / 4);
      (this.feet[i] ??= this.stage.spawnMesh(footMesh(), HIDDEN)).setMatrix(sunk > 3 ? HIDDEN : place(x + r.x, SEA_Y + 0.035, z + r.z, r.n * 1.3, k, 1, k));
    });
    if (!this.hung.length) for (const h of HUNG) for (const p of hullPieces(h.what)) this.hung.push({ h: this.stage.spawnMesh(p, HIDDEN), m: times(place(h.x, h.y, h.z, h.yaw), rot('x', -h.pitch), rot('z', h.roll)) });
    for (const w of this.hung) w.h.setMatrix(times(place(x, y, z), w.m));
  }
  release(): void {
    for (const h of [...this.rocks, ...this.perches.map((p) => p.h), ...this.feet, ...this.hung.map((w) => w.h)]) h.release();
    this.rocks = [];
    this.perches = [];
    this.feet = [];
    this.hung = [];
    this.key = '';
  }
}

/** Rings of standing fog, the farthest first (a wash hides what is drawn after it behind it): how far, how many, how broad and high, how fast they drift; the last faces out to her, low before the rocks. */
const BANKS: readonly (readonly [number, number, number, number, number, number?])[] = [[25, 13, 19, 9, 0.006], [18.5, 12, 13, 4.6, -0.009], [9.5, 7, 9, 2.6, 0.012], [15.5, 9, 9, 1.9, -0.007, 1]];
/** The fog about the rocks: banks standing in rings and a milky wash on the water; `much`: 0 gone to 1 thick. */
export class FogDrawing {
  private list: InstanceHandle[] = [];
  private on = false;
  constructor(private readonly stage: LifeStage) {}
  draw(x: number, z: number, t: number, much: number): void {
    if (much <= 0.01) {
      if (this.on) for (const h of this.list) h.setMatrix(HIDDEN);
      this.on = false;
      return;
    }
    this.on = true;
    let n = 0;
    const pool = (this.list[n++] ??= this.stage.spawnMesh(fogPoolMesh(), HIDDEN));
    pool.setMatrix(place(x, SEA_Y + 0.05, z, t * 0.01, 27, 1, 27));
    pool.setParams(0.8 * much, 0, -2);
    BANKS.forEach(([r, count, wide, high, drift, face], ring) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * 0.9 + t * drift, out = r * (i & 1 ? 0.94 : 1.06), s = Math.sin(i * 1.9 + t * 0.2);
        const h = (this.list[n++] ??= this.stage.spawnMesh(bankMesh((i & 1) as 0 | 1), HIDDEN));
        h.setMatrix(place(x + Math.sin(a) * out, SEA_Y, z + Math.cos(a) * out, a + (face ? 0 : Math.PI), wide * (1 + 0.06 * s), high * (1 + 0.1 * s) * (0.5 + 0.5 * much), wide));
        h.setParams((ring ? 0.62 : 0.55) * much, 0, -2);
      }
    });
  }
  release(): void {
    for (const h of this.list) h.release();
    this.list = [];
  }
}

/** A Siren's ledge in the world. */
export function ledgeAt(i: number, x: number, z: number): [number, number, number] {
  const r = PERCHES[i]!, l = ledgeOf(r);
  return [x + r.x + l[0], SEA_Y + l[1], z + r.z + l[2]];
}
export const VOICE_OF = VOICES;
