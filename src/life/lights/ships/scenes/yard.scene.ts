// `?empire=new&ready=yard` (Sea 22): the yard's card open, gold for any one ship. Chapter 5's yard of docks
// (slip of 6), its cog launched and lying by, 5,000 gold: the Explore row (skiff, pathfinder) and the Fight row (cog, galleon, frigate) with their
// drawings, prices and Speed / Guns / Sight bars; the galleon and the frigate pencilled (a slip of 8 wanted).
import { defineScene } from '@/app/ready/scene';
import { clearSlip } from './yard-kit';

export default defineScene({
  id: 'yard',
  name: 'The yard: explore or fight',
  sees: 'The shipyard’s card open over the slip, 5,000 gold: two rows, Explore (skiff, pathfinder) and Fight (cog, galleon, frigate), each ship with her hull drawn, her price and Speed, Guns and Sight bars; the galleon and frigate pencilled, the slip too short.',
  from: 'launch',
  make({ st, look }) {
    clearSlip(st);
    // WRITTEN: the gold in hand, what the town earned.
    st.grant({ setGold: 5000 });
    return look;
  },
  // The yard is found by the life a few frames in: tried until it is (four seconds at most).
  up: (lc) => {
    const open = (left: number): void => {
      const h = (lc as unknown as { ships?: { ships: { director: { yards: { key: string }[] } }; card: { openYard(k: string): void } | null } | null }).ships;
      const key = h?.ships.director.yards[0]?.key;
      if (key && h?.card) h.card.openYard(key);
      else if (left > 0) setTimeout(() => open(left - 1), 200);
    };
    open(20);
  },
});
