// The opening film's small things (Slice 07): her boat and the two aboard, and the arms that stand in the water. The game's own drawings. Owner: Slice.

import { MeshBuilder, type MeshData } from '@/gen/mesh';
import { rand } from '@/core/rand';
import { assemblePerson, buildPerson, lookOf, PIECES, rigOf } from '@/parts/people/person';
import { poseOf, rigMatrices, type Pose, type PoseName } from '@/parts/people/pose';
import { pack, type Packed } from '../../films/ink/pack';
import { lanternMesh, RIG, sailMesh } from '../../sea/meshes';
import { STORM_RIG, stormHullMesh, stormMastMesh } from '../boat';

/** One of the two who come ashore (the landing's own: ../../walker.ts), in a pose. */
export function person(seed: number, i: number, still: PoseName, more: Partial<Pose> = {}, phase = 0): MeshData {
  const look = lookOf((rand(seed, 'settler', i) * 1e9) >>> 0, false), rig = rigOf(look);
  const m = rigMatrices(look, { ...poseOf(still, phase), ...more }, new Float32Array(80), 0, rig);
  const b = new MeshBuilder({ ink: `opening-${i}` });
  assemblePerson(buildPerson(look, `opening-${i}`), PIECES.map((_, k) => m.subarray(k * 16, k * 16 + 16)), b);
  return b.build();
}

export interface Boat {
  hull: Packed;
  mast: Packed;
  sail: Packed;
  lamp: Packed;
  /** Where the lantern hangs, whole, in her frame. */
  lampAt: [number, number, number];
  sailAt: [number, number, number];
  mastAt: [number, number, number];
}
export function boatOf(): Boat {
  const hull = stormHullMesh(), R = STORM_RIG, fore = 0.064;
  return {
    hull: pack([hull]), mast: pack([stormMastMesh()]), sail: pack([sailMesh()]), lamp: pack([lanternMesh()]),
    mastAt: [0, R.breakY, R.mastZ], sailAt: [0, R.breakY + R.yardUp, R.mastZ + fore], lampAt: [0, R.breakY + R.headUp, R.mastZ + fore],
  };
}
export const seats = (): [number, number, number][] => [0, 1].map((i) => [0, RIG.seat.y + 0.02, RIG.seat.z + i * 0.95]);
export const pair = (seed: number, still: PoseName, more: Partial<Pose> = {}): Packed[] => [0, 1].map((i) => pack([person(seed, i, still, more)]));
/** A length of her planking, torn off: 1 long. */
export function plank(): Packed {
  const b = new MeshBuilder({ ink: 'torn' });
  b.setColor('#8a5a35').box([-0.09, -0.02, -0.5], [0.09, 0.02, 0.32]);
  b.setColor('#a8713f').box([-0.07, -0.018, 0.3], [0.01, 0.018, 0.5]);
  return pack([b.build()]);
}
