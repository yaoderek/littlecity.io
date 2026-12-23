// The Quarry laid whole (Home 19b; Empire only): drawn in @/parts/lights/whole-works.ts, the way its squares run.
//
// Reads: the structure's blocks (cell, colour: which square it is, rot), the rock behind it. What moves, and what its levels add, is
// src/life/lights/pieces/yards.system.ts's. Owner: Home.

import { DIR4, keyX, keyY, keyZ, type Dir4 } from '@/core/grid';
import { rotationY, translation, compose } from '@/core/mat4';
import { wholeFirst } from '@/core/whole';
import { defineGenerator } from '@/gen/api';
import { groundAt } from '@/gen/floor/sheet';
import { MeshBuilder } from '@/gen/mesh';
import { drawQuarry, wholeFrame } from '@/parts/lights/whole-works';

export default defineGenerator({
  kind: 'quarry',
  build(s, plan) {
    const b = new MeshBuilder({ ink: s.id });
    const at = plan.world.blocks.get(s.cells[0]!);
    if (at) {
      const rot = at.rot as Dir4, first = wholeFirst('quarry', s.cells[0]!, at.color, rot), f = wholeFrame(first, rot);
      // (The rock stands behind its second square.)
      const rise = groundAt(plan, keyX(first) + DIR4[rot][0] * 2, keyZ(first) + DIR4[rot][1] * 2) - keyY(first);
      b.at(compose(translation(f.x, f.y, f.z), rotationY(f.yaw)), () => drawQuarry(b, rise));
    }
    return { mesh: b.build(), anchors: {} };
  },
});
