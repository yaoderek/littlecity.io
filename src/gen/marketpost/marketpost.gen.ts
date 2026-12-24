// The Market post (Home 18, 30; Empire only): the stall and the post of its scales (@/parts/lights/market-post.ts). The beam,
// its pans and the keeper are src/life/lights/home/market/market.show.ts's. Owner: Home.

import { type Dir4 } from '@/core/grid';
import { compose, rotationY, translation } from '@/core/mat4';
import { wholeFirst } from '@/core/whole';
import { defineGenerator } from '@/gen/api';
import { MeshBuilder } from '@/gen/mesh';
import { drawMarketPost } from '@/parts/lights/market-post';
import { wholeFrame } from '@/parts/lights/whole-works';

export default defineGenerator({
  kind: 'marketpost',
  build(s, plan) {
    const b = new MeshBuilder({ ink: s.id });
    const at = plan.world.blocks.get(s.cells[0]!);
    if (at) {
      const f = wholeFrame(wholeFirst('marketpost', s.cells[0]!, at.color, at.rot as Dir4), at.rot as Dir4);
      b.at(compose(translation(f.x, f.y, f.z), rotationY(f.yaw)), () => drawMarketPost(b));
    }
    return { mesh: b.build(), anchors: {} };
  },
});
