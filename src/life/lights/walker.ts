// One of the town's own figures in "The lights went out": a settler off the wreck or off a boat, drawn
// like the residents (src/parts/people/person.ts: five rigid pieces, a held walk on twos with the stride
// by distance, so feet do not slide). Copied from the retired src/life/empire/porter.ts, with a load
// held the way the residents hold theirs (applyHold, carriedMesh: a bundle on the shoulder, a crate, a
// plank). He walks the line he is given and stands when he gets to its end. Nothing about him appears
// or vanishes: he comes off a boat, and goes in at a door or back aboard.

import type { Mat4Like } from '@/core/mat4';
import { rand } from '@/core/rand';
import { applyHold } from '@/parts/people/hands';
import { carriedMesh, HEAVY, HOLD_OF, holdAnchor } from '@/parts/people/loads';
import { buildPerson, lookOf, PIECES, rigOf, type Look, type Rig } from '@/parts/people/person';
import { poseOf, rigMatrices, type PoseName } from '@/parts/people/pose';
import type { InstanceHandle, LifeStage } from '@/life/api';
import type { Load } from '../people/errand';
import { zoomScale } from './view';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Walking pace, columns a second (a little slower carrying something heavy). */
export const PACE = 0.8;

export interface Pt {
  x: number;
  y: number;
  z: number;
}

export class Walker {
  readonly look: Look;
  private rig: Rig;
  private pieces: InstanceHandle[];
  private local = new Float32Array(96);
  private world = new Float32Array(16 * 5);
  private loadM = new Array<number>(16).fill(0);
  private stride: number;
  private time = 0;
  private line: Pt[] = [];
  private lens: number[] = [0];
  private s = 0;
  private loadHandle: { kind: Load; h: InstanceHandle } | null = null;
  x = 0;
  y = -60;
  z = 0;
  heading = 0;
  /** Columns a second while walking (PACE; more when hurrying). */
  pace = PACE;
  /** What he carries, or null. */
  load: Load | null = null;
  /** The pose when standing still. */
  still: PoseName = 'stand';
  /** A small lift off the ground (a hop), world units. */
  lift = 0;
  shown = false;

  constructor(private stage: LifeStage, seed: number, i: number, child = false) {
    const lookSeed = (rand(seed, 'settler', i) * 1e9) >>> 0;
    this.look = lookOf(lookSeed, child);
    this.rig = rigOf(this.look);
    const meshes = buildPerson(this.look, `settler-${lookSeed}`);
    this.pieces = PIECES.map((p) => stage.spawnMesh(meshes[p], HIDDEN));
    this.stride = rand(seed, 'stride', i);
  }

  /** Stands at a place (shown from now on). */
  at(p: Pt, heading: number): void {
    this.line = [p];
    this.lens = [0];
    this.s = 0;
    this.x = p.x;
    this.y = p.y;
    this.z = p.z;
    this.heading = heading;
    this.shown = true;
  }

  /** Sets off along a line of points from where he stands. */
  walk(points: readonly Pt[]): void {
    this.line = [{ x: this.x, y: this.y, z: this.z }, ...points];
    this.lens = [0];
    for (let i = 1; i < this.line.length; i++) {
      const a = this.line[i - 1]!, b = this.line[i]!;
      this.lens.push(this.lens[i - 1]! + Math.hypot(b.x - a.x, b.z - a.z) + Math.abs(b.y - a.y) * 0.5);
    }
    this.s = 0;
  }

  /** At the end of his line. */
  get arrived(): boolean {
    return this.s >= this.lens[this.lens.length - 1]! - 1e-6;
  }

  /** How far he still has to go. */
  get left(): number {
    return this.lens[this.lens.length - 1]! - this.s;
  }

  /** Turns to face a point (standing). */
  face(x: number, z: number): void {
    if (Math.hypot(x - this.x, z - this.z) > 1e-3) this.heading = Math.atan2(x - this.x, z - this.z);
  }

