// The Factory laid whole (Home 19; Empire only): drawn in @/parts/lights/whole-works.ts, the way its squares run.
//
// Reads: the structure's blocks (cell, colour: which square it is, rot). What moves, and what its levels add, is
// src/life/lights/pieces/yards.system.ts's. Owner: Home.

import { type Dir4 } from '@/core/grid';
import { rotationY, translation, compose } from '@/core/mat4';
import { wholeFirst } from '@/core/whole';
import { defineGenerator } from '@/gen/api';
import { MeshBuilder } from '@/gen/mesh';
import { drawFactory, FACTORY_X, wholeFrame } from '@/parts/lights/whole-works';

export default defineGenerator({
  kind: 'factory',
  build(s, plan) {
    const b = new MeshBuilder({ ink: s.id });
    const at = plan.world.blocks.get(s.cells[0]!);
    if (at) {
      const f = wholeFrame(wholeFirst('factory', s.cells[0]!, at.color, at.rot as Dir4), at.rot as Dir4);
      b.at(compose(translation(f.x, f.y, f.z), rotationY(f.yaw), translation(FACTORY_X, 0, 0)), () => drawFactory(b));
    }
    return { mesh: b.build(), anchors: {} };
  },
});
