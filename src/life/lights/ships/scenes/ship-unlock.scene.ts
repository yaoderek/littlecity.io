// `?empire=new&ready=ship-unlock` (Home 37): the moment a kind of ship is unlocked. As ./shipyard-shop.scene.ts with 4,200 gold;
// the frigate's own button is pressed a moment after the shop opens.
import { defineScene } from '@/app/ready/scene';
import { shopYard } from './shipyard-shop.scene';
import { openYardCard } from './tiers';

export default defineScene({
  id: 'ship-unlock',
  name: 'A ship unlocked',
  sees: 'The shop opens, and the frigate is unlocked: her drawing unrolls over the card line by line, the hull lights up in its colours, “Frigate unlocked!”, and her Build button: she can pay for one at once. Click beside it and the shop is there, the frigate in colour.',
  from: 'voyage',
  make: (kit) => shopYard(kit, 4200, 110),
  up: (lc) => {
    openYardCard(lc);
    const press = (left: number): void => {
      const b = document.querySelector<HTMLButtonElement>('[data-ui="unlock-frigate"]');
      if (b) setTimeout(() => b.click(), 1200);
      else if (left > 0) setTimeout(() => press(left - 1), 200);
    };
    press(60);
  },
});
