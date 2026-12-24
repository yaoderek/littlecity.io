// The Boatyard's house laid whole (Sea 43; Empire only): drawn in @/parts/lights/boatyard.ts, its open front to the water.
//
// Reads: the structure's blocks (cell, colour: which square it is, rot). What is set out on the Docks built onto it is
// src/life/lights/sea/boatyard/boatyard.show.ts's. Owner: Sea.

import { type Dir4 } from '@/core/grid';
import { compose, rotationY, translation } from '@/core/mat4';
import { wholeFirst } from '@/core/whole';
import { defineGenerator } from '@/gen/api';
import { MeshBuilder } from '@/gen/mesh';
import { drawBoatyard } from '@/parts/lights/boatyard';
import { wholeFrame } from '@/parts/lights/whole-works';

export default defineGenerator({
  kind: 'boatyard',
  build(s, plan) {
    const b = new MeshBuilder({ ink: s.id });
    const at = plan.world.blocks.get(s.cells[0]!);
    if (at) {
      const f = wholeFrame(wholeFirst('boatyard', s.cells[0]!, at.color, at.rot as Dir4), at.rot as Dir4);
      b.at(compose(translation(f.x, f.y, f.z), rotationY(f.yaw)), () => drawBoatyard(b));
    }
    return { mesh: b.build(), anchors: {} };
  },
});
