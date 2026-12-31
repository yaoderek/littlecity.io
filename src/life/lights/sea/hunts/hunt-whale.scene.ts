// `?empire=new&ready=hunt-whale` (Home 44): an animal hunt picked, her frigate at the helm in the deep, and a whale about to blow.

import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import seaWork from '../jobs/sea-work.scene';
import { sealifeSoon } from '../life/sealife.show';
import { huntsOn } from './missions-hunts.scene';

/** Seconds of looking before it blows. */
const SOON = 6;

export default defineScene({
  id: 'hunt-whale',
  name: 'Missions: hunting a whale',
  sees: 'At the helm in deep blue water, "Meet a whale" picked, with its clue and no pin. After a few seconds one blows off her bow and stays up, blowing again and again. Sail up close beside it: the hunt is done and paid, the whale sounds, and another hunt takes its place.',
  from: 'shipyard-town',
  make(kit) {
    const look = seaWork.make(kit);
    huntsOn(kit, [['whale', 0, 1], ['ships', 1, 3], ['fish', 0, 2]], 'show-hunt-whale-0');
    // (The frigate, where that puts her first boat.)
    const { state } = kit, craft = (state.voyage as { craft: number }).craft, at = helmIn(kit, 'hunt-whale', 150, 250, 300, 250);
    if (at) state.voyage = { craft, ships: { [String(craft)]: state.voyage } };
    return at ?? look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    setTimeout(() => sealifeSoon('whale'), SOON * 1000);
  },
});
