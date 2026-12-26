// R-K06 · tier 1 · Brickworks, Factory, Sawpit, Quarry, and the five that earn (Empire only; Home 19, 19b, 38). Each is laid whole from the Build bar and is one piece on
// several squares (src/core/whole.ts), so there is nothing to recognise: a whole one takes the role of its name. One that
// has lost a square (an old save mended by hand, a town cut at its edge) takes none and makes nothing.
//
// The brickworks of Home 18, a small house with a yard and a kiln, is still R-K05's; Stage 4's quarry
// and sawpit, a cottage with a yard, R-K01's and R-K02's. (A Sawpit is laid by trees and a Quarry at a rock face,
// src/ui/lights/works/stamp.ts; once it stands it works on.)

import { isBlockWorks, isEarner, wholeSize, type BlockWorks, type EarnerKind } from '@/core/whole';
import { defineRule, type Candidate } from '@/resolve/engine/api';

export default defineRule<BlockWorks | EarnerKind>({
  id: 'R-K06.whole-works',
  part: 'roles',
  tier: 1,
  priority: 3968,
  about: 'Reads: nothing but the works itself. Claims: its role.',
  find({ facts }) {
    const out: Candidate<BlockWorks | EarnerKind>[] = [];
    for (const s of facts.structures.values()) if ((isBlockWorks(s.kind) || isEarner(s.kind)) && s.cells.length === wholeSize(s.kind)) out.push({ anchor: s.cells[0]!, structure: s.id, data: s.kind });
    return out;
  },
  apply(c, out) {
    out.role(c.structure!, c.data);
  },
});
