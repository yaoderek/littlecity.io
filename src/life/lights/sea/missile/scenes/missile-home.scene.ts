// `?empire=new&ready=missile-home` (Fighting 36): the submersible off her own home, her bow on it. It asks nothing and does it.
import { helmAt, layBoatyard, writtenBoats } from '@/app/ready/boatyard-kit';
import { defineScene } from '@/app/ready/scene';
import { helmScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { helmLookingOut } from './missile.scene';
import { homePier } from '@/life/lights/fighting/fleet/scenes';

export default defineScene({
  id: 'missile-home',
  name: 'The submarine’s missile and her own home',
  sees: 'By day at the helm of the submersible off her own town. Click, and fly the missile into it: the town mends itself after, as after any fire.',
  from: 'voyage',
  make(kit) {
    const { st, seed } = kit, { fire } = st;
    if (!layBoatyard(st, fire.x, fire.z, 5)) return kit.look;
    const pier = homePier(st, seed), dx = pier.x - fire.x, dz = pier.z - fire.z, d = Math.hypot(dx, dz) || 1;
    const r = helmScene(kit, 'missile-home', [], { x: pier.x + (dx / d) * 50, z: pier.z + (dz / d) * 50 }, fire, { hull: 0, guns: 0, sails: 0 });
    const [boat] = writtenBoats(st, ['submersible']);
    if (!r || boat === undefined) return kit.look;
    st.grant({ gold: 20000 });
    helmAt(kit, boat, r.her);
    return { x: r.her.x, z: r.her.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => helmLookingOut(lc),
});
