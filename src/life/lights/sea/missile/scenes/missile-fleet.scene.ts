// `?empire=new&ready=missile-fleet` (Fighting 36): a fleet of eight ahead of the submersible.
import { defineScene } from '@/app/ready/scene';
import { layPatrol, patrolScene } from '@/life/lights/fighting/foes/grey-navy/grey-patrol.scene';
import { helmLookingOut } from './missile.scene';
import { helmAt, layBoatyard, writtenBoats } from '@/app/ready/boatyard-kit';

export default defineScene({
  id: 'missile-fleet',
  name: 'The submarine’s missile and a fleet of eight',
  sees: 'By day at the helm of the submersible in the Grey Court’s waters, eight of its warships ahead in close order. Click, and fly the missile in among them.',
  from: 'voyage',
  make(kit) {
    const { st } = kit;
    if (!layBoatyard(st, st.fire.x, st.fire.z, 5)) return kit.look;
    const r = patrolScene(kit, []);
    const [boat] = writtenBoats(st, ['submersible']);
    if (!r || boat === undefined) return kit.look;
    st.grant({ gold: 20000 });
    helmAt(kit, boat, r.her);
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0 },
      { kind: 'line', across: 7, along: -8 },
      { kind: 'frigate', across: -6, along: 3 },
      { kind: 'frigate', across: 6, along: 4 },
      { kind: 'frigate', across: -8, along: -7 },
      { kind: 'frigate', across: 0, along: -13 },
      { kind: 'frigate', across: 13, along: -2 },
      { kind: 'frigate', across: -14, along: -2 },
    ], 54);
    return { x: r.her.x, z: r.her.z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => helmLookingOut(lc),
});
