// R-K06 · tier 1 · Brickworks and Factory (Empire only; Home 19). Each is laid whole from the Build bar and is one piece on
// several squares (src/core/whole.ts), so there is nothing to recognise: a whole one takes the role of its name. One that
// has lost a square (an old save mended by hand, a town cut at its edge) takes none and makes nothing.
//
// The brickworks of Home 18, a small house with a yard and a kiln, is still R-K05's.

import { isWhole, wholeSize } from '@/core/whole';
import { defineRule, type Candidate } from '@/resolve/engine/api';

export default defineRule<'brickworks' | 'factory'>({
  id: 'R-K06.whole-works',
  part: 'roles',
  tier: 1,
  priority: 3968,
  about: 'Reads: nothing but the Brickworks or the Factory itself. Claims: its role.',
  find({ facts }) {
    const out: Candidate<'brickworks' | 'factory'>[] = [];
    for (const s of facts.structures.values()) if (isWhole(s.kind) && s.cells.length === wholeSize(s.kind)) out.push({ anchor: s.cells[0]!, structure: s.id, data: s.kind });
    return out;
  },
  apply(c, out) {
    out.role(c.structure!, c.data);
  },
});
