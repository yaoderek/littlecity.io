// `?empire=new&ready=dock-card` (Slice 05): the dock card on her first boat. Chapter 3, her boat mended and lying at
// her pier of three Docks (Sea's own scene helpers, as `boat-mend` builds it), her lamp oil aboard, 1,500 gold and
// 120 Blocks: enough for a few upgrades. The card opens on Upgrades for her (as a click on her pier opens it).

import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { boatLook, fitted, herPier, tellSea, wrecked } from '../sea/scenes';
import { openDockCard } from './dock-scenes';

export default defineScene({
  id: 'dock-card',
  name: 'The dock card: her boat’s upgrades',
  sees: 'Chapter 3, her boat mended at her pier, 1,500 gold and 120 Blocks. The dock card is open on Upgrades for her boat, the Hope: Hull, Guns and Sails, three pips each, a price in gold and blocks on each button.',
  from: 'voyage',
  make({ st, seed }) {
    wrecked(st, 250);
    if (!herPier(st, seed)) throw new Error('dock-card: no run of three Docks by the wreck counts as her pier');
    st.e.repairBoat();
    fitted(st);
    st.grant({ setGold: 1500, setBlocks: 120 });
    tellSea(st);
    st.look();
    return boatLook(st, seed);
  },
  up: (lc: SceneHandle) => openDockCard(lc, (d) => d.openShip('first')),
});
