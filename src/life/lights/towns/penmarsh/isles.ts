// Penmarsh's own islands (World 21, part 2), each one thing: the marsh with its huts on legs, the orchard in its rows, and
// the old mill on its islet. Low, green and wet where Haverstock's are rock and wood. Owner: World.
//
// Each is drawn with its front to the north, as the town is (src/world/big/near-places.ts).

import { MAT } from '@/core/world';
import type { TownBuilder } from '@/scenario/builder';
import type { NearPlace } from '@/world/big/near-places';
import { makePlace } from '../../places/lib';
import { attempt, each, styledAt } from '../../wonders/kit';

const BLUE = [5, 1], STRAW = [5, 2];

const soft = (cx: number, cz: number, rx: number, rz: number, k: number) => (x: number, z: number): number => {
  const a = Math.atan2(z - cz, x - cx);
  return 1 - Math.hypot((x - cx) / rx, (z - cz) / rz) + 0.07 * Math.sin(a * 3 + k) + 0.045 * Math.sin(a * 7 + k * 2.3);
};
const near = (x: number, z: number, cx: number, cz: number, r: number): boolean => Math.hypot(x - cx, z - cz) <= r;
const house = (b: TownBuilder, x: number, z: number, [color, style]: readonly number[], floors = 1): void => {
  const y = b.ground(x, z);
  for (let f = 0; f < floors; f++) attempt(() => styledAt(b, x, y + f, z, style!, color!));
};
const tree = (b: TownBuilder, x: number, z: number): void => {
  const c = b.cell(x, b.ground(x, z), z);
  // (Not on the sand: a palm grows there, and this is a cold green shore.)
  if (b.ground(x, z) > 0 && b.terrain.material[x + z * Math.round(Math.sqrt(b.terrain.material.length))] !== MAT.sand && !b.world.blocks.has(c) && !b.world.floors.has(c)) attempt(() => b.put('tree', x, z));
};

/** The marsh, 22 across: flat green banks cut by winding water with reeds along it, a boardwalk over them, three huts, nets out to dry. */
export function marsh(): NearPlace {
  const isle = soft(11, 11, 9.4, 7.4, 1.7);
  const creek = (x: number, z: number): boolean => Math.abs(z - (10.6 + 1.7 * Math.sin(x * 0.55))) < 0.75 || (z < 11 && Math.abs(x - (7 + 0.9 * Math.sin(z * 0.8))) < 0.6) || (z > 11 && Math.abs(x - (15 + Math.sin(z * 0.7))) < 0.6);
  const p = makePlace('the marsh', 22, 0x3a25, (x, z) => (isle(x, z) <= 0 || creek(x, z) ? 0 : 1), (b, roll) => {
    // The boardwalk, from the landing on its near side over every creek to the far bank.
    each(11, 2, 11, 16, (x, z) => void (b.ground(x, z) === 0 ? attempt(() => b.block('dock', x, 0, z)) : attempt(() => b.path(x, z))));
    attempt(() => b.block('dock', 10, 0, 2));
    for (const [x, z] of [[12, 7], [10, 13], [12, 14]] as const) if (b.ground(x, z) > 0) house(b, x, z, STRAW);
    // Reeds down both banks of every creek (a garden by water grows them), broken here and there where a boat is hauled over.
    each(2, 3, 19, 18, (x, z) => {
      if (b.ground(x, z) > 0 && isle(x, z) > 0.14 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => b.ground(x + dx!, z + dz!) === 0) && !b.world.blocks.has(b.cell(x, 1, z)) && !b.world.floors.has(b.cell(x, 1, z)) && roll() < 0.8) attempt(() => b.garden(x, z));
    });
    for (const [x, z] of [[5, 13], [17, 9], [16, 14], [6, 14], [18, 12], [4, 11], [9, 16]] as const) tree(b, x, z);
    return [];
  });
  return {
    ...p,
    middle: { x: 11, z: 11 }, lit: [{ x: 11, z: 11, r: 11 }],
    things: [
      { kind: 'nets', x: 14.6, z: 6.8, n: 3, look: 1 }, { kind: 'nets', x: 8.6, z: 6.4, n: 2 }, { kind: 'rack', x: 13.6, z: 8.2, n: 2 },
      { kind: 'afloat', x: 9.7, z: 3.4, yaw: 0.1, look: 1 }, { kind: 'afloat', x: 7.4, z: 11, yaw: 1.3, look: 4 }, { kind: 'boat', x: 16.4, z: 6.6, yaw: 2.7, look: 0 }, { kind: 'lamp', x: 11.3, z: 2.3 },
    ],
    gleams: [{ x: 11.3, z: 1.9, long: 2.6, wide: 0.34 }],
  };
}

