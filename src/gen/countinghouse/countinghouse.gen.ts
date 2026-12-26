// The Counting house (Home 38; Empire only): drawn in @/parts/lights/earners.ts, the way its squares run. Its people, its smoke
// and its coming down are src/life/lights/home/earners/earners.show.ts's. Owner: Home.

import { type Dir4 } from '@/core/grid';
import { compose, rotationY, translation } from '@/core/mat4';
import { wholeFirst } from '@/core/whole';
import { defineGenerator } from '@/gen/api';
import { MeshBuilder } from '@/gen/mesh';
import { drawEarner, earnerFrame } from '@/parts/lights/earners';

export default defineGenerator({
  kind: 'countinghouse',
  build(s, plan) {
    const b = new MeshBuilder({ ink: s.id });
    const at = plan.world.blocks.get(s.cells[0]!);
    if (at) {
      const f = earnerFrame('countinghouse', wholeFirst('countinghouse', s.cells[0]!, at.color, at.rot as Dir4), at.rot as Dir4);
      b.at(compose(translation(f.x, f.y, f.z), rotationY(f.yaw)), () => drawEarner.countinghouse(b));
    }
    return { mesh: b.build(), anchors: {} };
  },
});
