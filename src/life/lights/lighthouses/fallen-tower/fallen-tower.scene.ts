// The Fallen Tower's prepared scene: `?empire=new&ready=fallen-tower`. The voyage's scene (chapter 3) with
// numbers 1 and 2 lit and 2,200 gold, the fitted first boat lying off it with the helm not taken: "Light it ·
// 900 gold", E lights it. WRITTEN into the save the scene starts from (firstlight.scene.ts, `lieOff`), never paid
// for: 1 and 2 lit without their gifts.

import { defineScene } from '@/app/ready/scene';
import { lieOff } from '../firstlight/firstlight.scene';
import { N } from './fallen-tower.rules';

export default defineScene({
  id: 'fallen-tower',
  name: 'The Fallen Tower',
  sees: 'The fitted first boat lying off the Fallen Tower (number 3) with 2,200 gold, Firstlight and number 2 lit: "Light it · 900 gold". E lights it: a Monument in the tray.',
  from: 'voyage',
  make: (kit) => lieOff(kit, { n: N, gold: 2200, lit: [1, 2] }),
});
