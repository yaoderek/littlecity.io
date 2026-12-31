// `?empire=new&ready=missions-hunts` (Home 44): the middle of the game at the helm of a frigate, three hunts on offer, one nearly done.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { PAY, at } from '@/empire/lights/sea/pay';
import seaWork from '../jobs/sea-work.scene';
import type { HuntKind } from './hunts.rules';

/** These hunts are the ones on offer, and `picked` the mission she has picked. */
export function huntsOn(kit: SceneKit, on: readonly (readonly [k: HuntKind, have: number, of: number])[], picked: string | null = null): void {
  const { st } = kit, snap = st.e.snapshot() as { content: Record<string, unknown> };
  snap.content.hunts = { on: on.map(([k, have, of], n) => ({ k, n, have, of, gold: at(PAY.hunts, 3) })), past: [], waits: [], n: on.length };
  snap.content.missions = { picked };
  st.e = st.fresh(snap);
  st.look();
}

export default defineScene({
  id: 'missions-hunts',
  name: 'Missions: three hunts',
  sees: 'At the helm of a frigate off home, none picked. The list has one of the story’s, two hunts ("Sink 3 ships: 2 of 3" the first of them) and one job, each led by its gold; the third hunt and the rest are under "more" (Tab). A hunt has no pin. Sink any ship: it is struck through, its gold is paid, and a hunt of another kind takes its place. Pick one and let it go (its number twice): another comes a minute and a half later.',
  from: 'shipyard-town',
  make(kit) {
    const look = seaWork.make(kit);
    huntsOn(kit, [['ships', 2, 3], ['whale', 0, 1], ['wrecks', 1, 2]]);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
