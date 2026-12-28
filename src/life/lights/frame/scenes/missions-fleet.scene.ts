// `?empire=new&ready=missions-fleet` (Home 42): the middle of the game, at the helm of a frigate, a cargo picked: the merchant it is
// fetched from has the pin, then the port it goes to. The same list ashore.

import { defineScene } from '@/app/ready/scene';
import seaWork from '../../sea/jobs/sea-work.scene';

export default defineScene({
  id: 'missions-fleet',
  name: 'Missions: a fleet at sea',
  sees: 'At the helm by day, a merchant’s cargo picked: it stands large with its gold, and the one pin is over the merchant’s boat. Sail to it and press E: the row and the pin turn to the port it goes to, and it pays there. Click another line and that one is yours instead. Go ashore (Esc): the same list, the same one picked.',
  from: 'shipyard-town',
  make: (kit) => seaWork.make(kit),
  up(lc) {
    lc.sea?.takeHelm();
    let left = 1800;
    const look = (): void => {
      const row = document.querySelector<HTMLElement>('[data-ui="helm-missions"] [data-todo^="show-jobs-cargo"]');
      if (row?.classList.contains('lc-mission-now')) return;
      // (A phone's card opens at the first tap, and picks at the second.)
      row?.click();
      if (left-- > 0) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  },
});
