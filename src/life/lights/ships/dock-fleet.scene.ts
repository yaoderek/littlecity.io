// `?empire=new&ready=dock-fleet` (Slice 05; the order's `ready=fleet`, a name the battle scene already holds): the
// dock card on Fleet. Chapter 6, the town's yard with three cogs lying at its quay and her first boat at her pier
// (the listed `fleet` scene), the first cog upgraded once in each of Hull, Guns and Sails (the rules' own calls,
// paid with gold and Blocks granted for them), then 1,500 gold and 120 Blocks. The card opens on Fleet.

import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { UPGRADE_PRICE, UPGRADES } from '@/empire/lights/sea/upgrades';
import { openDockCard } from './dock-scenes';

export default defineScene({
  id: 'dock-fleet',
  name: 'The dock card: her fleet',
  sees: 'Chapter 6, her first boat and three cogs lying at the yard\'s quay, the first cog upgraded once in Hull, Guns and Sails (a gun more a side on her deck, her sails larger, an iron band on her hull). The dock card is open on Fleet: a row a ship, where each is, her pips, Take the helm and Upgrade.',
  from: 'fleet',
  make({ st, look }) {
    const cog = [...st.e.ships()].sort((a, b) => a.id - b.id).find((s) => s.state === 'idle');
    if (cog)
      for (const w of UPGRADES) {
        st.grant({ gold: UPGRADE_PRICE[0]!.gold, blocks: UPGRADE_PRICE[0]!.blocks });
        st.e.upgrade?.(cog.id, w);
      }
    st.grant({ setGold: 1500, setBlocks: 120 });
    st.look();
    return look;
  },
  up: (lc: SceneHandle) => openDockCard(lc, (d) => d.openFleet()),
});
