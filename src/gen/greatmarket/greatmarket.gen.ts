// The Container port (Home 46; the Great market of Home 30, whose kind and squares it keeps in every save; Empire only), as it stands finished: drawn in @/parts/lights/great-works.ts, straight out from its
// shore side. How it goes up and its people are src/life/lights/home/great/great.show.ts's; its cranes, containers and ships ../../life/lights/home/port/port.show.ts's. Owner: Home.

import { type Dir4 } from '@/core/grid';
import { compose, rotationY, translation } from '@/core/mat4';
import { siteOf, siteYaw, wholeFirst } from '@/core/whole';
import { defineGenerator } from '@/gen/api';
import { MeshBuilder } from '@/gen/mesh';
import { drawGreat } from '@/parts/lights/great-works';

export default defineGenerator({
  kind: 'greatmarket',
  build(s, plan) {
    const b = new MeshBuilder({ ink: s.id });
    const at = plan.world.blocks.get(s.cells[0]!);
    if (at) {
      const site = siteOf('greatmarket', wholeFirst('greatmarket', s.cells[0]!, at.color, at.rot as Dir4), at.rot as Dir4);
      b.at(compose(translation(site.x, 0, site.z), rotationY(siteYaw(site))), () => drawGreat(b, 'greatmarket', 4));
    }
    return { mesh: b.build(), anchors: {} };
  },
});
