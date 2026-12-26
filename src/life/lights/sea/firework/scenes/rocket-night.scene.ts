// `?empire=new&ready=rocket-night` (Fighting 41): firework rockets over a small fleet by night. WRITTEN: her cog, the gold for
// the rockets, a Grey Court patrol lying close together ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import { directionOf } from '@/empire/voyage/sailing';
import { inThe } from '@/life/lights/fighting/day';
import { helmScene, layPatrol } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { seaSpot } from '@/life/lights/sea/scenes';
import shop from '../../shop/shop.rules';
import firework from '../firework.rules';

/** Rockets she has. */
const HAS = 9;

export default defineScene({
  id: 'rocket-night',
  name: 'Firework rockets by night, over a small fleet',
  sees: 'At the helm of her cog at night, nine firework rockets aboard, three Grey Court frigates close together ahead. V and fly one over them: a click opens it, a great round of colour whose light falls on hulls and sails, and embers sink to the water. The colours change each time.',
  from: 'launch',
  make(kit) {
    const at = seaSpot(kit.st, kit.seed, 20, 'out', 26);
    if (!at) return kit.look;
    const [fx, fz] = directionOf(at.heading);
    const r = helmScene(kit, 'rocket-night', ['cog'], at, { x: at.x + fx * 20, z: at.z + fz * 20 }, { hull: 2, guns: 2, sails: 1 });
    if (!r) return kit.look;
    inThe(kit.state, 'night', 0.12);
    contentOf(kit.st.e, firework)?.give();
    kit.st.grant({ gold: GEAR.firework.price * HAS });
    for (let i = 1; i < HAS; i++) contentOf(kit.st.e, shop)?.buy('firework');
    layPatrol(kit, r.her, [
      { kind: 'frigate', across: 0, along: 0 },
      { kind: 'frigate', across: -6, along: -4 },
      { kind: 'frigate', across: 6, along: -5 },
    ], 38);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
