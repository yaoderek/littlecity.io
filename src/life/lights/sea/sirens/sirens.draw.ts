// The Sirens on their rocks as they stand and move (Sea 55): posed from what ./sirens.show.ts says of each, nothing decided here.
//
// Each: a trunk and a skirt, a head (calm or shrieking), its hair and its mouth, two arms, two wings of two lengths, a light behind her.
// All of it moved by matrices; nothing is made in a frame.

import { SEA_Y } from '@/core/grid';
import type { Mat4 } from '@/core/mat4';
import type { InstanceHandle, LifeStage } from '@/life/api';
import type { MeshData } from '@/gen/mesh';
import { FOG, LAMP, wash } from '../../fighting/town-attack/fogbank';
import { hullPieces } from './hung';
import { mulInto, place } from '@/life/motion/pose';
import { HUNG, PERCHES, TEETH, turned, VOICES, type Voice } from './place';
import { armMesh, bodyMesh, footMesh, hairMesh, headMesh, JOINT, ledgeOf, LOOKS, MOUTH, mouthMesh, rockMesh, streakMesh, wingMesh, type Face } from './sirens.meshes';

const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

/** How a Siren holds herself now (made by ./poses.ts). */
export interface Pose {
  face: Face;
  /** How far her mouth is open as she sings (0 to 1). */
  mouth: number;
  /** The way she faces (radians, sin x cos z). */
  yaw: number;
  /** Her wings, 0 folded to 1 thrown wide; and their beat (radians, up). */
  spread: number;
  beat: number;
  /** Her head thrown back (radians), turned, and tilted to a side. */
  back: number;
  turn: number;
  tilt: number;
  /** Her arms, her left and her right: 0 at her side, 1 held out to her ship; `fling` both thrown up and back. */
  arms: readonly [number, number];
  fling: number;
  /** Swaying (-1 to 1), a breath's swell (0 to 1); the wind in her hair and skirt (each sideways and back, in their own lengths). */
  sway: number;
  breath: number;
  hair: readonly [number, number];
  skirt: readonly [number, number];
  /** Her own light about her (0 to 1): she is about to act. */
  aura: number;
  /** From her ledge (columns, world units): falling, or flown up. */
  lift?: readonly [number, number, number];
  /** How brightly she is lit from within by night (0 to 1). */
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

/** What hangs, leaning in the wind: moved `x` and `z` aside for each unit under (or over) the height `y`. */
const hang = (x: number, z: number, y: number): Mat4 => [1, 0, 0, 0, -x, 1, -z, 0, 0, 0, 1, 0, x * y, 0, z * y, 1];

interface Figure {
  body: InstanceHandle;
  skirt: InstanceHandle;
  heads: Record<Face, InstanceHandle>;
  hairs: Record<Face, InstanceHandle>;
  mouth: InstanceHandle;
  arms: InstanceHandle[];
  wings: InstanceHandle[];
  aura: InstanceHandle;
  face: Face | null;
  glow: number;
}
const all = (f: Figure): InstanceHandle[] => [f.body, f.skirt, f.heads.calm, f.heads.shriek, f.hairs.calm, f.hairs.shriek, f.mouth, ...f.arms, ...f.wings, f.aura];

export class SirenFigure {
  private f: Figure | null = null;
  constructor(private readonly stage: LifeStage, readonly voice: Voice) {}

