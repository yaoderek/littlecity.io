// The Runway laid whole (Fighting 48; Empire only): drawn in @/parts/lights/planes/runway.ts, its strip the way its squares run.
// The plane that stands on it is src/life/lights/sky's. Owner: Fighting.

import { type Dir4 } from '@/core/grid';
import { compose, rotationY, translation } from '@/core/mat4';
import { wholeFirst } from '@/core/whole';
import { defineGenerator } from '@/gen/api';
import { MeshBuilder } from '@/gen/mesh';
import { drawRunway } from '@/parts/lights/planes/runway';
import { wholeFrame } from '@/parts/lights/whole-works';

export default defineGenerator({
  kind: 'runway',
  build(s, plan) {
    const b = new MeshBuilder({ ink: s.id });
    const at = plan.world.blocks.get(s.cells[0]!);
    if (at) {
      const f = wholeFrame(wholeFirst('runway', s.cells[0]!, at.color, at.rot as Dir4), at.rot as Dir4);
      // (Drawn round the strip's middle line: one square to the right of its first.)
      b.at(compose(translation(f.x, f.y, f.z), compose(rotationY(f.yaw), translation(-1, 0, 0))), () => drawRunway(b));
    }
    return { mesh: b.build(), anchors: {} };
  },
});
