// A lookout tower (World 11), 3 across: a small stone watchtower of blocks on a paved pad, built facing +z (the
// stamp turns it to look at the water: @/world/big/towers.ts). A tall round tower of TOWER_STOREYS at the middle
// with a stretch of wall either side of its foot (so it is crenellated on top),
// its beacon brazier on top (drawn at its `light` mark by src/life/lights/fighting/towers/towers.show.ts, with its
// people's banner at its `flag` mark), and its gun bastions on the front: one in the middle, or two at the corners,
// each two storeys of stone with a cannon on top that fights as a guarded wonder's guns do
// (src/life/lights/fighting/wonder-guns). Blasted, it breaks as any block does.
//
// Variants (@/world/big/towers.ts `variantOf`): 0 the Red Sails' with one gun, 1 with two; 2 the Grey Court's with
// one gun, 3 with two. The Red Sails build in a warm stone, the Grey Court in a cold one.

import type { Place, PlaceMark } from '@/world/big/places';
import { ofVariant, RECIPE_GROUND } from '@/world/big/towers';
import { attempt } from '../../wonders/kit';
import { makePlace } from '../lib';

export const version = 3;
const A = 3;
/**
 * The tall tower's storeys, and a bastion's. (World 10b: 8, not 5: it must read from the helm at the distance its guns
 * open on her, high over its stack or peak.)
 */
export const TOWER_STOREYS = 8;
const BASTION = 2;
/** The stone (RAMPS.stone) by people: the stamp may take the next one up for a tower (its shade). */
const STONE = { 'red-sails': 3, 'grey-court': 6 } as const;

export function make(variant: number, seed: number): Place {
  const { people, guns } = ofVariant(variant);
  const color = STONE[people];
  return makePlace(
    'lookout',
    A,
    seed,
    () => RECIPE_GROUND,
    (b): PlaceMark[] => {
      const y = RECIPE_GROUND;
      for (let f = 0; f < TOWER_STOREYS; f++) attempt(() => b.block('tower', 1, y + f, 1, { color }));
      // A stretch of curtain wall either side of its foot: the tower is a castle turret then, crenellated on top
      // (src/rules/roles/R-T02.castle-turret.rule.ts), the brazier standing inside its battlements.
      for (const x of [0, 2]) attempt(() => b.block('wall', x, y, 1, { color }));
      const bastions: [number, number][] = guns === 1 ? [[1, 2]] : [[0, 2], [2, 2]];
      for (const [x, z] of bastions) {
        for (let f = 0; f < BASTION; f++) attempt(() => b.block('tower', x, y + f, z, { color }));
        attempt(() => b.block('cannon', x, y + BASTION, z));
      }
      return [
        { kind: 'guns', x: 1, y, z: 2 },
        { kind: 'light', x: 1, y: y + TOWER_STOREYS, z: 1 },
        { kind: 'flag', x: 1, y: y + TOWER_STOREYS, z: 1 },
      ];
    },
    () => true,
  );
}
