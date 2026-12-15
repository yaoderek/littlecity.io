// A wreck on a reef (World 07), 12 across: a broken hull of planks (dock pieces) half sunk on two rocks, her mast
// down across it. Its one thing: E alongside, her salvage (blocks), once. (World 08) Variant 1 is a burnt galley:
// longer and lower, her planks the darkest wood and burnt (charred, by fire), oars' stumps along her sides.

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt } from '../../wonders/kit';
import { packRuin } from '@/world/damage';
import { broken, makePlace } from '../lib';

export const version = 2;
/** The darkest wood (RAMPS.wood), charred by the fire on top. */
const CHAR = 7;
const A = 12;

function galley(seed: number): Place {
  const reef = (x: number, z: number): boolean => (x >= 2 && x <= 3 && z >= 8 && z <= 9) || (x >= 9 && x <= 10 && z === 3);
  return makePlace(
    'wreck',
    A,
    seed,
    (x, z) => (reef(x, z) ? 1 : 0),
    (b): PlaceMark[] => {
      const hull: [number, number][] = [[1, 6], [10, 6]];
      for (let x = 2; x <= 9; x++) hull.push([x, 5], [x, 7]);
      for (const [x, z] of hull) attempt(() => b.block('dock', x, 0, z, { color: CHAR }));
      // Burnt to the waterline, the bow and stern worst.
      for (const [x, z] of hull) {
        const stage = x <= 2 || x >= 9 ? 3 : (x + z) % 3 === 0 ? 2 : 1;
        attempt(() => b.edit({ type: 'setRuin', cell: b.cell(x, 0, z), ruin: packRuin({ stage, cause: 'fire' }) }));
      }
      // Her oars' stumps, along both sides.
      for (let x = 3; x <= 8; x += 2) {
        attempt(() => b.fenceEdge(x, 5, 'N', 'fence', 1));
        attempt(() => b.fenceEdge(x, 7, 'S', 'fence', 1));
      }
      return [{ kind: 'find', x: 5, y: 0, z: 6 }];
    },
    (_x, _z, h) => h > 0,
  );
}

export function make(variant: number, seed: number): Place {
  if (variant === 1) return galley(seed);
  const reef = (x: number, z: number): boolean => (x >= 3 && x <= 4 && z >= 8 && z <= 9) || (x === 9 && z === 3);
  return makePlace(
    'wreck',
    A,
    seed,
    (x, z) => (reef(x, z) ? 1 : 0),
    (b): PlaceMark[] => {
      const hull: [number, number][] = [[2, 6], [9, 6]];
      for (let x = 3; x <= 8; x++) hull.push([x, 5], [x, 7]);
      for (const [x, z] of hull) attempt(() => b.block('dock', x, 0, z));
      // The stern half gone under, the bow broken.
      for (const [x, z] of [[7, 5], [8, 7], [9, 6]] as const) broken(b, x, 0, z, 2);
      for (let x = 4; x <= 7; x++) attempt(() => b.fenceEdge(x, 5, 'S', 'fence', 1));
      return [{ kind: 'find', x: 5, y: 0, z: 6 }];
    },
    (_x, _z, h) => h > 0,
  );
}
