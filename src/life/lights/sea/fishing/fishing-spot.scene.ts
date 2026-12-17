// The fishing spot's scene (Life 01): `?empire=new&ready=fishing-spot`. Her ship at the helm a few columns short of the
// shoal nearest her home berth, her bow on it: its fish leap, its gulls wheel, and the Missions row says "Fish here:
// sail slowly through the shoal", a fishing net from the Shop aboard (Sea 29). Sail into it slowly (a touch of W, then let go) and the net comes up full.

import { defineScene } from '@/app/ready/scene';
import { directionOf } from '@/empire/voyage/sailing';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { homeBerth } from '@/life/lights/sea/scenes';
import { watersOf } from '@/life/lights/sea/life/waters';
import { SPOTS, spotsOf } from './spots';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import shop from '../shop/shop.rules';

export default defineScene({
  id: 'fishing-spot',
  name: 'A fishing spot',
  sees: 'At the helm just short of a shoal near home: fish leaping, gulls wheeling, the Missions row "Fish here: sail slowly through the shoal". Sail slowly into it: the net comes up full, its coin rises, "Mackerel: +25 gold".',
  from: 'voyage',
  make(kit) {
    const { st, seed } = kit;
    const worldSeed = (st.g as { world?: { seed?: number } }).world?.seed ?? seed;
    const w = watersOf(st.g.terrain);
    const berth = homeBerth(st, seed);
    // The nearest with open water all round it to come at it from.
    const spot = spotsOf(worldSeed).near(w, berth.x, berth.z, 160, 8).find((r) => w.open(r.x, r.z, 7));
    if (!spot) return kit.look;
    // (Sea 29) A fishing net from the Shop on her first boat (the Shop's own calls, its gold granted).
    st.grant({ gold: GEAR.net.unlock + GEAR.net.price });
    const sh = contentOf(st.e, shop);
    sh?.unlock('net');
    sh?.buy('net', 'first');
    // A few columns short of it, coming from her berth's side.
    const dx = berth.x - spot.x, dz = berth.z - spot.z, d = Math.hypot(dx, dz) || 1;
    const [fx, fz] = d > 1 ? [dx / d, dz / d] : directionOf(berth.heading).map((v) => -v);
    const off = SPOTS.radius + 4;
    return helmIn(kit, 'fishing-spot', spot.x + fx * off, spot.z + fz * off, spot.x, spot.z) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