  /** `at`: her ledge (world). */
  draw(at: readonly [number, number, number], p: Pose): void {
    const L = LOOKS[this.voice], st = this.stage, v = this.voice, make = (m: MeshData): InstanceHandle => st.spawnMesh(m, HIDDEN);
    const f = (this.f ??= {
      body: make(bodyMesh(v)),
      skirt: make(bodyMesh(v, true)),
      heads: { calm: make(headMesh(v, 'calm')), shriek: make(headMesh(v, 'shriek')) },
      hairs: { calm: make(hairMesh(v, false)), shriek: make(hairMesh(v, true)) },
      mouth: make(mouthMesh(v)),
      arms: [0, 1].map(() => make(armMesh(v))),
      wings: [0, 1, 2, 3].map((i) => make(wingMesh(v, i > 1))),
      aura: make(wash(L.glow)),
      face: null,
      glow: -1,
    });
    const g = Math.min(1, (p.glow ?? 0.8) + 0.2 * p.aura);
    if (Math.abs(g - f.glow) > 0.02) {
      f.glow = g;
      f.body.setParams(0.55 * g);
      f.skirt.setParams(0.5 * g);
      f.mouth.setParams(g);
      for (const h of Object.values(f.heads)) h.setParams(g);
      for (const h of f.arms) h.setParams(0.7 * g);
      for (const h of f.wings) h.setParams(0.6 * g);
    }
    const [lx, ly, lz] = p.lift ?? [0, 0, 0];
    const root = place(at[0] + lx, at[1] + ly, at[2] + lz, p.yaw, L.wide * p.size, L.tall * p.size, L.wide * p.size);
    const lean = times(root, rot('z', 0.045 * p.sway), rot('x', -0.12 * p.back));
    const swell = rot('y', 0, 0, 0, 0, 1 + 0.03 * p.breath, 1 + 0.012 * p.breath, 1 + 0.04 * p.breath);
    f.body.setMatrix(times(lean, swell));
    f.skirt.setMatrix(times(lean, swell, hang(p.skirt[0], p.skirt[1], 2.45)));
    if (f.face !== p.face) {
      const other: Face = p.face === 'calm' ? 'shriek' : 'calm';
      f.heads[other].setMatrix(HIDDEN);
      f.hairs[other].setMatrix(HIDDEN);
      if (p.face === 'shriek') f.mouth.setMatrix(HIDDEN);
      f.face = p.face;
    }
    const [nx, ny, nz] = JOINT.neck;
    // (Her head is not squashed with her: broad or narrow, it is the same head.)
    const even = (L.wide + L.tall) / 2;
    const head = times(lean, rot('y', p.turn, nx, ny + 0.05 * p.breath, nz, even / L.wide, even / L.tall, even / L.wide), rot('x', -p.back), rot('z', p.tilt));
    f.heads[p.face].setMatrix(head);
    f.hairs[p.face].setMatrix(times(head, hang(p.hair[0], p.hair[1], 1)));
    if (p.face === 'calm') f.mouth.setMatrix(times(head, rot('y', 0, MOUTH[0], MOUTH[1] - 0.012 * p.mouth, MOUTH[2], 1 - 0.16 * p.mouth, 0.42 + 0.9 * p.mouth, 1)));
    for (const s of [0, 1] as const) {
      const side = s ? times(lean, MIRROR) : lean, [ax, ay, az] = JOINT.arm, k = p.arms[s], o = p.fling;
      // At her side it hangs, the hand before her skirt; held out it reaches forward to her, palm up; flung it is up and back.
      f.arms[s]!.setMatrix(times(side, rot('y', -0.75 - 0.5 * k + 1.0 * o, ax, ay, az), rot('z', -1.22 + 1.16 * k + 1.75 * o + 0.03 * p.sway), rot('x', -0.5 * k)));
      const [wx, wy, wz] = JOINT.wing, w = p.spread;
      // Folded they lie down behind her like a cloak; spread they are a sail.
      const inner = times(side, rot('y', 1.3 - 1.14 * w, wx, wy, wz), rot('z', -0.2 + 0.6 * w + p.beat));
      f.wings[s]!.setMatrix(inner);
      f.wings[s + 2]!.setMatrix(times(inner, rot('z', -1.0 + 1.03 * w + p.beat * 0.8, L.wing[0], 0.05, -0.02), rot('y', 0.42 - 0.34 * w)));
    }
    if (p.aura > 0.01) {
      const q = 4.2 * p.size * (0.7 + 0.3 * p.aura);
      f.aura.setMatrix(place(at[0] + lx - Math.sin(p.yaw) * 1.5, at[1] + ly + 3.6 * p.size, at[2] + lz - Math.cos(p.yaw) * 1.5, 0, q * 1.15, q, q * 1.15));
      f.aura.setParams(0.46 * p.aura, 0, LAMP);
    } else f.aura.setMatrix(HIDDEN);
  }
  hide(): void {
    const f = this.f;
    if (!f || f.face === null) return;
    for (const h of all(f)) h.setMatrix(HIDDEN);
    f.face = null;
  }
  release(): void {
    if (this.f) for (const h of all(this.f)) h.release();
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
  private made = 0;
  constructor(private readonly stage: LifeStage) {}

  /** Makes one of its meshes ready, one a frame long before it is seen; true: all there. */
  make(): boolean {
    const n = this.made++;
    if (n < TEETH.length) rockMesh(TEETH[n]!);
    else if (n < TEETH.length + PERCHES.length) rockMesh(PERCHES[n - TEETH.length]!, { perch: true });
    else if (n < TEETH.length + PERCHES.length + HUNG.length) hullPieces(HUNG[n - TEETH.length - PERCHES.length]!.what);
    else return true;
    return false;
  }
  /** `states`: each perch's cracks (0 to 2), 3 broken; `turn`: the way the ring faces (./place.ts). Drawn anew only when something of it changed. */
  draw(x: number, z: number, sunk: number, states: readonly number[], turn = 0): void {
    const key = `${x},${z},${sunk.toFixed(3)},${states.join()},${turn}`;
    if (key === this.key) return;
    this.key = key;
    const y = SEA_Y - sunk, on = (r: { x: number; z: number }, yy = y): Mat4 => {
      const p = turned(r, turn, x, z);
      return place(p.x, yy, p.z, turn);
    };
    TEETH.forEach((r, i) => (this.rocks[i] ??= this.stage.spawnMesh(rockMesh(r), HIDDEN)).setMatrix(on(r)));
    PERCHES.forEach((r, i) => {
      const s = states[i] ?? 0, k = `${s}`;
      const was = this.perches[i];
      if (was?.k !== k) {
        was?.h.release();
        this.perches[i] = { k, h: this.stage.spawnMesh(s >= 3 ? rockMesh(r, { stump: true }) : rockMesh(r, { perch: true, cracks: Math.max(0, Math.min(2, s)) as 0 | 1 | 2 }), HIDDEN) };
      }
      this.perches[i]!.h.setMatrix(on(r));
    });
    [...PERCHES, ...TEETH].forEach((r, i) => {
      const k = r.r * 1.12 * Math.max(0.01, 1 - sunk / 4), p = turned(r, turn, x, z);
      (this.feet[i] ??= this.stage.spawnMesh(footMesh(), HIDDEN)).setMatrix(sunk > 3 ? HIDDEN : place(p.x, SEA_Y + 0.035, p.z, r.n * 1.3, k, 1, k));
    });
    if (!this.hung.length) for (const h of HUNG) for (const p of hullPieces(h.what)) this.hung.push({ h: this.stage.spawnMesh(p, HIDDEN), m: times(place(h.x, h.y, h.z, h.yaw), rot('x', -h.pitch), rot('z', h.roll)) });
    for (const w of this.hung) w.h.setMatrix(times(place(x, y, z, turn), w.m));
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

/** Where the fog's rolls and streaks lie: strewn as seeds lie in a sunflower, never in a ring, and more of them near the rocks. How many, how far out. */
const ROLLS = 40, STREAKS = 20, OUT = 21;
const strewn = (i: number, n: number, far: number): readonly [number, number] => {
  const a = i * 2.39996 + 0.7 * Math.sin(i * 5.1), r = far * ((i + 0.6) / n) ** 0.62 * (1 + 0.16 * Math.sin(i * 7.7));
  return [Math.sin(a) * r, Math.cos(a) * r];
};
/** The fog about the rocks: the game's own soft rolls (rimless, none hiding another: ../../fighting/town-attack/fogbank.ts), low between the rocks, and thin streaks drawn out over the water; `much`: 0 gone to 1 thick. */
export class FogDrawing {
  private rolls: InstanceHandle[] = [];
  private streaks: InstanceHandle[] = [];
  private on = false;
  constructor(private readonly stage: LifeStage) {}
  draw(x: number, z: number, t: number, much: number): void {
    if (much <= 0.01) {
      if (this.on) for (const h of [...this.rolls, ...this.streaks]) h.setMatrix(HIDDEN);
      this.on = false;
      return;
    }
    this.on = true;
    // (They drift to and fro on the wind, all one way, and lie along it.)
    for (let i = 0; i < ROLLS; i++) {
      const [ox, oz] = strewn(i, ROLLS, OUT), go = 1.6 * Math.sin(t * 0.09 + i * 1.3), size = 2.2 + 2.2 * Math.abs(Math.sin(i * 1.9)), s = size * (1 + 0.05 * Math.sin(t * 0.4 + i));
      const h = (this.rolls[i] ??= this.stage.spawnMesh(wash(i % 2 ? '#efeaf2' : '#fdf6f0'), HIDDEN));
      h.setMatrix(place(x + ox + go, SEA_Y + s * 0.1, z + oz + go * 0.4, 1.2 + 0.35 * Math.sin(i * 4.3), s, s * 0.26, s * (1.7 + 0.8 * Math.abs(Math.sin(i * 2.9)))));
      h.setParams((0.5 + 0.22 * Math.abs(Math.sin(i * 3.7))) * much, i * 0.17, FOG, 0);
    }
    for (let i = 0; i < STREAKS; i++) {
      const [ox, oz] = strewn(i + 3, STREAKS + 3, OUT + 9), go = 3 * Math.sin(t * 0.06 + i * 2.1), s = 3.5 + 4 * Math.abs(Math.sin(i * 2.3));
      const h = (this.streaks[i] ??= this.stage.spawnMesh(streakMesh(i % 3), HIDDEN));
      h.setMatrix(place(x + ox + go, SEA_Y + 0.3 + 0.5 * Math.abs(Math.sin(i * 1.3)), z + oz + go * 0.4, -0.37 + 0.22 * Math.sin(i * 1.7), s, 1, s * 0.75));
      h.setParams(0.75 * much, i * 0.23, FOG, 0);
    }
  }
  release(): void {
    for (const h of [...this.rolls, ...this.streaks]) h.release();
    this.rolls = [];
    this.streaks = [];
  }
}

/** A Siren's ledge in the world. */
export function ledgeAt(i: number, x: number, z: number, turn = 0): [number, number, number] {
  const r = PERCHES[i]!, l = ledgeOf(r), p = turned({ x: r.x + l[0], z: r.z + l[2] }, turn, x, z);
  return [p.x, SEA_Y + l[1], p.z];
}
export const VOICE_OF = VOICES;
