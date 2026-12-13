// The barracks remade (order 09a): `?empire=new&ready=squads-barracks`. The barracks by the town with nothing
// trained and 5,000 gold: spears, ladders or archers, each a tap. (The old `barracks` scene, src/app's, trains
// one spears squad; its id is not this order's to take.)

import { defineScene } from '@/app/ready/scene';
import { SQUADS_SCENE, writeSquads } from './scenes';

export default defineScene({
  id: 'squads-barracks',
  name: 'The barracks, three kinds',
  sees: 'A barracks by the town, nothing trained, 5,000 gold: spears, ladders or archers, each a tap on its bubble.',
  from: 'barracks',
  make({ st, look }) {
    writeSquads(st, [], (s) => {
      s.gold = SQUADS_SCENE.gold;
    });
    return look;
  },
});
