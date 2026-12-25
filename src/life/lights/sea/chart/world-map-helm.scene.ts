// `?empire=new&ready=world-map-helm` (Home 31): the helm's small chart's scene (./helm-chart.scene.ts), the world map opened as she takes the helm.

import { defineScene } from '@/app/ready/scene';
import chart from './helm-chart.scene';
import { pressAtHelm } from './press-at-helm';

export default defineScene({
  id: 'world-map-helm',
  name: 'The world map at the helm',
  sees: 'At the helm, the world map open over the sea: her ship, her fleet, the foes and every place she has found, by name. The wheel brings it nearer, a drag moves it; M, Escape or the cross puts it away, and she sails on behind it. The map button (M) stands by the small chart.',
  from: 'launch',
  make: (kit) => chart.make(kit),
  up(lc) {
    lc.sea?.takeHelm();
    pressAtHelm('helm-map');
  },
});
