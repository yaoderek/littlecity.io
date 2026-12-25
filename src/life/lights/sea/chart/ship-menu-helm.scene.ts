// `?empire=new&ready=ship-menu-helm` (Home 31): the helm's small chart's scene (./helm-chart.scene.ts), the ship menu opened as she takes the helm.

import { defineScene } from '@/app/ready/scene';
import chart from './helm-chart.scene';
import { pressAtHelm } from './press-at-helm';

export default defineScene({
  id: 'ship-menu-helm',
  name: 'The ship menu at the helm',
  sees: 'At the helm, the ship menu open: Ship, Shop, Fleet and Trade, her gold and Blocks at its top. The ship button (B) by the small chart puts it away and opens it on the tab it was on; Escape leaves the helm, and the same button is beside the Almanac’s in town.',
  from: 'launch',
  make: (kit) => chart.make(kit),
  up(lc) {
    lc.sea?.takeHelm();
    pressAtHelm('helm-ship');
  },
});
