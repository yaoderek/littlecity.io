// The friendly town's prepared scene (Neighbours 04): `?empire=new&ready=friendly`. The trader's scene (chapter 4,
// her cog coming in to her berth at your pier, 600 gold), with Haverstock (the first survivor town) friendly: her
// banner green on her pole and on the pennant at her berth, her crew on deck, and two of her boats fishing off
// your shore beside her way in.

import { defineScene } from '@/app/ready/scene';
import { STANDING } from '@/empire/lights/tuning';

/** Her standing in the scene: friendly, with room to spare (a deal left undone does not tip her back). */
export const FRIENDLY_STANDING = STANDING.friendly + 10;

export default defineScene({
  id: 'friendly',
  name: 'A friendly town',
  sees: 'Chapter 4 with the first survivor town friendly: her cog coming in to her own berth at your pier under a green pennant, her crew on deck, and two of her boats fishing off your shore. Tap her bubble for her deals.',
  from: 'trader',
  make({ st, look }) {
    const town = st.g.plan.towns?.[0];
    if (!town) return look;
    // WRITTEN: the town met and friendly (as a run of deals and her want carried would have made her).
    const snap = st.e.snapshot() as { towns: Record<string, { met: boolean; standing: number; friendlySince?: number }>; played: number };
    const t = snap.towns[town.id];
    if (t) Object.assign(t, { met: true, standing: FRIENDLY_STANDING, friendlySince: snap.played });
    st.e = st.fresh(snap);
    st.look();
    return look;
  },
});
