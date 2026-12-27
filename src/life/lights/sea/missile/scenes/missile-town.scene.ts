// `?empire=new&ready=missile-town` (Platform 37): the submersible off a town of the near sea, her missile aboard and firework
// rockets in her bag: `&town=1` the second (Penmarsh's), left out the first (Haverstock's), 2 the third.
import { helmAt, layBoatyard, writtenBoats } from '@/app/ready/boatyard-kit';
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import firework from '@/life/lights/sea/firework/firework.rules';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { helmLookingOut } from './missile.scene';

/** How far off its middle she lies (columns). */
const OFF = 48;

export default defineScene({
  id: 'missile-town',
  name: 'A town of the near sea, and your missile',
  sees: 'By day at the helm of the submersible off the first town. Click, and fly the missile into it: what it hits breaks, smokes and burns, and the town will not forget it. V: a firework rocket.',
  from: 'voyage',
  make(kit) {
    const { st } = kit, t = st.g.plan.towns[Number(new URLSearchParams(globalThis.location?.search ?? '').get('town') ?? 0)];
    if (!t || !layBoatyard(st, st.fire.x, st.fire.z, 5)) return kit.look;
    const [boat] = writtenBoats(st, ['submersible']), { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
    if (boat === undefined) return kit.look;
    st.grant({ gold: 20000 });
    for (let i = 0; i < 3; i++) contentOf(st.e, firework)?.give();
    st.field.look(Math.round(t.x), Math.round(t.z), 80);
    st.e.addSeaLight({ id: `hail:${t.id}`, x: t.x, z: t.z, reach: 62 });
    const toward = Math.atan2(t.berth.z - t.z, t.berth.x - t.x);
    for (let k = 0; k <= 48; k++) {
      const a = toward + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 24, x = t.x + 0.5 + Math.cos(a) * OFF, z = t.z + 0.5 + Math.sin(a) * OFF, heading = headingOf(t.x - x, t.z - z);
      if (!hullFits(solid, x, z, heading)) continue;
      st.look();
      helmAt(kit, boat, { x, z, heading });
      return { x, z, zoom: 2.4, on: 'boat' };
    }
    return kit.look;
  },
  up: (lc) => helmLookingOut(lc, 20),
});
