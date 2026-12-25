// `?empire=new&ready=mortar-beacon` (Fighting 38): her galleon off Wreckers' Rock, lit, a mortar aboard and loaded.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { GEAR } from '@/empire/lights/sea/gear';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { N } from '@/life/lights/lighthouses/wreckers-rock/wreckers-rock.rules';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { fleetAt } from '../../places/place.scene';
import { helmLookingOut } from '../missile/scenes/missile.scene';
import shop from '../shop/shop.rules';

/** How far off the tower she lies, at most and at least (columns): inside her guns' reach. */
const OFF = [17, 11] as const;

function lay(kit: SceneKit): SceneKit['look'] {
  const { st } = kit;
  writeLit(kit, [1, 3, N], [N]);
  kit.state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
  const l = st.e.lighthouses().find((q) => q.n === N), { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  if (!l) return kit.look;
  for (let r: number = OFF[0]; r >= OFF[1]; r -= 1) for (let k = 0; k < 48; k++) {
    const a = (k * Math.PI) / 24, x = l.x + 0.5 + Math.cos(a) * r, z = l.z + 0.5 + Math.sin(a) * r;
    const heading = headingOf(l.x - x, l.z - z);
    if (!hullFits(solid, x, z, heading) || !hullFits(solid, x + (l.x - x) * 0.25, z + (l.z - z) * 0.25, heading)) continue;
    const look = fleetAt(kit, x, z, heading, 'galleon', true, 2, () => st.field.look(l.x, l.z, 50));
    const galleon = [...st.e.ships()].sort((p, q) => q.id - p.id).find((s) => s.kind === 'galleon');
    if (!look || !galleon) continue;
    st.grant({ gold: GEAR.mortar.unlock + GEAR.mortar.price });
    const sh = contentOf(st.e, shop);
    sh?.unlock('mortar');
    sh?.buy('mortar', galleon.id);
    return look;
  }
  return kit.look;
}

export default defineScene({
  id: 'mortar-beacon',
  name: 'A lighthouse under her guns',
  sees: 'At the helm of her galleon off Wreckers\' Rock, lit, a mortar aboard. Click at the tower: each ball chips it, and the eighth brings down what it hits. Right-click or R: one mortar bomb does. About three minutes later it stands again.',
  from: 'voyage',
  make: lay,
  up: (lc) => helmLookingOut(lc, 10),
});
