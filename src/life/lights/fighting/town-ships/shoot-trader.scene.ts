// `?empire=new&ready=shoot-trader` (Fighting 19): a friendly town's cog in her gun's reach. The trader's scene (her
// town met, its cog coming in to her pier within ten seconds), her town written friendly, and her first boat at the
// helm with her gun fitted, lying off her home berth with her side to the pier, so the cog comes in across her bow.
// Laid on the cog, her reticle; a hit says her town turns wary of her; three sink the cog, its wreckage on the water,
// "Its trader will not call for a long while".

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import gun from '@/life/lights/sea/acts/gun.rules';
import { fitted } from '@/life/lights/sea/scenes';
import { homePier, openOf, outward } from '../fleet/scenes';

/** Her town's standing, written: friendly (50) and 12 over, as the raid scene writes it. */
export const SHOOT_TRADER = { friendly: 62, off: 7 } as const;

export default defineScene({
  id: 'shoot-trader',
  name: 'A friendly town’s cog under her gun',
  sees: 'Her first boat at the helm off her home pier, her gun fitted; a friendly town’s trading cog coming in to the pier across her bow. Her reticle laid on the cog: a hit, and the town turns wary of her; three sink it.',
  from: 'trader',
  make(kit) {
    const { st, state, seed } = kit;
    fitted(st);
    // Her town friendly (WRITTEN: what the deeds of the days the scene skips give her).
    const snap = st.e.snapshot() as { towns: Record<string, { standing: number; met?: boolean }> };
    for (const t of Object.values(snap.towns ?? {})) if (t.met !== false) t.standing = Math.max(t.standing, SHOOT_TRADER.friendly);
    st.e = st.fresh(snap);
    st.look();
    const pier = homePier(st, seed);
    contentOf(st.e, gun)?.fit({ ...pier, helm: false, berth: pier });
    // A few columns out from her berth, on open water, her bow along the shore.
    const out = outward(st, pier.x, pier.z, 2, SHOOT_TRADER.off + 3) ?? 0;
    const [dx, dz] = directionOf(out);
    const open = openOf(st);
    for (const k of [SHOOT_TRADER.off, SHOOT_TRADER.off - 2, SHOOT_TRADER.off + 2, 4]) {
      const x = pier.x + dx * k, z = pier.z + dz * k;
      if (!open(x, z)) continue;
      state.voyage = { x, z, heading: (out + 90) % 360 };
      return { x: (x + pier.x) / 2, z: (z + pier.z) / 2, zoom: 2.4, on: 'boat' };
    }
    return kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
