// R-K05 · tier 2 · Brickworks (Empire only; Home 18). A small house, a work yard of path beside it (./work-yard.lib.ts:
// 2–4 squares joined to nothing) and a Tower of one or two storeys beside the yard, not touching the house: the kiln.
// Anywhere in an Empire's world; by the water its clay is better (src/empire/lights/home/ground.ts).
//
// The house takes the role 'brickworks', the tower 'brick-kiln' (round, flat-topped, no door, smoking: J13). Sockets:
// 'work-yard' on the yard's square away from the kiln, dir toward the other; 'kiln-mouth' on the square beside the kiln,
// dir toward it. K10 draws the brick yard; src/life/lights/pieces the brickmakers, the kiln's neck and the bricks stacked.
//
// Priority 9949: before the other works, the barracks and every plain house and tower. The Tower is put there on purpose.

import { defineRule, slot } from '@/resolve/engine/api';
import { workYards, type WorkYard } from './work-yard.lib';

export default defineRule<WorkYard>({
  id: 'R-K05.brickworks',
  part: 'roles',
  tier: 2,
  priority: 9949,
  townWide: true,
  about: 'Reads: whether the world is an Empire’s (its map wider than the island); path regions of 2–4 squares; the house and the short tower beside one. Claims: both roles. Declares the work-yard and kiln-mouth sockets.',
  find(ctx) {
    return workYards(ctx, 'brickworks').map((y) => ({ anchor: ctx.facts.structures.get(y.house)!.cells[0]!, structure: y.house, data: y }));
  },
  claims: (c) => [slot.role(c.data.kiln!.tower)],
  apply(c, out) {
    const y = c.data, k = y.kiln!;
    out.role(y.house, 'brickworks');
    out.role(k.tower, 'brick-kiln');
    out.socket({ type: 'work-yard', cell: y.at, dir: y.dir, structure: y.house });
    out.socket({ type: 'kiln-mouth', cell: k.cell, dir: k.dir, structure: y.house });
  },
});
