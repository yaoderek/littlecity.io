// The dolphins' scene (Life 01): `?empire=new&ready=dolphins`. Her ship at the helm on the Banks in the warm west
// (World 10's warm shoals), and a pod coming in at once from her side: they take station at her bow and leap. Hold W
// and they ride her bow wave as she sails.

import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { contentOf } from '@/empire/lights/shared/content';
import deck from '../met/deck/deck.rules';
import { sealifeSoon } from './sealife.show';

export default defineScene({
  id: 'dolphins',
  name: 'Dolphins at her bow',
  sees: 'At the helm on the warm Banks: a pod of dolphins comes in under the water from her side, takes station at her bow and leaps; sail on (W) and they race ahead: she sails quicker. The first time: "Dolphins!" and a Missions row.',
  from: 'voyage',
  make(kit) {
    const look = helmIn(kit, 'dolphins', 178, 700, 208, 612);
    if (look) contentOf(kit.st.e, deck)?.prepare('dolphins');
    return look ?? kit.look;
  },
  up: (lc) => {
    lc.sea?.takeHelm();
    sealifeSoon('flyers');
  },
});
