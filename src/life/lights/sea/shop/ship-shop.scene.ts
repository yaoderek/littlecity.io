// `?empire=new&ready=ship-shop` (Sea 29): the Shop on a ship's card. Chapter 6, her first boat and three cogs at the
// yard's quay (the listed `fleet` scene); the fishing net unlocked (one in the store), the rest still to unlock; 1,500
// gold. The Gull's card opens on Shop: buy a net and it goes straight onto her; unlock the bright lamp and it pops in.

import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { inTheDay } from '@/life/lights/fighting/day';
import { GEAR } from '@/empire/lights/sea/gear';
import shop from './shop.rules';
import { openShipCard } from './open-card';
import { firstCog } from './ship-card.scene';

let gull: number | null = null;

export default defineScene({
  id: 'ship-shop',
  name: 'The Shop on a ship’s card',
  sees: 'Chapter 6, her ships at the quay, 1,500 gold. The Gull’s card is open on Shop: the fishing net unlocked (one in store), the bright lamp, long guns, heavy, chain and fire shot and the mortar each with its unlock price; buy one and it goes straight onto her.',
  from: 'fleet',
  make({ st, look, state }) {
    inTheDay(state);
    gull = firstCog(st.e.ships());
    st.grant({ gold: GEAR.net.unlock + GEAR.net.price });
    const sh = contentOf(st.e, shop);
    sh?.unlock('net');
    sh?.buy('net');
    st.grant({ setGold: 1500, setBlocks: 120 });
    st.look();
    return look;
  },
  up: (lc: SceneHandle) => openShipCard(lc, (d) => d.openShop(gull ?? 1)),
});
