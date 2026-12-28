// `?empire=new&ready=map-whirlpools` (Look 12b): her frigate at the helm by the Throat after she has sailed by all four
// whirlpools (their areas found, so no area's name comes up over the map), the world map opened as she takes the helm.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { key } from '@/core/grid';
import { areasOf } from '@/world/big/areas';
import areas from '../areas/areas.rules';
import { WHIRLPOOLS } from '../hostile/whirlpool/whirlpool.rules';
import { roundAbout } from './found';
import { pressAtHelm } from './press-at-helm';

/** Columns from the Throat's eye she lies, south of it. */
const OFF = 22;

export default defineScene({
  id: 'map-whirlpools',
  name: 'The whirlpools on the maps',
  sees: 'At the helm by the Throat, the world map open: the whirlpool is a small spiral of foam and teal in the sea at its true place and size, its name beside it. Wheel out for all four. With the map away the round chart shows the Throat the same.',
  from: 'launch',
  make(kit) {
    const p = WHIRLPOOLS.find((w) => w.id === 'throat')!, map = areasOf(kit.st.g.plan), cell = key(p.x, 0, p.z), found = contentOf(kit.st.e, areas);
    found?.begin(map, () => false, cell);
    for (const w of WHIRLPOOLS) for (const dx of [-OFF, 0, OFF]) for (const dz of [-OFF, 0, OFF]) found?.discover(map.at(w.x + dx, w.z + dz), cell);
    for (const w of WHIRLPOOLS) roundAbout(kit.st, w, w.r + 6);
    return helmScene(kit, 'map-whirlpools', ['frigate'], { x: p.x, z: p.z + OFF }, { x: p.x + 40, z: p.z + OFF }, { hull: 1, guns: 1, sails: 0 })?.look ?? kit.look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    pressAtHelm('helm-map');
  },
});
