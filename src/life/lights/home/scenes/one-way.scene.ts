// One way to build (Home 30): `?empire=new&ready=one-way`. Her harbour in chapter 5, its yard and three cogs, nothing of the
// harbour's four buildings yet, and the Buildings tab open. WRITTEN: gold enough to set down two of each.

import { defineScene } from '@/app/ready/scene';
import { pierOf } from '@/app/lights-ready';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';

/** Opens a tab of the build bar once the bar is up (four seconds at most). */
export const openTab = (drawer: string, left = 20): void => {
  const tab = document.querySelector<HTMLElement>(`.lc-tray [role="tab"][data-drawer="${drawer}"]`);
  if (tab) tab.click();
  else if (left > 0) setTimeout(() => openTab(drawer, left - 1), 200);
};

export default defineScene({
  id: 'one-way',
  name: 'One way to build',
  sees: 'The Buildings tab open, gold in hand. Pick the Market post, the Dry dock or the Sea fort: it shows itself whole where it fits and says why where it does not. Set it down, erase it, undo it, set down another.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'cog', 'cog']);
    tillDay(st);
    st.grant({ setGold: 60000, setBlocks: 120 });
    tellSea(st);
    return { ...pierOf(st), zoom: 1.9 };
  },
  up: () => openTab('buildings'),
});
