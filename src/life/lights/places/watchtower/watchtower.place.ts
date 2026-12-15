// A fallen watchtower (World 07), 8 across: a tower of stone on a rock in the sea, its top broken. Variant 0 is
// ruined: E alongside, its stones and the reeve's purse (blocks and gold), once. (World 08) Variant 1 is armed: the
// tower whole with a cannon on top, a guarded place (its `guns` mark) that fights as a guarded wonder's guns do;
// blasted, its wreckage floats (src/life/lights/fighting/wreckage).

import type { Place, PlaceMark } from '@/world/big/places';
import { attempt } from '../../wonders/kit';
import { broken, makePlace, oval } from '../lib';

export const version = 2;
const A = 8;

export function make(variant: number, seed: number): Place {
  return makePlace(
    'watchtower',
    A,
    seed,
    oval(4, 4, 2.6, 2.6, 1, 2),
    (b): PlaceMark[] => {
      const y = b.ground(4, 4);
      for (let f = 0; f < 3; f++) attempt(() => b.block('tower', 4, y + f, 4));
      if (variant === 0) {
        broken(b, 4, y + 2, 4, 2);
        broken(b, 4, y + 1, 4, 1);
      }
      if (variant === 1) {
        attempt(() => b.block('cannon', 4, y + 3, 4));
        return [
          { kind: 'guns', x: 4, y, z: 4 },
          { kind: 'pier', x: 4, y: 0, z: 7 },
        ];
      }
      return [
        { kind: 'find', x: 4, y, z: 5 },
        { kind: 'pier', x: 4, y: 0, z: 7 },
      ];
    },
    (_x, _z, h) => h > 0,
  );
}
