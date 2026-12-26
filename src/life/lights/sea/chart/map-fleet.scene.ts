// `?empire=new&ready=map-fleet` (Sea 47; Derek, 2026-12-25: "show all the boats that you have … when you're fully zoomed
// out"). At the helm out of home by day, the world map open: six more ships of hers, two together at home, the rest far apart.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { inTheDay } from '@/life/lights/fighting/day';
import fleet from '@/life/lights/fighting/fleet/fleet.rules';
import { homePier, openOf } from '@/life/lights/fighting/fleet/scenes';
import { giveShips, SIX } from '../moor/moor-kit';
import { homeBerth } from '../scenes';
import { pressAtHelm } from './press-at-helm';

/** Columns from home the four out at sea lie, and the way each (degrees). */
const OUT = [[70, 40], [78, 48], [170, 130], [260, 250]] as const;

export default defineScene({
  id: 'map-fleet',
  name: 'The map with all her ships',
  sees: 'At the helm, the world map open: the ship she steers in a gold ring, every other ship of hers as a small boat. Wheel out: those close together become one boat with a number; wheel in: they part. Click a boat: her name and "Take the helm".',
  from: 'fleet',
  make(kit) {
    const { st, state } = kit;
    inTheDay(state);
    const home = homePier(st, kit.seed), open = openOf(st), ids = giveShips(st, SIX), f = contentOf(st.e, fleet);
    const water = (far: number, way: number): { x: number; z: number } | null => {
      for (let k = 0; k < 72; k++) {
        const a = ((way + (k % 2 ? -k : k) * 2.5) * Math.PI) / 180, p = { x: home.x + Math.cos(a) * far, z: home.z + Math.sin(a) * far };
        if ([[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].every(([x, z]) => open(p.x + x!, p.z + z!))) return p;
      }
      return null;
    };
    const her = water(24, 0) ?? home, at = { ...her, heading: headingOf(her.x - home.x, her.z - home.z) };
    f?.lay(ids[0]!, at.x, at.z, at.heading);
    const b = homeBerth(st, kit.seed); // (Her first boat at her berth.)
    state.voyage = { x: b.x, z: b.z, heading: b.heading, craft: ids[0], ships: { [ids[0]!]: at } };
    OUT.forEach(([far, way], i) => {
      const p = water(far, way);
      if (p) f?.lay(ids[i + 1]!, p.x, p.z, headingOf(p.x - home.x, p.z - home.z));
    });
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up(lc) {
    lc.sea?.takeHelm();
    pressAtHelm('helm-map');
  },
});
