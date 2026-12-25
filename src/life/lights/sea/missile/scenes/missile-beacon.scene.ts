// `?empire=new&ready=missile-beacon` (Fighting 38): the submersible off Firstlight, lit, her missile aboard.
import { helmAt, layBoatyard, writtenBoats } from '@/app/ready/boatyard-kit';
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { N } from '@/life/lights/lighthouses/firstlight/firstlight.rules';
import { writeLit } from '@/life/lights/lighthouses/scenes';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { helmLookingOut } from './missile.scene';

/** How far off she lies (columns). */
const OFF = 46;

/** The submersible in open water off light `n`, her missile aboard, these lights lit. */
export function offTower(kit: SceneKit, n: number, lit: readonly number[]): SceneKit['look'] {
  const { st, state } = kit;
  writeLit(kit, lit, [n]);
  state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
  const l = st.e.lighthouses().find((q) => q.n === n);
  if (!l || !layBoatyard(st, st.fire.x, st.fire.z, 5)) return kit.look;
  const [boat] = writtenBoats(st, ['submersible']), { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  if (boat === undefined) return kit.look;
  st.grant({ gold: 20000 });
  st.field.look(l.x, l.z, 90);
  for (let r = OFF; r > 8; r -= 2) for (let k = 0; k < 48; k++) {
    const a = (k * Math.PI) / 24, x = l.x + 0.5 + Math.cos(a) * r, z = l.z + 0.5 + Math.sin(a) * r, heading = headingOf(l.x - x, l.z - z);
    if (!hullFits(solid, x, z, heading) || !hullFits(solid, x + (l.x - x) * 0.2, z + (l.z - z) * 0.2, heading)) continue;
    st.look();
    helmAt(kit, boat, { x, z, heading });
    return { x, z, zoom: 2.4, on: 'boat' };
  }
  return kit.look;
}

export default defineScene({
  id: 'missile-beacon',
  name: 'Firstlight, and your missile',
  sees: 'At the helm of the submersible off Firstlight, lit, her missile aboard. Click to fire and fly it into the tower: it comes down where you hit it. About three minutes later it stands again, its lamp burning.',
  from: 'voyage',
  make: (kit) => offTower(kit, N, [N]),
  up: (lc) => helmLookingOut(lc, 20),
});
