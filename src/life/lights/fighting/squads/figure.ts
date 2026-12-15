// One of the player's people at war drawn piece by piece (as the garrison and the residents are), with what he
// carries: a pike (levelled or sloped), or the banner. Owner: Fighting (moved here from the old fight's battle/
// by order 06d). Lifted from the scrapped war build's soldier (empire/war src/life/empire/war/figure.ts); a figure
// whose drawing did not change is not touched. A tilt forward about the feet lays him in the water (swimming).

import type { Mat4Like } from '@/core/mat4';
import type { InstanceHandle, LifeStage } from '@/life/api';
import type { MeshData } from '@/gen/mesh';
import { toolMesh, type Tool } from '@/parts/people/extras';
import { applyHold, handReach } from '@/parts/people/hands';
import { buildPerson, PIECES, rigOf, type Look, type Rig } from '@/parts/people/person';
import { poseOf, rigMatrices, sitDrop, type Pose, type PoseName } from '@/parts/people/pose';
import { bannerMesh } from '@/parts/lights/battle';

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const local = new Float32Array(96);
const world = new Float32Array(96);
const toolMeshes = new Map<string, MeshData>();

/** world = T(x, y, z) · Ry(heading) · Rx(tilt) · S(scale) · local, for `n` pieces. */
function place(n: number, x: number, y: number, z: number, heading: number, scale: number, tilt: number): void {
  const c = Math.cos(heading) * scale, s = Math.sin(heading) * scale;
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  for (let i = 0; i < n; i++) {
    const k = i * 16;
    for (let col = 0; col < 4; col++) {
      const o = k + col * 4;
      const lx = local[o]!, ly0 = local[o + 1]!, lz0 = local[o + 2]!;
      const ly = ct * ly0 - st * lz0, lz = st * ly0 + ct * lz0;
      world[o] = c * lx + s * lz + (col === 3 ? x : 0);
      world[o + 1] = scale * ly + (col === 3 ? y : 0);
      world[o + 2] = -s * lx + c * lz + (col === 3 ? z : 0);
      world[o + 3] = col === 3 ? 1 : 0;
    }
  }
}

/** a · b for column-major 4×4s, a taken from `a` at offset `ao`. */
function mul(a: ArrayLike<number>, ao: number, b: ArrayLike<number>, out: number[]): number[] {
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let v = 0;
      for (let k = 0; k < 4; k++) v += a[ao + k * 4 + r]! * b[c * 4 + k]!;
      out[c * 4 + r] = v;
    }
  return out;
}
/** T(p) · Rx(a) · T(−p): a turn about a point, about the figure's own sideways axis. */
function turnX(a: number, px: number, py: number, pz: number): number[] {
  const c = Math.cos(a), s = Math.sin(a);
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, px, py - c * py + s * pz, pz - s * py - c * pz, 1];
}

export interface Stance {
  x: number;
  y: number;
  z: number;
  heading: number;
  pose: PoseName;
  phase: number;
  /** Arms forward as if levelling a pike, 0…1. */
  level?: number;
  /** Laid forward about the feet (radians): a swimmer. */
  tilt?: number;
  /** Changes to the pose before it is drawn (a swimmer's reach, a gunner's ram). */
  tweak?: (p: Pose) => void;
}
export interface Gear {
  tool: Tool | null;
  /** A pike levelled by this much (radians, forward +). */
  tilt?: number;
  /** The banner in the left hand, in this colour. */
  banner?: string | null;
}

const M: number[] = new Array(16).fill(0);
const M2: number[] = new Array(16).fill(0);

export class Trooper {
  readonly rig: Rig;
  private handles: InstanceHandle[] | null = null;
  private tool: { key: string; h: InstanceHandle } | null = null;
  private flag: { key: string; h: InstanceHandle } | null = null;
  private last = new Float32Array(80);
  private lastExtra = '';
  visible = true;

  constructor(
    private stage: LifeStage,
    readonly look: Look,
    private ink: string,
  ) {
    this.rig = rigOf(look);
  }

  setVisible(on: boolean): void {
    if (on === this.visible) return;
    this.visible = on;
    for (const h of this.handles ?? []) h.setVisible(on);
    this.tool?.h.setVisible(on);
    this.flag?.h.setVisible(on);
    this.last.fill(NaN);
  }

  draw(s: Stance, g: Gear): void {
    if (!this.visible) return;
    this.handles ??= (() => {
      const meshes = buildPerson(this.look, this.ink);
      return PIECES.map((p) => this.stage.spawnMesh(meshes[p], IDENTITY));
    })();
    const pose: Pose = { ...poseOf(s.pose, s.phase, 0) };
    if (g.tool) applyHold(pose, this.rig, { tool: g.tool, load: null, hold: null, anchor: null });
    const lv = s.level ?? 0;
    if (lv > 0) {
      pose.armR = pose.armR * (1 - lv) + 1.2 * lv;
      pose.armL = pose.armL * (1 - lv) + 1.0 * lv;
      pose.outR = pose.outR * (1 - lv) + 0.02 * lv;
      pose.outL = pose.outL * (1 - lv) + 0.25 * lv;
    }
    if (g.banner) pose.armL = Math.max(pose.armL, 0.35);
    s.tweak?.(pose);
    rigMatrices(this.look, pose, local, s.pose === 'sit' ? sitDrop(this.rig, 0) : 0, this.rig);
    place(5, s.x, s.y, s.z, s.heading, this.look.scale, s.tilt ?? 0);
    const key = `${g.tool}:${(g.tilt ?? 0).toFixed(2)}:${g.banner ?? ''}`;
    let same = key === this.lastExtra;
    for (let i = 0; same && i < 80; i++) same = this.last[i] === world[i];
    if (same) return;
    this.last.set(world.subarray(0, 80));
    this.lastExtra = key;
    for (let i = 0; i < 5; i++) this.handles[i]!.setMatrix(world.subarray(i * 16, i * 16 + 16));
    if (this.tool && this.tool.key !== `${g.tool}`) {
      this.tool.h.setVisible(false);
      this.tool.h.release();
      this.tool = null;
    }
    if (g.tool) {
      const tk = `${g.tool}`;
      let mesh = toolMeshes.get(tk);
      if (!mesh) toolMeshes.set(tk, (mesh = toolMesh(g.tool)));
      this.tool ??= { key: tk, h: this.stage.spawnMesh(mesh, IDENTITY) };
      const tilt = g.tilt ?? 0;
      if (g.tool === 'pike' && tilt !== 0) this.tool.h.setMatrix(mul(world, 0, turnX(tilt, 0.085, 0.2, 0.05), M) as Mat4Like);
      else this.tool.h.setMatrix(world.subarray(0, 16));
    }
    if (this.flag && this.flag.key !== (g.banner ?? '')) {
      this.flag.h.release();
      this.flag = null;
    }
    if (g.banner) {
      this.flag ??= { key: g.banner, h: this.stage.spawnMesh(bannerMesh(g.banner), IDENTITY) };
      const reach = handReach(this.rig);
      this.flag.h.setMatrix(mul(world, 3 * 16, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -reach - 0.3, 0.02, 1], M2) as Mat4Like);
    }
  }

  release(): void {
    for (const h of this.handles ?? []) h.release();
    this.handles = null;
    this.tool?.h.release();
    this.tool = null;
    this.flag?.h.release();
    this.flag = null;
  }
}
