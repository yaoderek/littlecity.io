// `?empire=new&ready=sore-town` (Home 45): the trader's scene, of a town the player fired on: all on the shelf costs double.
import { defineScene } from '@/app/ready/scene';
import { stands } from '../mood/scenes';
import stall from './trader-stall.scene';

export default defineScene({
  id: 'sore-town',
  name: 'A town you fired on asks double',
  sees: 'The trader of a town you fired on, made fast at your pier within ten seconds, and her card opens: on each thing the plain price crossed out and double beside it, one line why, and “Say sorry” with its price, less than the extra on the dearest thing. Say sorry: the plain prices are back.',
  from: 'trader',
  make(kit) {
    const look = stall.make(kit);
    stands(kit.st, 0, { wrongs: 1, last: Math.max(0, kit.st.play - 200), sore: true, due: kit.st.play + 2400 });
    return look;
  },
  // (Her card opens as she makes fast: tried each half second for half a minute.)
  up(lc) {
    const ui = (): { openTrader?(): boolean | void } | undefined => (lc as unknown as { ui?: { lights?: { openTrader?(): boolean | void } } }).ui?.lights;
    const go = (n: number): void => {
      if (lc.lights?.traderHere()) return void ui()?.openTrader?.();
      if (n > 0) setTimeout(() => go(n - 1), 500);
    };
    go(60);
  },
});
