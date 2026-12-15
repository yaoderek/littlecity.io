// A sea stack, and a natural arch (World card K2). Owner: World.
//
// Pillars of warm rock standing sheer out of the sea, a little green on their tops and the birds' white on their
// rims (stone pieces, the palest of the stone ramp). Variant 0 is one stack, 12 across, with a low stump beside it.
// Variant 1 is two stacks, 9 and 8 across, joined high over the water by a natural arch of pale sandstone she sails
// under: the passage between them is open water ARCH_GAP wide, and nothing of the arch is under OVERHEAD (12) over
// it, so a hull passes (src/empire/voyage/solid.ts).
//
// Their land is 10 high, not the card's 14: the ground's mesh draws no level over 10 (src/gen/terrain/terrain.gen.ts
// MAX_LEVEL), so land higher is drawn at 10 and whatever stands on it floats (seen in the built game). The arch rises
// over that from stone shoulders on the stacks' inner edges, its top flat at 16, its underside curved.
//
// How the arch stands: the stacks are land; the shoulders are stone from the land up; the arch is stone laid column
// by column across the gap, its underside rising from level 12 at each shoulder to its crown, each column's lowest
// stone beside a column that stands on something (src/resolve/supports.ts S2: a bracket, never a post), so nothing
// grows a post into the passage. Two warm tones in bands, a level each, as sandstone lies.
//
// Its `pier` mark is the passage's mouth on one side (where her boat lies to sail under it); `find` the passage's
// middle under the crown (the far draw and the said-line read it: ./stack.show.ts).

import type { Place, PlaceMark } from '@/world/big/places';
import type { TownBuilder } from '@/scenario/builder';
import { attempt } from '../../wonders/kit';
import { makePlace } from '../lib';

export const version = 1;

/** The stacks' land: their tops (a rim a level under), the rocky foot ledge round them. 10: the highest drawn. */
const TOP = 10, FOOT = 1;
/** Variant 1's map, the gap between its stacks (open water columns), and the arch's depth (columns, along the passage):
 * 3 deep and its shoulders a column, so it is under 150 pieces, an ordinary place (src/world/big/regions/places.test.ts). */
const A1 = 28, ARCH_GAP = 7, ARCH_DEEP = 3;
/** The arch's underside over each column of the gap (from one face to the other), and the level over its top. */
const SOFFIT = [12, 13, 14, 15, 14, 13, 12] as const;
const CROWN = [16, 16, 16, 16, 16, 16, 16] as const;
/** The shoulders' tops (the level over them), from the stack's face inward: as high as the arch, so its top runs flat
 * from stack to stack (a top stepped a level a column is drawn as a stair of terraces, not as rock). */
const SHOULDER = [16] as const;
/** The stone ramp's tones: the sandstone's two bands (a level each), the birds' white. In bands, each level is its
 * own mass a level tall: one tone would merge into one tall mass, and a tall one is drawn as a castle keep, with
 * battlements and arrow slits (src/rules/roles/R-M03.keep.rule.ts), or a stepped one as a grand stair (R-M04). */
const BAND = [6, 3] as const, WHITE = 0;
const sand = (y: number): number => BAND[y % 2]!;

/** A sheer pillar: a rounded square (a superellipse) of land TOP high, its rim a level lower, a rock ledge at its foot. */
function pillar(cx: number, cz: number, rx: number, rz: number, top = TOP): (x: number, z: number) => number {
  return (x, z) => {
    const d = Math.pow(Math.abs((x + 0.5 - cx) / rx), 4) + Math.pow(Math.abs((z + 0.5 - cz) / rz), 4);
    if (d <= 0.62) return top;
    if (d <= 1) return top - 1;
    return d <= 1.9 && (x * 7 + z * 13) % 5 < 3 ? FOOT : 0;
  };
}

const highest =
  (...fs: ((x: number, z: number) => number)[]) =>
  (x: number, z: number): number =>
    Math.max(...fs.map((f) => f(x, z)));

/** Its top is grass (a little green), the rest rock: the rim and every side. */
const rocky = (top: number) => (_x: number, _z: number, h: number) => h < top;

/** A few pines on a stack's top, and the birds' white on its rim: a pale stone here and there on the edge. */
function crown(b: TownBuilder, roll: () => number, x0: number, z0: number, x1: number, z1: number, top: number): void {
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const h = b.ground(x, z);
      if (h === top && roll() < 0.1) attempt(() => b.block('tree', x, h, z));
      else if (h === top - 1 && roll() < 0.3) attempt(() => b.block('marble', x, h, z, { color: WHITE }));
    }
  }
}

export function make(variant: number, seed: number): Place {
  if (variant % 2 === 0) {
    const A = 16;
    return makePlace('sea stack', A, seed, highest(pillar(7, 8, 5.2, 4.8), pillar(12.5, 11.5, 2, 2, 6)), (b, roll): PlaceMark[] => {
      crown(b, roll, 1, 1, A - 2, A - 2, TOP);
      return [{ kind: 'pier', x: 7, y: 0, z: 15 }];
    }, rocky(TOP));
  }
  // Variant 1: stack A west (x 2 to 10), the gap (x 11 to 17), stack B east (x 18 to 25); the passage runs along z.
  const g0 = 11, mid = 14, z0 = mid - 1;
  const stacks = highest(pillar(6.5, mid, 4.6, 5.2), pillar(22, mid, 4.1, 4.6));
  // The passage is open water its whole length: no ledge in the gap's columns.
  const land = (x: number, z: number): number => (x >= g0 && x < g0 + ARCH_GAP ? 0 : stacks(x, z));
  return makePlace('sea arch', A1, seed, land, (b, roll): PlaceMark[] => {
    // The shoulders: stone from each stack's land up, highest at its face, stepping down onto its top.
    for (let i = 0; i < SHOULDER.length; i++)
      for (const x of [g0 - 1 - i, g0 + ARCH_GAP + i])
        for (let z = z0; z < z0 + ARCH_DEEP; z++)
          for (let y = b.ground(x, z); y < SHOULDER[i]!; y++) attempt(() => b.block('marble', x, y, z, { color: sand(y) }));
    // The arch: each column of the gap from its underside to its top; the springs first, so each column's lowest
    // stone has its outer neighbour standing.
    const order = [0, 6, 1, 5, 2, 4, 3];
    for (const k of order) {
      for (let z = z0; z < z0 + ARCH_DEEP; z++) {
        for (let y = SOFFIT[k]!; y < CROWN[k]!; y++) attempt(() => b.block('marble', g0 + k, y, z, { color: sand(y) }));
      }
    }
    // The birds' white along the arch's crown, and on the stacks.
    for (let k = 2; k <= 4; k++) if (roll() < 0.6) attempt(() => b.block('marble', g0 + k, CROWN[k]!, z0 + 1 + (k % 2), { color: WHITE }));
    crown(b, roll, 1, 1, A1 - 2, A1 - 2, TOP);
    return [
      { kind: 'pier', x: mid, y: 0, z: A1 - 1 },
      { kind: 'find', x: mid, y: 0, z: mid },
    ];
  }, rocky(TOP));
}

/** (For the tests and the show) the arch's passage on its own map: the gap's columns, its depth, the lowest stone over it. */
export const PASSAGE = { x0: 11, x1: 11 + ARCH_GAP - 1, z0: 13, z1: 15, under: Math.min(...SOFFIT), top: Math.max(...CROWN), land: TOP } as const;
