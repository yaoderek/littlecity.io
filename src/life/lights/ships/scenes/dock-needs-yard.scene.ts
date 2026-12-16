// `?empire=new&ready=dock-needs-yard` (Sea 24): the dock card on her first boat, level 1 of her hull bought and no
// shipyard yet: Hull's next level says "Level 2 needs a small house at your shipyard" in place of its price; Guns
// and Sails still offer their first level. As ../dock-card.scene.ts, with the hull's first level bought.
import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { boatLook, fitted, herPier, tellSea, wrecked } from '../../sea/scenes';
import { openDockCard } from '../dock-scenes';

export default defineScene({
  id: 'dock-needs-yard',
  name: 'An upgrade that needs a bigger shipyard',
  sees: 'The dock card on her boat, Hull at level 1 and no shipyard: in place of the next price, “Level 2 needs a small house at your shipyard”; Guns and Sails at their first price.',
  from: 'voyage',
  make({ st, seed }) {
    wrecked(st, 250);
    if (!herPier(st, seed)) throw new Error('dock-needs-yard: no run of three Docks by the wreck counts as her pier');
    st.e.repairBoat();
    fitted(st);
    st.grant({ setGold: 1500, setBlocks: 120 });
    tellSea(st);
    st.look();
    if (st.e.upgrade?.('first', 'hull') !== null) throw new Error('dock-needs-yard: her hull’s first level was not bought');
    return boatLook(st, seed);
  },
  up: (lc: SceneHandle) => openDockCard(lc, (d) => d.openShip('first')),
});
