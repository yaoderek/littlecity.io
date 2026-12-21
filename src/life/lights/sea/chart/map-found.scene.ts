// `?empire=new&ready=map-found` (World 16): the map open after she sailed to Haverstock, on to the Red Sails' fort and
// north until the World Tree stood before her (./found.ts). Each has its mark and its name in the map's lettering; the
// regions she sailed into have theirs; nothing she has not found is marked. Wheel out for the whole chart.

import { defineScene } from '@/app/ready/scene';
import { foundSoFar } from './found';

export default defineScene({
  id: 'map-found',
  name: 'The map after Haverstock, the Red Fort and a wonder',
  sees: 'The world map open after her voyages: home, Haverstock, the Red Sails’ fort and the World Tree marked, each with its name, the water she sailed clear of mist; nothing else marked.',
  from: 'voyage',
  make(kit) {
    const f = foundSoFar(kit.st);
    if (!f) return kit.look;
    const home = kit.st.fire;
    const pts = [home, f.town, ...(f.fort ? [f.fort] : []), ...(f.wonder ? [f.wonder] : [])];
    const x = pts.reduce((s, p) => s + p.x, 0) / pts.length, z = pts.reduce((s, p) => s + p.z, 0) / pts.length;
    return { x, z, zoom: 0.1 };
  },
});