  update(dt: number): void {
    this.time += dt;
    if (!this.shown) return;
    const total = this.lens[this.lens.length - 1] ?? 0;
    const moving = this.s < total - 1e-6;
    if (moving) {
      const step = dt * this.pace * (this.load && HEAVY.has(this.load) ? 0.85 : 1);
      this.s = Math.min(total, this.s + step);
      this.stride += step / (0.8 * 2.4);
      let i = 1;
      while (i < this.lens.length - 1 && this.lens[i]! < this.s) i++;
      const a = this.line[i - 1]!, b = this.line[i]!;
      const seg = this.lens[i]! - this.lens[i - 1]! || 1;
      const k = Math.max(0, Math.min(1, (this.s - this.lens[i - 1]!) / seg));
      this.x = a.x + (b.x - a.x) * k;
      this.y = a.y + (b.y - a.y) * k;
      this.z = a.z + (b.z - a.z) * k;
      if (Math.hypot(b.x - a.x, b.z - a.z) > 1e-4) this.heading = Math.atan2(b.x - a.x, b.z - a.z);
    }
    this.draw(moving ? (this.pace > PACE * 1.3 ? 'run' : 'walk') : this.still);
  }

  private draw(name: PoseName): void {
    const walking = name === 'walk' || name === 'run';
    const pose = poseOf(name, walking ? this.stride : this.time * 0.5);
    const load = this.load;
    applyHold(pose, this.rig, { tool: null, load, hold: load ? HOLD_OF[load] : null, anchor: load ? holdAnchor(load) : null });
    if (load && walking && HEAVY.has(load)) pose.lean += 0.14;
    rigMatrices(this.look, pose, this.local, 0, this.rig);
    const sc = this.look.scale, c = Math.cos(this.heading) * sc, sn = Math.sin(this.heading) * sc;
    const m = this.world;
    for (let i = 0; i < 5; i++) {
      const k = i * 16;
      for (let col = 0; col < 4; col++) {
        const o = k + col * 4;
        const lx = this.local[o]!, ly = this.local[o + 1]!, lz = this.local[o + 2]!;
        m[o] = c * lx + sn * lz + (col === 3 ? this.x : 0);
        m[o + 1] = sc * ly + (col === 3 ? this.y + this.lift : 0);
        m[o + 2] = -sn * lx + c * lz + (col === 3 ? this.z : 0);
        m[o + 3] = col === 3 ? 1 : 0;
      }
      this.pieces[i]!.setMatrix(m.subarray(k, k + 16));
    }
    if (this.loadHandle && this.loadHandle.kind !== load) {
      this.loadHandle.h.release();
      this.loadHandle = null;
    }
    if (load && !this.loadHandle) this.loadHandle = { kind: load, h: this.stage.spawnMesh(carriedMesh(load), HIDDEN) };
    if (this.loadHandle) {
      // About its hold anchor on the body piece, a little bigger from afar so a bundle reads on a shoulder.
      const [ax, ay, az] = holdAnchor(this.loadHandle.kind);
      const k = zoomScale(1, 1.6);
      const L = this.loadM;
      for (let i = 0; i < 12; i++) L[i] = m[i]! * (i % 4 === 3 ? 1 : k);
      L[12] = m[0]! * ax + m[4]! * ay + m[8]! * az + m[12]!;
      L[13] = m[1]! * ax + m[5]! * ay + m[9]! * az + m[13]!;
      L[14] = m[2]! * ax + m[6]! * ay + m[10]! * az + m[14]!;
      L[15] = 1;
      this.loadHandle.h.setMatrix(L);
    }
  }

  /** Gone in at a door or aboard: not drawn here any more. */
  hide(): void {
    this.shown = false;
    for (const h of this.pieces) h.setMatrix(HIDDEN);
    this.loadHandle?.h.setMatrix(HIDDEN);
  }

  release(): void {
    for (const h of this.pieces) h.release();
    this.pieces = [];
    this.loadHandle?.h.release();
    this.loadHandle = null;
  }
}
