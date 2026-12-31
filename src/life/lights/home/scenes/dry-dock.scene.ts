// The dry dock's card (Home 46): `?empire=new&ready=dry-dock`. The harbour of ./container-port.scene.ts before its first container
// ship: a dry dock and a container port, gold and Blocks for one ship (WRITTEN), the dock's card open.

import { defineScene } from '@/app/ready/scene';
import { launchAll, tellSea, tillDay } from '@/app/ready/harbour-town';
import { pierOf } from '@/app/lights-ready';
import { setDown } from '@/app/ready/works-lots';
import type { CellKey } from '@/core/grid';
import { openGreatCard } from '../great/great.show';

let dock: CellKey | null = null;

export default defineScene({
  id: 'dry-dock',
  name: 'A container ship in the dry dock',
  sees: 'The dry dock’s card, open on the container ship. Press Build: she goes up in the dock in two minutes, floats out through its gates, and goes to work from the container port by herself.',
  from: 'shipyard-town',
  make({ st, state }) {
    launchAll(st, state, ['cog', 'galleon']);
    tillDay(st);
    tellSea(st);
    const at = pierOf(st);
    for (const kind of ['marketpost', 'greatmarket', 'drydock'] as const) setDown(st, kind, at);
    st.grant({ setGold: 9200, setBlocks: 340 });
    tellSea(st);
    const d = st.e.realm.standing('drydock')[0];
    dock = d?.first ?? null;
    return { ...(d ? { x: d.x, z: d.z } : at), zoom: 2.4 };
  },
  up({ view }) {
    const go = (): void => void (document.querySelector('.lc-loading') || !view?.stage || dock === null || !openGreatCard(view.stage, dock) ? setTimeout(go, 200) : 0);
    setTimeout(go, 500);
  },
});
