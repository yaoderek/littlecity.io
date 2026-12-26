// A ship sent trading in one click (Home 38): `?empire=new&ready=sent-trading`. The chapter 5 town with two towns met, a cog, a
// frigate and a galleon lying at her quay (WRITTEN); the galleon's card is open on "Send her trading".
import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { launchAll, metTowns, tillDay } from '@/app/ready/harbour-town';
import { openShipCard } from '../../sea/shop/open-card';

let galleon: number | null = null;

export default defineScene({
  id: 'sent-trading',
  name: 'A ship sent trading',
  sees: 'A cog, a frigate and a galleon lying at the quay, two towns met, and the galleon’s card open. Press “Send her trading”: she sails, and the gold a second at the top goes up by what the button said. Then Fleet: the cog and the frigate have a Trade button of their own, one click each. “Call her home” brings her back.',
  from: 'shipyard-town',
  make({ st, state }) {
    const ids = launchAll(st, state, ['cog', 'frigate', 'galleon']);
    galleon = ids[ids.length - 1] ?? null;
    tillDay(st);
    metTowns(st, 2);
    st.grant({ setGold: 900, setBlocks: 60 });
    state.ships = { lying: Object.fromEntries(st.e.ships().map((s) => [s.id, 'quay'])) };
    return { ...pierOf(st), zoom: 2 };
  },
  up: (lc) => openShipCard(lc, (d) => d.openShip(galleon ?? 1)),
});