/** The orchard, 20 across: trees in rows over an easy green slope, the grower's long house under straw, a jetty for the fruit. */
export function orchard(): NearPlace {
  const isle = soft(10, 11, 8.4, 7.2, 3.3);
  const p = makePlace('the orchard', 20, 0x0a99, (x, z) => (isle(x, z) <= 0 ? 0 : z < 7 ? 1 : Math.min(3, 1 + Math.floor((z - 5) / 3), 1 + Math.floor(isle(x, z) / 0.13))), (b) => {
    let z = 10;
    while (z > 0 && b.ground(10, z) > 0) z--;
    each(10, z - 1, 10, z, (x, q) => void attempt(() => b.block('dock', x, 0, q)));
    attempt(() => b.path([10, z + 1], [10, 8]));
    for (const x of [11, 12, 13]) house(b, x, 8, STRAW, x === 11 ? 2 : 1);
    attempt(() => b.garden(7, 8, 9, 8));
    // (Every second column, rank behind rank: planted, not wild.)
    for (let q = 7; q <= 17; q += 2) for (let x = 3; x <= 17; x += 2) if (isle(x, q) > 0.12 && !(q < 10 && x > 6 && x < 15)) tree(b, x, q);
    for (let x = 4; x <= 8; x++) attempt(() => b.fenceEdge(x, 7, 'N'));
    return [];
  });
  return { ...p, middle: { x: 10, z: 11 }, lit: [{ x: 10, z: 11, r: 10 }], things: [{ kind: 'goods', x: 11.6, z: 6.8, look: 1 }, { kind: 'boat', x: 7.2, z: 5.6, yaw: 2.8, look: 3 }, { kind: 'lamp', x: 10.7, z: 3.6 }], gleams: [{ x: 10.7, z: 2.6, long: 2.4, wide: 0.34 }] };
}

/** The old mill, 14 across: alone on a green cone in the water, a cottage at its foot and a wheat patch behind. */
export function millIslet(): NearPlace {
  const isle = soft(7, 7.5, 5.2, 4.8, 0.4);
  const p = makePlace('the old mill', 16, 0x3177, (x, z) => (isle(x, z) <= 0 ? 0 : near(x, z, 7, 8, 1.2) ? 3 : isle(x, z) > 0.32 ? 2 : 1), (b) => {
    attempt(() => b.stack('windmill', 7, 8, { floors: 3 }));
    house(b, 9, 7, BLUE);
    house(b, 10, 7, BLUE);
    each(6, 1, 6, 2, (x, z) => void attempt(() => b.block('dock', x, 0, z)));
    attempt(() => b.path([6, 3], [6, 6]));
    each(5, 9, 9, 10, (x, z) => void (b.ground(x, z) >= 2 && attempt(() => b.garden(x, z))));
    for (const [x, z] of [[4, 8], [10, 10], [4, 6]] as const) tree(b, x, z);
    return [];
  });
  return { ...p, middle: { x: 7, z: 7 }, lit: [{ x: 7, z: 7, r: 8 }], things: [{ kind: 'hay', x: 8.5, z: 9.6 }, { kind: 'boat', x: 9.6, z: 4.7, yaw: 2.7, look: 5 }, { kind: 'stack', x: 13, z: 9.4, look: 2 }], gleams: [{ x: 9.5, z: 3, long: 1.8, wide: 0.8 }] };
}
