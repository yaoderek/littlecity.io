// An outpost (World 08), a guarded place of the Red Sails: a palisade round low ground, two-storey stone gun towers
// each with a cannon on top (they fight as a guarded wonder's guns: src/life/lights/fighting/wonder-guns), a hut,
// a pier and a flagstaff (drawn by ../guarded.show.ts: their banner, hers once it is taken). A patrol sloop goes
// with it (../guarded.rules.ts). Taken when no gun stands and the sloop is struck.
//
//   0  a square fort, 18 across: the palisade a square, a tower at each corner, the gate and pier to the south.
//   1  a long mole fort, 20 across: a mole of rock along the water, its palisade down both sides, three towers.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt, styledAt } from '../../wonders/kit';
import { makePlace, oval, scatterTrees, union } from '../lib';

export const version = 1;
/** The gun towers' stone (RAMPS.stone) and the hut's walls (RAMPS.wall: brick). */
const STONE = 6, BRICK = 2;

/** A gun tower: two storeys of stone at (x, z), a cannon on top. */
function gunTower(b: Parameters<Parameters<typeof makePlace>[4]>[0], x: number, z: number): void {
  const y = b.ground(x, z);
  if (y === 0) return;
  for (let f = 0; f < 2; f++) attempt(() => b.block('tower', x, y + f, z, { color: STONE }));
  attempt(() => b.block('cannon', x, y + 2, z));
}

function square(seed: number): Place {
  const A = 18;
  return makePlace(
    'outpost',
    A,
    seed,
    oval(9, 8, 8, 7.4, 1, 2),
    (b, roll): PlaceMark[] => {
      const [x0, z0, x1, z1] = [4, 3, 13, 12];
      // The palisade, a gate in its south side.
      for (let x = x0; x <= x1; x++) {
        attempt(() => b.fenceEdge(x, z0, 'N'));
        if (x !== 8 && x !== 9) attempt(() => b.fenceEdge(x, z1, 'S'));
      }
      for (let z = z0; z <= z1; z++) {
        attempt(() => b.fenceEdge(x0, z, 'W'));
        attempt(() => b.fenceEdge(x1, z, 'E'));
      }
      for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]] as const) gunTower(b, x, z);
      // The hut, by the flag.
      const hy = b.ground(7, 6);
      attempt(() => styledAt(b, 7, hy, 6, 3, BRICK));
      attempt(() => styledAt(b, 8, hy, 6, 3, BRICK));
      // The pier, out from the gate.
      let pz = z1 + 1;
      while (pz < A - 1 && b.ground(9, pz) > 0) pz++;
      for (let z = pz; z < Math.min(A, pz + 4); z++) attempt(() => b.block('dock', 9, 0, z));
      scatterTrees(b, roll, 0.35, (x, z) => x >= x0 - 1 && x <= x1 + 1 && z >= z0 - 1 && z <= z1 + 1);
      return [
        { kind: 'guns', x: 9, y: b.ground(9, 8), z: 8 },
        { kind: 'flag', x: 10, y: b.ground(10, 9), z: 9 },
        { kind: 'pier', x: 9, y: 0, z: Math.min(A - 1, pz + 4) },
      ];
    },
    (x, z, h) => h > 1 && (x + z * 3) % 4 === 0,
  );
}

function mole(seed: number): Place {
  const A = 20;
  const land = union(oval(10, 10, 9.4, 3.2, 1, 2), oval(4, 10, 3, 4.5, 1, 2), oval(16, 10, 3, 4.5, 1, 2));
  return makePlace(
    'outpost',
    A,
    seed,
    land,
    (b, roll): PlaceMark[] => {
      const [x0, x1, z0, z1] = [3, 17, 8, 12];
      for (let x = x0; x <= x1; x++) {
        if (b.ground(x, z0) > 0) attempt(() => b.fenceEdge(x, z0, 'N'));
        if (b.ground(x, z1) > 0 && x !== 10) attempt(() => b.fenceEdge(x, z1, 'S'));
      }
      for (const [x, z] of [[3, 10], [10, 9], [17, 10]] as const) gunTower(b, x, z);
      const hy = b.ground(7, 10);
      attempt(() => styledAt(b, 7, hy, 10, 3, BRICK));
      let pz = z1 + 1;
      while (pz < A - 1 && b.ground(10, pz) > 0) pz++;
      for (let z = pz; z < Math.min(A, pz + 4); z++) attempt(() => b.block('dock', 10, 0, z));
      scatterTrees(b, roll, 0.3, (x, z) => z >= z0 - 1 && z <= z1 + 1 && x >= x0 && x <= x1);
      return [
        { kind: 'guns', x: 10, y: b.ground(10, 10), z: 10 },
        { kind: 'flag', x: 13, y: b.ground(13, 10), z: 10 },
        { kind: 'pier', x: 10, y: 0, z: Math.min(A - 1, pz + 4) },
      ];
    },
    (x, z, h) => h > 1 && (x * 3 + z) % 5 === 0,
  );
}

export function make(variant: number, seed: number): Place {
  return variant === 1 ? mole(seed) : square(seed);
}
