// Her upgrades as the ship shows them (Slice 05, the dock card: src/empire/lights/sea/upgrades.ts). Owner: Ships.
//
//   hull    an iron band round her hull for each level: a dark strap hugging her sides from the water to the rail,
//           amidships and fore and aft of it
//   guns    a small dark gun over each rail for each level, its muzzle out over the side, on a little wooden
//           carriage: one more a side a level, as the rules fire them
//   sails   her canvas larger by DRESS.sail a level (the cloth and its yard; the caller scales its own sail with
//           `sailScale`, or `growSails` re-poses a big ship's body)
//
// One look per thing, small, still: nothing moves on its own; the pieces ride the hull's own matrix (her bob and
// heel). Drawn by ./fleet.system.ts on every shipyard ship and by the first boat's drawing
// (src/life/lights/sea/boat.system.ts) on her. The meshes are made once a hull shape (cached by name).

import type { Mat4, Mat4Like, Vec3 } from '@/core/mat4';
import type { Levels } from '@/empire/lights/sea/upgrades';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { lateenFrame } from '@/parts/actors/ships/sail.part';
import { cached } from '@/parts/lights/art';
import type { Empire } from '@/empire/lights-api';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { empireOf } from '../empire';
import type { ShipBody } from '@/life/ships/body';
import { clamp01, easeInOut } from '@/life/motion/ease';
import { mulInto } from '@/life/motion/pose';

export const DRESS = {
  /** Her canvas this much larger a level of sails (three: a third larger). */
  sail: 0.11,
  /** Where along her (0 stern, 1 bow) the bands go, the first first; and the guns, by how many a side. */
  bands: [0.5, 0.3, 0.7],
  guns: [[0.5], [0.4, 0.6], [0.32, 0.5, 0.68]] as readonly (readonly number[])[],
} as const;

const IRON = '#3b3632';
const IRON_LIGHT = '#57504a';
const WOOD = '#8a5f3c';
const HIDDEN: Mat4 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -60, 0, 1];

/** A hull as the dress needs it: station t (0 stern, 1 bow) along her, height y; in the hull's own units. */
export interface DressHull {
  /** A name for the cached meshes (one per hull shape). */
  name: string;
  z(t: number, y: number): number;
  outer(t: number, y: number): number;
  /** Her rail's height (the sheer) at t, and her keel's depth below the water. */
  top(t: number): number;
  keel(t: number): number;
  /** Her half beam at its widest, and her length (for the pieces' sizes). */
  halfBeam: number;
  length: number;
}

const NONE: Levels = { hull: 0, guns: 0, sails: 0 };
/** Her levels as the empire played on this stage has them (none: level 0). */
export function levelsOn(stage: LifeStage, ship: 'first' | number): Levels {
  const e = empireOf(stage) as Partial<Pick<Empire, 'upgrades'>> | null;
  const l = e?.upgrades?.(ship);
  return l ? { hull: l.hull, guns: l.guns, sails: l.sails } : NONE;
}

/** A big ship's hull (src/parts/actors/ships: her rig's), as the dress needs it. */
export function rigHull(rig: ShipBody['rig']): DressHull {
  const h = rig.hull;
  return { name: `${rig.kind}:${rig.halfBeam.toFixed(3)}:${(rig.bow - rig.stern).toFixed(3)}`, z: h.z, outer: h.outer, top: h.rail, keel: h.keel, halfBeam: rig.halfBeam, length: rig.bow - rig.stern };
}

/** Her canvas's scale at a level of sails. */
export const sailScale = (sails: number): number => 1 + DRESS.sail * Math.max(0, sails);

/** One band at station t: a strap on each side from just under the water up over the rail. */
function bandMesh(h: DressHull, t: number): MeshData {
  return cached(`dress-band:${h.name}:${t}`, () => {
    const b = new MeshBuilder({ ink: 'dress-band' });
    const w = h.length * 0.045, off = h.halfBeam * 0.11;
    const y0 = -Math.min(h.keel(t), h.top(t)) * 0.25, y1 = h.top(t) + h.halfBeam * 0.02;
    const n = 6;
    b.with({ color: IRON, pattern: PATTERN.none }, () => {
      for (const side of [1, -1]) {
        for (let i = 0; i < n; i++) {
          const ya = y0 + ((y1 - y0) * i) / n, yb = y0 + ((y1 - y0) * (i + 1)) / n;
          const at = (y: number, dz: number): Vec3 => [side * (h.outer(t, Math.min(y, h.top(t))) + off), y, h.z(t, y) + dz];
          const p = [at(ya, -w / 2), at(yb, -w / 2), at(yb, w / 2), at(ya, w / 2)] as const;
          // (Both faces: seen from either side whatever way her side leans.)
          b.quad(p[0], p[1], p[2], p[3]);
          b.quad(p[3], p[2], p[1], p[0]);
        }
        // Over the rail's top, a short lip inboard.
        const yt = y1, xo = side * (h.outer(t, h.top(t)) + off), xi = side * (h.outer(t, h.top(t)) - h.halfBeam * 0.08);
        const z = h.z(t, yt);
        const q: Vec3[] = [[xo, yt, z - w / 2], [xi, yt, z - w / 2], [xi, yt, z + w / 2], [xo, yt, z + w / 2]];
        b.quad(q[0]!, q[3]!, q[2]!, q[1]!);
        b.quad(q[0]!, q[1]!, q[2]!, q[3]!);
      }
    });
    return b.build();
  });
}

