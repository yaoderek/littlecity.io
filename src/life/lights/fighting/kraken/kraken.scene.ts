// The kraken's prepared scene: `?empire=new&ready=kraken`. The first boat with her long gun fitted, out in the open
// sea well past home's lit water, the helm taken: the kraken is dealt at once round her (the water darkens and
// churns, then its arms rise in a ring round her, its head off her bow).

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import gun from '@/life/lights/sea/acts/gun.rules';
import { fitted, seaSpot } from '@/life/lights/sea/scenes';
import deck from '../../sea/met/deck/deck.rules';

/** Columns past lit water where she lies (home's light reaches 30: about 50 from her berth). */
export const KRAKEN_SCENE = { dark: 20, ahead: 20 } as const;

/** Her armed first boat at sea, the kraken prepared to rise at once at the helm; where the camera looks. */
export function armedAtSea(kit: Parameters<Parameters<typeof defineScene>[0]['make']>[0]): ReturnType<Parameters<typeof defineScene>[0]['make']> {
  const { st, state, seed, look } = kit;
  fitted(st);
  const pier = homePier(st, seed);
  contentOf(st.e, gun)?.fit({ ...pier, helm: false, berth: pier }); // (fitted at her pier, before she sails out)
  const at = seaSpot(st, seed, KRAKEN_SCENE.dark, 'out', KRAKEN_SCENE.ahead);
  if (!at) return look;
  state.voyage = { x: at.x, z: at.z, heading: at.heading };
  contentOf(st.e, deck)?.prepare('kraken', { x: at.x, z: at.z });
  return { x: at.x, z: at.z, zoom: 2.4, on: 'boat' };
}

export default defineScene({
  id: 'kraken',
  name: 'The kraken',
  sees: 'At the helm of her armed first boat out at sea: "Kraken!", the water churns round her and one great creature comes up: its head off her bow, its eyes following her, thick arms out of it running dark under the water to where they rise writhing round her. Put the crosshair on any part and click. Its attacks, each read first on the water: a slam (a lane), a sweep (a slice), its ink, a grab (a round: shoot the arm loose), a lunge (a lane from its beak; missed, it lies spent: shoot). Half way it goes under and bursts up angry.',
  from: 'voyage',
  make: armedAtSea,
  up: (lc) => void lc.sea?.takeHelm(),
});
