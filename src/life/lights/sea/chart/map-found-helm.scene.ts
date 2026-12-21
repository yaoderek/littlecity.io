// `?empire=new&ready=map-found-helm` (World 16): what map-found has found (./found.ts), and her at the helm off
// Haverstock: bottom left the helm's small chart with Haverstock's banner and name, home's behind her, upright as the
// chart turns. Escape leaves the helm.

import { defineScene } from '@/app/ready/scene';
import { boatAt, foundSoFar } from './found';

/** Columns off the town's berth she lies, out toward home. */
const OFF = 14;

export default defineScene({
  id: 'map-found-helm',
  name: 'The helm’s chart off Haverstock',
  sees: 'At the helm of her boat off Haverstock by day, after her voyages: bottom left the round chart shows Haverstock’s banner with its name, home toward the rim with “Home”, upright as it turns.',
  from: 'voyage',
  make(kit) {
    const f = foundSoFar(kit.st);
    if (!f) return kit.look;
    const home = { x: kit.st.fire.x + 0.5, z: kit.st.fire.z + 0.5 };
    const b = f.town.berth, d = Math.max(1, Math.hypot(home.x - b.x, home.z - b.z));
    const at = { x: b.x + ((home.x - b.x) * OFF) / d, z: b.z + ((home.z - b.z) * OFF) / d };
    const her = boatAt(kit.st, at, home);
    if (!her) return kit.look;
    kit.state.voyage = her;
    return { x: her.x, z: her.z, zoom: 2.6, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
