// R-C01 · tier 1 · Cannon (Empire only, design 7; pieces owner).
//
//   every gun of the town's (Fighting 40: what a Cannon grows into, the Mortar: src/core/guns.ts)
//                    → the role 'cannon', and a tag aim:<0–15>: its muzzle turned toward the
//                      nearest open sea, or (Home 40) the way she turned it (src/rules/roles/cannon-aim.ts), wherever it stands: the
//                      ground, a tower or keep, a quay, a lighthouse gallery
//
// Declares the 'cannon-muzzle' socket; the cannon generator gives its frame. A generator sees only
// its own cell and its neighbours, so the aim (which reads the whole island's water) is pinned here.

import { key } from '@/core/grid';
import { isGun } from '@/core/guns';
import { defineRule, type Candidate } from '@/resolve/engine/api';
import { aimTag, muzzleSocketId, seaAim } from './cannon-aim';

export default defineRule<{ aim: number }>({
  id: 'R-C01.cannon',
  part: 'roles',
  tier: 1,
  priority: 3980,
  about: 'Reads: the terrain’s open water, blocks at sea level. Claims: the cannon’s role. Tags its aim toward the nearest open sea; declares its muzzle socket.',
  find({ facts }) {
    const out: Candidate<{ aim: number }>[] = [];
    for (const s of facts.structures.values()) {
      if (!isGun(s.kind)) continue;
      const cell = s.cells[0]!, front = facts.world.blocks.get(cell)?.front;
      out.push({ anchor: cell, structure: s.id, data: { aim: front ? (front - 1) * 4 : seaAim(facts.terrain, cell, (x, z) => facts.kinds.has(key(x, 0, z))) } });
    }
    return out;
  },
  apply(c, out) {
    out.role(c.structure!, 'cannon');
    out.tag(c.structure!, aimTag(c.data.aim));
    out.socket({ id: muzzleSocketId(c.anchor), type: 'cannon-muzzle', name: 'muzzle', cell: c.anchor, structure: c.structure });
  },
});
