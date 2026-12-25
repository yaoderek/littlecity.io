// `?empire=new&ready=hail-from-missions` (Neighbours 09): the town the Missions name, as a player meets her. Chapter 4
// (from the trader's scene), the nearest survivor town not met (her standing back at the start), her water seen as her
// boat saw it sailing up, and the boat at the helm some fourteen columns off her pier, bow toward it: out of the hail's
// reach, so the player sails in. The Missions (top right, at the helm) read "Talk to <name>" with "Sail to her pier and
// press E." under it; at her pier the word is "Talk to <name>"; E hails her, the line ticks, and "Ask <name> to join you: 800
// gold" comes next.

import { defineScene } from '@/app/ready/scene';
import { STANDING } from '@/empire/lights/tuning';
import { SAIL_SIGHT } from '@/empire/voyage/voyage';
import { offBerth } from './join.scene';

/** Columns off her pier the boat lies: in sight of her, out of the hail's reach (./hail.ts TOWN_REACH). */
export const MISSIONS_OFF = 14;

export default defineScene({
  id: 'hail-from-missions',
  name: 'Hail the town the Missions name',
  sees: 'Chapter 4 at the helm, fourteen columns off the nearest survivor town’s pier, bow toward it; the Missions read "Talk to <name>" with "Sail to the pier and press E." under it. Sail in: her pier wears "Talk to <name>"; E hails her, the line ticks, and "Ask <name> to join you: 800 gold" comes next.',
  from: 'trader',
  make(kit) {
    const { st, look } = kit;
    const town = st.g.plan.towns?.[0];
    if (!town) return look;
    // WRITTEN: the town not met and not hailed (the trader's scene meets her).
    const snap = st.e.snapshot() as { towns: Record<string, { met: boolean; standing: number }>; content: Record<string, unknown> };
    const t = snap.towns[town.id];
    if (t) Object.assign(t, { met: false, standing: STANDING.start });
    delete snap.content['@neighbours'];
    st.e = st.fresh(snap);
    st.look();
    const at = offBerth(kit, town, MISSIONS_OFF);
    const v = kit.state.voyage as { x: number; z: number } | undefined;
    // What her boat saw sailing up to where she lies: the water round her, and her pier.
    if (v) st.field.look(v.x, v.z, SAIL_SIGHT);
    st.field.look(town.berth.x, town.berth.z, SAIL_SIGHT);
    return at;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
