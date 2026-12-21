// Home waters, its prepared scene (Fighting 23): `?empire=new&ready=home-waters`. Her armed first boat just inside the
// home harbour's line (a few columns in from the open sea past its mouth), bow out to sea, by day; a kraken dealt at
// once rises ahead of her just past the line, swims after her to it, and gives up: its arms sink, its head turns away
// and goes under ("It won't follow you into the harbour").

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { inTheDay } from '@/life/lights/fighting/day';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import gun from '@/life/lights/sea/acts/gun.rules';
import { fitted } from '@/life/lights/sea/scenes';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import deck from '../../sea/met/deck/deck.rules';
import { FAIR } from './fair';
import kraken from './kraken.rules';

/** Columns inside the line (from the open sea past the bay's mouth) where she lies. */
export const HOME_WATERS_SCENE = { inside: 4 } as const;

export default defineScene({
  id: 'home-waters',
  name: 'Home waters: the kraken gives up',
  sees: 'At the helm of her armed first boat just inside the home harbour, bow out to sea, by day: "Kraken!", its arms rise ahead of her just past the harbour\'s line, its head after her; at the line it gives up, its arms sinking, its head turning away and going under ("It won\'t follow you into the harbour").',
  from: 'voyage',
  make(kit) {
    const { st, state, seed, look } = kit;
    const bay = st.g.plan.landing.bay;
    if (!bay) return look;
    inTheDay(state);
    fitted(st);
    const pier = homePier(st, seed);
    contentOf(st.e, gun)?.fit({ ...pier, helm: false, berth: pier });
    // Out along the bay's way out, to a few columns inside the line; the nearest open water to it.
    const h = st.g.terrain.height;
    const wet = (x: number, z: number): boolean => {
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (h[Math.floor(x) + dx + (Math.floor(z) + dz) * EMPIRE_SIZE]) return false;
      return true;
    };
    const ol = Math.hypot(bay.out.x, bay.out.z) || 1, ox = bay.out.x / ol, oz = bay.out.z / ol;
    let at: { x: number; z: number } | null = null;
    for (let u = bay.deep + FAIR.mouth - HOME_WATERS_SCENE.inside; u > 0 && !at; u -= 1)
      for (const v of [0, 2, -2, 4, -4]) {
        const x = bay.x + 0.5 + ox * u - oz * v, z = bay.z + 0.5 + oz * u + ox * v;
        if (wet(x, z)) {
          at = { x, z };
          break;
        }
      }
    if (!at) return look;
    state.voyage = { x: at.x, z: at.z, heading: headingOf(ox, oz) };
    contentOf(st.e, deck)?.prepare('kraken', { x: at.x, z: at.z });
    contentOf(st.e, kraken)?.prepareShore();
    st.look();
    return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
