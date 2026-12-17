// `?empire=new&ready=iron-far` (World 13): the Iron City seen from far off through the mist. By day, at the helm of her
// upgraded frigate with her fleet astern (./iron-city.scene.ts), FAR.off columns west of the city (in the strait east of the Sea Wall) in open water,
// her bow on it; only her own water is cleared (the Grey Court's `helmScene`), so the city stands as a wonder's
// silhouette over the cloud: the Iron Spire and the high city's towers, the walls under them. What makes her sail there.

import { defineScene } from '@/app/ready/scene';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import { HER_FLEET, IRON_UP, ironCityOf } from './iron-city.scene';

/** How far off the city's middle she lies, at what bearing (degrees: 0 east, 90 south). */
export const FAR = { off: 150, bearing: 181 } as const;

export default defineScene({
  id: 'iron-far',
  name: 'The Iron City through the mist',
  sees: 'By day at the helm of her frigate, her fleet astern, far west of the Iron City in the mist: the Iron Spire and the towers of the high city rising out of the cloud ahead, the walls a dark line under them.',
  from: 'launch',
  make(kit) {
    const city = ironCityOf(kit);
    if (!city) return kit.look;
    const a = (FAR.bearing * Math.PI) / 180;
    return helmScene(kit, 'iron-far', HER_FLEET, { x: city.x + Math.cos(a) * FAR.off, z: city.z + Math.sin(a) * FAR.off }, city, IRON_UP)?.look ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
