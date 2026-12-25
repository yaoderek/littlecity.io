// The opening film's small things (Slice 07): her boat and the two aboard, the stacks, a ship of the fleets. The game's own drawings. Owner: Slice.

import { mergeMeshes, MeshBuilder, PATTERN, transformMesh, type MeshData } from '@/gen/mesh';
import { rand } from '@/core/rand';
import { assemblePerson, buildPerson, lookOf, PIECES, rigOf } from '@/parts/people/person';
import { poseOf, rigMatrices, type Pose, type PoseName } from '@/parts/people/pose';
import { hash } from '../../films/ink/maths';
import { pack, type Packed } from '../../films/ink/pack';
import { stackRadius } from '../../films/ink/shapes';
import { lanternMesh, RIG, sailMesh } from '../../sea/meshes';
import { lengthMesh } from '../../fighting/serpent/serpent.meshes';
import { STORM_RIG, stormHullMesh, stormMastMesh } from '../boat';

const at = (x: number, y: number, z: number): number[] => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];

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

/** A ship of the fleets, seen small: her hull and two sails. */
export function ship(): Packed {
  stormHullMesh();
  const R = STORM_RIG;
  return pack([mergeMeshes([stormHullMesh(), stormMastMesh(), transformMesh(sailMesh(), at(0, R.breakY + R.yardUp + 0.1, R.mastZ + 0.05))])]);
}

/** A stack of rock out of the sea, 1 high, grass on its crown. */
export function stack(look: number): Packed {
  const b = new MeshBuilder({ ink: `stack-${look}` }), rows = 34, seg = 26;
  const p = (j: number, i: number): [number, number, number] => {
    const y = j / rows, a = (i / seg) * Math.PI * 2, r = stackRadius(look, y, a) * (y > 0.965 ? 0.8 : 1);
    return [Math.cos(a) * r + 0.09 * Math.sin(y * 2.4 + look), y, Math.sin(a) * r + 0.07 * Math.sin(y * 2 + look * 2)];
  };
  const stone = ['#c8b59c', '#b8a288', '#d6c4a8'];
  for (let j = 0; j < rows; j++) {
    const y = j / rows, green = y > 0.9;
    b.setColor(green ? '#9bcd76' : stone[Math.floor(hash(look, Math.floor(y * 14)) * 3)]!).setPattern(green ? PATTERN.grass : PATTERN.rock).setInk(green ? 'top' : `band-${Math.floor(y * 14)}`);
    for (let i = 0; i < seg; i++) b.quad(p(j + 1, i), p(j + 1, i + 1), p(j, i + 1), p(j, i));
  }
  b.setColor('#b9dc94').setPattern(PATTERN.grass).setInk('crown');
  const c: [number, number, number] = [0.09 * Math.sin(2.4 + look), 1.015, 0.07 * Math.sin(2 + look * 2)];
  for (let i = 0; i < seg; i++) b.tri(c, p(rows, i + 1), p(rows, i));
  return pack([b.build()]);
}

/** One length of the sea serpent. */
export const serpent = (): Packed => pack([lengthMesh(0.96, 1, 0)]);
