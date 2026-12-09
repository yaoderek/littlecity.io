// A sailor ashore: the gift ship's crew carrying crates (design 6.4: "its crew carry crates ashore").
// Drawn like the harbour's crews (src/life/ships/crew.ts) and the residents: five rigid pieces, a held
// walk on twos with the stride by distance, so feet do not slide; whatever he carries is held in front
// at the chest. He walks the line he is given (a track along the town's ways, or a straight step off a
// boat) and stands when he gets to its end. Nothing about him appears or vanishes: he comes off a
// boat or a deck, and goes back onto it.

import type { Mat4Like } from '@/core/mat4';
import { rand } from '@/core/rand';
import { aimArm } from '@/parts/people/hands';
import { buildPerson, lookOf, PIECES, rigOf, type Look, type Rig } from '@/parts/people/person';
import { poseOf, rigMatrices, type PoseName } from '@/parts/people/pose';
import { PALETTE, RAMPS } from '@/style/palette';
import { PERSON } from '@/style/people';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { place } from '../motion/pose';
import { CARGO_AT, CARGO_GRIP } from '../ships/crew';

const HIDDEN: Mat4Like = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];
/** Walking pace, columns a second (a little slower carrying). */
export const PACE = 0.8;

export interface Pt {
  x: number;
  y: number;
  z: number;
}

export class Porter {
  private look: Look;
  private rig: Rig;
  private pieces: InstanceHandle[];
  private local = new Float32Array(80);
  private world = new Float32Array(16);
  private stride: number;
  private time = 0;
  /** The line he walks now (at least one point), and how far along it he is. */
  private line: Pt[] = [];
  private lens: number[] = [];
  private s = 0;
  x = 0;
  y = -60;
  z = 0;
  heading = 0;
  /** What he carries (drawn in front at the chest), or null. */
  item: InstanceHandle | null = null;
  /** The pose when standing still. */
  still: PoseName = 'stand';
  shown = false;

  constructor(private stage: LifeStage, seed: number, i: number) {
    const lookSeed = (rand(seed, 'porter', i) * 1e9) >>> 0;
    const base = lookOf(lookSeed);
    this.look = { ...base, dress: false, top: i % 2 === 0 ? PALETTE.white : RAMPS.roof[1]!, bottom: PALETTE.metal, hat: i === 0 ? 'cap' : base.hat === 'straw' ? 'none' : base.hat, hatColor: PALETTE.redDark, child: false };
    this.rig = rigOf(this.look);
    const meshes = buildPerson(this.look, `porter-${seed}-${i}`);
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

  update(dt: number): void {
    this.time += dt;
    if (!this.shown) return;
    const total = this.lens[this.lens.length - 1] ?? 0;
    const moving = this.s < total - 1e-6;
    if (moving) {
      const step = dt * PACE * (this.item ? 0.85 : 1);
      this.s = Math.min(total, this.s + step);
      this.stride += step / (PERSON.height * 2.4);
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
    this.draw(moving ? (this.item ? 'carry' : 'walk') : this.still);
  }

  private draw(pose: PoseName): void {
    const phase = pose === 'walk' || pose === 'carry' ? this.stride : this.time;
    const p = poseOf(pose === 'carry' ? 'walk' : pose === 'tend' && this.item ? 'walk' : pose, phase);
    if (pose === 'carry' || this.item) for (const side of [1, -1] as const) aimArm(p, this.rig, side, [side * CARGO_GRIP[0], CARGO_GRIP[1], CARGO_GRIP[2]]);
    rigMatrices(this.look, p, this.local, 0, this.rig);
    const sc = this.look.scale, c = Math.cos(this.heading) * sc, sn = Math.sin(this.heading) * sc;
    for (let i = 0; i < 5; i++) {
      const k = i * 16, m = this.world;
      for (let col = 0; col < 4; col++) {
        const o = k + col * 4;
        const lx = this.local[o]!, ly = this.local[o + 1]!, lz = this.local[o + 2]!;
        m[col * 4] = c * lx + sn * lz + (col === 3 ? this.x : 0);
        m[col * 4 + 1] = sc * ly + (col === 3 ? this.y : 0);
        m[col * 4 + 2] = -sn * lx + c * lz + (col === 3 ? this.z : 0);
        m[col * 4 + 3] = col === 3 ? 1 : 0;
      }
      this.pieces[i]!.setMatrix(m);
    }
    if (this.item) this.item.setMatrix(place(this.x + Math.sin(this.heading) * CARGO_AT[0], this.y + CARGO_AT[1], this.z + Math.cos(this.heading) * CARGO_AT[0], this.heading, 0.62, 0.62, 0.62));
  }

  /** Gone aboard: not drawn here any more. */
  hide(): void {
    this.shown = false;
    for (const h of this.pieces) h.setMatrix(HIDDEN);
  }

  release(): void {
    for (const h of this.pieces) h.release();
    this.pieces = [];
    this.item?.release();
    this.item = null;
  }
}
