// The Colossus's body as something that can be felled (Fighting 38). Owner: World.
//
// Its fight draws it (./colossus.show.ts) and says here how it stands. Free of its chains it comes down as the other wonders
// do: ../../../wonders/falling takes its parts as they are posed, has it stand `still`, draws it in its stones (`gone`) and
// gives it back (`no`). While it has a fight to give it never falls: a blast leaves a wound (`hurt`).

import type { MeshData } from '@/gen/mesh';
import type { LifeStage } from '@/life/api';
import { ARM, LEG, PARTS, type Frames, type PartName } from './bones';
import { nearBody } from './giant';
import { PLACE } from './place';

export interface Blast {
  x: number;
  y: number;
  z: number;
  /** The way it flew (x, z). */
  dir: readonly [number, number];
}
export interface GiantBody {
  frames: Frames;
  /** It is drawn, and free: it may be felled. */
  free: boolean;
  down: 'no' | 'still' | 'gone';
  /** Blasts on it that it stands through, not drawn yet. */
  hurt: Blast[];
}
const bodies = new WeakMap<LifeStage, GiantBody>();
export const giantOn = (stage: LifeStage): GiantBody | null => bodies.get(stage) ?? null;
export function layGiant(stage: LifeStage, frames: Frames): GiantBody {
  const b: GiantBody = { frames, free: false, down: 'no', hurt: [] };
  bodies.set(stage, b);
  return b;
}

type At = readonly [number, number, number];
/** Its body, as wide as it is drawn: lengths of its parts (along each one's own axes), a radius at each end, how much flatter front to back. */
const FLESH: readonly (readonly [PartName, At, At, number, number, number])[] = [
  ...(['west', 'east'] as const).flatMap((s) => [
    [`foot-${s}`, [0, -1, 0.9], [0, -1.4, -2.8], 2, 1.8, 1], [`shin-${s}`, [0, 0, 0], [0, -LEG.shin, 0], 2.6, 2.1, 1], [`thigh-${s}`, [0, 0, 0], [0, -LEG.thigh, 0], 3.1, 2.3, 1],
    // (The west arm is the one with the plates on its shoulder.)
    [`upper-${s}`, [0, 0, 0], [0, -ARM.upper, 0], s === 'west' ? 3.2 : 2.4, 1.7, 1], [`fore-${s}`, [0, 0, 0], [0, -ARM.fore - ARM.grip, 0], 2.1, 2.2, 1],
  ] as const),
  // The belt, and the skirt that flares under it.
  ['pelvis', [-2.4, 0, 0], [2.4, 0, 0], 4.2, 4.2, 0.95], ['pelvis', [-4, -5.2, 0], [3.6, -5.2, 0], 4.7, 4.7, 1],
  // The trunk, the shoulders, the scarf round its neck, the cloak behind it.
  ['chest', [0, 0, 0], [0, 8.4, 0], 5.8, 5.8, 0.8], ['chest', [-4.4, 8.8, 0], [4.4, 8.8, 0], 2.8, 2.8, 1.2], ['chest', [-2.4, 11.4, 0.6], [2.4, 11.4, 0.6], 2.7, 2.7, 1], ['chest', [-1.6, 0, 4.2], [-2.4, -13, 5.6], 3, 4, 0.6],
  // The head, wider at its crown.
  ['head', [0, 0.4, 0.2], [0, 6.6, 0], 3.3, 4.1, 1], ['hand-east', [0, -2, 0], [0, 1.8, 0], 2.2, 2.6, 1],
];
/** A point of the world is in its body as it stands now. */
export function inGiant(b: GiantBody, x: number, y: number, z: number): boolean {
  if (b.down === 'gone' || Math.abs(x - PLACE.middle.x) > 24 || Math.abs(z - PLACE.middle.z) > 30 || y > 56 || !nearBody()) return false;
  return FLESH.some(([part, p, q, r0, r1, flat]) => {
    const f = b.frames[part], dx = x - PLACE.middle.x - f[12]!, dy = y - f[13]!, dz = z - PLACE.middle.z - f[14]!;
    const l = [0, 4, 8].map((o) => f[o]! * dx + f[o + 1]! * dy + f[o + 2]! * dz), way = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const u = Math.max(0, Math.min(1, ((l[0]! - p[0]) * way[0]! + (l[1]! - p[1]) * way[1]! + (l[2]! - p[2]) * way[2]!) / (way[0]! ** 2 + way[1]! ** 2 + way[2]! ** 2)));
    return Math.hypot(l[0]! - p[0] - way[0]! * u, l[1]! - p[1] - way[1]! * u, (l[2]! - p[2] - way[2]! * u) / flat) < r0 + (r1 - r0) * u;
  });
}

/** Its parts as they stand now, in the world's own place. */
export function posedParts(b: GiantBody): (() => MeshData)[] {
  const near = nearBody();
  if (!near) return [];
  return PARTS.flatMap((part) => {
    const mesh = near.get(part), f = [...b.frames[part]];
    // (A hand it does not use now has no frame.)
    return mesh && f.some((v, i) => i < 11 && v !== 0) ? [() => placed(mesh, f)] : [];
  });
}
function placed(mesh: MeshData, f: readonly number[]): MeshData {
  const p = mesh.position, n = mesh.normal, position = new Float32Array(p.length), normal = new Float32Array(n.length), off = [PLACE.middle.x, 0, PLACE.middle.z];
  for (let i = 0; i < p.length; i += 3) for (let d = 0; d < 3; d++) {
    position[i + d] = f[d]! * p[i]! + f[4 + d]! * p[i + 1]! + f[8 + d]! * p[i + 2]! + f[12 + d]! + off[d]!;
    normal[i + d] = f[d]! * n[i]! + f[4 + d]! * n[i + 1]! + f[8 + d]! * n[i + 2]!;
  }
  return { ...mesh, position, normal };
}
