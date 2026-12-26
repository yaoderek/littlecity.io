// `?empire=new&ready=rocket-home` (Fighting 41): firework rockets over her own town, for nothing but the joy of it. WRITTEN:
// the gold for the rockets.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import { inThe } from '@/life/lights/fighting/day';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import shop from '../../shop/shop.rules';
import firework from '../firework.rules';

/** Rockets she has. */
const HAS = 9;

export default defineScene({
  id: 'rocket-home',
  name: 'Firework rockets over her own town at dusk',
  sees: 'At the helm of her first boat off home as the light goes, nine firework rockets aboard. V and fly one over the houses, a click opens it: whoever is out looks up, waves and cheers, and nothing is hurt.',
  from: 'voyage',
  make(kit) {
    const { st, seed } = kit, { fire } = st, pier = homePier(st, seed), dx = pier.x - fire.x, dz = pier.z - fire.z, d = Math.hypot(dx, dz) || 1;
    const r = helmScene(kit, 'rocket-home', [], { x: pier.x + (dx / d) * 14, z: pier.z + (dz / d) * 14 }, fire, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    inThe(kit.state, 'dusk', 0.75);
    contentOf(st.e, firework)?.give();
    st.grant({ gold: GEAR.firework.price * HAS });
    for (let i = 1; i < HAS; i++) contentOf(st.e, shop)?.buy('firework');
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