/** A small gun, 1 long: its dark barrel along +X (the muzzle at x = 1) on a wooden carriage at the origin. */
function gunMesh(): MeshData {
  return cached('dress-gun', () => {
    const b = new MeshBuilder({ ink: 'dress-gun' });
    b.with({ color: WOOD, pattern: PATTERN.planks, ink: 'carriage' }, () => {
      b.boxAt([0.12, -0.34, 0], [0.5, 0.26, 0.4]);
    });
    b.with({ color: IRON, pattern: PATTERN.none, ink: 'barrel' }, () => {
      stick(b, [-0.18, 0, 0], [1, 0.02, 0], 0.2, 0.2);
      stick(b, [-0.24, 0, 0], [-0.1, 0, 0], 0.26, 0.26);
    });
    b.with({ color: IRON_LIGHT, pattern: PATTERN.none, ink: 'muzzle' }, () => stick(b, [0.88, 0.02, 0], [1.02, 0.02, 0], 0.25, 0.25));
    return b.build();
  });
}

/** Her upgrades on one hull: spawned as levels come, posed on her hull's matrix each frame. */
export class Dress {
  private bands: InstanceHandle[] = [];
  private guns: InstanceHandle[] = [];
  private gunsAt: { x: number; y: number; z: number; side: number }[] = [];
  private shown = '';
  private m: Mat4 = new Array<number>(16).fill(0);
  private w: Mat4 = new Array<number>(16).fill(0);

  constructor(private stage: LifeStage, private hull: DressHull) {}

  /** Her levels now: the pieces made or put away (only when they change). */
  set(l: Levels): void {
    const k = `${l.hull}${l.guns}`;
    if (k === this.shown) return;
    this.shown = k;
    const nb = Math.min(DRESS.bands.length, l.hull);
    while (this.bands.length > nb) this.bands.pop()!.release();
    while (this.bands.length < nb) this.bands.push(this.stage.spawnMesh(bandMesh(this.hull, DRESS.bands[this.bands.length]!), HIDDEN));
    for (const g of this.guns) g.release();
    this.guns = [];
    this.gunsAt = [];
    const spots = l.guns > 0 ? (DRESS.guns[Math.min(DRESS.guns.length, l.guns) - 1] ?? []) : [];
    const h = this.hull;
    for (const t of spots)
      for (const side of [1, -1]) {
        const y = h.top(t);
        this.gunsAt.push({ x: side * (h.outer(t, y) - h.halfBeam * 0.32), y: y + h.halfBeam * 0.12, z: h.z(t, y), side });
        this.guns.push(this.stage.spawnMesh(gunMesh(), HIDDEN));
      }
  }

  /** Every piece on the hull's world matrix (her bob and heel included). */
  pose(hull: Mat4Like): void {
    for (const b of this.bands) b.setMatrix(hull);
    const size = this.hull.halfBeam * 0.46;
    this.guns.forEach((g, i) => {
      const p = this.gunsAt[i]!;
      const m = this.m;
      // T(p) · Ry(side: +X or −X) · S(size)
      const c = p.side > 0 ? 1 : -1;
      m.fill(0);
      m[0] = c * size; m[5] = size; m[10] = c * size; m[15] = 1;
      m[12] = p.x; m[13] = p.y; m[14] = p.z;
      g.setMatrix(mulInto(this.w, hull, m));
    });
  }

  hide(): void {
    for (const h of [...this.bands, ...this.guns]) h.setMatrix(HIDDEN);
  }

  release(): void {
    for (const h of [...this.bands, ...this.guns]) h.release();
    this.bands = [];
    this.guns = [];
    this.shown = '';
  }
}

const local: Mat4 = new Array<number>(16).fill(0);
const tmp: Mat4 = new Array<number>(16).fill(0);
const world: Mat4 = new Array<number>(16).fill(0);

/**
 * (Big ships) After `body.pose(hull, …)`: her sails and their yards drawn `g` times as large, by the body's own set,
 * brace and fill (src/life/ships/body.ts's posing, its sails scaled about where each hangs). g = 1: nothing.
 */
export function growSails(body: ShipBody, hull: Mat4Like, g: number): void {
  if (g === 1) return;
  const rig = body.rig;
  body.sails.forEach((s, i) => {
    const def = rig.sails[i]!;
    const m = local;
    if (def.kind === 'square') {
      const c = Math.cos(body.brace), sn = Math.sin(body.brace);
      // T(at) · Ry(brace) · S(g, 1, 1): the yard as long as the cloth is wide.
      m.fill(0);
      m[0] = c * g; m[2] = -sn * g; m[5] = 1; m[8] = sn; m[10] = c; m[15] = 1;
      m[12] = def.at[0]; m[13] = def.at[1]; m[14] = def.at[2];
      if (s.shown === -2) return;
      s.yard.setMatrix(mulInto(world, hull, m));
      if (s.shown < 0) return;
      const k = easeInOut(clamp01(s.set)) * g;
      m[4] = 0; m[5] = k; m[6] = 0;
      m[8] = sn * body.fill; m[10] = c * body.fill;
      s.cloth[0]!.setMatrix(mulInto(world, hull, m));
    } else {
      if (s.shown < 0) return;
      const L = lateenFrame(def);
      const sw = body.swing, c = Math.cos(sw), sn = Math.sin(sw);
      m.fill(0);
      m[0] = c; m[2] = -sn; m[5] = 1; m[8] = sn; m[10] = c; m[15] = 1;
      m[12] = def.at[0]; m[13] = def.at[1]; m[14] = def.at[2];
      mulInto(tmp, m, L);
      const k = easeInOut(clamp01(s.set)) * g;
      const f = Math.max(0.2, body.fill);
      for (let r = 0; r < 3; r++) {
        tmp[r] = tmp[r]! * f;
        tmp[4 + r] = tmp[4 + r]! * k;
        tmp[8 + r] = tmp[8 + r]! * g;
      }
      s.cloth[s.shown]!.setMatrix(mulInto(world, hull, tmp));
    }
  });
}
